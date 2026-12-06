/* ============================================================
   HUSHSTONE — billing.js
   StoreKit 2 (iOS) and Google Play Billing (Android) through
   cordova-plugin-purchase (CdvPurchase), with the same products
   the shop shows. On the web there is no store: the shop can be
   browsed, and a *test* purchase is simulated only on localhost
   or with ?test=1 so a live visitor can never unlock for free.

   Entitlements live on the device (localStorage). Losing the
   phone means "복원" in the shop re-reads them from the store.
   ============================================================ */
window.HushBilling = (function () {
  'use strict';

  const KEY = 'hushstone.ent.v1';
  const M = () => window.HUSH_MONEY || { store: { products: [], price: {} }, reward: {} };
  const isNative = () => !!(window.HushNative && window.HushNative.isNative);
  const lang = () => (window.I18N && window.I18N.lang) || 'ko';

  const testMode = () => {
    if (isNative()) return !!M().admob.testing;
    try {
      const h = location.hostname;
      return h === 'localhost' || h === '127.0.0.1' || /[?&]test=1/.test(location.search);
    } catch (e) { return false; }
  };

  let ent = load();
  const listeners = [];
  let store = null, readyPromise = null, storeError = null;

  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    return Object.assign({
      sounds: false, stones: false, pass: false,
      soundTrialUntil: 0, stoneTrialDay: '', stoneTrialUses: 0,
      purchased: {}
    }, raw || {});
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(ent)); } catch (e) { /* private mode */ }
    listeners.forEach(fn => { try { fn(snapshot()); } catch (e) {} });
    try { document.dispatchEvent(new CustomEvent('hushstone:ent', { detail: snapshot() })); } catch (e) {}
  }
  function emit() { save(); }

  const today = () => new Date().toISOString().slice(0, 10);

  function snapshot() {
    return {
      sounds: ent.sounds, stones: ent.stones, pass: ent.pass,
      soundTrial: soundTrialActive(), soundTrialUntil: ent.soundTrialUntil,
      stoneTrial: stoneTrialAvailable(), testMode: testMode(), native: isNative()
    };
  }

  function entitled(kind) {
    if (kind === 'pass') return !!ent.pass;
    if (ent.pass) return true;
    return !!ent[kind];
  }
  function soundTrialActive() { return ent.soundTrialUntil > Date.now(); }
  function premiumSoundOpen() { return entitled('sounds') || soundTrialActive(); }
  function stoneTrialAvailable() {
    return ent.stoneTrialDay === today() && ent.stoneTrialUses > 0;
  }
  function premiumStoneOpen() { return entitled('stones') || stoneTrialAvailable(); }

  /* ---------- rewards ---------- */
  function grantReward(kind) {
    if (kind === 'sound24') {
      const hours = (M().reward && M().reward.soundHours) || 24;
      const base = Math.max(Date.now(), ent.soundTrialUntil || 0);
      ent.soundTrialUntil = base + hours * 3600 * 1000;
      emit();
      return { ok: true, until: ent.soundTrialUntil };
    }
    if (kind === 'stone1') {
      const per = (M().reward && M().reward.stoneUsesPerDay) || 1;
      if (ent.stoneTrialDay !== today()) { ent.stoneTrialDay = today(); ent.stoneTrialUses = 0; }
      ent.stoneTrialUses = Math.min(per, ent.stoneTrialUses + 1);
      emit();
      return { ok: true, uses: ent.stoneTrialUses };
    }
    return { ok: false, reason: 'unknown_reward' };
  }
  function grant(kind) {
    if (kind === 'pass') { ent.pass = true; ent.sounds = true; ent.stones = true; }
    else if (kind === 'sounds' || kind === 'stones') ent[kind] = true;
    else return false;
    ent.purchased[kind] = Date.now();
    emit();
    return true;
  }
  function consumeStoneTrial() {
    if (!stoneTrialAvailable()) return false;
    ent.stoneTrialUses = Math.max(0, ent.stoneTrialUses - 1);
    emit();
    return true;
  }

  /* ---------- catalogue ---------- */
  function products() {
    return (M().store.products || []).map(p => {
      const label = (M().store.price[p.kind] || {})[lang()] || (M().store.price[p.kind] || {}).en || '';
      return { id: p.id, kind: p.kind, type: p.type, price: label, owned: entitled(p.kind) };
    });
  }

  /* ---------- the store (CdvPurchase) ---------- */
  /* cordova-plugin-purchase exposes CdvPurchase through the Cordova
     shim. Capacitor injects cordova.js itself in most builds; if it
     has not, load it once here so the shop can still talk to the store. */
  function ensureCordova() {
    if (window.CdvPurchase) return Promise.resolve(true);
    if (!isNative()) return Promise.resolve(false);
    return new Promise(resolve => {
      const tag = document.querySelector('script[src$="cordova.js"]');
      const done = () => {
        let tries = 0;
        const wait = () => {
          if (window.CdvPurchase) return resolve(true);
          if (++tries > 12) return resolve(false);
          setTimeout(wait, 120);
        };
        wait();
      };
      if (tag) { done(); return; }
      const s = document.createElement('script');
      s.src = 'cordova.js';
      s.onload = done;
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  function boot() {
    if (readyPromise) return readyPromise;
    readyPromise = new Promise(resolve => {
      if (!isNative()) { resolve({ ok: false, reason: 'web' }); return; }
      ensureCordova().then(() => {
      const C = window.CdvPurchase;
      if (!C || !C.store) { resolve({ ok: false, reason: 'plugin_missing' }); return; }
      try {
        store = C.store;
        const { ProductType, Platform } = C;
        const list = [];
        (M().store.products || []).forEach(p => {
          list.push({ id: p.id, type: ProductType.NON_CONSUMABLE, platform: Platform.APPLE_APPSTORE });
          list.push({ id: p.id, type: ProductType.NON_CONSUMABLE, platform: Platform.GOOGLE_PLAY });
        });
        store.register(list);
        store.when().approved(tx => {
          try {
            const id = tx && (tx.products ? (tx.products[0] || {}).id : tx.productId);
            const kind = kindOf(id);
            if (kind) grant(kind);
            tx.finish();
          } catch (e) { /* the store retries unfinished transactions */ }
        });
        store.when().verified(receipt => { /* receipts are validated by the store itself */ });
        store.error(err => { storeError = (err && err.message) || String(err); });
        const ready = () => resolve({ ok: true });
        if (store.ready) store.ready(ready);
        else ready();
        store.initialize([Platform.APPLE_APPSTORE, Platform.GOOGLE_PLAY]);
      } catch (e) {
        storeError = (e && e.message) || String(e);
        resolve({ ok: false, reason: 'init_failed', detail: storeError });
      }
      });
    });
    return readyPromise;
  }

  function kindOf(id) {
    const p = (M().store.products || []).filter(x => x.id === id)[0];
    return p ? p.kind : null;
  }

  function purchase(kind) {
    const product = products().filter(p => p.kind === kind)[0];
    if (!product) return Promise.resolve({ ok: false, reason: 'unknown_product' });
    if (entitled(kind)) return Promise.resolve({ ok: true, already: true, method: 'owned' });
    if (!isNative()) {
      if (!testMode()) return Promise.resolve({ ok: false, reason: 'native_only' });
      if (!window.confirm(window.I18N.t('shop.testConfirm', { p: product.price }))) {
        return Promise.resolve({ ok: false, reason: 'cancelled' });
      }
      grant(kind);
      return Promise.resolve({ ok: true, method: 'test' });
    }
    return boot().then(state => {
      if (!state.ok) return { ok: false, reason: state.reason, detail: state.detail };
      const prod = store.get(product.id);
      const offer = prod && prod.getOffer && prod.getOffer();
      if (!offer || !offer.order) return { ok: false, reason: 'not_for_sale', detail: storeError };
      return offer.order().then(() => ({ ok: true, method: 'store' }))
        .catch(e => ({ ok: false, reason: 'store_error', detail: (e && e.message) || String(e) }));
    });
  }

  function restore() {
    if (!isNative()) return Promise.resolve({ ok: false, reason: 'web' });
    return boot().then(state => {
      if (!state.ok) return state;
      return Promise.resolve(store.restorePurchases())
        .then(() => ({ ok: true, method: 'store' }))
        .catch(e => ({ ok: false, reason: 'restore_failed', detail: (e && e.message) || String(e) }));
    });
  }

  /* store purchases made on another device arrive through the
     approved() handler above, but the owned list is also checked
     when the app returns to the foreground */
  function refreshOwned() {
    if (!isNative() || !store) return;
    (M().store.products || []).forEach(p => {
      try {
        const prod = store.get(p.id);
        if (prod && prod.owned) grant(p.kind);
      } catch (e) { /* product not loaded yet */ }
    });
  }

  return {
    entitled, premiumSoundOpen, premiumStoneOpen, soundTrialActive, stoneTrialAvailable,
    grantReward, consumeStoneTrial, grant, products, purchase, restore, boot, refreshOwned,
    onChange: fn => { listeners.push(fn); },
    get snapshot() { return snapshot(); },
    get testMode() { return testMode(); },
    reset: () => { ent = load(); }
  };
})();
