/* ============================================================
   HUSHSTONE — shop.js
   The collection sheet: four premium nature sounds, four special
   stones, one all-in-one pass. Prices and purchase results come
   from billing.js; the rewarded-ad choices come from admob.js.
   The settings sheet (daily reminder, banner) lives here too,
   because both are "this device only" choices.
   ============================================================ */
window.HushShop = (function () {
  'use strict';

  const M = () => window.HUSH_MONEY || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const L = () => (window.I18N && window.I18N.lang) || 'ko';
  const t = (k, v) => window.I18N.t(k, v);

  const SOUNDS = ['temple', 'forestrain', 'hearth', 'deepsea'];
  const STONES = ['geode', 'obsidian', 'celadon', 'gilded'];

  let d = null;        // deps from app.js
  let preview = null;  // { kind, stop }

  /* ---------------- audio preview ---------------- */
  function previewEngine() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    let ac;
    try { ac = new AC(); } catch (e) { return null; }
    const master = ac.createGain();
    master.gain.value = 0;
    master.connect(ac.destination);
    const nodes = [];
    const noise = (sec, brown) => {
      const n = Math.floor(ac.sampleRate * sec);
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const out = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (brown) { last = (last + 0.02 * w) / 1.02; out[i] = last * 3.2; } else out[i] = w;
      }
      return buf;
    };
    return {
      ac, master, nodes, noise,
      gain(v, at, ramp) {
        master.gain.cancelScheduledValues(at);
        master.gain.setTargetAtTime(v, at, ramp || .3);
      },
      stop() {
        try { master.gain.setTargetAtTime(0, ac.currentTime, .18); } catch (e) {}
        setTimeout(() => { try { ac.close(); } catch (e) {} }, 900);
      }
    };
  }

  function playPreview(kind) {
    stopPreview();
    const e = previewEngine();
    if (!e) return;
    const ac = e.ac, now = ac.currentTime;
    const out = ac.createGain();
    out.gain.value = 0;
    out.connect(e.master);
    e.gain(.9, now, .05);

    const long = 8;
    if (kind === 'temple') {
      /* a wind chime phrase under a soft bowl */
      const air = ac.createBufferSource(); air.buffer = e.noise(4, true); air.loop = true;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const ag = ac.createGain(); ag.gain.value = .05;
      air.connect(hp).connect(ag).connect(out); air.start(now); air.stop(now + long);
      const bowl = (f0, at, amp) => {
        [[1, 1], [1.003, .5], [1.5, .36], [2, .26], [2.67, .16], [4, .08]].forEach(([m, a]) => {
          const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * m;
          const g = ac.createGain();
          g.gain.setValueAtTime(0, at);
          g.gain.linearRampToValueAtTime(amp * a, at + .02);
          g.gain.exponentialRampToValueAtTime(.0004, at + 5.4);
          o.connect(g).connect(out); o.start(at); o.stop(at + 5.6);
        });
      };
      bowl(196, now + .05, .16); bowl(293.7, now + 2.6, .1);
      for (let i = 0; i < 6; i++) {
        const at = now + .4 + i * 1.15 + Math.random() * .3;
        const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 1720 + Math.random() * 900;
        const g = ac.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(.05, at + .01);
        g.gain.exponentialRampToValueAtTime(.0004, at + 1.6);
        o.connect(g).connect(out); o.start(at); o.stop(at + 1.7);
      }
    } else if (kind === 'forestrain' || kind === 'hearth' || kind === 'deepsea') {
      const src = ac.createBufferSource(); src.buffer = e.noise(6, kind !== 'forestrain'); src.loop = true;
      const lp = ac.createBiquadFilter();
      const hp = ac.createBiquadFilter();
      const g = ac.createGain();
      if (kind === 'forestrain') {
        hp.type = 'highpass'; hp.frequency.value = 700;
        lp.type = 'lowpass'; lp.frequency.value = 5200;
        g.gain.value = .16;
        src.connect(hp).connect(lp).connect(g).connect(out);
        /* drops on leaves */
        for (let i = 0; i < 22; i++) {
          const at = now + Math.random() * long;
          const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 900 + Math.random() * 1800;
          const dg = ac.createGain();
          dg.gain.setValueAtTime(0, at);
          dg.gain.linearRampToValueAtTime(.02, at + .005);
          dg.gain.exponentialRampToValueAtTime(.0002, at + .09);
          o.connect(dg).connect(out); o.start(at); o.stop(at + .1);
        }
      } else if (kind === 'hearth') {
        lp.type = 'lowpass'; lp.frequency.value = 620;
        g.gain.value = .2;
        src.connect(lp).connect(g).connect(out);
        for (let i = 0; i < 40; i++) {
          const at = now + Math.random() * long;
          const burst = ac.createBufferSource(); burst.buffer = e.noise(.04, false);
          const bp = ac.createBiquadFilter(); bp.type = 'bandpass';
          bp.frequency.value = 900 + Math.random() * 2600; bp.Q.value = .9;
          const bg = ac.createGain(); bg.gain.value = .05 + Math.random() * .05;
          burst.connect(bp).connect(bg).connect(out); burst.start(at);
        }
        const tremor = ac.createOscillator(); tremor.frequency.value = .35;
        const depth = ac.createGain(); depth.gain.value = .04;
        tremor.connect(depth).connect(g.gain); tremor.start(now); tremor.stop(now + long);
      } else {
        lp.type = 'lowpass'; lp.frequency.value = 260;
        g.gain.value = .3;
        src.connect(lp).connect(g).connect(out);
        const swell = ac.createOscillator(); swell.frequency.value = .08;
        const sd = ac.createGain(); sd.gain.value = .12;
        swell.connect(sd).connect(g.gain); swell.start(now); swell.stop(now + long);
        const sub = ac.createOscillator(); sub.type = 'sine'; sub.frequency.value = 55;
        const sg = ac.createGain(); sg.gain.value = .05;
        sub.connect(sg).connect(out); sub.start(now); sub.stop(now + long);
      }
      src.start(now); src.stop(now + long);
    }
    e.gain(1, now, .05);
    preview = { kind: kind, stop: () => e.stop() };
    setTimeout(() => { if (preview && preview.kind === kind) stopPreview(); }, long * 1000);
  }
  function stopPreview() {
    if (!preview) return;
    try { preview.stop(); } catch (e) {}
    preview = null;
    $$('.pack__preview').forEach(b => { b.classList.remove('is-on'); b.textContent = t('shop.preview'); });
  }

  /* ---------------- shop rendering ---------------- */
  function ownedLine() {
    const b = window.HushBilling.snapshot;
    if (b.pass) return t('shop.passOwned');
    if (b.stones && b.sounds) return t('shop.passOwned');
    if (b.stones) return t('shop.stonePackOwned');
    if (b.sounds) return t('shop.soundPackOwned');
    return '';
  }

  function priceOf(kind) {
    const p = window.HushBilling.products().filter(x => x.kind === kind)[0];
    return p ? p.price : '';
  }
  function owned(kind) { return window.HushBilling.entitled(kind); }

  function buyLabel(kind) {
    if (owned(kind)) return t('shop.owned');
    const p = priceOf(kind);
    if (kind === 'sounds') return t('shop.buySounds', { p: p });
    if (kind === 'stones') return t('shop.buyStones', { p: p });
    return t('shop.buyPass', { p: p });
  }

  function stateNote() {
    const b = window.HushBilling.snapshot;
    const bits = [];
    if (b.soundTrial) bits.push(t('shop.trialSound', { t: window.I18N.fmtDate(b.soundTrialUntil, true).slice(-5) }));
    if (b.stoneTrial) bits.push(t('shop.trialStone'));
    if (window.HushBilling.testMode) bits.push(t('shop.testMode'));
    return bits;
  }

  function soundRow(kind) {
    return '<li class="pack__row">' +
      '<span class="pack__dot" style="--c:' + SOUND_COLOR[kind] + '"></span>' +
      '<span class="pack__n">' + t('mix.' + kind) + '</span>' +
      '<button class="pack__preview' + (preview && preview.kind === kind ? ' is-on' : '') + '" type="button" data-preview="' + kind + '">' +
      (preview && preview.kind === kind ? t('shop.previewStop') : t('shop.preview')) + '</button>' +
      '</li>';
  }
  const SOUND_COLOR = { temple: '#c9a464', forestrain: '#7f9d8a', hearth: '#c07a58', deepsea: '#6d87a8' };

  function stoneCell(kind) {
    return '<li class="pack__stone' + (owned('stones') || window.HushBilling.stoneTrialAvailable() ? '' : ' is-locked') + '">' +
      '<img src="assets/stones/' + kind + '.png" alt="' + t('stone.' + kind) + '" loading="lazy">' +
      '<b>' + t('stone.' + kind) + '</b>' +
      '<span>' + t('stone.' + kind + '.note') + '</span>' +
      '</li>';
  }

  function render() {
    const body = $('#shopBody');
    if (!body) return;
    const b = window.HushBilling.snapshot;
    const line = ownedLine();
    const notes = stateNote();

    body.innerHTML =
      '<h2 class="shop__title" id="shopTitle">' + t('shop.title') + '</h2>' +
      '<p class="shop__sub">' + t('shop.sub') + '</p>' +
      (line ? '<p class="shop__state">' + line + '</p>' : '') +
      (notes.length ? '<p class="shop__trial">' + notes.join(' · ') + '</p>' : '') +

      '<section class="pack">' +
        '<div class="pack__head">' +
          '<div><h3>' + t('shop.soundsTitle') + '</h3><p>' + t('shop.soundsSub') + '</p></div>' +
          '<span class="pack__badge">PRO</span>' +
        '</div>' +
        '<ul class="pack__list">' + SOUNDS.map(soundRow).join('') + '</ul>' +
        '<div class="pack__acts">' +
          '<button class="btn-primary btn-primary--sm" type="button" data-buy="sounds"' + (owned('sounds') ? ' disabled' : '') + '>' + buyLabel('sounds') + '</button>' +
          '<button class="btn-ghost btn-ghost--tiny" type="button" data-ad="sound24">' + t('shop.adSound') + '</button>' +
        '</div>' +
      '</section>' +

      '<section class="pack">' +
        '<div class="pack__head">' +
          '<div><h3>' + t('shop.stonesTitle') + '</h3><p>' + t('shop.stonesSub') + '</p></div>' +
          '<span class="pack__badge">PRO</span>' +
        '</div>' +
        '<ul class="pack__stones">' + STONES.map(stoneCell).join('') + '</ul>' +
        '<div class="pack__acts">' +
          '<button class="btn-primary btn-primary--sm" type="button" data-buy="stones"' + (owned('stones') ? ' disabled' : '') + '>' + buyLabel('stones') + '</button>' +
          '<button class="btn-ghost btn-ghost--tiny" type="button" data-ad="stone1">' + t('shop.adStone') + '</button>' +
        '</div>' +
      '</section>' +

      '<section class="pack pack--pass">' +
        '<div class="pack__head">' +
          '<div><h3>' + t('shop.passTitle') + ' <span class="pack__best">' + t('shop.passBadge') + '</span></h3><p>' + t('shop.passSub') + '</p></div>' +
        '</div>' +
        '<div class="pack__acts">' +
          '<button class="btn-primary btn-primary--sm" type="button" data-buy="pass"' + (owned('pass') ? ' disabled' : '') + '>' + buyLabel('pass') + '</button>' +
        '</div>' +
      '</section>' +

      '<p class="shop__note">' + t('shop.adNote') + '</p>' +
      '<p class="shop__note shop__note--soft">' + t('shop.priceNote') + '</p>' +
      '<div class="shop__foot">' +
        '<button class="btn-text" type="button" data-restore>' + t('shop.restore') + '</button>' +
      '</div>';

    /* wire the freshly rendered buttons */
    $$('#shopBody [data-preview]').forEach(btn => {
      btn.onclick = () => {
        const kind = btn.dataset.preview;
        if (preview && preview.kind === kind) { stopPreview(); return; }
        playPreview(kind);
        $$('#shopBody [data-preview]').forEach(b => { b.classList.remove('is-on'); b.textContent = t('shop.preview'); });
        btn.classList.add('is-on');
        btn.textContent = t('shop.previewStop');
      };
    });
    $$('#shopBody [data-buy]').forEach(btn => {
      btn.onclick = () => buy(btn.dataset.buy, btn);
    });
    $$('#shopBody [data-ad]').forEach(btn => {
      btn.onclick = () => rewarded(btn.dataset.ad, btn);
    });
    const r = $('#shopBody [data-restore]');
    if (r) r.onclick = () => restore(r);
  }

  /* ---------------- actions ---------------- */
  function buy(kind, btn) {
    if (!window.HushBilling.entitled(kind) && !window.HushBilling.testMode && !window.HushNative.isNative) {
      toast(t('shop.nativeOnly'));
      return;
    }
    btn.disabled = true;
    window.HushBilling.purchase(kind).then(res => {
      btn.disabled = false;
      if (res.ok) {
        if (res.method === 'test') toast(t('shop.soldDone'));
        haptic('success');
        render();
        document.dispatchEvent(new CustomEvent('hushstone:ent', { detail: window.HushBilling.snapshot }));
      } else if (res.reason === 'cancelled') {
        /* the person closed the store sheet: nothing to say */
      } else if (res.reason === 'native_only') {
        toast(t('shop.nativeOnly'));
      } else {
        toast(t('shop.fail'));
      }
    });
  }

  function rewarded(kind, btn) {
    btn.disabled = true;
    window.HushAds.showRewarded().then(res => {
      btn.disabled = false;
      if (!res.ok) {
        toast(res.reason === 'native_only' ? t('shop.nativeOnly') : t('shop.adFail'));
        return;
      }
      if (kind === 'sound24') {
        window.HushBilling.grantReward('sound24');
        toast(t('shop.adSoundDone'));
      } else {
        window.HushBilling.grantReward('stone1');
        toast(t('shop.adStoneDone'));
      }
      haptic('success');
      if (window.HSStill && window.HSStill.refreshEntitlements) window.HSStill.refreshEntitlements();
      render();
      document.dispatchEvent(new CustomEvent('hushstone:ent', { detail: window.HushBilling.snapshot }));
    });
  }

  function restore(btn) {
    if (!window.HushNative.isNative) { toast(t('shop.nativeOnly')); return; }
    btn.disabled = true;
    window.HushBilling.restore().then(res => {
      btn.disabled = false;
      toast(res.ok ? t('shop.restoreDone') : t('shop.restoreNone'));
      if (res.ok) render();
    });
  }

  function haptic(kind) { if (window.HushNative) window.HushNative.haptic(kind); }
  function toast(msg) { if (d && d.toast) d.toast(msg); }

  /* ---------------- open / close ---------------- */
  function openShop(from) {
    const wrap = $('#shopWrap');
    if (!wrap) return;
    render();
    wrap.hidden = false;
    document.body.classList.add('lock', 'shop-open');
    if (window.HushAds) window.HushAds.suppressBanner(true);
    setTimeout(() => { const c = $('#shopClose'); if (c && !from) c.focus({ preventScroll: true }); }, 30);
  }
  function closeShop() {
    const wrap = $('#shopWrap');
    if (!wrap || wrap.hidden) return;
    stopPreview();
    wrap.hidden = true;
    document.body.classList.remove('lock', 'shop-open');
    if (window.HushAds) window.HushAds.suppressBanner(false);
  }

  function openSettings() {
    const wrap = $('#setWrap');
    if (!wrap) return;
    syncSettings();
    wrap.hidden = false;
    document.body.classList.add('lock');
    if (window.HushAds) window.HushAds.suppressBanner(true);
    setTimeout(() => { const c = $('#setClose'); if (c) c.focus({ preventScroll: true }); }, 30);
  }
  function closeSettings() {
    const wrap = $('#setWrap');
    if (!wrap || wrap.hidden) return;
    wrap.hidden = true;
    document.body.classList.remove('lock');
    if (window.HushAds) window.HushAds.suppressBanner(false);
  }

  /* ---------------- settings ---------------- */
  function reminder() {
    const s = (d && d.settings && d.settings.reminder) || {};
    return { on: !!s.on, hour: s.hour == null ? 21 : s.hour, minute: s.minute == null ? 0 : s.minute };
  }
  function hhmm(r) { return String(r.hour).padStart(2, '0') + ':' + String(r.minute).padStart(2, '0'); }

  function syncSettings() {
    const r = reminder();
    const box = $('#setReminder');
    const time = $('#setTime');
    if (box) box.checked = r.on;
    if (time) { time.value = hhmm(r); time.disabled = !r.on; }
    const ads = $('#setAds');
    if (ads) ads.checked = !(d && d.settings && d.settings.adsBanner === false);
    const note = $('#setReminderNote');
    if (note) {
      if (!window.HushNative.isNative) note.textContent = t('set.reminderWeb');
      else if (r.on) note.textContent = t('set.reminderSaved', { t: hhmm(r) });
      else note.textContent = '';
    }
    const ver = $('#setVersion');
    if (ver && d && d.version) ver.textContent = t('set.version', { v: d.version });
  }

  function setReminder(on) {
    const r = reminder();
    const next = { on: !!on, hour: r.hour, minute: r.minute };
    window.HushNative.scheduleReminder(next).then(res => {
      const note = $('#setReminderNote');
      if (on && res && res.ok === false && res.reason && res.reason !== 'web') {
        if (note) note.textContent = res.reason === 'denied' || res.reason === 'prompt'
          ? t('set.reminderDenied') : t('set.reminderDenied');
        const box = $('#setReminder');
        if (box) box.checked = false;
        return;
      }
      d.settings.reminder = next;
      d.save();
      syncSettings();
      toast(on ? t('set.reminderSaved', { t: hhmm(next) }) : t('set.reminderOffDone'));
    });
  }

  function setTime(value) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(value || '');
    if (!m) return;
    const r = reminder();
    const next = { on: r.on, hour: Math.min(23, Number(m[1])), minute: Math.min(59, Number(m[2])) };
    window.HushNative.scheduleReminder(next).then(() => {
      d.settings.reminder = next;
      d.save();
      syncSettings();
      if (next.on) toast(t('set.reminderSaved', { t: hhmm(next) }));
    });
  }

  function setAdsBanner(on) {
    d.settings.adsBanner = !!on;
    d.save();
    if (window.HushAds) window.HushAds.setBannerPref(!!on);
  }

  /* ---------------- wiring ---------------- */
  function init(deps) {
    d = deps;
    $$('[data-shop]').forEach(b => {
      b.addEventListener('click', e => { e.preventDefault(); openShop(); });
    });
    const scrim = $('#shopScrim'); if (scrim) scrim.onclick = closeShop;
    const close = $('#shopClose'); if (close) close.onclick = closeShop;
    const setBtn = $('#shopSettings'); if (setBtn) setBtn.onclick = () => { closeShop(); openSettings(); };
    const setScrim = $('#setScrim'); if (setScrim) setScrim.onclick = closeSettings;
    const setClose = $('#setClose'); if (setClose) setClose.onclick = closeSettings;
    const setShop = $('#setShop'); if (setShop) setShop.onclick = () => { closeSettings(); openShop(); };
    const rem = $('#setReminder'); if (rem) rem.onchange = () => setReminder(rem.checked);
    const time = $('#setTime'); if (time) time.onchange = () => setTime(time.value);
    const ads = $('#setAds'); if (ads) ads.onchange = () => setAdsBanner(ads.checked);

    $$('[data-open-shop]').forEach(b => b.onclick = () => openShop(true));

    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!$('#setWrap').hidden) { closeSettings(); return; }
      if (!$('#shopWrap').hidden) closeShop();
    });

    window.HushBilling.onChange(() => { if (!$('#shopWrap').hidden) render(); });
  }

  function relabel() {
    if (!$('#shopWrap').hidden) render();
    if (!$('#setWrap').hidden) { window.I18N.apply($('#setWrap')); syncSettings(); }
    $$('.mx-pro__btn [data-i18n]').forEach(() => {});
  }

  return {
    init, open: openShop, close: closeShop, openSettings, closeSettings, relabel,
    syncSettings,
    closeAll: () => { closeShop(); closeSettings(); },
    get anyOpen() { return !$('#shopWrap').hidden || !$('#setWrap').hidden; }
  };
})();
