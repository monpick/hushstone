/* ============================================================
   HUSHSTONE — native.js
   The thin line between the same web app and the phone it runs
   in. Everything here is silent on the web: if Capacitor is not
   there, each call simply returns.

   Plugins used (all registered by Capacitor at build time):
     @capacitor/haptics · @capacitor/local-notifications
     @capacitor/status-bar · @capacitor/splash-screen · @capacitor/app
   ============================================================ */
window.HushNative = (function () {
  'use strict';

  const cap = () => window.Capacitor || null;
  const plugin = name => {
    try { return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[name]) || null; }
    catch (e) { return null; }
  };
  const native = () => {
    try { return !!(cap() && cap().isNativePlatform && cap().isNativePlatform()); }
    catch (e) { return false; }
  };

  const REMINDER_ID = 2100;
  const CHANNEL = 'hushstone-daily';
  let reminder = { on: false, hour: 21, minute: 0 };
  let backHandler = null;
  let backBound = false;

  /* ---------- haptics ----------
     a light touch when a stone settles, a medium one when a
     stillness session starts or ends. Never on the web. */
  function haptic(kind) {
    if (!native()) return;
    const H = plugin('Haptics');
    if (!H) return;
    try {
      if (kind === 'success') {
        H.notification({ type: 'SUCCESS' }).catch(() => {});
      } else if (kind === 'medium') {
        H.impact({ style: 'MEDIUM' }).catch(() => {});
      } else if (kind === 'heavy') {
        H.impact({ style: 'HEAVY' }).catch(() => {});
      } else {
        H.impact({ style: 'LIGHT' }).catch(() => {});
      }
    } catch (e) { /* a phone without a motor is still a phone */ }
  }

  /* ---------- status bar + splash ---------- */
  function paintShell() {
    if (!native()) return;
    const SB = plugin('StatusBar');
    if (SB) {
      try {
        if (SB.setOverlaysWebView) SB.setOverlaysWebView({ overlay: false }).catch(() => {});
        if (SB.setBackgroundColor) SB.setBackgroundColor({ color: '#080d11' }).catch(() => {});
        /* "DARK" = light text on a dark background */
        if (SB.setStyle) SB.setStyle({ style: 'DARK' }).catch(() => {});
      } catch (e) { /* the shell keeps its default colour */ }
    }
    const SP = plugin('SplashScreen');
    if (SP && SP.hide) {
      setTimeout(() => { try { SP.hide({ fadeOutDuration: 320 }).catch(() => {}); } catch (e) {} }, 240);
    }
  }

  /* ---------- daily reminder ---------- */
  function permission() {
    const LN = plugin('LocalNotifications');
    if (!LN) return Promise.resolve('unsupported');
    return LN.checkPermissions()
      .then(p => (p && p.display) || 'prompt')
      .catch(() => 'prompt');
  }

  function ensurePermission() {
    const LN = plugin('LocalNotifications');
    if (!LN) return Promise.resolve('unsupported');
    return permission().then(state => {
      if (state === 'granted') return state;
      return LN.requestPermissions()
        .then(p => (p && p.display) || 'denied')
        .catch(() => 'denied');
    });
  }

  function channel() {
    const LN = plugin('LocalNotifications');
    if (!LN || !LN.createChannel) return;
    try {
      LN.createChannel({
        id: CHANNEL,
        name: 'Hushstone · 매일 한 돌',
        description: '하루에 한 번, 조용히 돌 하나를 놓을 시간을 알려 줍니다.',
        importance: 3,
        visibility: 0,
        lights: false,
        vibration: false
      }).catch(() => {});
    } catch (e) { /* older Android */ }
  }

  function cancelReminder() {
    const LN = plugin('LocalNotifications');
    if (!LN) return Promise.resolve();
    try { return LN.cancel({ notifications: [{ id: REMINDER_ID }] }).catch(() => {}); }
    catch (e) { return Promise.resolve(); }
  }

  /* Every run replaces the single repeating notification, so the
     app never stacks duplicates from old times. */
  function scheduleReminder(opts) {
    reminder = Object.assign({}, reminder, opts || {});
    if (!native()) return Promise.resolve({ ok: false, reason: 'web' });
    if (!reminder.on) { cancelReminder(); return Promise.resolve({ ok: true, on: false }); }
    const LN = plugin('LocalNotifications');
    if (!LN) return Promise.resolve({ ok: false, reason: 'unsupported' });
    channel();
    return ensurePermission().then(state => {
      if (state !== 'granted') return { ok: false, reason: state || 'denied' };
      const T = window.I18N ? window.I18N.t.bind(window.I18N) : (k => k);
      return cancelReminder().then(() => LN.schedule({
        notifications: [{
          id: REMINDER_ID,
          title: T('notif.title'),
          body: T('notif.body'),
          channelId: CHANNEL,
          schedule: {
            on: { hour: reminder.hour, minute: reminder.minute },
            repeats: true,
            allowWhileIdle: true
          },
          smallIcon: 'ic_stat_stone',
          sound: undefined
        }]
      })).then(() => ({ ok: true, on: true, hour: reminder.hour, minute: reminder.minute }))
        .catch(err => ({ ok: false, reason: (err && err.message) || 'schedule_failed' }));
    });
  }

  function pendingReminder() {
    const LN = plugin('LocalNotifications');
    if (!LN) return Promise.resolve(null);
    return LN.getPending().then(r => {
      const list = (r && r.notifications) || [];
      const one = list.filter(n => n.id === REMINDER_ID)[0];
      return one || null;
    }).catch(() => null);
  }

  /* ---------- hardware back (Android) ---------- */
  /* bind once; the handler can arrive later (app.js boots after this file) */
  function onBack(fn) {
    if (fn) backHandler = fn;
    if (backBound) return;
    const A = plugin('App');
    if (!A || !A.addListener) return;
    backBound = true;
    try {
      A.addListener('backButton', () => {
        let handled = false;
        try { handled = backHandler ? backHandler() : false; } catch (e) { handled = false; }
        if (!handled) {
          try { A.exitApp(); } catch (e) { /* stays open */ }
        }
      });
    } catch (e) { backBound = false; }
  }

  /* ---------- boot ---------- */
  function init(settings) {
    reminder = Object.assign({}, reminder, (settings && settings.reminder) || {});
    paintShell();
    if (!native()) return;
    /* a reminder that was left on should still be there after an update */
    if (reminder.on) scheduleReminder(reminder);
  }

  return {
    get isNative() { return native(); },
    haptic,
    init,
    paintShell,
    scheduleReminder,
    cancelReminder,
    pendingReminder,
    permission,
    ensurePermission,
    onBack,
    get reminder() { return Object.assign({}, reminder); }
  };
})();
