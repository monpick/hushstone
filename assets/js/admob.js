/* ============================================================
   HUSHSTONE — admob.js
   A single thin banner at the bottom of the plaza and history,
   and a rewarded ad you choose to watch in the shop. Nothing is
   requested while 돌멍 모드 is open — immersion stays whole.

   Native: @capacitor-community/admob with Google's test unit ids
   (config/monetization.js). Web: no ads at all; a clearly marked
   demo strip appears only on localhost / ?ads=1 so the layout can
   be checked before the app is built.
   ============================================================ */
window.HushAds = (function () {
  'use strict';

  const M = () => window.HUSH_MONEY || { admob: {} };
  const native = () => !!(window.HushNative && window.HushNative.isNative);
  const plugin = () => {
    try { return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) || null; }
    catch (e) { return null; }
  };
  const platform = () => {
    try {
      const p = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform();
      return p === 'ios' ? 'ios' : 'android';
    } catch (e) { return 'android'; }
  };
  const unit = kind => {
    const c = M().admob || {};
    return (c[kind] || {})[platform()] || '';
  };
  const demoMode = () => {
    if (native()) return false;
    try {
      const h = location.hostname;
      return h === 'localhost' || h === '127.0.0.1' || /[?&]ads=1/.test(location.search);
    } catch (e) { return false; }
  };

  let inited = false;
  let screen = 'plaza';
  let immersive = false;     // 돌멍 모드: no ads at all
  let suppressed = false;    // a sheet is open: no banner underneath
  let bannerPref = true;
  let bannerOn = false;
  let pendingReward = null;

  function wantBanner() {
    const screens = (M().admob && M().admob.bannerScreens) || ['plaza', 'history'];
    return bannerPref && !immersive && !suppressed && screens.indexOf(screen) >= 0;
  }

  /* ---------- init ---------- */
  function init(opts) {
    bannerPref = !(opts && opts.banner === false);
    if (!native()) { renderDemo(); return Promise.resolve({ ok: false, reason: 'web' }); }
    const Ad = plugin();
    if (!Ad) return Promise.resolve({ ok: false, reason: 'plugin_missing' });
    if (inited) return Promise.resolve({ ok: true });
    inited = true;
    try {
      return Promise.resolve(Ad.initialize({ testing: !!(M().admob || {}).testing }))
        .then(() => sync())
        .catch(() => ({ ok: false, reason: 'init_failed' }));
    } catch (e) { return Promise.resolve({ ok: false, reason: 'init_failed' }); }
  }

  /* ---------- banner ---------- */
  function showBanner() {
    if (!native()) { renderDemo(); return; }
    const Ad = plugin();
    if (!Ad || !Ad.showBanner) return;
    try {
      Ad.showBanner({
        adId: unit('banner'),
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: !!(M().admob || {}).testing
      }).catch(() => {});
      bannerOn = true;
      document.body.classList.add('has-ad-banner');
    } catch (e) { /* a quiet plaza is still a plaza */ }
  }
  function hideBanner() {
    if (!native()) { document.body.classList.remove('has-ad-banner'); removeDemo(); return; }
    const Ad = plugin();
    if (!Ad) return;
    try {
      if (Ad.removeBanner) Ad.removeBanner().catch(() => {});
      else if (Ad.hideBanner) Ad.hideBanner().catch(() => {});
    } catch (e) { /* ignore */ }
    bannerOn = false;
    document.body.classList.remove('has-ad-banner');
  }
  function sync() {
    if (wantBanner()) showBanner();
    else hideBanner();
  }

  /* ---------- route / immersion ---------- */
  function setScreen(name) {
    screen = name || 'plaza';
    sync();
  }
  function setImmersive(on) {
    immersive = !!on;
    sync();
  }
  function setBannerPref(on) {
    bannerPref = !!on;
    sync();
  }
  /* the shop and settings cover the screen: the strip under them
     would only peek out, so it waits until the sheet closes */
  function suppressBanner(on) {
    suppressed = !!on;
    sync();
  }

  /* ---------- rewarded ---------- */
  function showRewarded() {
    if (immersive) return Promise.resolve({ ok: false, reason: 'stillness' });
    if (!native()) {
      if (!demoMode()) return Promise.resolve({ ok: false, reason: 'native_only' });
      return demoAd();
    }
    const Ad = plugin();
    if (!Ad) return Promise.resolve({ ok: false, reason: 'plugin_missing' });
    return new Promise(resolve => {
      pendingReward = resolve;
      try {
        Promise.resolve(Ad.prepareRewardAds({
          adId: unit('rewarded'),
          isTesting: !!(M().admob || {}).testing
        })).then(() => Ad.showRewardAds())
          .catch(err => {
            if (pendingReward === resolve) {
              pendingReward = null;
              resolve({ ok: false, reason: (err && err.message) || 'ad_failed' });
            }
          });
      } catch (e) {
        pendingReward = null;
        resolve({ ok: false, reason: 'ad_failed' });
      }
    });
  }

  function rewardEarned() {
    if (!pendingReward) return;
    const done = pendingReward;
    pendingReward = null;
    done({ ok: true, method: 'admob' });
  }

  function bindRewardEvents() {
    const Ad = plugin();
    if (!Ad || !Ad.addListener) return;
    try {
      Ad.addListener('onReward', rewardEarned);
      Ad.addListener('rewarded', rewardEarned);
      Ad.addListener('onRewarded', rewardEarned);
    } catch (e) { /* older plugin */ }
  }

  /* ---------- demo strip (web only) ---------- */
  function renderDemo() {
    if (!demoMode() || !wantBanner()) { removeDemo(); return; }
    let el = document.getElementById('adDemo');
    if (!el) {
      el = document.createElement('div');
      el.id = 'adDemo';
      el.className = 'ad-demo';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<span class="ad-demo__tag">AD</span><span class="ad-demo__txt">Google AdMob · <b>320×50</b> · 테스트 광고</span>';
      document.body.appendChild(el);
    }
    document.body.classList.add('has-ad-banner');
  }
  function removeDemo() {
    const el = document.getElementById('adDemo');
    if (el) el.remove();
    document.body.classList.remove('has-ad-banner');
  }

  function T(k, v) { return window.I18N ? window.I18N.t(k, v) : k; }

  function demoAd() {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'ad-sim';
      wrap.innerHTML = '<div class="ad-sim__box" role="dialog" aria-modal="true">' +
        '<p class="ad-sim__tag">AD · TEST</p>' +
        '<p class="ad-sim__title">' + T('ad.simTitle') + '</p>' +
        '<p class="ad-sim__body">' + T('ad.simBody') + '</p>' +
        '<p class="ad-sim__count" aria-live="polite">3</p>' +
        '<p class="ad-sim__note">' + T('ad.simNote') + '</p>' +
        '</div>';
      document.body.appendChild(wrap);
      const num = wrap.querySelector('.ad-sim__count');
      let left = 3;
      const tick = setInterval(() => {
        left -= 1;
        if (num) num.textContent = String(Math.max(0, left));
        if (left <= 0) {
          clearInterval(tick);
          wrap.remove();
          resolve({ ok: true, method: 'demo' });
        }
      }, 1000);
    });
  }

  return {
    init, setScreen, setImmersive, setBannerPref, suppressBanner, showRewarded,
    bindRewardEvents,
    get bannerOn() { return bannerOn; },
    get demo() { return demoMode(); }
  };
})();
