/* ============================================================
   HUSHSTONE — stillness.js  (돌멍 모드)
   One screen with nothing to do: a real photo, the cairn, a
   breathing light, a timer that ends with one singing-bowl
   tone, and four nature layers you can mix by hand.

   The AudioContext is the one app.js already unlocked on the
   first touch (iOS needs that), and the plaza's ambient bed is
   muted while this screen is open.
   ============================================================ */
window.HSStill = (function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const RING = 2 * Math.PI * 54;
  const CH = ['wind', 'rain', 'waves', 'night', 'temple', 'forestrain', 'hearth', 'deepsea'];
  const PRO = ['temple', 'forestrain', 'hearth', 'deepsea'];
  const DEFAULTS = { wind: 45, rain: 0, waves: 30, night: 20, temple: 0, forestrain: 0, hearth: 0, deepsea: 0 };

  let d = null;
  let el, ui, progEl, timeEl, subEl, lineEl, clockEl, dursEl, sheetEl, mixBtn, muteBtn, liveEl, dialEl;
  let st = { open: false, min: 5, running: false, paused: false, done: false,
    startAt: 0, endAt: 0, elapsed: 0, total: 0, raf: 0, hideT: 0, endT: 0, doneT: 0 };
  let levels = Object.assign({}, DEFAULTS);
  let muted = false;
  let mix = null;              // { master, chan:{wind,rain,waves,night}, ... }
  let gen = 0;                 // stops the night scheduler on close
  let wake = null;

  /* ---------------- text ---------------- */
  const tt = (k, v) => d.t(k, v);
  const pad = n => String(n).padStart(2, '0');
  function clockText(ms) {
    ms = Math.max(0, ms);
    const total = Math.round(ms / 1000);
    const m = Math.floor(total / 60), s = total % 60;
    return m + ':' + pad(s);
  }

  /* ---------------- audio ---------------- */
  function noiseBuffer(ac, seconds, brown) {
    const n = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const out = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; out[i] = last * 3.2; }
      else out[i] = w;
    }
    return buf;
  }

  function build() {
    if (mix) return mix;
    let ac = null;
    try { ac = d.ensureAudio(); } catch (e) { return null; }
    if (!ac) return null;
    try { if (ac.state === 'suspended' || ac.state === 'interrupted') ac.resume(); } catch (e) { /* iOS may refuse */ }
    const master = ac.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ac.destination);

    const chan = {};

    /* wind: brown noise under a low roof, with a slow breath on the filter */
    const windSrc = ac.createBufferSource();
    windSrc.buffer = noiseBuffer(ac, 8, true); windSrc.loop = true;
    const windLp = ac.createBiquadFilter(); windLp.type = 'lowpass'; windLp.frequency.value = 420; windLp.Q.value = .6;
    const windG = ac.createGain(); windG.gain.value = 0;
    windSrc.connect(windLp).connect(windG).connect(master);
    const breath = ac.createOscillator(); breath.frequency.value = .055;
    const breathDepth = ac.createGain(); breathDepth.gain.value = 130;
    breath.connect(breathDepth).connect(windLp.frequency);
    windSrc.start(); breath.start();
    chan.wind = windG;

    /* rain: bright noise scraped between two filters */
    const rainSrc = ac.createBufferSource();
    rainSrc.buffer = noiseBuffer(ac, 6, false); rainSrc.loop = true;
    const rainHp = ac.createBiquadFilter(); rainHp.type = 'highpass'; rainHp.frequency.value = 1300;
    const rainLp = ac.createBiquadFilter(); rainLp.type = 'lowpass'; rainLp.frequency.value = 7000;
    const rainG = ac.createGain(); rainG.gain.value = 0;
    rainSrc.connect(rainHp).connect(rainLp).connect(rainG).connect(master);
    rainSrc.start();
    chan.rain = rainG;

    /* waves: deep noise swelling on a slow tide */
    const waveSrc = ac.createBufferSource();
    waveSrc.buffer = noiseBuffer(ac, 9, true); waveSrc.loop = true;
    const waveLp = ac.createBiquadFilter(); waveLp.type = 'lowpass'; waveLp.frequency.value = 620;
    const waveG = ac.createGain(); waveG.gain.value = 0;
    waveSrc.connect(waveLp).connect(waveG).connect(master);
    const tide = ac.createOscillator(); tide.frequency.value = .062;
    const tideDepth = ac.createGain(); tideDepth.gain.value = 0;
    tide.connect(tideDepth).connect(waveG.gain);
    waveSrc.start(); tide.start();
    chan.waves = waveG;
    chan.tideDepth = tideDepth;

    /* night: a low ember bed; the crickets and embers crackle are scheduled */
    const fireSrc = ac.createBufferSource();
    fireSrc.buffer = noiseBuffer(ac, 7, true); fireSrc.loop = true;
    const fireLp = ac.createBiquadFilter(); fireLp.type = 'lowpass'; fireLp.frequency.value = 700;
    const fireG = ac.createGain(); fireG.gain.value = 0;
    fireSrc.connect(fireLp).connect(fireG).connect(master);
    fireSrc.start();
    chan.night = fireG;

    /* ---- the collection: four rooms only the premium pack opens ---- */
    /* temple: air around a stone hall, the bowl struck now and then */
    const airSrc = ac.createBufferSource();
    airSrc.buffer = noiseBuffer(ac, 8, true); airSrc.loop = true;
    const airHp = ac.createBiquadFilter(); airHp.type = 'highpass'; airHp.frequency.value = 780;
    const airLp = ac.createBiquadFilter(); airLp.type = 'lowpass'; airLp.frequency.value = 4200;
    const airG = ac.createGain(); airG.gain.value = 0;
    airSrc.connect(airHp).connect(airLp).connect(airG).connect(master);
    airSrc.start();
    chan.temple = airG;

    /* forest rain: bright rain held low under the canopy */
    const fsSrc = ac.createBufferSource();
    fsSrc.buffer = noiseBuffer(ac, 7, false); fsSrc.loop = true;
    const fsHp = ac.createBiquadFilter(); fsHp.type = 'highpass'; fsHp.frequency.value = 620;
    const fsLp = ac.createBiquadFilter(); fsLp.type = 'lowpass'; fsLp.frequency.value = 5200;
    const fsG = ac.createGain(); fsG.gain.value = 0;
    fsSrc.connect(fsHp).connect(fsLp).connect(fsG).connect(master);
    fsSrc.start();
    chan.forestrain = fsG;

    /* hearth: an ember bed that breathes, crackles are scheduled */
    const hearthSrc = ac.createBufferSource();
    hearthSrc.buffer = noiseBuffer(ac, 7, true); hearthSrc.loop = true;
    const hearthLp = ac.createBiquadFilter(); hearthLp.type = 'lowpass'; hearthLp.frequency.value = 520;
    const hearthG = ac.createGain(); hearthG.gain.value = 0;
    hearthSrc.connect(hearthLp).connect(hearthG).connect(master);
    const ember = ac.createOscillator(); ember.frequency.value = .31;
    const emberDepth = ac.createGain(); emberDepth.gain.value = 0;
    ember.connect(emberDepth).connect(hearthG.gain);
    hearthSrc.start(); ember.start();
    chan.hearth = hearthG;
    chan.emberDepth = emberDepth;

    /* deep sea: pressure, a slow swell, one low tone underneath */
    const seaSrc = ac.createBufferSource();
    seaSrc.buffer = noiseBuffer(ac, 9, true); seaSrc.loop = true;
    const seaLp = ac.createBiquadFilter(); seaLp.type = 'lowpass'; seaLp.frequency.value = 240;
    const seaG = ac.createGain(); seaG.gain.value = 0;
    seaSrc.connect(seaLp).connect(seaG).connect(master);
    const swell = ac.createOscillator(); swell.frequency.value = .075;
    const swellDepth = ac.createGain(); swellDepth.gain.value = 0;
    swell.connect(swellDepth).connect(seaG.gain);
    const sub = ac.createOscillator(); sub.type = 'sine'; sub.frequency.value = 55;
    const subG = ac.createGain(); subG.gain.value = 0;
    sub.connect(subG).connect(master);
    seaSrc.start(); swell.start(); sub.start();
    chan.deepsea = seaG;
    chan.seaSub = subG;

    mix = { ac: ac, master: master, chan: chan };
    setLevels(levels, 0.05);
    startNight();
    return mix;
  }

  function setLevels(next, ramp) {
    levels = Object.assign({}, levels, next);
    if (!mix) return;
    try {
      const ac = mix.ac, t = ac.currentTime, k = ramp == null ? .35 : ramp;
      const curve = v => Math.pow(Math.max(0, Math.min(100, v)) / 100, 1.45);
      mix.chan.wind.gain.setTargetAtTime(0.12 * curve(levels.wind), t, k);
      mix.chan.rain.gain.setTargetAtTime(0.085 * curve(levels.rain), t, k);
      mix.chan.waves.gain.setTargetAtTime(0.14 * curve(levels.waves), t, k);
      mix.chan.night.gain.setTargetAtTime(0.11 * curve(levels.night), t, k);
      mix.chan.tideDepth.gain.setTargetAtTime(0.16 * curve(levels.waves), t, k);
      const p = premiumOpen() ? 1 : 0;
      mix.chan.temple.gain.setTargetAtTime(0.10 * curve(levels.temple) * p, t, k);
      mix.chan.forestrain.gain.setTargetAtTime(0.095 * curve(levels.forestrain) * p, t, k);
      mix.chan.hearth.gain.setTargetAtTime(0.12 * curve(levels.hearth) * p, t, k);
      mix.chan.deepsea.gain.setTargetAtTime(0.16 * curve(levels.deepsea) * p, t, k);
      if (mix.chan.emberDepth) mix.chan.emberDepth.gain.setTargetAtTime(0.035 * curve(levels.hearth) * p, t, k);
      if (mix.chan.seaSub) mix.chan.seaSub.gain.setTargetAtTime(0.05 * curve(levels.deepsea) * p, t, k);
    } catch (e) { /* a dead context must not stop the screen */ }
  }

  function premiumOpen() {
    try { return !!(window.HushBilling && window.HushBilling.premiumSoundOpen()); } catch (e) { return false; }
  }

  /* iOS suspends or interrupts the context when the screen locks or another
     app takes the audio session; every real touch is a chance to wake it. */
  function resumeCtx() {
    try {
      const ac = (mix && mix.ac) || d.ensureAudio();
      if (ac && ac.state !== 'running') {
        const p = ac.resume();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { /* stays quiet until the next touch */ }
  }

  function startNight() {
    const my = ++gen;
    let last = 0;
    const tick = () => {
      if (!st.open || gen !== my) return;
      const now = performance.now();
      if (now - last > 90) {
        last = now;
        if (mix && !muted) {
          const lvl = levels.night / 100;
          if (lvl > 0.01) {
            if (Math.random() < .10 * lvl) chirp(lvl);
            if (Math.random() < .14 * lvl) crackle(lvl);
          }
          if (premiumOpen()) {
            const tl = levels.temple / 100;
            if (tl > 0.01 && Math.random() < .010 * tl) chime(tl);
            const fl = levels.forestrain / 100;
            if (fl > 0.01 && Math.random() < .16 * fl) droplet(fl);
            const hl = levels.hearth / 100;
            if (hl > 0.01 && Math.random() < .22 * hl) crackle(hl * 1.2);
          }
        }
      }
      setTimeout(tick, 240);
    };
    setTimeout(tick, 600);
  }

  function chirp(lvl) {
    try {
    const ac = mix.ac, t = ac.currentTime + .02;
    const n = 2 + Math.floor(Math.random() * 3);
    const f = 4000 + Math.random() * 700;
    for (let i = 0; i < n; i++) {
      const at = t + i * .075;
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, at);
      const g = ac.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(.030 * lvl, at + .012);
      g.gain.exponentialRampToValueAtTime(.0006, at + .052);
      o.connect(g).connect(mix.master); o.start(at); o.stop(at + .06);
    }
    } catch (e) { /* one dropped chirp is nothing */ }
  }

  function crackle(lvl) {
    try {
    const ac = mix.ac, dur = .03 + Math.random() * .05;
    const n = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
    const src = ac.createBufferSource(); src.buffer = buf;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 900 + Math.random() * 2600; bp.Q.value = .8;
    const g = ac.createGain(); g.gain.value = .07 * lvl;
    src.connect(bp).connect(g).connect(mix.master);
    src.start(ac.currentTime + .01);
    } catch (e) { /* one dropped crackle is nothing */ }
  }

  /* a small temple chime: two partials, a long tail, rarely */
  function chime(lvl) {
    try {
      const ac = mix.ac, at = ac.currentTime + .02;
      const f = 1480 + Math.random() * 620;
      [[f, 1], [f * 2.01, .32], [f * 2.98, .12]].forEach(([hz, amp]) => {
        const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(hz, at);
        const g = ac.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(.028 * amp * lvl, at + .012);
        g.gain.exponentialRampToValueAtTime(.0003, at + 4.2);
        o.connect(g).connect(mix.master); o.start(at); o.stop(at + 4.4);
      });
    } catch (e) { /* one dropped chime is nothing */ }
  }

  /* a drop finding a leaf in the forest rain */
  function droplet(lvl) {
    try {
      const ac = mix.ac, at = ac.currentTime + Math.random() * .1;
      const o = ac.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(1100 + Math.random() * 1500, at);
      o.frequency.exponentialRampToValueAtTime(420 + Math.random() * 260, at + .07);
      const g = ac.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(.016 * lvl, at + .006);
      g.gain.exponentialRampToValueAtTime(.0002, at + .12);
      o.connect(g).connect(mix.master); o.start(at); o.stop(at + .14);
    } catch (e) { /* ignore */ }
  }

  /* one singing bowl when the timer closes: a few partials, a long decay */
  function bowl() {
    try { if (!d.soundOn()) return; } catch (e) { return; }
    let ac = null;
    try { ac = d.ensureAudio(); } catch (e) { return; }
    if (!ac) return;
    try { if (ac.state === 'suspended' || ac.state === 'interrupted') ac.resume(); } catch (e) { /* ignore */ }
    try {
    const t0 = ac.currentTime + .03;
    const out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
    [[196, 0, 1], [196.7, 0, .55], [293.8, .012, .42], [392.4, .006, .3], [523.6, .02, .2], [784.9, .03, .1]]
      .forEach(([f, dt, amp]) => {
        const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, t0 + dt);
        const g = ac.createGain();
        g.gain.setValueAtTime(0, t0 + dt);
        g.gain.linearRampToValueAtTime(.14 * amp, t0 + dt + .025);
        g.gain.exponentialRampToValueAtTime(.0004, t0 + dt + 7.4);
        o.connect(g).connect(out); o.start(t0 + dt); o.stop(t0 + dt + 7.6);
      });
    /* the soft mallet */
    const n = Math.floor(ac.sampleRate * .09);
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5);
    const src = ac.createBufferSource(); src.buffer = buf;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    const g = ac.createGain(); g.gain.value = .16;
    src.connect(lp).connect(g).connect(out); src.start(t0);
    } catch (e) { /* the timer still ends silently */ }
  }

  /* ---------------- timer ---------------- */
  function paintRing() {
    let p = 0;
    if (st.done) p = 1;
    else if (st.min > 0 && st.total) p = Math.max(0, Math.min(1, st.elapsed / st.total));
    else if (st.min === 0) p = Math.min(1, st.elapsed / 3600000);
    progEl.style.strokeDashoffset = String(RING * (1 - p));
  }

  function paintTime() {
    let ms;
    if (st.min > 0) ms = Math.max(0, st.total - st.elapsed);
    else ms = st.elapsed;
    const text = clockText(ms);
    timeEl.textContent = text;
    clockEl.textContent = text;
    paintRing();
  }

  function paintSub() {
    let key = 'still.start';
    if (st.done) key = 'still.done';
    else if (st.paused) key = 'still.resume';
    else if (st.running) key = 'still.pause';
    else if (st.elapsed > 0) key = 'still.restart';
    subEl.textContent = tt(key);
    dialEl.setAttribute('aria-label', tt('still.dialAria'));
    lineEl.textContent = tt(st.running ? 'still.lineRun' : 'still.line');
  }

  function paintChips() {
    dursEl.querySelectorAll('button').forEach(b => {
      b.classList.toggle('is-on', Number(b.dataset.min) === st.min);
    });
  }

  function clearTimers() {
    cancelAnimationFrame(st.raf); st.raf = 0;
    clearTimeout(st.hideT); st.hideT = 0;
    clearTimeout(st.endT); st.endT = 0;
    clearTimeout(st.doneT); st.doneT = 0;
  }

  function loop() {
    if (!st.running) return;
    const now = performance.now();
    st.elapsed = now - st.startAt;
    if (st.min > 0 && st.elapsed >= st.total) { st.elapsed = st.total; paintTime(); finish(); return; }
    paintTime();
    st.raf = requestAnimationFrame(loop);
  }

  function start() {
    if (st.running) return;
    resumeCtx();
    if (st.done) { st.done = false; st.elapsed = 0; el.classList.remove('is-done'); }
    st.total = st.min > 0 ? st.min * 60000 : 0;
    st.startAt = performance.now() - Math.min(st.elapsed, st.total || st.elapsed);
    if (st.min > 0) st.elapsed = Math.min(st.elapsed, st.total);
    st.done = false;
    st.running = true; st.paused = false;
    el.classList.add('is-running');
    el.classList.remove('is-done');
    paintSub();
    cancelAnimationFrame(st.raf);
    loop();
    if (st.min > 0) {
      clearTimeout(st.endT);
      const left = Math.max(0, st.total - st.elapsed);
      st.endT = setTimeout(finish, left + 30);
    }
    showControls(4500);
    keepAwake();
    if (d && d.haptic) d.haptic('medium');
  }

  function pause() {
    if (!st.running) return;
    st.elapsed = performance.now() - st.startAt;
    st.running = false; st.paused = true;
    cancelAnimationFrame(st.raf);
    clearTimeout(st.endT);
    el.classList.remove('is-running');
    paintTime(); paintSub();
    showControls(0);
    releaseWake();
    if (d && d.haptic) d.haptic('medium');
  }

  function finish() {
    if (st.done) return;
    st.running = false; st.paused = false; st.done = true;
    st.elapsed = st.min > 0 ? st.total : st.elapsed;
    cancelAnimationFrame(st.raf);
    clearTimeout(st.endT);
    el.classList.add('is-done');
    el.classList.remove('is-running');
    paintTime(); paintSub();
    bowl();
    if (d && d.haptic) d.haptic('success');
    if (liveEl) liveEl.textContent = tt('still.liveDone');
    showControls(0);
    releaseWake();
    clearTimeout(st.doneT);
    st.doneT = setTimeout(() => {
      if (!st.open) return;
      st.done = false; st.elapsed = 0;
      el.classList.remove('is-done');
      paintTime(); paintSub();
    }, 7000);
  }

  function reset(min) {
    clearTimeout(st.doneT);
    st.done = false; st.running = false; st.paused = false;
    st.elapsed = 0; st.startAt = 0; st.endAt = 0;
    if (min != null) st.min = min;
    st.total = st.min > 0 ? st.min * 60000 : 0;
    cancelAnimationFrame(st.raf);
    clearTimeout(st.endT);
    el.classList.remove('is-running', 'is-done');
    paintTime(); paintSub(); paintChips();
    showControls(0);
    releaseWake();
  }

  function showControls(ms) {
    el.classList.remove('is-quiet');
    clearTimeout(st.hideT);
    if (ms) st.hideT = setTimeout(() => {
      if (st.open && st.running) hideControls();
    }, ms);
  }
  function hideControls() {
    if (!st.open) return;
    closeSheet();
    el.classList.add('is-quiet');
    clearTimeout(st.hideT); st.hideT = 0;
  }

  /* ---------------- wake lock (best effort) ---------------- */
  function keepAwake() {
    try {
      if (!('wakeLock' in navigator) || wake) return;
      navigator.wakeLock.request('screen').then(l => {
        wake = l;
        l.addEventListener('release', () => { if (wake === l) wake = null; });
      }).catch(() => {});
    } catch (e) { /* not available */ }
  }
  function releaseWake() {
    try { if (wake) { wake.release(); wake = null; } } catch (e) { /* ignore */ }
  }

  /* ---------------- mixer sheet ---------------- */
  function openSheet() {
    if (!st.open) return;
    paintPro();
    sheetEl.hidden = false;
    mixBtn.setAttribute('aria-expanded', 'true');
    showControls(0);
    try { build(); } catch (e) { mix = null; }
  }
  function closeSheet() {
    if (!sheetEl || sheetEl.hidden) return;
    sheetEl.hidden = true;
    if (mixBtn) mixBtn.setAttribute('aria-expanded', 'false');
  }

  function setMuted(v) {
    muted = !!v;
    if (muteBtn) muteBtn.textContent = muted ? tt('still.unmute') : tt('still.mute');
    if (mix) mix.master.gain.setTargetAtTime(muted ? 0 : 0.9, mix.ac.currentTime, .25);
    save();
  }

  /* the plaza underneath stays out of reach for keyboards and screen readers */
  const BACKDROP = ['.topbar', '.skyrow', '#main'];
  function setBackdropInert(on) {
    BACKDROP.forEach(sel => {
      const node = document.querySelector(sel);
      if (!node) return;
      try { node.inert = !!on; } catch (e) { /* older browsers */ }
      try {
        if (on) node.setAttribute('aria-hidden', 'true');
        else node.removeAttribute('aria-hidden');
      } catch (e) { /* ignore */ }
    });
  }

  /* ---------------- open / close ---------------- */
  function paintScene() {
    const bg = d.getBg();
    const bgEl = $('#stillBg');
    if (bg && bgEl) bgEl.style.backgroundImage = 'url("' + bg + '")';
    const elCairn = $('#stillCairn');
    if (elCairn) {
      elCairn.style.backgroundImage = 'none';
      d.paintCairn(elCairn, d.stones().slice(-7), { limit: 7 });
    }
  }

  function open() {
    if (!d || st.open) return;
    st.open = true;
    el.hidden = false;
    document.body.classList.add('lock', 'still-on');
    setBackdropInert(true);
    try { d.muteAmbient(true); } catch (e) { /* ignore */ }
    if (d && d.onOpen) { try { d.onOpen(); } catch (e) {} }
    resumeCtx();
    try { build(); setLevels(levels, .3); } catch (e) { mix = null; }
    paintChips();
    paintPro();
    paintTime(); paintSub();
    el.classList.remove('is-quiet', 'is-done', 'is-running');
    requestAnimationFrame(() => el.classList.add('is-open'));
    setTimeout(() => { if (st.open) paintScene(); }, 120);
    setTimeout(() => { if (st.open) showControls(st.running ? 4500 : 0); }, 700);
    try { dialEl.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  function progressQuiet() {
    if (progEl) { progEl.style.strokeDashoffset = String(RING); }
    if (timeEl) timeEl.textContent = clockText(st.min > 0 ? st.min * 60000 : 0);
  }

  function close() {
    if (!st.open) return;
    setBackdropInert(false);
    closeSheet();
    st.open = false;
    clearTimers();
    gen++;
    releaseWake();
    /* leaving ends the session: the next visit opens on the chosen length */
    st.running = false; st.paused = false; st.done = false;
    st.elapsed = 0;
    cancelAnimationFrame(st.raf);
    progressQuiet();
    el.classList.remove('is-open', 'is-quiet', 'is-running', 'is-done');
    if (mix) {
      try { mix.master.gain.setTargetAtTime(0, mix.ac.currentTime, .35); } catch (e) { /* ignore */ }
      const m = mix;
      mix = null;
      setTimeout(() => { try { m.master.disconnect(); } catch (e) {} }, 1600);
    }
    d.muteAmbient(false);
    if (d && d.onClose) { try { d.onClose(); } catch (e) {} }
    document.body.classList.remove('lock', 'still-on');
    setTimeout(() => { if (!st.open) el.hidden = true; }, 1100);
  }

  /* ---------------- settings ---------------- */
  function save() {
    try {
      d.settings.still = { min: st.min, mix: levels, muted: muted };
      d.save();
    } catch (e) { /* ignore */ }
  }

  /* premium rows stay shut until the pack (or a 24h trial) is open */
  function paintPro() {
    const open = premiumOpen();
    el.querySelectorAll('.mx-pro').forEach(row => {
      const kind = row.dataset.pro;
      row.classList.toggle('is-locked', !open);
      const btn = row.querySelector('.mx-pro__btn');
      if (btn) btn.hidden = open;
      const inp = row.querySelector('input[data-ch]');
      if (inp) { inp.disabled = !open; if (!open) inp.value = '0'; }
      const v = row.querySelector('.mx__v');
      if (v && !open) v.textContent = '0';
    });
    if (!open) PRO.forEach(k => { levels[k] = 0; });
  }

  function load() {
    const s = (d.settings && d.settings.still) || {};
    if (s.mix) CH.forEach(k => { if (typeof s.mix[k] === 'number') levels[k] = s.mix[k]; });
    muted = !!s.muted;
    if ([0, 5, 10, 20].indexOf(Number(s.min)) >= 0) st.min = Number(s.min);
    st.total = st.min > 0 ? st.min * 60000 : 0;
    el.querySelectorAll('#stillSheet input[data-ch]').forEach(inp => {
      const k = inp.dataset.ch;
      inp.value = String(levels[k]);
      const v = inp.parentElement.querySelector('.mx__v');
      if (v) v.textContent = String(levels[k]);
    });
    if (muteBtn) muteBtn.textContent = muted ? tt('still.unmute') : tt('still.mute');
  }

  /* ---------------- wiring ---------------- */
  function bind() {
    el = $('#still');
    ui = $('#stillUi');
    progEl = $('#stillProg');
    timeEl = $('#stillTime');
    subEl = $('#stillSub');
    lineEl = $('#stillLine');
    clockEl = $('#stillClock');
    dursEl = $('#stillDurs');
    sheetEl = $('#stillSheet');
    mixBtn = $('#stillMixBtn');
    muteBtn = $('#stillMute');
    liveEl = $('#stillLive');
    dialEl = $('#stillDial');
    if (!el || !dialEl) return;

    $('#stillEnter').addEventListener('click', open);
    $('#stillExit').addEventListener('click', close);
    dialEl.addEventListener('click', () => {
      if (st.running) pause();
      else start();
      showControls(4500);
    });

    dursEl.addEventListener('click', e => {
      const b = e.target.closest('button[data-min]');
      if (!b) return;
      const m = Number(b.dataset.min);
      reset(m);
      save();
      showControls(0);
    });

    mixBtn.addEventListener('click', () => {
      if (sheetEl.hidden) openSheet(); else closeSheet();
    });
    $('#stillSheetClose').addEventListener('click', () => { closeSheet(); showControls(4500); });
    muteBtn.addEventListener('click', () => { setMuted(!muted); showControls(4500); });

    el.querySelectorAll('#stillSheet input[data-ch]').forEach(inp => {
      inp.addEventListener('input', () => {
        const k = inp.dataset.ch;
        const v = Number(inp.value);
        const out = inp.parentElement.querySelector('.mx__v');
        if (out) out.textContent = String(v);
        setLevels({ [k]: v }, .12);
        showControls(0);
        save();
      });
    });

    /* any touch on the quiet screen brings the controls back */
    el.addEventListener('pointerdown', e => {
      resumeCtx();
      if (e.target.closest('.still__ui, .still__sheet')) {
        if (st.running) showControls(4500);
        return;
      }
      showControls(st.running ? 5200 : 0);
    }, { passive: true });

    document.addEventListener('keydown', e => {
      if (!st.open) return;
      if (e.key === 'Escape') { if (!sheetEl.hidden) { closeSheet(); } else close(); }
      if (e.key === ' ' && e.target === document.body) { e.preventDefault(); if (st.running) pause(); else start(); }
    });

    window.addEventListener('resize', () => {
      if (!st.open) return;
      clearTimeout(window.__stillRz);
      window.__stillRz = setTimeout(paintScene, 220);
    });

    document.addEventListener('visibilitychange', () => {
      if (!st.open) return;
      if (document.hidden) { try { if (wake) wake.release(); wake = null; } catch (e) {} return; }
      resumeCtx();
      keepAwake();
      /* the tab was asleep: put the clock back where it should be */
      if (st.running) {
        st.elapsed = performance.now() - st.startAt;
        if (st.min > 0 && st.elapsed >= st.total) { st.elapsed = st.total; paintTime(); finish(); }
        else { paintTime(); cancelAnimationFrame(st.raf); loop(); }
      }
    });
  }

  return {
    init(deps) {
      d = deps;
      bind();
      load();
      paintPro();
      progEl.style.strokeDasharray = String(RING);
      progEl.style.strokeDashoffset = String(RING);
      paintTime(); paintSub(); paintChips();
    },
    open, close,
    get isOpen() { return st.open; },
    /* language switched: refresh the strings we write ourselves */
    relabel() {
      if (!d) return;
      paintSub();
      paintPro();
      if (muteBtn) muteBtn.textContent = muted ? tt('still.unmute') : tt('still.mute');
    },
    debug() {
      return { open: st.open, running: st.running, mix: !!mix,
        channels: mix ? Object.keys(mix.chan) : [],
        premium: premiumOpen(), levels: Object.assign({}, levels) };
    },
    /* bought or rewarded while the mixer is open */
    refreshEntitlements() {
      if (!el) return;
      paintPro();
      try { if (mix) setLevels(levels, .25); } catch (e) {}
    }
  };
})();
