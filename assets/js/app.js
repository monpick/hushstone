/* ============================================================
   HUSHSTONE — app.js
   Vanilla. No framework, no CDN. The cairn lives on the server
   (Supabase, see api.js); this device keeps its recovery code,
   fingerprint and a small cache in localStorage.
   ============================================================ */
(function () {
  'use strict';

  const { STONES, STONE_MAP, HILLS, HILL_MAP, SPECIAL_STONES, isPremiumStone, baseStone, nf, fmtDate, dayKey, utcDayKey, timeAgo, checkText, makeCode, randHex, recoveryHash,
    wordsFromRaw, wordsText, stoneName, stoneTag, stoneNote, hillName, hillTag, hillShort, hillCopy, hillMotto, hillWeather, hillPlace } = HUSH;
  const t = (k, v) => window.I18N.t(k, v);
  const unit = (k, n) => t(n === 1 ? 'unit.' + k : 'unit.' + k + 's');
  const countOf = n => t(n === 1 ? 'hist.countOne' : 'hist.count', { n: nf(n) });
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const KEY = 'hushstone.v1';
  const FP_KEY = 'hushstone.fp.v1';
  const SEEN_KEY = 'hushstone.seen_floor.v1';
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let S = null;
  let view = { screen: 'plaza', filter: 'all', day: null, floor: 1, arcMode: 'floor', arcMonth: 0 };
  let place = { stone: 'jade', mode: 'three', pub: true, balance: null, marker: 50, balanceRun: null, sending: false };
  let current = null;        // stone open in the sheet
  let lastPlaced = null;     // stone just placed (for highlight)
  let audio = null, soundOn = true, audioReady = false;
  let amb = null, ambMode = 'wind';
  let founded = { list: [], i: 0 };
  let pendingFloor = null;   // floor completed by the stone just placed
  let refreshing = false;

  /* ================= state ================= */
  const emptyWorld = () => ({ total: 0, visible: 0, floors: 1, floor_size: 1000, next_floor_at: 1000, last_milestone: null });

  function mapStone(row) {
    if (!row) return null;
    const off = row.offerings || {};
    return {
      id: row.id,
      n: Number(row.stone_no),
      ts: row.created_at ? Date.parse(row.created_at) : (row.ts || Date.now()),
      hill: row.hill,
      stone: row.stone_type || row.stone || 'jade',
      words: wordsFromRaw(row.words),
      private: (row.privacy || 'public') === 'private',
      mine: false,
      marks: {
        flower: Number(off.flower != null ? off.flower : (row.offerings_flower || 0)),
        coin: Number(off.coin != null ? off.coin : (row.offerings_coin || 0)),
        water: Number(off.water != null ? off.water : (row.offerings_water || 0))
      }
    };
  }

  function register(list) {
    list.forEach(st => { if (st && st.id) S.byId[st.id] = st; });
    return list;
  }
  function stoneById(id) {
    return S.byId[id] || null;
  }

  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    let fp = null;
    try { fp = localStorage.getItem(FP_KEY); } catch (e) { fp = null; }
    if (!fp || fp.length < 16) {
      fp = randHex(32);
      try { localStorage.setItem(FP_KEY, fp); } catch (e) { /* private mode */ }
    }
    S = {
      world: Object.assign(emptyWorld(), (raw && raw.world) || {}),
      stones: [],
      mine: (raw && Array.isArray(raw.mine)) ? raw.mine.map(m => Object.assign({}, m, { mine: true, marks: m.marks || { flower: 0, coin: 0, water: 0 } })) : [],
      byId: {},
      myIds: {},
      given: (raw && raw.given) || {},
      settings: Object.assign({
        sky: 'auto', hill: 'star', sound: true,
        reminder: { on: false, hour: 21, minute: 0 },
        adsBanner: true
      }, (raw && raw.settings) || {}),
      code: (raw && raw.code) || makeCode(),
      created: (raw && raw.created) || Date.now(),
      fp: fp,
      milestones: [],
      firstStone: null,
      hillCounts: { star: 0, wish: 0, empty: 0, love: 0 },
      online: true,
      loaded: false
    };
    S.mine.sort((a, b) => a.n - b.n);
    S.mine.forEach(m => { m.mine = true; S.myIds[m.id] = 1; S.byId[m.id] = m; });
    place.stone = HILL_MAP[S.settings.hill].stones[0];
    soundOn = S.settings.sound !== false;
    save();
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        code: S.code, mine: S.mine, given: S.given, settings: S.settings, created: S.created, world: S.world
      }));
    } catch (e) { /* private mode: stay in memory */ }
  }
  /* every stone this device has seen recently (the world only ships the latest page) */
  const all = () => S.stones;
  const total = () => Math.max(S.world && S.world.total || 0, S.stones.length, S.mine.length);
  const floors = () => Math.max(1, S.world.floors || Math.ceil(total() / 1000) || 1);

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  const rndOf = (id, salt) => (hash(id + (salt || '')) % 10000) / 10000;

  const marksOf = (st) => (st && st.marks) || { flower: 0, coin: 0, water: 0 };

  /* ================= server ================= */
  function setNet(ok) {
    S.online = ok;
    const n = $('#netNote');
    if (n) n.hidden = ok;
  }

  async function refresh(opts) {
    if (refreshing) return;
    refreshing = true;
    const o = opts || {};
    const jobs = [];
    let failed = 0;

    jobs.push(HSAPI.rpc('world_stats').then(w => {
      if (w) S.world = Object.assign(emptyWorld(), w);
    }));

    jobs.push(HSAPI.select('public_stones',
      'select=' + HSAPI.PUBLIC_COLS + '&order=stone_no.desc&limit=' + (o.limit || 200)
    ).then(rows => {
      const list = (rows || []).map(mapStone).filter(Boolean).sort((a, b) => a.n - b.n);
      S.stones = register(list);
      hydrateMine();
    }));

    jobs.push(HSAPI.select('floor_milestones', 'select=floor_no,stone_no,reached_at&order=floor_no.desc&limit=200')
      .then(rows => { S.milestones = (rows || []).map(r => ({ floor: Number(r.floor_no), n: Number(r.stone_no), ts: Date.parse(r.reached_at) })); }));

    jobs.push(HSAPI.select('public_stones', 'select=' + HSAPI.PUBLIC_COLS + '&order=stone_no.asc&limit=1')
      .then(rows => { S.firstStone = rows && rows.length ? register([mapStone(rows[0])])[0] : null; }));

    jobs.push(fetchMyStones());

    jobs.push(Promise.all(HILLS.map(h =>
      HSAPI.count('public_stones', 'hill=eq.' + h.key).then(n => { S.hillCounts[h.key] = n; })
    )));

    const results = await Promise.all(jobs.map(p => p.then(() => true).catch(() => { failed++; return false; })));
    void results;
    S.loaded = true;
    setNet(failed === 0);
    S.stones.forEach(st => { if (S.myIds[st.id]) st.mine = true; });
    refreshing = false;
    if (view.screen === 'plaza' || view.screen === 'hills' || view.screen === 'me' || view.screen === 'history') {
      if (view.screen === 'plaza') renderPlaza();
      if (view.screen === 'hills') renderHills();
      if (view.screen === 'me') renderMe();
      if (view.screen === 'history') renderHistory();
    }
  }

  async function fetchMyStones() {
    const h = await recoveryHash(S.code);
    const res = await HSAPI.rpc('get_my_stones', { p_recovery_hash: h });
    if (!res || res.ok !== true) return;
    const list = (res.stones || []).map(mapStone).filter(Boolean).map(st => Object.assign(st, { mine: true }));
    list.sort((a, b) => a.n - b.n);
    S.mine = list;
    S.myIds = {};
    list.forEach(m => { S.myIds[m.id] = 1; S.byId[m.id] = m; });
    hydrateMine();
    save();
  }

  /* a private stone reaches us with words=null from the public view;
     for our own stones, put the words back from the local copy */
  function hydrateMine() {
    S.stones.forEach(st => {
      if (!S.myIds[st.id]) return;
      const own = S.mine.find(m => m.id === st.id);
      if (own) { st.mine = true; if (!st.words) st.words = own.words; st.private = own.private; }
    });
  }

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
          <div><button class="btn-ghost" data-no>${t('confirm.cancel')}</button><button class="btn-primary" data-yes>${okLabel || t('confirm.ok')}</button></div>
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
      if (pa) pa.innerHTML = t('place.alt', { n: Math.round(v * 100) });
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
      btn.setAttribute('aria-label', hillName(st.hill) + ' ' + stoneName(st.stone) + ' · ' +
        (st.words && st.words.length ? wordsText(st.words) : t('sheet.hidden')));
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
    if (window.HushAds) window.HushAds.setScreen(name);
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
    const cairnEmpty = $('#cairnEmpty');
    if (cairnEmpty) cairnEmpty.hidden = stones.length > 0 || total() > 0;

    // live note + today count
    const today = dayKey(Date.now());
    const todayStones = stones.filter(s => dayKey(s.ts) === today);
    $('#noteLeft').innerHTML = latest
      ? '<i>●</i>' + t('note.latest', { n: latest.n.toLocaleString('en-US'), ago: timeAgo(latest.ts) })
      : '';
    $('#noteRight').innerHTML = todayStones.length
      ? '<i>●</i>' + t('count.today', { n: nf(todayStones.length) })
      : '';
    $('#liveNote').textContent = todayStones.length
      ? t('count.today', { n: nf(todayStones.length) })
      : (total() ? t('count.quiet') : t('count.first'));
    $('#stageUnder').textContent = stones.length ? t('hero.stageHint') : t('hero.stageFirst');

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
      const totalHill = S.hillCounts[h.key] || 0;
      const pct = todays > 0 ? Math.min(100, Math.round(todays / 40 * 100)) : 0;
      const b = document.createElement('button');
      b.className = 'hill-card';
      b.style.setProperty('--ac', h.color);
      b.dataset.hill = h.key;
      b.innerHTML =
        '<span class="hill-card__bg" style="background-image:url(' + hillBgOf(h) + ');background-position:' + (BG_POS[h.bg] || '50% 50%') + ';filter:' + (HILL_GRADE[h.key] || '') + '"></span>' +
        '<span class="hill-card__body">' +
          '<span class="hill-card__top"><svg class="hill-card__ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/></svg><span class="hill-card__en">' + hillTag(h.key) + '</span></span>' +
          '<span class="hill-card__name">' + hillName(h.key) + '</span>' +
          '<span class="hill-card__copy">' + hillCopy(h.key) + '</span>' +
          '<span class="hill-card__foot"><span class="hill-card__bar"><i style="width:' + pct + '%"></i></span><span class="hill-card__today">' + t('hill.today', { n: nf(todays) }) + '<i class="hill-total">' + t('hill.total', { n: nf(totalHill) }) + '</i></span></span>' +
        '</span>';
      b.onclick = () => { S.settings.hill = h.key; save(); place.stone = h.stones[0]; place.hillKey = h.key; go('place'); };
      wrap.appendChild(b);
    });
  }

  function renderFound() {
    const stones = all();
    const today = dayKey(Date.now());
    let pool = stones.filter(s => dayKey(s.ts) === today);
    if (pool.length < 2) pool = stones.slice(-30);
    founded.list = pool;
    founded.i = Math.min(founded.i, Math.max(0, pool.length - 1));
    const st = pool[founded.i];
    if (!st) {
      $('#foundWords').textContent = t('empty.found');
      $('#foundMeta').textContent = '';
      $('#foundMark').disabled = true;
      $('#foundNext').disabled = true;
      $('#found').classList.add('is-empty');
      return;
    }
    $('#found').classList.remove('is-empty');
    const masked = st.private && !st.mine;
    $('#foundWords').textContent = masked ? t('sheet.hidden') : wordsText(st.words);
    $('#foundMeta').textContent = hillName(st.hill) + ' · ' + stoneName(st.stone) + ' · No. ' + nf(st.n);
    $('#foundMark').disabled = masked;
    $('#foundNext').disabled = pool.length < 2;
  }
  $('#foundNext') && ($('#foundNext').onclick = () => {
    founded.i = (founded.i + 1) % Math.max(1, founded.list.length);
    renderFound();
  });
  $('#foundMark') && ($('#foundMark').onclick = () => {
    const st = founded.list[founded.i];
    if (st) openStone(st.id);
  });
  $('#found') && ($('#found').onclick = (e) => {
    if (e.target.closest('#foundNext') || e.target.closest('#foundMark')) return;
    if (e.target.closest('.found__words')) {
      const st = founded.list[founded.i];
      if (st) openStone(st.id);
    }
  });

  function renderStream() {
    const track = $('#streamTrack');
    const stones = all().slice(-26).reverse();
    const streamBox = track.closest('.stream');
    if (!stones.length) {
      track.classList.add('stream__track--calm');
      if (streamBox) streamBox.classList.add('is-calm');
      track.innerHTML = '<span class="stream__item"><b>' + t('empty.stream') + '</b></span>';
      return;
    }
    track.classList.remove('stream__track--calm');
    if (streamBox) streamBox.classList.remove('is-calm');
    const item = st => '<span class="stream__item"><b>' + (st.private && !st.mine ? t('sheet.hidden') : wordsText(st.words)) + '</b><span>' + t('city.world') + ' · ' + timeAgo(st.ts) + '</span></span>';
    const html = stones.map(item).join('');
    track.innerHTML = html + html;
  }

  /* ================= 02 hills ================= */
  function renderHills() {
    const wrap = $('#hillGrid');
    Alt.setBase(.4);
    const stones = all();
    wrap.innerHTML = '';
    HILLS.forEach(h => {
      const col = document.createElement('article');
      col.className = 'hill-col';
      col.style.setProperty('--ac', h.color);
      const count = S.hillCounts[h.key] || 0;
      col.innerHTML =
        '<div class="hill-col__scene">' +
          '<div class="bg" style="background-image:url(' + hillBgOf(h) + ');background-position:' + (BG_POS[h.bg] || '50% 50%') + ';filter:' + (HILL_GRADE[h.key] || '') + ' ' + (h.key === 'empty' ? 'brightness(.9)' : '') + '"></div>' +
          '<div class="cairn" data-hill-preview="' + h.key + '"></div>' +
          '<span class="hill-col__empty" data-hill-empty="' + h.key + '" hidden>' + t('empty.hill') + '</span>' +
        '</div>' +
        '<div class="hill-col__info">' +
          '<div class="hill-col__name"><h2>' + hillName(h.key) + '</h2><span>' + hillTag(h.key) + '</span></div>' +
          '<p class="hill-col__copy">' + hillCopy(h.key) + '</p>' +
          '<div class="hill-col__meta"><span>' + t('hill.meta.stone') + ' <b>' + stoneName(h.stones[0]) + '</b></span><span>' + t('hill.meta.sky') + ' <b>' + hillWeather(h.key) + '</b></span><span>' + t('hill.meta.all') + ' <b>' + nf(count) + '</b></span></div>' +
          '<div class="hill-col__meta"><span>' + t('hill.meta.bg') + ' <b>' + hillPlace(h.key) + '</b></span></div>' +
          '<button class="hill-col__go" data-go="' + h.key + '">' + t('hill.go') + ' <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>' +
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
        const hint = wrap.querySelector('[data-hill-empty="' + h.key + '"]');
        if (hint) hint.hidden = own.length > 0 || (S.hillCounts[h.key] || 0) > 0;
        paintCairn(el, own, { limit: 8 });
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
    chip.querySelector('b').textContent = hillName(h.key);
    chip.querySelector('span').textContent = hillWeather(h.key) + ' · ' + hillTag(h.key);

    // stone grid
    const grid = $('#stoneGrid');
    if (!grid.childElementCount) {
      STONES.forEach(s => {
        const b = document.createElement('button');
        b.className = 'stone-opt' + (s.premium ? ' stone-opt--pro' : '');
        b.dataset.stone = s.key;
        b.title = stoneNote(s.key);
        b.innerHTML = '<img src="assets/stones/' + s.key + '.png" alt=""><b>' + stoneName(s.key) + '</b>' +
          (s.premium ? '<span class="stone-opt__pro">PRO</span>' : '');
        b.onclick = () => {
          if (s.premium && !premiumStoneAllowed(s.key)) {
            toast(t('place.lockedToast'));
            if (window.HushShop) window.HushShop.open();
            return;
          }
          place.stone = s.key; syncStoneGrid(); renderPreview(true); stoneTap();
        };
        grid.appendChild(b);
      });
    }
    syncStoneGrid();
    place.stone = place.stone || h.stones[0];
    renderPreview();
    renderBalance();
    applyPlaceDefaults();
    validatePlace();
  }
  function premiumStoneAllowed(key) {
    if (!isPremiumStone(key)) return true;
    return !!(window.HushBilling && window.HushBilling.premiumStoneOpen());
  }
  function syncStoneGrid() {
    const open = window.HushBilling ? window.HushBilling.snapshot : { stones: false, stoneTrial: false };
    $$('#stoneGrid .stone-opt').forEach(b => {
      b.classList.toggle('is-on', b.dataset.stone === place.stone);
      if (isPremiumStone(b.dataset.stone)) b.classList.toggle('is-locked', !open.stones && !open.stoneTrial);
    });
    $('#floatStone').src = 'assets/stones/' + place.stone + '.png';
    $('#floatStone').alt = stoneName(place.stone);
    const note = $('#stoneProNote');
    if (note) {
      if (open.stones) { note.textContent = t('shop.stonePackOwned'); note.hidden = false; }
      else if (open.stoneTrial) { note.textContent = t('place.trialLeft'); note.hidden = false; }
      else { note.textContent = t('place.stoneLocked'); note.hidden = false; }
    }
  }
  function renderPreview(onlyImg) {
    const stones = all().slice(-13);
    if (onlyImg) { $('#floatStone').src = 'assets/stones/' + place.stone + '.png'; return; }
    const el = $('#previewCairn');
    paintCairn(el, stones, { limit: 13 });
    // park the floating stone right above the top of the preview tower
    const lastStone = el.querySelector('.stone:last-child');
    const scene = el.parentElement;
    const dz = $('#dropzone');
    if (lastStone && scene) {
      const tr = lastStone.getBoundingClientRect(), sr = scene.getBoundingClientRect();
      if (tr.height && sr.height) {
        dz.style.bottom = Math.max(54, sr.bottom - tr.top + 10) + 'px';
        dz.style.top = 'auto';
      }
    } else if (dz) {
      // an empty hill: the first stone would rest at the foot of the cairn
      dz.style.bottom = '13%';
      dz.style.top = 'auto';
    }
  }
  function applyPlaceDefaults() {
    const btn = $('#btnPlace');
    const blocked = btn.dataset.blocked === '1';
    btn.classList.toggle('is-sending', !!place.sending);
    const label = btn.querySelector('span');
    if (label) label.textContent = place.sending ? t('place.sending') : t('place.submit');
    if (!place.sending && !blocked) btn.removeAttribute('aria-busy');
    if (place.sending) btn.setAttribute('aria-busy', 'true');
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
    if (w.length < 3) return { ok: false, msg: t('place.needThree') };
    for (const one of w) {
      if (one.length > 6) return { ok: false, msg: t('place.wordMax') };
      const c = checkText(one);
      if (!c.ok) return c;
    }
    if (w.join(' ').length > 24) return { ok: false, msg: t('place.tooLong') };
    return { ok: true, msg: '' };
  }
  function validatePlace() {
    const c = wordsCheck();
    const msg = $('#fieldMsg');
    const btn = $('#btnPlace');
    if (c.ok) { msg.textContent = t('place.msgOk'); msg.className = 'field-msg ok'; }
    else { msg.textContent = c.msg || ''; msg.className = 'field-msg'; }
    const blocked = $('#btnPlace').dataset.blocked === '1' || place.sending;
    btn.disabled = !c.ok || blocked;
    return c.ok;
  }

  /* --- balance --- */
  function renderBalance() {
    const pin = $('#balancePin');
    pin.style.left = place.marker + '%';
  }
  /* --- balance (the handler is rebound by bindBalance on boot) --- */
  function bindBalance() {
    $('#balanceBtn').textContent = place.score ? t('place.balanceAgain') : t('place.balanceGo');
    $('#balanceBtn').onclick = () => {
      if (place.balanceRun) {
        place.balanceRun = null;
        const off = Math.abs(place.marker - 50);
        const score = Math.max(12, Math.round(100 - off * 2.05));
        place.score = score;
        $('#balanceVal').textContent = score + '%';
        $('#balanceMsg').textContent = score > 86 ? t('place.balanceCenter') : score > 62 ? t('place.balanceLittle') : t('place.balanceLot');
        $('#balancePin').style.background = score > 86 ? 'var(--gold-2)' : score > 62 ? '#d8b98a' : '#c98a70';
        $('#balanceBtn').textContent = t('place.balanceAgain');
        return;
      }
      place.score = null; place.marker = 50;
      $('#balanceVal').textContent = '—';
      $('#balanceMsg').textContent = t('place.balanceOn');
      $('#balanceBtn').textContent = t('place.balanceStop');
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
    $('#pubNote').textContent = place.pub ? t('place.pubNoteAll') : t('place.pubNotePrivate');
  });

  /* --- place --- */
  $('#btnPlace').onclick = () => {
    if (!validatePlace()) return;
    commitStone();
  };
  async function commitStone() {
    if (place.sending) return;
    const words = readWords();
    if (!words.length) return;
    const wantsSpecial = isPremiumStone(place.stone);
    const raw = place.mode === 'line' ? words[0] : words.join(' · ');
    place.sending = true;
    applyPlaceDefaults();
    $('#limitNote').hidden = true;
    validatePlace();
    try {
      const hash = await recoveryHash(S.code);
      let res = await HSAPI.rpc('place_stone', {
        p_hill: place.hillKey || S.settings.hill,
        p_stone_type: place.stone,
        p_words: raw,
        p_privacy: place.pub ? 'public' : 'private',
        p_author_fp: S.fp,
        p_recovery_hash: hash
      });
      /* a live server built before the collection existed still only
         knows the eight base stones: place the base one instead of
         failing the whole heart */
      let fellBack = false;
      if (res && res.ok !== true && res.code === 'bad_stone_type' && wantsSpecial) {
        fellBack = true;
        res = await HSAPI.rpc('place_stone', {
          p_hill: place.hillKey || S.settings.hill,
          p_stone_type: baseStone(place.stone),
          p_words: raw,
          p_privacy: place.pub ? 'public' : 'private',
          p_author_fp: S.fp,
          p_recovery_hash: hash
        });
      }
      if (!res || res.ok !== true) { handlePlaceError(res); return; }
      const st = mapStone(res.stone);
      st.mine = true;
      st.words = wordsFromRaw(res.stone.words) || words;
      S.mine.push(st);
      S.mine.sort((a, b) => a.n - b.n);
      S.myIds[st.id] = 1;
      S.byId[st.id] = st;
      S.stones.push(st);
      S.world.total = Number(res.world.total);
      S.world.floors = Number(res.world.floors);
      S.world.next_floor_at = (Math.floor(S.world.total / 1000) + 1) * 1000;
      S.hillCounts[st.hill] = (S.hillCounts[st.hill] || 0) + 1;
      if (!S.firstStone) S.firstStone = st;
      save();
      if (wantsSpecial && !(window.HushBilling && window.HushBilling.entitled('stones'))) {
        if (window.HushBilling) window.HushBilling.consumeStoneTrial();
      }
      if (fellBack) toast(t('place.fallback'), 4200);
      if (window.HushNative) window.HushNative.haptic('light');
      lastPlaced = st;
      pendingFloor = Number(res.world.stones_to_next_floor) === 0 ? Math.round(S.world.total / 1000) : null;
      openCeremony(st);
    } catch (e) {
      toast(t('net.fail'));
    } finally {
      place.sending = false;
      applyPlaceDefaults();
      validatePlace();
    }
  }

  function handlePlaceError(res) {
    const code = res && res.code;
    if (code === 'already_today') {
      const when = res.next_utc_midnight ? new Date(res.next_utc_midnight) : null;
      const note = $('#limitNote');
      note.innerHTML = t('limit.already', { t: when ? fmtDate(when.getTime(), true) : '' });
      note.hidden = false;
      $('#btnPlace').dataset.blocked = '1';
      validatePlace();
      return;
    }
    const map = { words_email: 'chk.email', words_rrn: 'chk.rrn', words_phone: 'chk.phone', words_url: 'chk.url', empty_words: 'chk.empty', words_too_long: 'place.tooLong' };
    if (map[code]) {
      const el = $('#fieldMsg');
      el.textContent = t(map[code]);
      el.className = 'field-msg';
      return;
    }
    toast(t('place.fail'));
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
    img.alt = stoneName(st.stone);
    if (slot) {
      img.style.setProperty('--w', slot.w.toFixed(1) + 'px');
      img.style.setProperty('--r', ((rndOf(st.id, 'r') - .5) * 15 + (st.lean || 0) * 8).toFixed(1) + 'deg');
      img.style.bottom = (slot.y + 2).toFixed(1) + 'px';
      img.style.left = '50%';
    }
    img.classList.remove('is-falling');
    void img.offsetWidth;

    const h = hillOf(st);
    $('#cerSide').innerHTML = t('cer.side', { h: hillName(st.hill) });
    $('#cerWords').innerHTML = (st.words && st.words.length ? st.words.join('<br>') : t('sheet.hidden'));
    $('#cerMeta').textContent = 'No. ' + nf(st.n) + ' · ' + stoneName(st.stone) + ' · ' + new Date(st.ts).toTimeString().slice(0, 5);
    $('#cerLive').textContent = t('cer.aria', { n: st.n });

    const halo = $('.halo');
    halo.style.top = slot ? 'calc(100% - ' + (slot.y + slot.h * .55) + 'px)' : '8%';

    const reduced = REDUCED;
    const fallMs = reduced ? 60 : 1150;
    cerTimers.push(setTimeout(() => {
      img.classList.add('is-falling');
    }, 40));
    cerTimers.push(setTimeout(() => {
      stoneClack();
      if (window.HushNative) window.HushNative.haptic('light');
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
    toast(t('cer.toast', { n: nf((lastPlaced && lastPlaced.n) || 0) }));
    const pf = pendingFloor;
    pendingFloor = null;
    if (pf) setTimeout(() => celebrateFloor(pf), 600);
    refresh();
  }

  /* ================= floors =================
     A floor closes on every 1,000th stone. The tower tells the people
     who were away how much it grew while they were gone. */
  function seenFloor() {
    try { return Number(localStorage.getItem(SEEN_KEY) || 0) || 0; } catch (e) { return 0; }
  }
  function setSeenFloor(n) {
    try { localStorage.setItem(SEEN_KEY, String(n)); } catch (e) { /* private mode */ }
  }
  function floorTier(f) {
    if (f === 1) return 'first';
    if (f >= 100) return 'hundred';
    if (f >= 25) return 'high';
    if (f >= 10) return 'ten';
    return 'small';
  }
  function floorCopy(f) {
    const tier = floorTier(f);
    return { title: t('floor.' + tier + '.title', { n: nf(f) }), sub: t('floor.' + tier + '.sub', { n: nf(f) }) };
  }
  function celebrateFloor(f) {
    const wrap = $('#floorToast');
    if (!wrap) return;
    const c = floorCopy(f);
    $('#floorToastTitle').textContent = c.title;
    $('#floorToastSub').textContent = c.sub;
    wrap.hidden = false;
    wrap.classList.remove('is-out');
    void wrap.offsetWidth;
    wrap.classList.add('is-live');
    setTimeout(() => { wrap.classList.add('is-out'); }, 5200);
    setTimeout(() => { wrap.hidden = true; wrap.classList.remove('is-live', 'is-out'); }, 6200);
  }
  function checkMilestones() {
    const done = S.milestones.length ? Math.max.apply(null, S.milestones.map(m => m.floor)) : 0;
    const seen = seenFloor();
    if (done > seen) {
      // a first-time reader has nothing to "come back" to; just remember where the tower is
      if (seen > 0) showFloorCard(S.milestones.filter(m => m.floor > seen).sort((a, b) => a.floor - b.floor));
      setSeenFloor(done);
    }
  }
  function showFloorCard(list) {
    const wrap = $('#floorCard');
    if (!wrap || !list.length) return;
    $('#floorCardTitle').textContent = t('floor.card.title');
    $('#floorCardSub').textContent = t('floor.card.sub', { list: list.map(m => t('hist.floor', { n: m.floor })).join(' · ') });
    const last = list[list.length - 1];
    const c = floorCopy(last.floor);
    $('#floorCardLine').textContent = c.sub;
    wrap.hidden = false;
  }

  /* ================= 04 sheet ================= */
  function openStone(id) {
    const st = stoneById(id);
    if (!st) return;
    stoneTap();
    current = st;
    const mine = !!st.mine || !!S.myIds[st.id];
    st.mine = mine;
    const hiddenWords = st.private && !mine;
    $('#sheetImg').src = stoneImg(st);
    $('#sheetImg').alt = stoneName(st.stone);
    const m = marksOf(st);
    $('#sheetCrumb').textContent = hillName(st.hill) + ' · ' + stoneTag(st.stone) + ' · No. ' + nf(st.n);
    $('#sheetWords').textContent = hiddenWords ? t('sheet.hidden') : wordsText(st.words);
    $('#sheetHillEn').textContent = stoneTag(st.stone) + ' · ' + hillTag(st.hill);
    $('#sheetTrans').textContent = hillMotto(st.hill);
    $('#metaHill').textContent = hillName(st.hill);
    $('#metaStone').textContent = stoneName(st.stone);
    $('#metaWhen').textContent = fmtDate(st.ts, true);
    $('#metaNo').textContent = 'No. ' + nf(st.n);
    $('#sheetWho').textContent = mine ? t('sheet.mine') : t('sheet.someone');
    $('#sheetPlaced').textContent = t('sheet.placed', { t: fmtDate(st.ts, true) + ' · ' + (mine ? t('city.device') : t('city.world')) });
    $('#sheetEngrave').textContent = hiddenWords ? '' : wordsText(st.words);
    $('#cntFlower').textContent = nf(m.flower);
    $('#cntCoin').textContent = nf(m.coin);
    $('#cntWater').textContent = nf(m.water);
    $('#fxLayer').innerHTML = '';
    $('#mineBox').hidden = !mine;
    if (mine) {
      $('#mineBadge').textContent = st.private ? t('badge.private') : t('badge.public');
      $('#mineBadge').className = 'badge' + (st.private ? ' badge--private' : '');
    }
    $('#reportBtn').disabled = !!mine;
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
    return !!(g && g[type] === utcDayKey(Date.now()));
  }
  function updateOfferState() {
    if (!current) return;
    $$('.offer').forEach(b => {
      b.disabled = givenToday(current, b.dataset.offer);
    });
  }
  $$('.offer').forEach(b => b.onclick = async () => {
    if (!current) return;
    const kind = b.dataset.offer;
    if (givenToday(current, kind)) { toast(t('sheet.already')); return; }
    b.disabled = true;
    try {
      const res = await HSAPI.rpc('leave_offering', {
        p_stone_no: current.n, p_actor_fp: S.fp, p_kind: kind
      });
      if (res && res.ok && res.counts) {
        current.marks = { flower: Number(res.counts.flower), coin: Number(res.counts.coin), water: Number(res.counts.water) };
        S.given[current.id] = S.given[current.id] || {};
        S.given[current.id][kind] = utcDayKey(Date.now());
        save();
        const m = marksOf(current);
        $('#cntFlower').textContent = nf(m.flower);
        $('#cntCoin').textContent = nf(m.coin);
        $('#cntWater').textContent = nf(m.water);
        spawnFx(kind);
        offeringChime();
        toast(kind === 'flower' ? t('sheet.flowerDone') : kind === 'coin' ? t('sheet.coinDone') : t('sheet.waterDone'));
      } else if (res && res.code === 'already_today') {
        S.given[current.id] = S.given[current.id] || {};
        S.given[current.id][kind] = utcDayKey(Date.now());
        if (res.counts) {
          current.marks = { flower: Number(res.counts.flower), coin: Number(res.counts.coin), water: Number(res.counts.water) };
        }
        save();
        toast(t('sheet.already'));
      } else {
        toast(t('offer.fail'));
      }
    } catch (e) {
      toast(t('net.fail'));
    } finally {
      updateOfferState();
    }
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
    if (!current || current.mine) return;
    const ok = await confirmBox(t('sheet.reportConfirm'), t('sheet.report'));
    if (!ok) return;
    try {
      const res = await HSAPI.rpc('file_report', { p_stone_no: current.n, p_reason: 'other', p_reporter_fp: S.fp });
      if (res && res.ok) {
        toast(t('sheet.reportDone'));
        S.given[current.id] = S.given[current.id] || {};
        S.given[current.id].reported = 1;
        save();
      } else {
        toast(t('net.fail'));
      }
    } catch (e) {
      toast(t('net.fail'));
    }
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
    $('#meMeta').innerHTML = t('me.meta', { n: nf(total()) });
    const mine = S.mine;
    const pub = mine.filter(m => !m.private).length;
    $('#statStreak').textContent = streakDays();
    $('#statStreakSub').textContent = streakDays() ? t('me.streakN') : t('me.streak0');
    $('#statMine').textContent = mine.length;
    $('#statMineSub').textContent = t('me.stonesSub', { a: pub, b: mine.length - pub });
    let recv = 0;
    mine.forEach(m => { const x = marksOf(m); recv += x.flower + x.coin + x.water; });
    $('#statMarks').textContent = nf(recv);
    $('#statMarksSub').textContent = recv ? t('me.marksN') : t('me.marks0');
    $('#statStreakUnit').textContent = unit('day', streakDays());
    $('#statMineUnit').textContent = unit('stone', mine.length);
    $('#statMarksUnit').textContent = unit('mark', recv);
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
    let html = '<div class="datebar__row"><span class="datebar__month">' + t('me.month', { y: first.getFullYear(), m: (first.getMonth() + 1), mon: window.I18N.monthName(first.getMonth()) }) + '</span>' +
      '<span><button class="datebar__all' + (view.day ? '' : ' is-on') + '" data-all>' + t('me.allPeriod') + '</button></span>' +
      '<span class="datebar__nav"><button data-prev aria-label="' + t('me.prev') + '">‹</button><button data-next aria-label="' + t('me.next') + '">›</button></span></div>';
    html += '<div class="week">';
    const wd = window.I18N.weekNames(false);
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
    if (view.filter === '1') list = list.filter(m => !m.private);
    if (view.filter === '0') list = list.filter(m => m.private);
    if (view.day) list = list.filter(m => dayKey(m.ts) === view.day);
    $('#listCount').textContent = S.mine.length;
    if (!list.length) {
      wrap.innerHTML = '<div class="empty"><b>' + (S.mine.length ? t('me.emptyRange') : t('me.emptyNone')) + '</b>' +
        (S.mine.length ? t('me.emptyRangeSub') : t('me.emptyNoneSub')) + '</div>';
      return;
    }
    let html = '', lastDay = '';
    list.forEach(m => {
      const k = dayKey(m.ts);
      if (k !== lastDay) {
        html += '<p class="me-day">' + fmtDate(m.ts) + ' · ' + t('date.weekday', { w: window.I18N.weekday(new Date(m.ts)) }) + '</p>';
        lastDay = k;
      }
      const mk = marksOf(m);
      html += '<button class="me-row" data-open="' + m.id + '">' +
        '<span class="me-row__img"><img src="' + stoneImg(m) + '" alt=""></span>' +
        '<span class="me-row__mid"><span class="me-row__words">' + (m.private ? '🔒 ' : '') + wordsText(m.words) + '</span>' +
        '<span class="me-row__meta">' + hillName(m.hill) + ' · ' + stoneName(m.stone) + ' · No. ' + nf(m.n) + ' · ' + new Date(m.ts).toTimeString().slice(0, 5) + '</span></span>' +
        '<span class="me-row__right"><span class="badge' + (m.private ? ' badge--private' : '') + '">' + (m.private ? t('badge.mineShort') : t('badge.pubShort')) + '</span>' +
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
    $('#miniCount').textContent = S.mine.length === 1 ? t('me.unitStone', { n: S.mine.length }) : t('me.unitStones', { n: S.mine.length });
    if (!S.mine.length) { el.innerHTML = '<p class="mini__empty">' + t('me.miniEmpty') + '</p>'; return; }
    paintCairn(el, S.mine, { limit: 9 });
  }
  function renderCollect() {
    const mine = S.mine;
    const counts = {};
    mine.forEach(m => { counts[m.stone] = (counts[m.stone] || 0) + 1; });
    const owned = Object.keys(counts).length;
    $('#collectCount').textContent = owned + '/' + STONES.length;
    $('#collectGrid').innerHTML = STONES.map(s => {
      const n = counts[s.key] || 0;
      return '<div class="collect__cell' + (n ? '' : ' is-empty') + '" title="' + stoneName(s.key) + '">' +
        (n ? '<img src="assets/stones/' + s.key + '.png" alt="' + stoneName(s.key) + '">' : '') +
        (n ? '<em>' + n + '</em>' : '') + '</div>';
    }).join('');
  }
  $('#copyCode').onclick = async () => {
    try {
      await navigator.clipboard.writeText(S.code);
      toast(t('me.copyOk'));
    } catch (e) {
      toast(t('me.copyFail', { code: S.code }), 5200);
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
    toast(t('me.exported', { n: S.mine.length }));
  };
  $('#importBtn').onclick = () => $('#importFile').click();
  $('#importFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const text = await f.text();
      const data = JSON.parse(text);
      if (data.app !== 'hushstone' || !Array.isArray(data.stones)) throw new Error('bad');
      const ok = await confirmBox(t('me.importConfirm', { n: data.stones.length, m: S.mine.length }), t('me.import'));
      if (!ok) return;
      S.given = data.given || {};
      if (data.code) {
        S.code = data.code;
      } else {
        S.mine = data.stones.map(x => Object.assign({}, mapStone(x), { mine: true })).filter(Boolean);
        S.mine.forEach(m => { S.myIds[m.id] = 1; S.byId[m.id] = m; });
      }
      save();
      try {
        if (data.code) await fetchMyStones();
      } catch (err) { /* stays on the cached copy */ }
      renderMe();
      toast(t('me.imported', { n: S.mine.length }));
    } catch (err) {
      toast(t('me.importBad'));
    } finally {
      e.target.value = '';
    }
  };

  /* ================= 06 history ================= */
  function renderHistory() {
    applyHillWorld(S.settings.hill);
    applySky();
    const T = total();
    const F = floors();
    view.floor = Math.max(1, Math.min(view.floor || F, F));
    $('#histTotal').textContent = nf(T);
    $('#unifiedFloor').textContent = F + 'F';
    $('#totalStones').textContent = nf(T);
    $('#histTitle').innerHTML = F === 1
      ? t('hist.titleOne', { w: window.I18N.numeral(F) })
      : t('hist.title', { w: window.I18N.numeral(F) });
    $('#histSub').innerHTML = t('hist.sub', { n: F });

    Alt.setBase(floorAltitude(view.floor, F));
    renderGrowth();
    renderMilestones(F);
    renderStrata(F);
    renderArchive(T, F);
  }

  function growthPoints() {
    const T = total();
    const pts = [];
    const first = S.firstStone || S.stones[0];
    if (first) pts.push({ t: first.ts - 3600000, v: 0 }, { t: first.ts, v: 1 });
    S.milestones.slice().sort((a, b) => a.ts - b.ts).forEach(m => {
      if (m.n <= T) pts.push({ t: m.ts, v: m.n });
    });
    const byMonth = {};
    S.stones.forEach(s => {
      const d = new Date(s.ts);
      const k = d.getFullYear() + '-' + d.getMonth();
      if (!byMonth[k] || s.n > byMonth[k].v) byMonth[k] = { t: s.ts, v: s.n };
    });
    Object.keys(byMonth).forEach(k => pts.push(byMonth[k]));
    if (T > 0) pts.push({ t: Date.now(), v: T });
    pts.sort((a, b) => a.t - b.t);
    return pts.filter((p, i) => i === 0 || p.v >= pts[i - 1].v);
  }

  function renderGrowth() {
    const box = $('#growthChart');
    const T = total();
    const pts = growthPoints();
    if (T === 0 || pts.length < 2) {
      box.innerHTML = '<div class="chart-empty"><b>' + t('empty.history') + '</b><span>' + t('empty.historySub') + '</span></div>';
      return;
    }
    const X0 = 8, X1 = 106, H = 100;
    const maxV = Math.max(10, T);
    const t0 = pts[0].t, t1 = Math.max(pts[pts.length - 1].t, t0 + 1);
    const x = t => X0 + (t - t0) / (t1 - t0) * (X1 - X0);
    const y = v => H - (v / maxV) * H;
    let d = 'M' + X0 + ',' + H + ' L' + pts.map(p => x(p.t).toFixed(2) + ',' + y(p.v).toFixed(2)).join(' L');
    d += ' L' + X1 + ',' + H + ' Z';
    let lines = '', labels = '';
    [0.25, 0.5, 0.75, 1].forEach(f => {
      const v = maxV * f;
      lines += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(v).toFixed(2) + '" y2="' + y(v).toFixed(2) + '" stroke="rgba(242,234,217,.10)" stroke-width=".4" stroke-dasharray="1.6 1.6"/>';
      labels += '<span style="bottom:' + ((v / maxV) * 100).toFixed(1) + '%">' + nf(Math.round(v)) + '</span>';
    });
    const lastP = pts[pts.length - 1];
    box.innerHTML =
      '<svg viewBox="0 0 108 104" preserveAspectRatio="none" role="img" aria-label="' + t('hist.growthAria') + '">' +
      '<defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a464" stop-opacity=".42"/><stop offset="1" stop-color="#c9a464" stop-opacity="0"/></linearGradient></defs>' +
      lines +
      '<path d="' + d + '" fill="url(#gArea)"/>' +
      '<path d="' + d.replace(/ L106,100 Z$/, '') + '" fill="none" stroke="#e0c48f" stroke-width=".7" stroke-linejoin="round"/>' +
      '<circle cx="' + x(lastP.t).toFixed(2) + '" cy="' + y(lastP.v).toFixed(2) + '" r="1.4" fill="#f4e3bd"/>' +
      '</svg><div class="growth__ylab">' + labels + '</div>';
  }

  function renderMilestones(F) {
    const ms = [];
    if (S.firstStone) ms.push({ n: 1, ts: S.firstStone.ts, stone: S.firstStone.stone, label: t('hist.firstStone') });
    S.milestones.slice().sort((a, b) => a.floor - b.floor).forEach(m => {
      ms.push({ n: m.n, ts: m.ts, stone: null, label: t('hist.floorOpened', { n: m.floor }) });
    });
    if (!ms.length) {
      $('#milestones').innerHTML = '<p class="ms-empty">' + t('empty.milestone') + '</p>';
      return;
    }
    $('#milestones').innerHTML = ms.slice(-6).reverse().map(m =>
      '<div class="ms"><b>' + nf(m.n) + '</b><span>' + fmtDate(m.ts) + '<br><em>' + m.label + '</em>' + (m.stone ? ' · ' + stoneName(m.stone) : '') + '</span></div>'
    ).join('');
  }

  function renderStrata(F) {
    const body = $('#strataBody');
    const T = total();
    if (T === 0) {
      body.innerHTML = '<div class="strata-empty">' + t('empty.strata') + '</div>';
      return;
    }
    const segs = [];
    for (let f = F; f >= 1; f--) {
      const lo = (f - 1) * 1000 + 1;
      const hi = Math.min(f * 1000, T);
      const count = f === F ? T - (F - 1) * 1000 : 1000;
      segs.push({ f: f, lo: lo, hi: hi, count: count, now: f === F });
    }
    const heights = segs.map(s => Math.max(0.8, s.count));
    const totalH = heights.reduce((a, b) => a + b, 0);
    let col = '', labs = '';
    segs.forEach((s, i) => {
      const pct = Math.max(22, (heights[i] / totalH) * 100);
      col += '<div class="strata__seg strata__seg--' + ((s.f % 4) + 1) + (s.now ? ' strata__seg--now' : '') + '" style="flex:' + pct + '">' +
        (s.now ? (s.count >= 50 ? Math.round(s.count / 10) + '%' : nf(s.count)) : '') + '</div>';
      labs += '<div class="strata__lab"><b>' + (s.now ? t('hist.floorNow', { n: s.f }) : t('hist.floor', { n: s.f })) + '</b><span>' + countOf(s.count) + ' · No. ' + nf(s.lo) + '–' + nf(s.hi) + '</span><i></i></div>';
    });
    body.innerHTML = '<div class="strata__col">' + col + '</div><div class="strata__labels">' + labs + '</div>';
  }

  let arcToken = 0, arcTimer = 0;
  async function fetchArchive(qs) {
    const my = ++arcToken;
    try {
      const rows = await HSAPI.select('public_stones', 'select=' + HSAPI.PUBLIC_COLS + '&' + qs + '&order=stone_no.asc&limit=1000');
      if (my !== arcToken) return null;
      return register((rows || []).map(mapStone).filter(Boolean)).sort((a, b) => a.n - b.n);
    } catch (e) {
      return null;
    }
  }

  function renderArchive(T, F) {
    const slider = $('#floorRange');
    const mode = view.arcMode;
    $('#arcMode').querySelectorAll('button').forEach(b => b.classList.toggle('is-on', b.dataset.mode === mode));
    if (mode === 'floor') {
      $('#floorSlider').hidden = T === 0;
      const f = view.floor;
      const lo = (f - 1) * 1000 + 1, hi = Math.min(f * 1000, T);
      slider.min = 1; slider.max = F; slider.value = f;
      $('#sliderFloor').textContent = t('hist.floor', { n: f });
      $('#sliderRange').textContent = T ? nf(lo) + ' – ' + nf(hi) : '—';
      $('#arcNote').textContent = T ? t('hist.arcNoteFloor') : t('hist.arcNoteEmpty');
      $('#floorSlider').hidden = T === 0;
      let ticks = '';
      for (let i = 1; i <= F; i++) ticks += '<i class="' + (i === f ? 'is-on' : '') + '"></i>';
      $('#sliderTicks').innerHTML = ticks;
      const pool = S.stones.filter(s => s.n >= lo && s.n <= hi);
      renderArcCards(sample(pool, 12), true);
      if (T > 0) {
        clearTimeout(arcTimer);
        arcTimer = setTimeout(() => {
          if (view.screen !== 'history' || view.arcMode !== 'floor' || view.floor !== f) return;
          fetchArchive('stone_no=gte.' + lo + '&stone_no=lte.' + hi).then(list => {
            if (list && view.screen === 'history' && view.arcMode === 'floor' && view.floor === f) renderArcCards(sample(list, 12), true);
          });
        }, 180);
      }
      return;
    }
    // date mode
    if (T === 0) {
      slider.min = 0; slider.max = 0; slider.value = 0;
      $('#floorSlider').hidden = true;
      $('#sliderFloor').textContent = '—';
      $('#sliderRange').textContent = '—';
      $('#arcNote').textContent = t('hist.arcNoteEmpty');
      $('#sliderTicks').innerHTML = '';
      renderArcCards([], false);
      return;
    }
    const first = new Date((S.firstStone && S.firstStone.ts) || Date.now());
    const months = [];
    const c = new Date(first.getFullYear(), first.getMonth(), 1);
    const nowM = new Date();
    while (c <= nowM && months.length < 120) { months.push(new Date(c)); c.setMonth(c.getMonth() + 1); }
    view.arcMonth = Math.max(0, Math.min(view.arcMonth, months.length - 1));
    const m = months[view.arcMonth] || months[months.length - 1];
    const mStart = m.getTime(), mEnd = new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime();
    $('#floorSlider').hidden = false;
    slider.min = 0; slider.max = Math.max(0, months.length - 1); slider.value = view.arcMonth;
    $('#sliderFloor').textContent = m.getFullYear() + '.' + String(m.getMonth() + 1).padStart(2, '0');
    $('#sliderRange').textContent = countOf(S.stones.filter(s => s.ts >= mStart && s.ts < mEnd).length);
    $('#arcNote').textContent = t('hist.arcNoteDate');
    let ticks = ''; months.forEach((_, i) => ticks += '<i class="' + (i === view.arcMonth ? 'is-on' : '') + '"></i>');
    $('#sliderTicks').innerHTML = ticks;
    renderArcCards(sample(S.stones.filter(s => s.ts >= mStart && s.ts < mEnd), 12), false);
    const mi = view.arcMonth, mm = m.getFullYear(), mo = m.getMonth();
    clearTimeout(arcTimer);
    arcTimer = setTimeout(() => {
      if (view.screen !== 'history' || view.arcMode !== 'date' || view.arcMonth !== mi) return;
      const a = new Date(mm, mo, 1), b = new Date(mm, mo + 1, 1);
      fetchArchive('created_at=gte.' + encodeURIComponent(a.toISOString()) + '&created_at=lt.' + encodeURIComponent(b.toISOString())).then(list => {
        if (list && view.screen === 'history' && view.arcMode === 'date' && view.arcMonth === mi) {
          $('#sliderRange').textContent = countOf(list.length);
          renderArcCards(sample(list, 12), false);
        }
      });
    }, 180);
  }

  function sample(arr, n) {
    if (arr.length <= n) return arr.slice();
    const out = [];
    for (let i = 0; i < n; i++) out.push(arr[Math.round(i * (arr.length - 1) / (n - 1))]);
    return out;
  }
  function renderArcCards(list, showFloor) {
    const grid = $('#arcGrid');
    if (!list.length) { grid.innerHTML = '<p class="empty" style="grid-column:1/-1">' + t('hist.empty') + '</p>'; return; }
    grid.innerHTML = list.map(st => {
      const m = marksOf(st);
      const mine = !!st.mine || !!S.myIds[st.id];
      const hidden = st.private && !mine;
      return '<button class="arc-card' + (hidden ? ' arc-card--lock' : '') + '" data-arc="' + st.id + '" aria-label="' + t('hist.cardAria', { n: st.n }) + '">' +
        '<span class="arc-card__img"><img src="' + stoneImg(st) + '" alt="" loading="lazy"></span>' +
        '<span class="arc-card__words">' + (hidden ? t('sheet.hidden') : wordsText(st.words)) + '</span>' +
        '<span class="arc-card__meta"><span>' + (showFloor ? t('hist.floor', { n: Math.ceil(st.n / 1000) }) : window.I18N.fmtDay(st.ts)) + '</span><span>No. ' + nf(st.n) + '</span></span>' +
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
  const SAY_KINDS = { idea: 1, bug: 1, stone: 1, cheer: 1 };
  const sayKindLabel = k => t('say.kind.' + (SAY_KINDS[k] ? k : 'idea'));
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
    else if (text.length < 2) { ok = false; msg = t('say.msgShort'); }
    else if (/\d{6}[-\s]?[1-4]\d{6}/.test(text)) { ok = false; msg = t('say.msgRRN'); }
    $('#sayMsg').textContent = msg;
    if (say.mailBad) ok = false;
    $('#saySubmit').disabled = !ok;
    return ok;
  }
  function sayMailCheck() {
    const v = $('#sayMail').value.trim();
    say.mailBad = !!v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    $('#sayMailMsg').textContent = say.mailBad ? t('say.msgMail') : '';
    return !say.mailBad;
  }

  function renderSayPast() {
    const box = $('#sayPast'), list = $('#sayList');
    $('#sayPastCount').textContent = say.items.length;
    if (!say.items.length) { box.hidden = true; list.innerHTML = ''; return; }
    box.hidden = false;
    list.innerHTML = say.items.slice().reverse().map(it => {
      const d = new Date(it.ts);
      const when = window.I18N.fmtDay(it.ts);
      const kind = sayKindLabel(it.kind);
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
    $('#sayDoneMeta').textContent = sayKindLabel(item.kind) + ' · ' + fmtDate(item.ts, true);
    $('#sayMailBtn').setAttribute('href', sayMailto(item));
    $('#sayDoneSub').textContent = item.saved === false ? t('say.doneSubLocal') : t('say.doneSubServer');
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
    const kind = sayKindLabel(item.kind);
    const L = window.I18N.lang;
    const body = L === 'ko' ? [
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
    ].join('\n') : [
      'A word left for Hushstone',
      '',
      'Kind : ' + kind,
      'Left at : ' + fmtDate(item.ts, true),
      'Reply to : ' + (item.contact || 'not given'),
      'Language : ' + L,
      '',
      '— — — — —',
      item.text,
      '— — — — —',
      '',
      'From : https://monpick.github.io/hushstone/'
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
  $('#sayForm').addEventListener('submit', async e => {
    e.preventDefault();
    if (!sayMailCheck()) { $('#sayMail').focus(); return; }
    if (!sayCheck()) { $('#sayText').focus(); return; }
    const btn = $('#saySubmit');
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    const item = {
      id: 's' + Date.now(),
      ts: Date.now(),
      kind: say.kind,
      text: $('#sayText').value.trim(),
      contact: $('#sayMail').value.trim()
    };
    const kindMap = { idea: 'idea', bug: 'bug', stone: 'suggestion', cheer: 'cheer' };
    try {
      const res = await HSAPI.rpc('send_feedback', {
        p_kind: kindMap[item.kind] || 'other',
        p_message: item.text,
        p_contact_email: item.contact || null,
        p_lang: window.I18N.lang
      });
      item.saved = !!(res && res.ok);
    } catch (err) {
      item.saved = false;
    }
    btn.removeAttribute('aria-busy');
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
    toast(item.saved ? t('say.toastStored') : t('say.toastDone'));
    setTimeout(() => $('#sayMailBtn').focus(), 60);
  });
  $('#sayMailBtn').onclick = () => {
    const it = say.last || say.items[say.items.length - 1];
    if (!it) return;
    // the anchor carries the mailto, so the mail app opens on its own
    toast(t('say.toastMail'), 3200);
  };
  $('#sayAgain').onclick = () => { showSayForm(); setTimeout(() => $('#sayText').focus(), 40); };
  $('#sayClose').onclick = closeSay;
  $('#sayCancel').onclick = closeSay;
  $('#sayCloseDone').onclick = closeSay;
  $('#sayScrim').onclick = closeSay;

  /* the card that greets someone back after a floor closed */
  $('#floorCardClose') && ($('#floorCardClose').onclick = () => { $('#floorCard').hidden = true; });
  $('#floorCard') && ($('#floorCard').onclick = (e) => {
    if (e.target === $('#floorCard')) $('#floorCard').hidden = true;
  });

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
      toast(t('sound.onDone'));
    } else {
      stoneTap();
      setTimeout(() => muteAmbient(true), 280);
      soundOn = false;
      S.settings.sound = false; save();
      toast(t('sound.offDone'));
    }
    updateSoundBtn();
  };
  document.addEventListener('click', e => {
    const st = e.target.closest('.stone[data-id]');
    if (st) { openStone(st.dataset.id); }
  });

  /* ================= PWA · 홈 화면에 앱으로 추가 ================= */
  let installPrompt = null;
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
  }
  function isIos() {
    const ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }
  function openInstall() {
    const w = $('#instWrap');
    if (!w) return;
    const ios = isIos();
    $('#instStepsIos').hidden = !ios;
    $('#instStepsOther').hidden = ios;
    $('#instInstalled').hidden = !isStandalone();
    $('#instNative').hidden = !installPrompt || isStandalone();
    w.hidden = false;
    document.body.classList.add('lock');
    setTimeout(() => $('#instClose').focus(), 40);
  }
  function closeInstall() {
    const w = $('#instWrap');
    if (!w || w.hidden) return;
    w.hidden = true;
    document.body.classList.remove('lock');
  }
  $$('[data-install], #instBtn').forEach(b => b.onclick = openInstall);
  $('#instClose') && ($('#instClose').onclick = closeInstall);
  $('#instScrim') && ($('#instScrim').onclick = closeInstall);
  $('#instOk') && ($('#instOk').onclick = closeInstall);
  $('#instNative') && ($('#instNative').onclick = async () => {
    if (!installPrompt) return;
    const p = installPrompt;
    try { await p.prompt(); await p.userChoice; } catch (e) { /* dismissed */ }
    installPrompt = null;
    $('#instNative').hidden = true;
  });
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
    if (!$('#instWrap').hidden) $('#instNative').hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    toast(t('pwa.installedNow'));
  });

  /* ================= language ================= */
  function updateSoundBtn() {
    const b = $('#soundBtn');
    if (!b) return;
    b.setAttribute('aria-pressed', String(soundOn));
    b.setAttribute('aria-label', soundOn ? t('sound.off') : t('sound.on'));
    b.setAttribute('title', t('sound.title'));
    document.body.classList.toggle('sound-on', soundOn);
  }
  function closeLangMenu() {
    const m = $('#langMenu');
    if (!m || m.hidden) return;
    m.hidden = true;
    const b = $('#langToggle');
    if (b) b.setAttribute('aria-expanded', 'false');
  }
  function rerenderAll() {
    $('#hillGrid').innerHTML = '';
    $('#stoneGrid').innerHTML = '';
    const s = view.screen;
    if (s === 'plaza') renderPlaza();
    else if (s === 'hills') renderHills();
    else if (s === 'place') { renderPlace(); bindBalance(); }
    else if (s === 'me') renderMe();
    else if (s === 'history') renderHistory();
    if (!$('#sheetWrap').hidden && current) openStone(current.id);
    if (!$('#sayWrap').hidden) {
      renderSayPast();
      if (!$('#sayDone').hidden && say.last) {
        $('#sayDoneMeta').textContent = sayKindLabel(say.last.kind) + ' · ' + fmtDate(say.last.ts, true);
        $('#sayMailBtn').setAttribute('href', sayMailto(say.last));
      }
    }
  }
  function applyLang(code) {
    window.I18N.setLang(code);
    rerenderAll();
    updateSoundBtn();
    if (window.HSStill) window.HSStill.relabel();
    if (window.HushShop) window.HushShop.relabel();
  }
  $$('[data-lang]').forEach(b => b.onclick = () => {
    const code = b.getAttribute('data-lang');
    closeLangMenu();
    if (code === window.I18N.lang) return;
    applyLang(code);
  });
  const langToggle = $('#langToggle');
  if (langToggle) langToggle.onclick = (e) => {
    e.stopPropagation();
    const m = $('#langMenu');
    const open = m.hidden;
    m.hidden = !open;
    langToggle.setAttribute('aria-expanded', String(open));
    if (open) { const on = m.querySelector('[data-lang].is-on'); if (on) on.focus(); }
  };
  document.addEventListener('click', e => {
    if (!$('#lang').contains(e.target)) closeLangMenu();
  });

  /* ================= boot ================= */
  async function boot() {
    load();
    loadSay();
    window.I18N.setLang(window.I18N.lang);
    updateSoundBtn();
    applySky();
    $('#totalStones').textContent = nf(total());
    const screen = parseHash();
    place.hillKey = S.settings.hill;
    showScreen(screen);
    bindBalance();

    /* 돌멍 모드: the still screen borrows this file's audio unlock and cairn */
    if (window.HSStill) {
      window.HSStill.init({
        t,
        ensureAudio,
        soundOn: () => soundOn,
        muteAmbient,
        paintCairn,
        stones: () => (S ? S.stones : []),
        settings: S.settings,
        save,
        getBg: () => hillBgOf(HILL_MAP[S.settings.hill] || HILLS[0]),
        haptic: kind => { if (window.HushNative) window.HushNative.haptic(kind || 'medium'); },
        onOpen: () => { if (window.HushAds) window.HushAds.setImmersive(true); },
        onClose: () => { if (window.HushAds) window.HushAds.setImmersive(false); }
      });
    }
    document.body.classList.toggle('is-standalone', isStandalone());

    /* phone shell: status bar, splash, daily reminder, hardware back */
    if (window.HushNative) {
      window.HushNative.init(S.settings);
      if (window.HushNative.isNative) {
        $('#instBtn') && $('#instBtn').remove();
        document.querySelectorAll('[data-install]').forEach(el => { el.hidden = true; });
        document.body.classList.add('is-native');
      }
    }
    if (window.HushShop) {
      window.HushShop.init({
        settings: S.settings,
        save,
        toast,
        version: (window.HUSH_APP && window.HUSH_APP.version) || '1.0.0',
        go
      });
    }
    if (window.HushAds) {
      window.HushAds.init({ banner: S.settings.adsBanner !== false });
      window.HushAds.setScreen(view.screen);
      window.HushAds.bindRewardEvents();
    }
    document.addEventListener('hushstone:ent', () => {
      if (view.screen === 'place') syncStoneGrid();
    });

    /* the offline layer: pages cached, Supabase always live.
       Inside the native app the service worker stays off — the
       bundle is already on the phone, and a stale cache would
       fight the shell. */
    if (!(window.HushNative && window.HushNative.isNative) && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => { /* stays a plain site */ });
      });
    }

    // altitude rail + wheel over the stage
    bindAltRail($('#alti'), t => { Alt.setBonus(t - towerAltitude()); });
    bindAltRail($('#altiHist'), t => {
      const F = floors();
      const f = Math.max(1, Math.min(F, Math.round(1 + t * (F - 1))));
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
      if (e.key === 'Escape') {
        closeLangMenu();
        if (!$('#instWrap').hidden) closeInstall();
        if (!$('#sheetWrap').hidden) closeSheet();
      }
    });

    if (window.HushNative && window.HushNative.isNative) {
      window.HushNative.onBack(() => {
        if (window.HushShop && window.HushShop.anyOpen) { window.HushShop.closeAll(); return true; }
        if (window.HSStill && window.HSStill.isOpen) { window.HSStill.close(); return true; }
        if (!$('#sheetWrap').hidden) { closeSheet(); return true; }
        if (!$('#sayWrap').hidden) { const b = $('#sayClose'); if (b) b.click(); return true; }
        if (view.screen !== 'plaza') { go('plaza'); return true; }
        return false;
      });
    }

    await refresh();
    checkMilestones();
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
