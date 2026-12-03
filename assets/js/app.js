/* ============================================================
   HUSHSTONE — app.js
   Vanilla. No framework, no CDN, no network. State lives in
   localStorage; the world cairn is a local demo seed.
   ============================================================ */
(function () {
  'use strict';

  const { STONES, STONE_MAP, HILLS, HILL_MAP, buildDemo, nf, fmtDate, dayKey, timeAgo, checkText, makeCode, DEMO_COUNT } = HUSH;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const KEY = 'hushstone.v1';
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TODAY = () => new Date();

  let S = null;
  let view = { screen: 'plaza', filter: 'all', day: null, floor: 3, arcMode: 'floor', arcMonth: 0 };
  let place = { stone: 'jade', mode: 'three', pub: true, balance: null, marker: 50, balanceRun: null };
  let current = null;        // stone open in the sheet
  let lastPlaced = null;     // stone just placed (for highlight)
  let audio = null, soundOn = true, audioReady = false;
  let amb = null, ambMode = 'wind';
  let founded = { list: [], i: 0 };

  /* ================= state ================= */
  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    S = {
      demo: buildDemo(),
      mine: (raw && Array.isArray(raw.mine)) ? raw.mine : [],
      given: (raw && raw.given) || {},
      settings: Object.assign({ sky: 'auto', hill: 'star', sound: true }, (raw && raw.settings) || {}),
      code: (raw && raw.code) || makeCode(),
      created: (raw && raw.created) || Date.now()
    };
    S.mine.sort((a, b) => a.ts - b.ts);
    S.mine.forEach((m, i) => { m.n = DEMO_COUNT + i + 1; m.mine = true; });
    place.stone = HILL_MAP[S.settings.hill].stones[0];
    soundOn = S.settings.sound !== false;
    save();
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        code: S.code, mine: S.mine, given: S.given, settings: S.settings, created: S.created
      }));
    } catch (e) { /* private mode: stay in memory */ }
  }
  const all = () => S.demo.concat(S.mine);
  const total = () => S.demo.length + S.mine.length;

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  const rndOf = (id, salt) => (hash(id + (salt || '')) % 10000) / 10000;

  const marksOf = (st) => {
    const g = S.given[st.id];
    return {
      flower: (st.marks ? st.marks.flower : 0) + (g && g.flower ? g.flower.n : 0),
      coin: (st.marks ? st.marks.coin : 0) + (g && g.coin ? g.coin.n : 0),
      water: (st.marks ? st.marks.water : 0) + (g && g.water ? g.water.n : 0)
    };
  };

  /* ================= toast / confirm ================= */
  function toast(msg, ms) {
    const w = $('#toastWrap');
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    w.appendChild(t);
    setTimeout(() => { t.classList.add('is-out'); setTimeout(() => t.remove(), 320); }, ms || 2400);
  }
  function confirmBox(msg, okLabel) {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'confirm';
      wrap.innerHTML = `<div class="confirm__scrim"></div>
        <div class="confirm__box" role="dialog" aria-modal="true">
          <p>${msg}</p>
          <div><button class="btn-ghost" data-no>취소</button><button class="btn-primary" data-yes>${okLabel || '확인'}</button></div>
        </div>`;
      document.body.appendChild(wrap);
      const done = v => { wrap.remove(); resolve(v); };
      wrap.querySelector('[data-no]').onclick = () => done(false);
      wrap.querySelector('[data-yes]').onclick = () => done(true);
      wrap.querySelector('.confirm__scrim').onclick = () => done(false);
    });
  }

  /* ================= world / sky ================= */
  const BG = {
    mountain: 'assets/bg/mountain.jpg',
    wish: 'assets/bg/wish.jpg',
    forest: 'assets/bg/forest.jpg',
    coastal: 'assets/bg/coastal.jpg'
  };
  const BG_POS = {
    mountain: '50% 50%',
    wish: '50% 40%',
    coastal: '46% 68%',
    forest: '50% 56%'
  };
  /* each hill keeps its own colour temperature, on top of the sky grade */
  const HILL_GRADE = {
    star: 'saturate(.98) brightness(.97)',
    wish: 'saturate(1.05) contrast(1.02)',
    empty: 'saturate(.78) hue-rotate(6deg) brightness(1.03)',
    love: 'sepia(.22) saturate(1.18) hue-rotate(-8deg) brightness(.95)'
  };
  function hillNow() { return (view.screen === 'place' ? (place.hillKey || S.settings.hill) : S.settings.hill) || 'star'; }
  const SKY_FILTER = {
    day: 'brightness(1.14) saturate(1.06) contrast(1.02)',
    sunset: 'sepia(.24) saturate(1.32) hue-rotate(-10deg) brightness(.98)',
    rain: 'brightness(.76) saturate(.66) contrast(1.06)',
    snow: 'brightness(1.06) saturate(.52) contrast(.98)',
    dawn: 'brightness(.88) saturate(1.12) hue-rotate(-14deg)',
    night: 'brightness(.92) saturate(.96)'
  };
  function autoSky() {
    const h = new Date().getHours();
    if (h >= 5 && h < 8) return 'dawn';
    if (h >= 8 && h < 16) return 'day';
    if (h >= 16 && h < 19) return 'sunset';
    return 'night';
  }
  function currentSky() { return S.settings.sky === 'auto' ? autoSky() : S.settings.sky; }

  let worldKey = null;
  function setWorld(key) {
    if (key === worldKey) return;
    const a = $('#worldA'), b = $('#worldB');
    const url = BG[key] || BG.mountain;
    const target = a.classList.contains('is-on') ? b : a;
    const other = target === a ? b : a;
    target.style.backgroundImage = 'url("' + url + '")';
    target.classList.add('is-on');
    other.classList.remove('is-on');
    worldKey = key;
    applySky();
  }
  function applySky() {
    const sky = currentSky();
    document.body.dataset.sky = sky;
    const grade = HILL_GRADE[hillNow()] || '';
    $$('.world__img').forEach(im => { im.style.filter = grade + ' ' + (SKY_FILTER[sky] || SKY_FILTER.night); });
    $$('.chip[data-sky]').forEach(c => c.classList.toggle('is-on', c.dataset.sky === S.settings.sky));
    let w = null;
    if (S.settings.sky === 'rain') w = 'rain';
    else if (S.settings.sky === 'snow') w = 'snow';
    else if (S.settings.sky === 'auto' && hillNow() === 'empty') w = 'drizzle';
    Weather.set(w);
    setAmbient(w === 'rain' || w === 'drizzle' ? 'rain' : hillNow() === 'empty' ? 'waves' : 'wind');
  }

  /* ================= weather canvas ================= */
  const Weather = (function () {
    const cv = $('#weather');
    const ctx = cv.getContext('2d');
    let mode = null, parts = [], raf = 0, W = 0, H = 0, dpr = 1;
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }
    function seed() {
      const ratio = mode === 'drizzle' ? 16000 : mode === 'snow' ? 11000 : 9000;
      const count = Math.round(Math.min(240, (W * H) / ratio));
      parts = [];
      for (let i = 0; i < count; i++) parts.push(makePart(true));
    }
    function makePart(anywhere) {
      if (mode === 'rain' || mode === 'drizzle') {
        const thin = mode === 'drizzle';
        return { x: Math.random() * W, y: anywhere ? Math.random() * H : -20,
          v: (thin ? 4.5 : 8) + Math.random() * (thin ? 4 : 9),
          l: (thin ? 7 : 10) + Math.random() * (thin ? 8 : 16),
          o: (thin ? .1 : .18) + Math.random() * (thin ? .14 : .3) };
      }
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, v: .5 + Math.random() * 1.2, r: .7 + Math.random() * 1.8, d: Math.random() * 6.28, o: .25 + Math.random() * .5 };
    }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      if (mode === 'rain' || mode === 'drizzle') {
        ctx.strokeStyle = mode === 'drizzle' ? 'rgba(176,204,220,.55)' : 'rgba(190,215,230,.5)';
        ctx.lineWidth = 1;
        for (const p of parts) {
          ctx.globalAlpha = p.o;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.l * .16, p.y + p.l); ctx.stroke();
          p.y += p.v; p.x -= p.v * .16;
          if (p.y > H + 20) { p.y = -20; p.x = Math.random() * (W + 100); }
        }
      } else if (mode === 'snow') {
        for (const p of parts) {
          ctx.globalAlpha = p.o;
          ctx.fillStyle = '#eef4fb';
          ctx.beginPath(); ctx.arc(p.x + Math.sin(p.d) * 12, p.y, p.r, 0, 6.283); ctx.fill();
          p.y += p.v; p.d += .012;
          if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function set(m) {
      if (m === mode) return;
      mode = m;
      cancelAnimationFrame(raf);
      if (!m || REDUCED) { ctx.clearRect(0, 0, W, H); return; }
      seed(); frame();
    }
    window.addEventListener('resize', () => { resize(); seed(); });
    resize();
    return { set };
  })();

  /* ================= altitude =================
     The backdrop climbs with the tower: ground sinks and grows, the
     starfield / galaxy / cloud layers open up above.            */
  const Alt = (function () {
    let cur = 0, base = 0, bonus = 0, raf = 0, decayT = 0;
    const root = document.documentElement;
    function apply() {
      const v = Math.max(0, Math.min(1, cur));
      root.style.setProperty('--alt', v.toFixed(3));
      const pct = 14 + v * 86;
      ['altiFill', 'altiFillH'].forEach(id => { const el = document.getElementById(id); if (el) el.style.height = pct + '%'; });
      ['altiKnob', 'altiKnobH'].forEach(id => { const el = document.getElementById(id); if (el) el.style.bottom = 'calc(' + pct + '% - 4.5px)'; });
      ['altiVal', 'altiValH'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = Math.round(v * 100); });
      const pa = document.getElementById('placeAlt');
      if (pa) pa.innerHTML = '고도 <b>' + Math.round(v * 100) + '</b>';
    }
    function tick() {
      const target = Math.max(0, Math.min(1, base + bonus));
      cur += (target - cur) * .12;
      if (Math.abs(target - cur) < .002) cur = target;
      apply();
      raf = (cur !== target) ? requestAnimationFrame(tick) : 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }
    return {
      setBase(v, immediate) {
        base = Math.max(0, Math.min(1, v));
        if (immediate) { cur = base; apply(); } else kick();
      },
      nudge(d) {
        bonus = Math.max(-.12, Math.min(.16, bonus + d));
        kick();
        clearTimeout(decayT);
        decayT = setTimeout(() => { bonus = 0; kick(); }, 2800);
      },
      setBonus(v) { bonus = Math.max(-.12, Math.min(.16, v)); kick(); },
      dropBonus() { bonus = 0; kick(); },
      get() { return cur; }
    };
  })();

  function towerAltitude() {
    const t = total(), floors = Math.max(1, Math.ceil(t / 1000));
    return Math.min(.95, .14 + (floors - 1) * .22 + ((t - (floors - 1) * 1000) / 1000) * .08);
  }
  function floorAltitude(f, floors) {
    if (floors <= 1) return .16;
    return .08 + ((f - 1) / (floors - 1)) * .86;
  }

  /* drag / wheel on the altitude rail */
  function bindAltRail(el, getSet) {
    if (!el) return;
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-live');
      const move = ev => {
        const r = el.querySelector('.alti__rail').getBoundingClientRect();
        const t = 1 - Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
        getSet(t);
      };
      const up = () => {
        el.classList.remove('is-live');
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        Alt.dropBonus();
        if (view.screen === 'history') { renderHistory(); }
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      move(e);
    });
  }

  /* ================= sound =================
     iOS Safari only opens an AudioContext inside a real gesture, so the first
     pointer/touch/key creates it, resumes it, and plays one silent sample.
     Everything after that is free to make sound. */
  function ensureAudio() {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audio = new AC({ latencyHint: 'interactive' }); } catch (e) { audio = new AC(); }
    }
    if (audio.state === 'suspended') { try { audio.resume(); } catch (e) { /* ignore */ } }
    return audio;
  }
  function unlockAudio() {
    if (audioReady) return;
    const ac = ensureAudio();
    if (!ac) return;
    // one silent sample: the actual unlock on iOS
    const b = ac.createBuffer(1, 1, ac.sampleRate);
    const s = ac.createBufferSource();
    s.buffer = b; s.connect(ac.destination); s.start(0);
    audioReady = true;
    if (soundOn) startAmbient();
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
    window.addEventListener(ev, unlockAudio, { passive: true }));

  function noiseBuffer(ac, seconds, brown) {
    const n = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.4; }
      else d[i] = w;
    }
    return buf;
  }

  /* a very quiet bed of wind, with rain or surf layered when the scene calls for it */
  function startAmbient() {
    const ac = ensureAudio();
    if (!ac || amb || !soundOn) return;
    const master = ac.createGain();
    master.gain.value = 0;
    master.connect(ac.destination);

    const windSrc = ac.createBufferSource();
    windSrc.buffer = noiseBuffer(ac, 7, true); windSrc.loop = true;
    const windLp = ac.createBiquadFilter(); windLp.type = 'lowpass'; windLp.frequency.value = 340; windLp.Q.value = .5;
    const windGain = ac.createGain(); windGain.gain.value = .07;
    windSrc.connect(windLp).connect(windGain).connect(master);

    const rainSrc = ac.createBufferSource();
    rainSrc.buffer = noiseBuffer(ac, 6, false); rainSrc.loop = true;
    const rainHp = ac.createBiquadFilter(); rainHp.type = 'highpass'; rainHp.frequency.value = 1100;
    const rainLp = ac.createBiquadFilter(); rainLp.type = 'lowpass'; rainLp.frequency.value = 5200;
    const rainGain = ac.createGain(); rainGain.gain.value = 0;
    rainSrc.connect(rainHp).connect(rainLp).connect(rainGain).connect(master);

    // slow breath on the wind, gentle drift on the rain
    const lfo = ac.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = .07;
    const lfoGain = ac.createGain(); lfoGain.gain.value = .025;
    lfo.connect(lfoGain).connect(windGain.gain);
    const lfo2 = ac.createOscillator(); lfo2.type = 'sine'; lfo2.frequency.value = .043;
    const lfo2Gain = ac.createGain(); lfo2Gain.gain.value = 900;
    lfo2.connect(lfo2Gain).connect(rainLp.frequency);

    windSrc.start(); rainSrc.start(); lfo.start(); lfo2.start();
    amb = { master, windGain, rainGain, rainLp };
    master.gain.setValueAtTime(0, ac.currentTime);
    master.gain.linearRampToValueAtTime(1, ac.currentTime + 3.4);
    setAmbient(ambMode);
  }
  function setAmbient(mode) {
    ambMode = mode || 'wind';
    if (!amb || !audio) return;
    const t = audio.currentTime;
    const rainOn = ambMode === 'rain' || ambMode === 'drizzle';
    amb.rainGain.gain.cancelScheduledValues(t);
    amb.rainGain.gain.setTargetAtTime(rainOn ? .05 : 0, t, .9);
    amb.windGain.gain.cancelScheduledValues(t);
    amb.windGain.gain.setTargetAtTime(ambMode === 'waves' ? .1 : .07, t, 1.3);
  }
  function muteAmbient(off) {
    if (!amb || !audio) return;
    const t = audio.currentTime;
    amb.master.gain.cancelScheduledValues(t);
    amb.master.gain.setTargetAtTime(off ? 0 : 1, t, .3);
  }
  function stoneClack() {
    if (!soundOn) return;
    const ac = ensureAudio(); if (!ac) return;
    const t = ac.currentTime + .01;
    const master = ac.createGain();
    master.gain.value = .55; master.connect(ac.destination);

    // low body
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(196, t);
    o.frequency.exponentialRampToValueAtTime(58, t + .19);
    const og = ac.createGain();
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(.62, t + .006);
    og.gain.exponentialRampToValueAtTime(.0008, t + .52);
    o.connect(og).connect(master); o.start(t); o.stop(t + .55);

    // stone-on-stone noise taps
    const tap = (at, freq, dur, gain) => {
      const n = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
      const src = ac.createBufferSource(); src.buffer = buf;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = .85;
      const g = ac.createGain(); g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(.0006, at + dur);
      src.connect(bp).connect(g).connect(master); src.start(at);
    };
    tap(t, 1750, .17, .5);
    tap(t + .085, 2600, .1, .22);
    tap(t + .16, 900, .12, .12);
  }

  /* a light tap when a stone is chosen or read */
  function stoneTap() {
    if (!soundOn) return;
    const ac = ensureAudio(); if (!ac) return;
    const t = ac.currentTime + .005;
    const out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);

    const o = ac.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(620, t);
    o.frequency.exponentialRampToValueAtTime(250, t + .07);
    const og = ac.createGain();
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(.2, t + .004);
    og.gain.exponentialRampToValueAtTime(.0006, t + .15);
    o.connect(og).connect(out); o.start(t); o.stop(t + .17);

    const n = Math.floor(ac.sampleRate * .05);
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = ac.createBufferSource(); src.buffer = buf;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = .9;
    const g = ac.createGain(); g.gain.value = .16;
    src.connect(bp).connect(g).connect(out); src.start(t);
  }

  /* a soft bell when a flower, coin or drop is left on a stone */
  function offeringChime() {
    if (!soundOn) return;
    const ac = ensureAudio(); if (!ac) return;
    const t = ac.currentTime + .01;
    const out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
    [[880, 0, 1], [1320, .02, .55], [1760, .045, .26]].forEach(([f, d0, amp], i) => {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ac.createGain();
      g.gain.setValueAtTime(0, t + d0);
      g.gain.linearRampToValueAtTime(.15 * amp, t + d0 + .014);
      g.gain.exponentialRampToValueAtTime(.0004, t + d0 + 1.1 - i * .16);
      o.connect(g).connect(out); o.start(t + d0); o.stop(t + d0 + 1.25);
    });
  }

  /* ================= cairn rendering ================= */
  function layoutCairn(W, H, n) {
    const baseW = W * 0.315, topW = W * 0.112;
    const arr = [];
    let y = H * 0.03;
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.42;
      const w = topW + (baseW - topW) * Math.pow(1 - t, 0.66);
      const sy = 0.54 + 0.08 * ((i * 37) % 7) / 7;
      const h = w * sy;
      if (i > 0) y += (arr[i - 1].h + h) * 0.5 * 0.42;
      arr.push({ w, h, sy, y });
    }
    const last = arr[arr.length - 1];
    const room = H * 0.965 - last.h;
    if (last.y > room && last.y > 2) {
      const k = room / last.y;
      arr.forEach(a => { a.y *= k; });
    }
    return arr;
  }

  function stoneImg(st) {
    return 'assets/stones/' + st.stone + '.png';
  }

  function paintCairn(el, stones, opt) {
    opt = opt || {};
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) { el.dataset.dirty = '1'; return null; }
    el.dataset.dirty = '';
    const limit = opt.limit || 16;
    const list = stones.slice(-limit);
    const reserve = opt.reserve ? 1 : 0;
    const n = list.length + reserve;
    if (!n) { el.innerHTML = ''; return { lay: [], slot: null }; }
    const lay = layoutCairn(W, H, n);
    el.innerHTML = '';

    // bedrock slab
    const base = document.createElement('div');
    base.className = 'stone stone--base';
    const bw = W * 0.40;
    base.style.cssText = '--w:' + bw + 'px;--x:0px;--r:1deg;--sy:.34;bottom:' + (-H * 0.014) + 'px;z-index:1';
    base.innerHTML = '<img class="stone__side" src="assets/stones/basalt.png" alt=""><img class="stone__top" src="assets/stones/basalt.png" alt="">';
    el.appendChild(base);

    list.forEach((st, i) => {
      const L = lay[i];
      const r1 = rndOf(st.id, 'x'), r2 = rndOf(st.id, 'r'), r3 = rndOf(st.id, 's');
      const lean = st.lean || 0;
      const x = (r1 - .5) * L.w * .1 + lean * L.w * .16;
      const rot = (r2 - .5) * 15 + lean * 8;
      const btn = document.createElement('button');
      btn.className = 'stone' + (st.mine ? ' is-mine' : '') + (lastPlaced && st.id === lastPlaced.id ? ' is-new' : '');
      btn.dataset.id = st.id;
      btn.style.cssText = '--w:' + L.w.toFixed(1) + 'px;--x:' + x.toFixed(1) + 'px;--r:' + rot.toFixed(1) + 'deg;--sy:' + L.sy.toFixed(3) + ';bottom:' + L.y.toFixed(1) + 'px;z-index:' + (i + 2);
      btn.setAttribute('aria-label', hillOf(st).name + ' ' + STONE_MAP[st.stone].name + ' · ' + st.words.join(' · '));
      btn.innerHTML = '<img class="stone__side" src="' + stoneImg(st) + '" alt=""><img class="stone__top" src="' + stoneImg(st) + '" alt="">';
      el.appendChild(btn);
    });

    return { lay: lay, slot: reserve ? lay[list.length] : null };
  }

  const hillOf = st => HILL_MAP[st.hill] || HILLS[0];

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (view.screen === 'plaza') renderPlaza();
      if (view.screen === 'place') renderPreview();
      if (view.screen === 'me') renderMini();
    }, 220);
  });

  /* ================= router ================= */
  function parseHash() {
    const h = (location.hash || '#/').replace(/^#\/?/, '');
    if (h === 'hills' || h === 'place' || h === 'me' || h === 'history') return h;
    return 'plaza';
  }
  function go(screen, opts) {
    location.hash = '#/' + (screen === 'plaza' ? '' : screen);
    showScreen(screen, opts);
  }
  function showScreen(name) {
    view.screen = name;
    Alt.dropBonus();
    $$('.screen').forEach(s => { s.hidden = s.dataset.screen !== name; });
    $$('.topbar__nav a').forEach(a => a.classList.toggle('is-on', a.dataset.nav === name));
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    if (name === 'plaza') renderPlaza();
    if (name === 'hills') { Alt.setBase(.4); renderHills(); }
    if (name === 'place') renderPlace();
    if (name === 'me') renderMe();
    if (name === 'history') renderHistory();
    if (name === 'place') setWorld(BGKEY_OF_HILL(place.hillKey || S.settings.hill));
  }
  window.addEventListener('hashchange', () => showScreen(parseHash()));

  function BGKEY_OF_HILL(k) {
    const h = HILL_MAP[k] || HILLS[0];
    return h.bg;
  }
  function applyHillWorld(k) {
    const h = HILL_MAP[k] || HILLS[0];
    setWorld(h.bg);
    document.body.dataset.hill = k;
    $$('.world__img').forEach(im => { im.style.backgroundPosition = BG_POS[h.bg] || '50% 50%'; });
    applySky();
  }
  const hillBgOf = h => BG[h.bg] || BG.mountain;

  /* ================= 01 plaza ================= */
  function renderPlaza() {
    applyHillWorld(S.settings.hill);
    applySky();
    $('#totalStones').textContent = nf(total());
    const stones = all();
    const latest = stones[stones.length - 1];
    paintCairn($('#cairn'), stones, { limit: 13 });

    // live note + today count
    const today = dayKey(Date.now());
    const todayStones = stones.filter(s => dayKey(s.ts) === today);
    $('#noteLeft').innerHTML = latest
      ? '<i>●</i>' + latest.n.toLocaleString('en-US') + '번째 돌이 놓인 지 ' + timeAgo(latest.ts)
      : '';
    $('#noteRight').innerHTML = todayStones.length
      ? '<i>●</i>오늘 ' + nf(todayStones.length) + '개의 마음이 쌓였어요'
      : '';
    $('#liveNote').textContent = todayStones.length ? '오늘 ' + nf(todayStones.length) + '개의 마음이 쌓였어요' : '지금 누군가 돌을 얹고 있어요';
    $('#stageUnder').textContent = stones.length ? '탑 위의 돌을 눌러 마음을 읽어 보세요' : '첫 돌을 놓아 주세요';

    renderFound();
    renderStream();
    renderHillCards();
    Alt.setBase(towerAltitude());
  }

  function renderHillCards() {
    const wrap = $('#hillCards');
    wrap.innerHTML = '';
    const stones = all();
    const today = dayKey(Date.now());
    HILLS.forEach(h => {
      const todays = stones.filter(s => s.hill === h.key && dayKey(s.ts) === today).length;
      const totalHill = stones.filter(s => s.hill === h.key).length;
      const pct = Math.min(100, Math.round(todays / 40 * 100));
      const b = document.createElement('button');
      b.className = 'hill-card';
      b.style.setProperty('--ac', h.color);
      b.dataset.hill = h.key;
      b.innerHTML =
        '<span class="hill-card__bg" style="background-image:url(' + hillBgOf(h) + ');background-position:' + (BG_POS[h.bg] || '50% 50%') + ';filter:' + (HILL_GRADE[h.key] || '') + '"></span>' +
        '<span class="hill-card__body">' +
          '<span class="hill-card__top"><svg class="hill-card__ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/></svg><span class="hill-card__en">' + h.en + '</span></span>' +
          '<span class="hill-card__name">' + h.name + '</span>' +
          '<span class="hill-card__copy">' + h.copy + '</span>' +
          '<span class="hill-card__foot"><span class="hill-card__bar"><i style="width:' + pct + '%"></i></span><span class="hill-card__today">오늘 ' + todays + '<i class="hill-total"> · 모두 ' + nf(totalHill) + '</i></span></span>' +
        '</span>';
      b.onclick = () => { S.settings.hill = h.key; S.settings.sky = S.settings.sky; save(); place.stone = h.stones[0]; place.hillKey = h.key; go('place'); };
      wrap.appendChild(b);
    });
  }

  function renderFound() {
    const stones = all();
    const today = dayKey(Date.now());
    let pool = stones.filter(s => dayKey(s.ts) === today && s.pub !== false);
    if (pool.length < 2) pool = stones.slice(-30);
    founded.list = pool;
    founded.i = Math.min(founded.i, Math.max(0, pool.length - 1));
    const st = pool[founded.i];
    if (!st) return;
    $('#foundWords').textContent = st.pub === false ? '비공개된 마음' : st.words.join(' · ');
    $('#foundMeta').textContent = hillOf(st).name + ' · ' + STONE_MAP[st.stone].name + ' · No. ' + nf(st.n);
    $('#found').onclick = null;
  }
  $('#foundNext') && ($('#foundNext').onclick = () => {
    founded.i = (founded.i + 1) % Math.max(1, founded.list.length);
    renderFound();
  });
  $('#found') && ($('#found').onclick = (e) => {
    if (e.target.closest('#foundNext')) return;
    if (e.target.closest('#foundMark') || e.target.closest('.found__words')) {
      const st = founded.list[founded.i];
      if (st) openStone(st.id);
    }
  });

  function renderStream() {
    const track = $('#streamTrack');
    const stones = all().slice(-26).reverse();
    const item = st => '<span class="stream__item"><b>' + (st.pub === false ? '비공개된 마음' : st.words.join(' · ')) + '</b><span>' + st.city + ' · ' + timeAgo(st.ts) + '</span></span>';
    const html = stones.map(item).join('');
    track.innerHTML = html + html;
  }

  /* ================= 02 hills ================= */
  function renderHills() {
    const wrap = $('#hillGrid');
    Alt.setBase(.4);
    if (wrap.childElementCount) return;
    const stones = all();
    HILLS.forEach(h => {
      const col = document.createElement('article');
      col.className = 'hill-col';
      col.style.setProperty('--ac', h.color);
      const count = stones.filter(s => s.hill === h.key).length;
      const last = stones.filter(s => s.hill === h.key).slice(-1)[0];
      col.innerHTML =
        '<div class="hill-col__scene">' +
          '<div class="bg" style="background-image:url(' + hillBgOf(h) + ');background-position:' + (BG_POS[h.bg] || '50% 50%') + ';filter:' + (HILL_GRADE[h.key] || '') + ' ' + (h.key === 'empty' ? 'brightness(.9)' : '') + '"></div>' +
          '<div class="cairn" data-hill-preview="' + h.key + '"></div>' +
        '</div>' +
        '<div class="hill-col__info">' +
          '<div class="hill-col__name"><h2>' + h.name + '</h2><span>' + h.en + '</span></div>' +
          '<p class="hill-col__copy">' + h.copy + '</p>' +
          '<div class="hill-col__meta"><span>돌 <b>' + STONE_MAP[h.stones[0]].name + '</b></span><span>하늘 <b>' + h.weather + '</b></span><span>모두 <b>' + nf(count) + '</b></span></div>' +
          '<div class="hill-col__meta"><span>배경 <b>' + h.place + '</b></span></div>' +
          '<button class="hill-col__go" data-go="' + h.key + '">이 언덕으로 <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>' +
        '</div>';
      wrap.appendChild(col);
    });
    $$('.hill-col__go', wrap).forEach(b => b.onclick = () => {
      const k = b.dataset.go;
      S.settings.hill = k; save();
      place.hillKey = k; place.stone = HILL_MAP[k].stones[0];
      go('place');
    });
    // paint the small towers after layout
    requestAnimationFrame(() => {
      HILLS.forEach(h => {
        const el = wrap.querySelector('[data-hill-preview="' + h.key + '"]');
        if (!el) return;
        const own = stones.filter(s => s.hill === h.key).slice(-8);
        const fake = own.length ? own : stones.slice(-8);
        paintCairn(el, fake, { limit: 8 });
      });
    });
  }

  /* ================= 03 place ================= */
  function renderPlace() {
    if (!place.hillKey) place.hillKey = S.settings.hill;
    const h = HILL_MAP[place.hillKey] || HILLS[0];
    applyHillWorld(place.hillKey);
    applySky();
    Alt.setBase(towerAltitude());
    const chip = $('#placeHillChip');
    chip.style.setProperty('--ac', h.color);
    chip.querySelector('b').textContent = h.name;
    chip.querySelector('span').textContent = h.weather + ' · ' + h.en;

    // stone grid
    const grid = $('#stoneGrid');
    if (!grid.childElementCount) {
      STONES.forEach(s => {
        const b = document.createElement('button');
        b.className = 'stone-opt';
        b.dataset.stone = s.key;
        b.title = s.note;
        b.innerHTML = '<img src="assets/stones/' + s.key + '.png" alt=""><b>' + s.name + '</b>';
        b.onclick = () => { place.stone = s.key; syncStoneGrid(); renderPreview(true); stoneTap(); };
        grid.appendChild(b);
      });
    }
    syncStoneGrid();
    place.stone = place.stone || h.stones[0];
    applyPlaceDefaults();
    renderPreview();
    renderBalance();
    validatePlace();
  }
  function syncStoneGrid() {
    $$('#stoneGrid .stone-opt').forEach(b => b.classList.toggle('is-on', b.dataset.stone === place.stone));
    $('#floatStone').src = 'assets/stones/' + place.stone + '.png';
    $('#floatStone').alt = STONE_MAP[place.stone].name;
  }
  function renderPreview(onlyImg) {
    const stones = all().slice(-13);
    if (onlyImg) { $('#floatStone').src = 'assets/stones/' + place.stone + '.png'; return; }
    const el = $('#previewCairn');
    paintCairn(el, stones, { limit: 13 });
    // park the floating stone right above the top of the preview tower
    const lastStone = el.querySelector('.stone:last-child');
    const scene = el.parentElement;
    if (lastStone && scene) {
      const tr = lastStone.getBoundingClientRect(), sr = scene.getBoundingClientRect();
      const dz = $('#dropzone');
      if (tr.height && sr.height) {
        dz.style.bottom = Math.max(54, sr.bottom - tr.top + 10) + 'px';
        dz.style.top = 'auto';
      }
    }
  }
  function applyPlaceDefaults() {
    // prototype mode: no daily cap, so the tower can be tried again and again
    $('#btnPlace').dataset.blocked = '';
  }

  /* --- words --- */
  function setMode(m) {
    place.mode = m;
    $$('.mode__btn').forEach(b => b.classList.toggle('is-on', b.dataset.mode === m));
    $('#wordsThree').hidden = m !== 'three';
    $('#wordsLine').hidden = m !== 'line';
    validatePlace();
  }
  $$('.mode__btn').forEach(b => b.onclick = () => setMode(b.dataset.mode));

  ['w1', 'w2', 'w3'].forEach(id => {
    const inp = document.getElementById(id);
    inp.addEventListener('input', () => { place.words = null; validatePlace(); });
  });
  $('#wLine').addEventListener('input', () => {
    $('#lineCount').textContent = $('#wLine').value.length;
    place.words = null; validatePlace();
  });

  function readWords() {
    if (place.mode === 'line') {
      const v = $('#wLine').value.trim();
      return v ? [v] : [];
    }
    return ['w1', 'w2', 'w3'].map(id => document.getElementById(id).value.trim()).filter(Boolean);
  }
  function wordsCheck() {
    const w = readWords();
    if (place.mode === 'line') {
      if (!w.length) return { ok: false, msg: '' };
      const c = checkText(w[0]);
      if (!c.ok) return c;
      return { ok: true, msg: '' };
    }
    if (!w.length) return { ok: false, msg: '' };
    if (w.length < 3) return { ok: false, msg: '세 단어를 모두 채워 주세요.' };
    for (const one of w) {
      if (one.length > 6) return { ok: false, msg: '한 단어는 6자까지 쓸 수 있어요.' };
      const c = checkText(one);
      if (!c.ok) return c;
    }
    if (w.join(' ').length > 24) return { ok: false, msg: '조금 짧게 남겨 주세요.' };
    return { ok: true, msg: '' };
  }
  function validatePlace() {
    const c = wordsCheck();
    const msg = $('#fieldMsg');
    const btn = $('#btnPlace');
    if (c.ok) { msg.textContent = '남길 수 있는 마음입니다'; msg.className = 'field-msg ok'; }
    else { msg.textContent = c.msg || ''; msg.className = 'field-msg'; }
    const blocked = $('#btnPlace').dataset.blocked === '1';
    btn.disabled = !c.ok || blocked;
    return c.ok;
  }

  /* --- balance --- */
  function renderBalance() {
    const pin = $('#balancePin');
    pin.style.left = place.marker + '%';
  }
  $('#balanceBtn').onclick = () => {
    if (place.balanceRun) return;
    let t0 = performance.now();
    const cap = 1400 + Math.random() * 900;
    place.balanceRun = 1;
    $('#balanceBtn').textContent = '멈추기';
    const step = now => {
      const el = now - t0;
      const p = 50 + Math.sin(el / 420) * (46 - Math.min(30, el / 90));
      place.marker = p;
      renderBalance();
      if (!place.balanceRun || el > 9000) return;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    // stop by user
    place.balanceStop = () => {
      place.balanceRun = null;
      place.marker = Math.max(2, Math.min(98, place.marker));
      const off = Math.abs(place.marker - 50);
      const score = Math.max(12, Math.round(100 - off * 2.05));
      place.score = score;
      $('#balanceVal').textContent = score + '%';
      $('#balanceMsg').textContent = score > 86 ? '중심에 가깝습니다' : score > 62 ? '조금 기울었습니다' : '많이 기울었습니다';
      $('#balancePin').style.background = score > 86 ? 'var(--gold-2)' : score > 62 ? '#d8b98a' : '#c98a70';
      $('#balanceBtn').textContent = '다시 잡기';
      renderBalance();
      place.score = score;
    };
    $('#balanceBtn').onclick = () => { place.balanceStop && place.balanceStop(); place.balanceStop = null; $('#balanceBtn').onclick = startBalance; };
    // safety auto stop
    setTimeout(() => { if (place.balanceRun && place.balanceStop) { const f = place.balanceStop; place.balanceStop = null; f(); $('#balanceBtn').onclick = startBalance; } }, 2600);
  };
  function startBalance() {
    place.score = null;
    $('#balanceVal').textContent = '—';
    $('#balanceMsg').textContent = '균형을 잡아 보세요';
    $('#balanceBtn').textContent = '균형 잡기';
    place.marker = 50; renderBalance();
    $('#balanceBtn').onclick();
  }
  // simpler re-entry: reset handler each time the screen renders
  function bindBalance() {
    $('#balanceBtn').textContent = place.score ? '다시 잡기' : '균형 잡기';
    $('#balanceBtn').onclick = () => {
      if (place.balanceRun) {
        place.balanceRun = null;
        const off = Math.abs(place.marker - 50);
        const score = Math.max(12, Math.round(100 - off * 2.05));
        place.score = score;
        $('#balanceVal').textContent = score + '%';
        $('#balanceMsg').textContent = score > 86 ? '중심에 가깝습니다' : score > 62 ? '조금 기울었습니다' : '많이 기울었습니다';
        $('#balancePin').style.background = score > 86 ? 'var(--gold-2)' : score > 62 ? '#d8b98a' : '#c98a70';
        $('#balanceBtn').textContent = '다시 잡기';
        return;
      }
      place.score = null; place.marker = 50;
      $('#balanceVal').textContent = '—';
      $('#balanceMsg').textContent = '균형을 잡는 중…';
      $('#balanceBtn').textContent = '멈추기';
      const t0 = performance.now();
      place.balanceRun = 1;
      const step = now => {
        if (!place.balanceRun) return;
        const el = now - t0;
        place.marker = 50 + Math.sin(el / 400) * 46;
        renderBalance();
        if (el > 7000) { place.balanceRun = null; $('#balanceBtn').click(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
  }

  /* --- public toggle --- */
  $$('#pubToggle .pub__btn').forEach(b => b.onclick = () => {
    place.pub = b.dataset.pub === '1';
    $$('#pubToggle .pub__btn').forEach(x => x.classList.toggle('is-on', x === b));
    $('#pubNote').textContent = place.pub
      ? '세계의 세 단어 스트림과 돌 상세에 그대로 보입니다.'
      : '탑에는 그대로 남고, 다른 사람에게는 ‘비공개된 마음’으로 보입니다.';
  });

  /* --- place --- */
  $('#btnPlace').onclick = () => {
    if (!validatePlace()) return;
    commitStone();
  };
  function commitStone(demoOverride) {
    const words = readWords();
    const now = Date.now();
    const st = {
      id: 'm' + now,
      ts: now,
      hill: place.hillKey || S.settings.hill,
      stone: place.stone,
      words: words,
      lang: 'ko',
      city: '이 기기',
      mine: true,
      pub: place.pub,
      lean: place.score != null ? (place.marker - 50) / 50 : 0,
      marks: { flower: 0, coin: 0, water: 0 },
      demoOverride: !!demoOverride
    };
    S.mine.push(st);
    S.mine.sort((a, b) => a.ts - b.ts);
    S.mine.forEach((m, i) => { m.n = DEMO_COUNT + i + 1; });
    save();
    lastPlaced = st;
    openCeremony(st);
  }

  /* ================= 08 ceremony ================= */
  let cerTimer = null, cerTimers = [];
  function openCeremony(st) {
    const wrap = $('#ceremony');
    wrap.hidden = false;
    wrap.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lock');
    clearTimeout(cerTimer); cerTimers.forEach(clearTimeout); cerTimers = [];

    const before = all().filter(x => x.id !== st.id);
    const el = $('#ceremonyCairn');
    const res = paintCairn(el, before, { limit: 13, reserve: true });
    const slot = res && res.slot;
    const prevTop = res && res.lay.length ? res.lay[res.lay.length - 1] : null;

    const img = $('#fallStone');
    img.src = stoneImg(st);
    img.alt = STONE_MAP[st.stone].name;
    if (slot) {
      img.style.setProperty('--w', slot.w.toFixed(1) + 'px');
      img.style.setProperty('--r', ((rndOf(st.id, 'r') - .5) * 15 + (st.lean || 0) * 8).toFixed(1) + 'deg');
      img.style.bottom = (slot.y + 2).toFixed(1) + 'px';
      img.style.left = '50%';
    }
    img.classList.remove('is-falling');
    void img.offsetWidth;

    const h = hillOf(st);
    $('#cerSide').innerHTML = h.name + '의<br>마음 하나가';
    $('#cerWords').innerHTML = (st.pub === false ? '비공개된 마음' : st.words.join('<br>'));
    $('#cerMeta').textContent = 'No. ' + nf(st.n) + ' · ' + STONE_MAP[st.stone].name + ' · ' + new Date(st.ts).toTimeString().slice(0, 5);
    $('#cerLive').textContent = st.n + '번째 돌이 놓였습니다.';

    const halo = $('.halo');
    halo.style.top = slot ? 'calc(100% - ' + (slot.y + slot.h * .55) + 'px)' : '8%';

    const reduced = REDUCED;
    const fallMs = reduced ? 60 : 1150;
    cerTimers.push(setTimeout(() => {
      img.classList.add('is-falling');
    }, 40));
    cerTimers.push(setTimeout(() => {
      stoneClack();
      Alt.nudge(.05);
      halo.classList.add('is-live');
      // settle the stone into the tower
      const settled = document.createElement('button');
      settled.className = 'stone is-new';
      settled.dataset.id = st.id;
      settled.style.cssText = '--w:' + slot.w.toFixed(1) + 'px;--x:' + ((rndOf(st.id, 'x') - .5) * slot.w * .07 + (st.lean || 0) * slot.w * .16).toFixed(1) + 'px;--r:' + img.style.getPropertyValue('--r') + ';--sy:' + slot.sy.toFixed(3) + ';bottom:' + (slot.y + 2).toFixed(1) + 'px;z-index:40';
      settled.innerHTML = '<img class="stone__side" src="' + stoneImg(st) + '" alt=""><img class="stone__top" src="' + stoneImg(st) + '" alt="">';
      settled.onclick = () => { closeCeremony(); openStone(st.id); };
      el.appendChild(settled);
      img.style.opacity = '0';
      cerTimers.push(setTimeout(() => { img.style.opacity = ''; img.classList.remove('is-falling'); }, 600));
    }, 40 + fallMs));

    const closeAt = reduced ? 2200 : 4200;
    cerTimer = setTimeout(closeCeremony, closeAt);
    wrap.onclick = (e) => {
      if (e.target.closest('#cerMine')) return;
      if (e.target.closest('#cerClose') || e.target.closest('.ceremony__stage')) closeCeremony();
    };
    $('#cerClose').onclick = closeCeremony;
    $('#cerMine').onclick = () => { closeCeremony(); go('me'); };
    window.addEventListener('keydown', onCerKey);
  }
  function onCerKey(e) { if (e.key === 'Escape') closeCeremony(); }
  function closeCeremony() {
    const wrap = $('#ceremony');
    if (wrap.hidden) return;
    clearTimeout(cerTimer); cerTimers.forEach(clearTimeout);
    window.removeEventListener('keydown', onCerKey);
    wrap.hidden = true;
    wrap.setAttribute('aria-hidden', 'true');
    wrap.onclick = null;
    document.body.classList.remove('lock');
    place.words = null;
    $('#w1').value = $('#w2').value = $('#w3').value = $('#wLine').value = '';
    $('#lineCount').textContent = '0';
    place.score = null; place.marker = 50;
    go('plaza');
    setTimeout(() => { lastPlaced = null; }, 2600);
    toast('탑 위에 놓였습니다 · No. ' + nf((lastPlaced && lastPlaced.n) || 0));
  }

  /* ================= 04 sheet ================= */
  function openStone(id) {
    const st = all().find(x => x.id === id);
    if (!st) return;
    stoneTap();
    current = st;
    const h = hillOf(st), sm = STONE_MAP[st.stone];
    const mine = !!st.mine;
    const hiddenWords = !mine && st.pub === false;
    $('#sheetImg').src = stoneImg(st);
    $('#sheetImg').alt = sm.name;
    const m = marksOf(st);
    $('#sheetCrumb').textContent = h.name + ' · ' + sm.en + ' · No. ' + nf(st.n);
    $('#sheetWords').textContent = hiddenWords ? '비공개된 마음' : st.words.join(' · ');
    $('#sheetHillEn').textContent = sm.en + ' · ' + h.en;
    $('#sheetTrans').textContent = h.motto;
    $('#metaHill').textContent = h.name;
    $('#metaStone').textContent = sm.name;
    $('#metaWhen').textContent = fmtDate(st.ts, true);
    $('#metaNo').textContent = 'No. ' + nf(st.n);
    $('#sheetWho').textContent = mine ? '내가 놓은 마음' : '누군가의 마음';
    $('#sheetPlaced').textContent = 'PLACED ' + fmtDate(st.ts, true) + ' · ' + st.city;
    $('#sheetEngrave').textContent = hiddenWords ? '' : st.words.join(' · ');
    $('#cntFlower').textContent = nf(m.flower);
    $('#cntCoin').textContent = nf(m.coin);
    $('#cntWater').textContent = nf(m.water);
    $('#fxLayer').innerHTML = '';
    $('#mineBox').hidden = !mine;
    if (mine) {
      $('#mineBadge').textContent = st.pub === false ? '나만 간직하기' : '전체 공개';
      $('#mineBadge').className = 'badge' + (st.pub === false ? ' badge--private' : '');
    }
    updateOfferState();
    $('#sheetWrap').hidden = false;
    document.body.classList.add('lock');
    $('#sheet').scrollTop = 0;
    setTimeout(() => $('#sheetClose').focus(), 30);
    window.addEventListener('keydown', onSheetKey);
  }
  function onSheetKey(e) { if (e.key === 'Escape') closeSheet(); }
  function closeSheet() {
    $('#sheetWrap').hidden = true;
    document.body.classList.remove('lock');
    current = null;
    window.removeEventListener('keydown', onSheetKey);
  }
  $('#sheetScrim').onclick = closeSheet;
  $('#sheetClose').onclick = closeSheet;

  function givenToday(st, type) {
    const g = S.given[st.id];
    return !!(g && g[type] && g[type].l === dayKey(Date.now()));
  }
  function updateOfferState() {
    if (!current) return;
    $$('.offer').forEach(b => {
      const t = b.dataset.offer;
      b.disabled = givenToday(current, t);
    });
  }
  $$('.offer').forEach(b => b.onclick = () => {
    if (!current) return;
    const t = b.dataset.offer;
    if (givenToday(current, t)) { toast('오늘은 이미 남겼어요. 내일 다시 올 수 있어요.'); return; }
    const g = S.given[current.id] || (S.given[current.id] = {});
    g[t] = g[t] || { n: 0, l: null };
    g[t].n++; g[t].l = dayKey(Date.now());
    save();
    const m = marksOf(current);
    $('#cntFlower').textContent = nf(m.flower);
    $('#cntCoin').textContent = nf(m.coin);
    $('#cntWater').textContent = nf(m.water);
    spawnFx(t);
    offeringChime();
    updateOfferState();
    toast(t === 'flower' ? '들꽃 한 송이를 꽂았습니다' : t === 'coin' ? '동전 하나를 얹었습니다' : '물을 한 번 뿌렸습니다');
  });
  function spawnFx(type) {
    const layer = $('#fxLayer');
    layer.innerHTML = '';
    const box = layer.getBoundingClientRect();
    const n = type === 'water' ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('span');
      d.className = type === 'flower' ? 'petal' : type === 'coin' ? 'coin' : 'drop';
      const x = 18 + Math.random() * 64, y = 18 + Math.random() * 64;
      d.style.left = x + '%'; d.style.top = y + '%';
      d.style.animationDelay = (i * 55) + 'ms';
      if (type === 'flower') d.textContent = ['✿', '❀', '✦'][i % 3];
      layer.appendChild(d);
    }
    setTimeout(() => { if (layer) layer.innerHTML = ''; }, 1800);
  }
  $('#reportBtn').onclick = async () => {
    if (!current) return;
    const ok = await confirmBox('이 돌의 문구를 운영팀에 신고할까요? 신고한 내용은 되돌릴 수 없습니다.', '신고');
    if (!ok) return;
    toast('신고가 접수되었습니다. 검토 후 조치합니다.');
    const g = S.given[current.id] || (S.given[current.id] = {});
    g.reported = 1; save();
  };
  $('#togglePub').onclick = () => {
    if (!current || !current.mine) return;
    current.pub = current.pub === false ? true : false;
    save();
    $('#mineBadge').textContent = current.pub === false ? '나만 간직하기' : '전체 공개';
    $('#mineBadge').className = 'badge' + (current.pub === false ? ' badge--private' : '');
    if ($('#sheetCrumb')) $('#sheetWords').textContent = current.words.join(' · ');
    toast(current.pub === false ? '이제 나만 봅니다' : '이제 모두가 봅니다');
    renderMe();
  };

  /* ================= 05 my space ================= */
  function streakDays() {
    const days = new Set(S.mine.map(s => dayKey(s.ts)));
    if (!days.size) return 0;
    let d = new Date();
    if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(dayKey(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function renderMe() {
    applyHillWorld(S.settings.hill);
    applySky();
    Alt.setBase(.22);
    $('#totalStones').textContent = nf(total());
    $('#meMeta').innerHTML = '지금 함께 쌓는 중 <b>' + nf(total()) + '</b>';
    const mine = S.mine;
    const pub = mine.filter(m => m.pub !== false).length;
    $('#statStreak').textContent = streakDays();
    $('#statStreakSub').textContent = streakDays() ? '오늘까지 이어지는 중' : '오늘 놓으면 시작됩니다';
    $('#statMine').textContent = mine.length;
    $('#statMineSub').textContent = '공개 ' + pub + ' · 비공개 ' + (mine.length - pub);
    let recv = 0;
    mine.forEach(m => { const x = marksOf(m); recv += x.flower + x.coin + x.water; });
    $('#statMarks').textContent = nf(recv);
    $('#statMarksSub').textContent = recv ? '들꽃·동전·물방울' : '아직 다녀간 사람이 없어요';
    $('#recCode').textContent = S.code;

    renderDateBar();
    renderMeRows();
    renderMini();
    renderCollect();
  }
  let calMonth = null;
  function myDays() {
    const set = {};
    S.mine.forEach(m => { const k = dayKey(m.ts); set[k] = (set[k] || 0) + 1; });
    return set;
  }
  function renderDateBar() {
    const days = myDays();
    const base = calMonth ? new Date(calMonth) : new Date();
    const first = new Date(base.getFullYear(), base.getMonth(), 1);
    const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
    const bar = $('#datebar');
    let html = '<div class="datebar__row"><span class="datebar__month">' + first.getFullYear() + '년 ' + (first.getMonth() + 1) + '월</span>' +
      '<span><button class="datebar__all' + (view.day ? '' : ' is-on') + '" data-all>전체 기간</button></span>' +
      '<span class="datebar__nav"><button data-prev aria-label="이전 달">‹</button><button data-next aria-label="다음 달">›</button></span></div>';
    html += '<div class="week">';
    const wd = ['월', '화', '수', '목', '금', '토', '일'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const k = dayKey(d.getTime());
      const inMonth = d.getMonth() === first.getMonth();
      const has = !!days[k];
      html += '<button data-day="' + k + '" class="' + (has ? 'has ' : '') + (view.day === k ? 'is-on ' : '') + (inMonth ? '' : 'is-out') + '" ' + (has ? '' : 'disabled') + '>' +
        '<span>' + wd[i] + '</span><b>' + d.getDate() + '</b><i></i></button>';
    }
    html += '</div>';
    bar.innerHTML = html;
    bar.querySelector('[data-all]').onclick = () => { view.day = null; renderMe(); };
    bar.querySelector('[data-prev]').onclick = () => { calMonth = new Date(first.getFullYear(), first.getMonth() - 1, 1); renderDateBar(); };
    bar.querySelector('[data-next]').onclick = () => { calMonth = new Date(first.getFullYear(), first.getMonth() + 1, 1); renderDateBar(); };
    $$('[data-day]', bar).forEach(b => b.onclick = () => { view.day = b.dataset.day; renderMe(); });
  }
  function renderMeRows() {
    const wrap = $('#meRows');
    let list = S.mine.slice().sort((a, b) => b.ts - a.ts);
    if (view.filter === '1') list = list.filter(m => m.pub !== false);
    if (view.filter === '0') list = list.filter(m => m.pub === false);
    if (view.day) list = list.filter(m => dayKey(m.ts) === view.day);
    $('#listCount').textContent = S.mine.length;
    if (!list.length) {
      wrap.innerHTML = '<div class="empty"><b>' + (S.mine.length ? '이 구간에는 돌이 없습니다' : '아직 놓은 돌이 없습니다') + '</b>' +
        (S.mine.length ? '다른 날짜를 골라 보세요.' : '첫 돌을 놓으면 이곳에 기록이 남습니다.<br>돌 하나는 하루에 한 개까지.') + '</div>';
      return;
    }
    let html = '', lastDay = '';
    list.forEach(m => {
      const k = dayKey(m.ts);
      if (k !== lastDay) {
        html += '<p class="me-day">' + fmtDate(m.ts) + ' · ' + ['일', '월', '화', '수', '목', '금', '토'][new Date(m.ts).getDay()] + '요일</p>';
        lastDay = k;
      }
      const mk = marksOf(m);
      html += '<button class="me-row" data-open="' + m.id + '">' +
        '<span class="me-row__img"><img src="' + stoneImg(m) + '" alt=""></span>' +
        '<span class="me-row__mid"><span class="me-row__words">' + (m.pub === false ? '🔒 ' : '') + m.words.join(' · ') + '</span>' +
        '<span class="me-row__meta">' + hillOf(m).name + ' · ' + STONE_MAP[m.stone].name + ' · No. ' + nf(m.n) + ' · ' + new Date(m.ts).toTimeString().slice(0, 5) + '</span></span>' +
        '<span class="me-row__right"><span class="badge' + (m.pub === false ? ' badge--private' : '') + '">' + (m.pub === false ? '나만' : '공개') + '</span>' +
        '<span class="me-row__marks">✿ ' + (mk.flower) + ' · ◉ ' + (mk.coin) + ' · ◌ ' + (mk.water) + '</span></span></button>';
    });
    wrap.innerHTML = html;
    $$('[data-open]', wrap).forEach(b => b.onclick = () => openStone(b.dataset.open));
  }
  $$('#pubFilter button').forEach(b => b.onclick = () => {
    view.filter = b.dataset.filter;
    $$('#pubFilter button').forEach(x => x.classList.toggle('is-on', x === b));
    renderMeRows();
  });
  function renderMini() {
    const el = $('#miniCairn');
    $('#miniCount').textContent = S.mine.length + (S.mine.length === 1 ? ' STONE' : ' STONES');
    if (!S.mine.length) { el.innerHTML = '<p class="mini__empty">아직 쌓은 돌이 없습니다</p>'; return; }
    paintCairn(el, S.mine, { limit: 9 });
  }
  function renderCollect() {
    const mine = S.mine;
    const counts = {};
    mine.forEach(m => { counts[m.stone] = (counts[m.stone] || 0) + 1; });
    const owned = Object.keys(counts).length;
    $('#collectCount').textContent = owned + '/8';
    $('#collectGrid').innerHTML = STONES.map(s => {
      const n = counts[s.key] || 0;
      return '<div class="collect__cell' + (n ? '' : ' is-empty') + '" title="' + s.name + '">' +
        (n ? '<img src="assets/stones/' + s.key + '.png" alt="' + s.name + '">' : '') +
        (n ? '<em>' + n + '</em>' : '') + '</div>';
    }).join('');
  }
  $('#copyCode').onclick = async () => {
    try {
      await navigator.clipboard.writeText(S.code);
      toast('복구 코드를 복사했습니다');
    } catch (e) {
      toast('복사가 막혀 있습니다. 코드를 길게 눌러 복사해 주세요: ' + S.code, 5200);
    }
  };
  $('#exportBtn').onclick = () => {
    const data = {
      app: 'hushstone', version: 1, exportedAt: new Date().toISOString(),
      code: S.code, createdAt: S.created, stones: S.mine, given: S.given, settings: S.settings
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hushstone-' + dayKey(Date.now()) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('내보냈습니다 · ' + S.mine.length + '개의 돌');
  };
  $('#importBtn').onclick = () => $('#importFile').click();
  $('#importFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const text = await f.text();
      const data = JSON.parse(text);
      if (data.app !== 'hushstone' || !Array.isArray(data.stones)) throw new Error('bad');
      const ok = await confirmBox('이 파일의 돌 ' + data.stones.length + '개로 이 기기의 기록을 바꿀까요? 지금 있는 내 돌 ' + S.mine.length + '개는 덮어씁니다.', '불러오기');
      if (!ok) return;
      S.mine = data.stones.map(x => Object.assign({}, x, { mine: true }));
      S.given = data.given || {};
      S.code = data.code || S.code;
      S.mine.sort((a, b) => a.ts - b.ts);
      S.mine.forEach((m, i) => m.n = DEMO_COUNT + i + 1);
      save(); renderMe(); toast('불러왔습니다 · ' + S.mine.length + '개의 돌');
    } catch (err) {
      toast('이 파일은 Hushstone 기록이 아닙니다');
    } finally {
      e.target.value = '';
    }
  };

  /* ================= 06 history ================= */
  function renderHistory() {
    applyHillWorld(S.settings.hill);
    applySky();
    const stones = all();
    const T = stones.length;
    const floors = Math.max(1, Math.ceil(T / 1000));
    view.floor = Math.min(view.floor || floors, floors);
    $('#histTotal').textContent = nf(T);
    $('#floorNow').textContent = floors;
    $('#unifiedFloor').textContent = floors + 'F';
    $('#totalStones').textContent = nf(T);
    $('#floorTotalWord').textContent = ['한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][Math.min(9, floors - 1)] || floors;

    Alt.setBase(floorAltitude(view.floor, floors));
    renderGrowth(stones);
    renderMilestones(stones, floors);
    renderStrata(stones, floors);
    renderArchive(stones, floors);
  }

  function renderGrowth(stones) {
    const first = stones[0], last = stones[stones.length - 1];
    if (!first) return;
    const start = new Date(first.ts), end = new Date(last.ts);
    const pts = [];
    let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    let count = 0, idx = 0;
    while (cursor <= end && pts.length < 60) {
      const mEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1).getTime();
      while (idx < stones.length && stones[idx].ts < mEnd) { count++; idx++; }
      pts.push({ t: cursor.getTime(), v: count });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
    if (!pts.length || pts[pts.length - 1].v < stones.length) pts.push({ t: end.getTime(), v: stones.length });
    const X0 = 8, X1 = 106, H = 100;
    const maxV = Math.max(1000, stones.length);
    const x = t => X0 + (t - pts[0].t) / Math.max(1, (pts[pts.length - 1].t - pts[0].t)) * (X1 - X0);
    const y = v => H - (v / maxV) * H;
    let d = 'M' + X0 + ',' + H + ' L' + pts.map(p => x(p.t).toFixed(2) + ',' + y(p.v).toFixed(2)).join(' L');
    d += ' L' + X1 + ',' + H + ' Z';
    let lines = '', labels = '';
    const step = maxV > 4000 ? 2000 : 1000;
    for (let v = step; v <= maxV; v += step) {
      lines += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(v).toFixed(2) + '" y2="' + y(v).toFixed(2) + '" stroke="rgba(242,234,217,.10)" stroke-width=".4" stroke-dasharray="1.6 1.6"/>';
      labels += '<span style="bottom:' + ((v / maxV) * 100).toFixed(1) + '%">' + (v / 1000) + 'F</span>';
    }
    const lastP = pts[pts.length - 1];
    $('#growthChart').innerHTML =
      '<svg viewBox="0 0 108 104" preserveAspectRatio="none" role="img" aria-label="누적 돌 성장 그래프">' +
      '<defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a464" stop-opacity=".42"/><stop offset="1" stop-color="#c9a464" stop-opacity="0"/></linearGradient></defs>' +
      lines +
      '<path d="' + d + '" fill="url(#gArea)"/>' +
      '<path d="' + d.replace(/ L106,100 Z$/, '') + '" fill="none" stroke="#e0c48f" stroke-width=".7" stroke-linejoin="round"/>' +
      '<circle cx="' + x(lastP.t).toFixed(2) + '" cy="' + y(lastP.v).toFixed(2) + '" r="1.4" fill="#f4e3bd"/>' +
      '</svg><div class="growth__ylab">' + labels + '</div>';
  }

  function renderMilestones(stones, floors) {
    const ms = [];
    ms.push({ n: 1, st: stones[0], label: '첫 번째 돌' });
    for (let f = 2; f <= floors; f++) {
      const st = stones[(f - 1) * 1000];
      if (st) ms.push({ n: (f - 1) * 1000 + 1, st: st, label: f + '층이 열림' });
    }
    $('#milestones').innerHTML = ms.slice(0, 6).map(m =>
      '<div class="ms"><b>' + nf(m.n) + '</b><span>' + fmtDate(m.st.ts) + '<br><em>' + m.label + '</em> · ' + STONE_MAP[m.st.stone].name + '</span></div>'
    ).join('');
  }

  function renderStrata(stones, floors) {
    const body = $('#strataBody');
    const segs = [];
    const themes = ['바닷가', '안개 숲', '은하수', '눈의 능선', '별의 바다'];
    for (let f = floors; f >= 1; f--) {
      const lo = (f - 1) * 1000 + 1;
      const hi = Math.min(f * 1000, stones.length);
      const count = stones.filter(s => s.n >= lo && s.n <= hi).length;
      segs.push({ f: f, lo: lo, hi: hi, count: count, now: f === floors });
    }
    const heights = segs.map(s => Math.max(0.8, s.count));
    const totalH = heights.reduce((a, b) => a + b, 0);
    let col = '', labs = '';
    segs.forEach((s, i) => {
      const pct = Math.max(22, (heights[i] / totalH) * 100);
      col += '<div class="strata__seg strata__seg--' + ((s.f % 4) + 1) + (s.now ? ' strata__seg--now' : '') + '" style="flex:' + pct + '">' +
        (s.now ? Math.round(s.count / 10) + '%' : '') + '</div>';
      labs += '<div class="strata__lab"><b>' + s.f + '층' + (s.now ? ' · 쌓는 중' : '') + '</b><span>' + nf(s.count) + '개 · No. ' + nf(s.lo) + '–' + nf(s.hi) + '</span><i></i></div>';
    });
    body.innerHTML = '<div class="strata__col">' + col + '</div><div class="strata__labels">' + labs + '</div>';
  }

  function renderArchive(stones, floors) {
    const slider = $('#floorRange');
    const mode = view.arcMode;
    $('#arcMode').querySelectorAll('button').forEach(b => b.classList.toggle('is-on', b.dataset.mode === mode));
    if (mode === 'floor') {
      slider.min = 1; slider.max = floors; slider.value = view.floor;
      const lo = (view.floor - 1) * 1000 + 1, hi = Math.min(view.floor * 1000, stones.length);
      $('#sliderFloor').textContent = view.floor + '층';
      $('#sliderRange').textContent = nf(lo) + ' – ' + nf(hi);
      $('#arcNote').textContent = '지금 화면은 최신 돌만 그립니다. 아래에서 층을 옮겨 지나간 돌을 꺼내 보세요.';
      let ticks = '';
      for (let i = 1; i <= floors; i++) ticks += '<i class="' + (i === view.floor ? 'is-on' : '') + '"></i>';
      $('#sliderTicks').innerHTML = ticks;
      const pool = stones.filter(s => s.n >= lo && s.n <= hi);
      renderArcCards(sample(pool, 12), true);
      return;
    }
    // date mode
    const first = new Date(stones[0].ts);
    const months = [];
    const c = new Date(first.getFullYear(), first.getMonth(), 1);
    const nowM = new Date();
    while (c <= nowM && months.length < 120) { months.push(new Date(c)); c.setMonth(c.getMonth() + 1); }
    view.arcMonth = Math.min(view.arcMonth, months.length - 1);
    const m = months[view.arcMonth] || months[months.length - 1];
    const mStart = m.getTime(), mEnd = new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime();
    slider.min = 0; slider.max = months.length - 1; slider.value = view.arcMonth;
    $('#sliderFloor').textContent = m.getFullYear() + '.' + String(m.getMonth() + 1).padStart(2, '0');
    $('#sliderRange').textContent = nf(stones.filter(s => s.ts >= mStart && s.ts < mEnd).length) + '개';
    $('#arcNote').textContent = '날짜별로 그 달에 놓인 돌을 꺼내 봅니다.';
    let ticks = ''; months.forEach((_, i) => ticks += '<i class="' + (i === view.arcMonth ? 'is-on' : '') + '"></i>');
    $('#sliderTicks').innerHTML = ticks;
    renderArcCards(sample(stones.filter(s => s.ts >= mStart && s.ts < mEnd), 12), false);
  }
  function sample(arr, n) {
    if (arr.length <= n) return arr.slice();
    const out = [];
    for (let i = 0; i < n; i++) out.push(arr[Math.round(i * (arr.length - 1) / (n - 1))]);
    return out;
  }
  function renderArcCards(list, showFloor) {
    const grid = $('#arcGrid');
    if (!list.length) { grid.innerHTML = '<p class="empty" style="grid-column:1/-1">이 구간에는 돌이 없습니다.</p>'; return; }
    grid.innerHTML = list.map(st => {
      const m = marksOf(st);
      const hidden = st.pub === false && !st.mine;
      return '<button class="arc-card' + (hidden ? ' arc-card--lock' : '') + '" data-arc="' + st.id + '" aria-label="No.' + st.n + ' 마음 읽기">' +
        '<span class="arc-card__img"><img src="' + stoneImg(st) + '" alt="" loading="lazy"></span>' +
        '<span class="arc-card__words">' + (hidden ? '비공개된 마음' : st.words.join(' · ')) + '</span>' +
        '<span class="arc-card__meta"><span>' + (showFloor ? (Math.ceil(st.n / 1000)) + '층' : fmtDate(st.ts).slice(5)) + '</span><span>No. ' + nf(st.n) + '</span></span>' +
        '<span class="arc-card__counts"><span>✿ ' + m.flower + '</span><span>◉ ' + m.coin + '</span><span>◌ ' + m.water + '</span></span>' +
        '</button>';
    }).join('');
    $$('[data-arc]', grid).forEach(b => b.onclick = () => openStone(b.dataset.arc));
  }
  $('#floorRange').addEventListener('input', e => {
    if (view.arcMode === 'floor') { view.floor = Number(e.target.value); }
    else { view.arcMonth = Number(e.target.value); }
    renderHistory();
  });
  $$('#arcMode button').forEach(b => b.onclick = () => { view.arcMode = b.dataset.mode; renderHistory(); });

  /* ================= 09 a word for hushstone ================= */
  const SAY_KEY = 'hushstone.say.v1';
  const SAY_TO = 'monpick.contact' + '@' + 'gmail.com';
  const SAY_KINDS = {
    idea:  { kr: '개선 아이디어' },
    bug:   { kr: '불편·오류 제보' },
    stone: { kr: '새 돌·배경 제안' },
    cheer: { kr: '응원의 한 마디' }
  };
  const SAY_MAX = 500;
  let say = { items: [], draft: null, kind: 'idea', last: null, mailBad: false };
  let sayDraftTimer = null;

  const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  function loadSay() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAY_KEY) || 'null');
      if (raw && Array.isArray(raw.items)) say.items = raw.items.filter(x => x && x.text);
      if (raw && raw.draft) say.draft = raw.draft;
    } catch (e) { /* private mode: stay in memory */ }
  }
  function saveSay() {
    try { localStorage.setItem(SAY_KEY, JSON.stringify({ items: say.items.slice(-40), draft: say.draft })); }
    catch (e) { /* private mode: stay in memory */ }
  }
  function saveSayDraft() {
    const text = $('#sayText').value;
    const contact = $('#sayMail').value;
    clearTimeout(sayDraftTimer);
    sayDraftTimer = setTimeout(() => {
      say.draft = (text.trim() || contact.trim()) ? { kind: say.kind, text: text, contact: contact } : null;
      saveSay();
    }, 320);
  }
  function pickSayKind(k) {
    if (!SAY_KINDS[k]) k = 'idea';
    say.kind = k;
    $$('#sayKinds .say__chip').forEach(b => {
      const on = b.dataset.kind === k;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', String(on));
    });
  }
  function sayCheck() {
    const raw = $('#sayText').value;
    const text = raw.trim();
    $('#sayCount').textContent = raw.length;
    let msg = '', ok = true;
    if (!text) { ok = false; }
    else if (text.length < 2) { ok = false; msg = '두 글자 이상 적어 주세요.'; }
    else if (/\d{6}[-\s]?[1-4]\d{6}/.test(text)) { ok = false; msg = '주민등록번호로 보이는 숫자는 남길 수 없어요.'; }
    $('#sayMsg').textContent = msg;
    if (say.mailBad) ok = false;
    $('#saySubmit').disabled = !ok;
    return ok;
  }
  function sayMailCheck() {
    const v = $('#sayMail').value.trim();
    say.mailBad = !!v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    $('#sayMailMsg').textContent = say.mailBad ? '메일 주소를 다시 확인해 주세요.' : '';
    return !say.mailBad;
  }

  function renderSayPast() {
    const box = $('#sayPast'), list = $('#sayList');
    $('#sayPastCount').textContent = say.items.length;
    if (!say.items.length) { box.hidden = true; list.innerHTML = ''; return; }
    box.hidden = false;
    list.innerHTML = say.items.slice().reverse().map(it => {
      const d = new Date(it.ts);
      const when = String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
      const kind = (SAY_KINDS[it.kind] || SAY_KINDS.idea).kr;
      const first = String(it.text).split('\n')[0];
      const short = first.length > 30 ? first.slice(0, 30) + '…' : first;
      return '<li class="say__row"><span class="say__row-k">' + escHtml(kind) + '</span>' +
        '<span class="say__row-t" title="' + escHtml(it.text) + '">' + escHtml(short) + '</span>' +
        '<span class="say__row-d">' + when + '</span></li>';
    }).join('');
  }

  function showSayForm() {
    $('#sayForm').hidden = false;
    $('#sayDone').hidden = true;
    $('#sayBody').scrollTop = 0;
  }
  function showSayDone(item) {
    $('#sayForm').hidden = true;
    $('#sayDone').hidden = false;
    $('#sayDoneMeta').textContent = (SAY_KINDS[item.kind] || SAY_KINDS.idea).kr + ' · ' + fmtDate(item.ts, true);
    $('#sayMailBtn').setAttribute('href', sayMailto(item));
    $('#sayBody').scrollTop = 0;
  }

  function openSay() {
    loadSay();
    renderSayPast();
    showSayForm();
    const d = say.draft || {};
    $('#sayText').value = d.text || '';
    $('#sayMail').value = d.contact || '';
    pickSayKind(d.kind || say.kind || 'idea');
    say.mailBad = false;
    $('#sayMailMsg').textContent = '';
    sayCheck();
    $('#sayWrap').hidden = false;
    document.body.classList.add('lock');
    window.addEventListener('keydown', onSayKey);
    setTimeout(() => $('#sayClose').focus(), 40);
  }
  function closeSay() {
    if ($('#sayWrap').hidden) return;
    clearTimeout(sayDraftTimer);
    const text = $('#sayText').value, contact = $('#sayMail').value;
    say.draft = (text.trim() || contact.trim()) ? { kind: say.kind, text: text, contact: contact } : null;
    saveSay();
    $('#sayWrap').hidden = true;
    document.body.classList.remove('lock');
    window.removeEventListener('keydown', onSayKey);
  }
  function onSayKey(e) { if (e.key === 'Escape') closeSay(); }

  function sayMailto(item) {
    const kind = (SAY_KINDS[item.kind] || SAY_KINDS.idea).kr;
    const body = [
      'Hushstone에 남긴 말',
      '',
      '종류 : ' + kind,
      '남긴 때 : ' + fmtDate(item.ts, true),
      '답장받을 메일 : ' + (item.contact || '적지 않음'),
      '',
      '— — — — —',
      item.text,
      '— — — — —',
      '',
      '보낸 곳 : https://monpick.github.io/hushstone/'
    ].join('\n');
    return 'mailto:' + SAY_TO +
      '?subject=' + encodeURIComponent('[Hushstone] ' + kind) +
      '&body=' + encodeURIComponent(body);
  }

  $('#sayKinds').onclick = e => {
    const b = e.target.closest('.say__chip');
    if (!b) return;
    pickSayKind(b.dataset.kind);
    saveSayDraft();
  };
  $('#sayText').addEventListener('input', () => { sayCheck(); saveSayDraft(); });
  $('#sayMail').addEventListener('input', () => { sayMailCheck(); sayCheck(); saveSayDraft(); });
  $('#sayForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!sayMailCheck()) { $('#sayMail').focus(); return; }
    if (!sayCheck()) { $('#sayText').focus(); return; }
    const item = {
      id: 's' + Date.now(),
      ts: Date.now(),
      kind: say.kind,
      text: $('#sayText').value.trim(),
      contact: $('#sayMail').value.trim()
    };
    say.items.push(item);
    say.last = item;
    say.draft = null;
    clearTimeout(sayDraftTimer);
    saveSay();
    $('#sayText').value = '';
    $('#sayMail').value = '';
    $('#sayCount').textContent = '0';
    $('#sayMsg').textContent = '';
    $('#sayMailMsg').textContent = '';
    renderSayPast();
    showSayDone(item);
    toast('한 마디를 남겼습니다');
    setTimeout(() => $('#sayMailBtn').focus(), 60);
  });
  $('#sayMailBtn').onclick = () => {
    const it = say.last || say.items[say.items.length - 1];
    if (!it) return;
    // the anchor carries the mailto, so the mail app opens on its own
    toast('메일 앱을 열었습니다. 내용을 확인하고 보내 주세요.', 3200);
  };
  $('#sayAgain').onclick = () => { showSayForm(); setTimeout(() => $('#sayText').focus(), 40); };
  $('#sayClose').onclick = closeSay;
  $('#sayCancel').onclick = closeSay;
  $('#sayCloseDone').onclick = closeSay;
  $('#sayScrim').onclick = closeSay;

  /* ================= global events ================= */
  $$('[data-place]').forEach(b => b.onclick = () => { place.hillKey = S.settings.hill; go('place'); });
  $$('[data-say]').forEach(b => b.onclick = openSay);
  $$('.chip[data-sky]').forEach(c => c.onclick = () => {
    S.settings.sky = c.dataset.sky; save(); applySky();
    if (view.screen === 'hills') return;
  });
  $('#soundBtn').onclick = () => {
    if (!soundOn) {
      soundOn = true;
      S.settings.sound = true; save();
      unlockAudio();
      muteAmbient(false);
      startAmbient();
      stoneTap();
      toast('소리를 켰습니다');
    } else {
      stoneTap();
      setTimeout(() => muteAmbient(true), 280);
      soundOn = false;
      S.settings.sound = false; save();
      toast('소리를 껐습니다');
    }
    $('#soundBtn').setAttribute('aria-pressed', String(soundOn));
    $('#soundBtn').setAttribute('aria-label', soundOn ? '소리 끄기' : '소리 켜기');
    document.body.classList.toggle('sound-on', soundOn);
  };
  document.addEventListener('click', e => {
    const st = e.target.closest('.stone[data-id]');
    if (st) { openStone(st.dataset.id); }
  });

  /* ================= boot ================= */
  function boot() {
    load();
    loadSay();
    document.body.classList.toggle('sound-on', soundOn);
    $('#soundBtn').setAttribute('aria-pressed', String(soundOn));
    applySky();
    $('#totalStones').textContent = nf(total());
    const screen = parseHash();
    place.hillKey = S.settings.hill;
    showScreen(screen);
    bindBalance();

    // altitude rail + wheel over the stage
    bindAltRail($('#alti'), t => { Alt.setBonus(t - towerAltitude()); });
    bindAltRail($('#altiHist'), t => {
      const floors = Math.max(1, Math.ceil(total() / 1000));
      const f = Math.max(1, Math.min(floors, Math.round(1 + t * (floors - 1))));
      if (f !== view.floor) { view.floor = f; renderHistory(); }
    });
    const stage = $('#stage');
    if (stage) stage.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      Alt.nudge(-e.deltaY * .00055);
    }, { passive: false });
    setWorld(BGKEY_OF_HILL(S.settings.hill));
    // keep the world current at the hour boundary
    setInterval(() => { if (S.settings.sky === 'auto') applySky(); }, 60000);
    // keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!$('#sheetWrap').hidden) closeSheet(); }
    });
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
