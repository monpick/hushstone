/* ============================================================
   HUSHSTONE — data.js
   World constants, the demo cairn seed, and input validation.
   Everything below is generated locally: no network, no account.
   ============================================================ */
window.HUSH = (function () {
  'use strict';

  const STONES = [
    { key:'pebble',    name:'몽돌',   en:'PEBBLE',    note:'강가에서 오래 굴러 둥글어진 돌' },
    { key:'basalt',    name:'현무암', en:'BASALT',    note:'검고 숨구멍이 많은 화산의 돌' },
    { key:'jade',      name:'백옥석', en:'JADE',      note:'우유처럼 뿌옇고 매끄러운 돌' },
    { key:'moss',      name:'이끼돌', en:'MOSS',      note:'이끼가 앉아 초록이 된 돌' },
    { key:'amethyst',  name:'자수정', en:'AMETHYST',  note:'보랏빛 결정이 모인 돌' },
    { key:'chert',     name:'홍옥',   en:'CHERT',     note:'붉은 기가 도는 단단한 돌' },
    { key:'slate',     name:'청석',   en:'SLATE',     note:'푸른 회색으로 층이 진 돌' },
    { key:'sandstone', name:'금사암', en:'SANDSTONE', note:'모래가 굳어 금빛이 된 돌' }
  ];
  const STONE_MAP = {};
  STONES.forEach(s => STONE_MAP[s.key] = s);

  const HILLS = [
    { key:'star', name:'별의 언덕', en:'REMEMBRANCE', kr:'추모', color:'#aec4ec', bg:'mountain',
      copy:'떠난 사람 곁에 남겨 두는 자리.', motto:'for what remains', mark:'✧',
      stones:['jade','slate','basalt'], weather:'반딧불', place:'밤하늘 아래 산 정상 능선' },
    { key:'wish', name:'소원의 언덕', en:'WISHES', kr:'기원', color:'#e0b078', bg:'wish',
      copy:'아직 오지 않은 날을 위해 빕니다.', motto:'for the days to come', mark:'◷',
      stones:['sandstone','pebble','moss'], weather:'빛입자', place:'여명이 내려앉는 능선' },
    { key:'empty', name:'비움의 언덕', en:'SOLACE', kr:'위로', color:'#8fa9bd', bg:'coastal',
      copy:'아무것도 묻지 않는 밤.', motto:'for the quiet hours', mark:'◌',
      stones:['basalt','slate','moss'], weather:'안개', place:'블루아워의 몽돌 해변' },
    { key:'love', name:'사랑의 언덕', en:'BONDS', kr:'인연', color:'#d18e6d', bg:'forest',
      copy:'누군가의 이름과 함께 놓이는 돌.', motto:'for the ones we keep', mark:'❍',
      stones:['chert','amethyst','pebble'], weather:'꽃잎', place:'노을빛이 드는 숲길' }
  ];
  const HILL_MAP = {};
  HILLS.forEach(h => HILL_MAP[h.key] = h);

  const CITIES = ['Seoul','Busan','Jeju','Lisbon','Porto','Oslo','Bergen','Kyoto','Sapporo','Taipei',
    'Seattle','Vancouver','Bordeaux','Helsinki','Reykjavík','Melbourne','Wellington','Zürich','Montréal',
    'Kraków','Singapore','Dublin','Edinburgh','Hamburg','Ghent','Ljubljana','Bratislava','Tallinn'];

  const WORDS_KO = ['조용히','오래','함께','천천히','조금씩','다시','여기','아직','그대로','묵묵히','가만히',
    '끝까지','곁에','오늘도','내일도','봄처럼','바람처럼','별처럼','물처럼','푸르게','멀리','잘','지나가',
    '머물다','기다리다','안녕','잘 자','고마워','미안해','사랑해','보고싶어','괜찮아','다행이야','힘내',
    '수고했어','웃어','울어도','숨쉬기','걷기','쉬기','돌아보기','놓아주기','붙잡기','믿기','잊기','기억하기',
    '처음','마지막','어제','내일','새벽','노을','비','눈','바람','햇살','달빛','별빛','파도','숲','길','집',
    '엄마','아빠','우리','너','나','그때','그곳','그 사람','한 번','다시 한','이제','언젠가','어딘가','혼자',
    '둘이','셋이','작게','크게','조용한','따뜻한','차가운','가벼운','무거운','환한','어두운','빈','가득'];
  const WORDS_EN = [['still','here','mom'],['first','light','again'],['slow','and','steady'],['for','our','dog'],
    ['home','by','morning'],['one','more','day'],['let','it','rest'],['not','yet','gone'],['hold','me','close'],
    ['soft','rain','now'],['see','you','soon'],['all','is','well'],['stay','a','while'],['out','of','words'],
    ['small','good','things'],['after','the','storm'],['walk','with','me'],['somewhere','quiet','tonight']];

  /* ---------- deterministic PRNG so the demo world is stable ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const DEMO_COUNT = 2480;
  const DEMO_START = new Date('2023-11-02T10:12:00+09:00').getTime();
  const DEMO_END   = new Date('2026-12-03T06:40:00+09:00').getTime();

  function buildDemo() {
    const rnd = mulberry32(20261203);
    const out = [];
    for (let i = 0; i < DEMO_COUNT; i++) {
      const u = i / (DEMO_COUNT - 1);
      const ts = DEMO_START + (DEMO_END - DEMO_START) * Math.pow(u, 0.58);
      // hills: the quiet ones collect more stones
      const hr = rnd();
      const hill = hr < 0.30 ? 'star' : hr < 0.58 ? 'wish' : hr < 0.83 ? 'empty' : 'love';
      const H = HILL_MAP[hill];
      const stone = H.stones[Math.floor(rnd() * H.stones.length)];
      const english = rnd() < 0.14;
      const words = english
        ? WORDS_EN[Math.floor(rnd() * WORDS_EN.length)]
        : [WORDS_KO[Math.floor(rnd() * WORDS_KO.length)],
           WORDS_KO[Math.floor(rnd() * WORDS_KO.length)],
           WORDS_KO[Math.floor(rnd() * WORDS_KO.length)]];
      out.push({
        id: 'd' + i,
        n: i + 1,
        ts: Math.round(ts),
        hill: hill,
        stone: stone,
        words: words,
        lang: english ? 'en' : 'ko',
        city: CITIES[Math.floor(rnd() * CITIES.length)],
        demo: true,
        marks: { flower: Math.floor(rnd() * 7) * (rnd() < .3 ? 3 : 1), coin: Math.floor(rnd() * 3), water: Math.floor(rnd() * 4) }
      });
    }
    return out;
  }

  /* ---------- text helpers ---------- */
  function nf(n) { return Number(n).toLocaleString('en-US'); }

  const PAD = n => String(n).padStart(2, '0');
  function fmtDate(ts, withTime) {
    const d = new Date(ts);
    const s = d.getFullYear() + '.' + PAD(d.getMonth() + 1) + '.' + PAD(d.getDate());
    return withTime ? s + ' · ' + PAD(d.getHours()) + ':' + PAD(d.getMinutes()) : s;
  }
  function dayKey(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + PAD(d.getMonth() + 1) + '-' + PAD(d.getDate());
  }
  function timeAgo(ts) {
    const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return s + '초 전';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    return Math.floor(s / 86400) + '일 전';
  }

  /* ---------- safety filter ---------- */
  const BAD = ['씨발','씨빨','시발','ㅅㅂ','좆','지랄','병신','븅신','개새끼','개색기','새끼','미친놈','미친년',
    '엿먹','꺼져','죽여','fuck','shit','bitch','cunt','asshole','bastard','nigger','rape'];
  const PHONE = /(0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4})|(\+?\d{1,3}[-\s]?)?\d{2,4}[-\s]\d{3,4}[-\s]\d{4}/;
  const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
  const RRN = /\d{6}[-\s]?[1-4]\d{6}/;
  const URL = /(https?:\/\/|www\.|\.(com|net|kr|io|me|co)\b)/i;
  const HANDLE = /(^|\s)@[A-Za-z0-9_]{3,}/;

  function checkText(raw) {
    const t = (raw || '').trim();
    if (!t) return { ok: false, code: 'empty', msg: '마음을 한 줄 남겨 주세요.' };
    const lower = t.toLowerCase().replace(/\s/g, '');
    for (const w of BAD) if (lower.includes(w.toLowerCase())) return { ok: false, code: 'bad', msg: '쓸 수 없는 표현이 들어 있어요. 마음을 조금 다듬어 주세요.' };
    if (RRN.test(t)) return { ok: false, code: 'rrn', msg: '주민등록번호로 보이는 숫자는 남길 수 없어요.' };
    if (PHONE.test(t)) return { ok: false, code: 'phone', msg: '전화번호로 보이는 숫자는 남길 수 없어요.' };
    if (EMAIL.test(t)) return { ok: false, code: 'email', msg: '이메일 주소는 남길 수 없어요.' };
    if (URL.test(t)) return { ok: false, code: 'url', msg: '링크는 남길 수 없어요.' };
    if (HANDLE.test(t)) return { ok: false, code: 'handle', msg: '계정 이름(@)은 남길 수 없어요.' };
    if (/(.)\1{5,}/.test(t)) return { ok: false, code: 'repeat', msg: '같은 글자가 너무 많이 반복돼요.' };
    if (/^\d{5,}$/.test(t.replace(/[\s-]/g, ''))) return { ok: false, code: 'digits', msg: '숫자만으로는 남길 수 없어요.' };
    return { ok: true, msg: '' };
  }

  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function makeCode() {
    let s = '';
    const rnd = mulberry32(Date.now() % 2147483647);
    for (let i = 0; i < 16; i++) s += CODE_ALPHABET[Math.floor(rnd() * CODE_ALPHABET.length)];
    return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16);
  }

  return {
    STONES, STONE_MAP, HILLS, HILL_MAP, CITIES,
    DEMO_COUNT, buildDemo, nf, fmtDate, dayKey, timeAgo, checkText, makeCode
  };
})();
