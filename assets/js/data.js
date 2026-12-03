/* ============================================================
   HUSHSTONE — data.js
   World constants, the demo cairn seed, and input validation.
   Everything below is generated locally: no network, no account.
   Names live in i18n.js so every language stays in one place.
   ============================================================ */
window.HUSH = (function () {
  'use strict';

  const t = (k, v) => window.I18N.t(k, v);
  const L = () => window.I18N.lang;

  /* stone keys only — the name and note come from i18n */
  const STONES = [
    { key: 'pebble', en: 'PEBBLE' },
    { key: 'basalt', en: 'BASALT' },
    { key: 'jade', en: 'JADE' },
    { key: 'moss', en: 'MOSS' },
    { key: 'amethyst', en: 'AMETHYST' },
    { key: 'chert', en: 'CHERT' },
    { key: 'slate', en: 'SLATE' },
    { key: 'sandstone', en: 'SANDSTONE' }
  ];
  const STONE_MAP = {};
  STONES.forEach(s => STONE_MAP[s.key] = s);

  const HILLS = [
    { key: 'star', color: '#aec4ec', bg: 'mountain', stones: ['jade', 'slate', 'basalt'] },
    { key: 'wish', color: '#e0b078', bg: 'wish', stones: ['sandstone', 'pebble', 'moss'] },
    { key: 'empty', color: '#8fa9bd', bg: 'coastal', stones: ['basalt', 'slate', 'moss'] },
    { key: 'love', color: '#d18e6d', bg: 'forest', stones: ['chert', 'amethyst', 'pebble'] }
  ];
  const HILL_MAP = {};
  HILLS.forEach(h => HILL_MAP[h.key] = h);

  /* ---------- names ---------- */
  const stoneName = k => t('stone.' + (STONE_MAP[k] ? k : 'jade'));
  const stoneTag = k => (STONE_MAP[k] ? STONE_MAP[k].en : 'JADE');
  const stoneNote = k => t('stone.' + (STONE_MAP[k] ? k : 'jade') + '.note');
  const hillField = (k, f) => t('hill.' + (HILL_MAP[k] ? k : 'star') + '.' + f);
  const hillName = k => hillField(k, 'name');
  const hillTag = k => hillField(k, 'tag');
  const hillShort = k => hillField(k, 'short');
  const hillCopy = k => hillField(k, 'copy');
  const hillMotto = k => hillField(k, 'motto');
  const hillWeather = k => hillField(k, 'weather');
  const hillPlace = k => hillField(k, 'place');

  const CITIES = ['Seoul', 'Busan', 'Jeju', 'Lisbon', 'Porto', 'Oslo', 'Bergen', 'Kyoto', 'Sapporo', 'Taipei',
    'Seattle', 'Vancouver', 'Bordeaux', 'Helsinki', 'Reykjavík', 'Melbourne', 'Wellington', 'Zürich', 'Montréal',
    'Kraków', 'Singapore', 'Dublin', 'Edinburgh', 'Hamburg', 'Ghent', 'Ljubljana', 'Bratislava', 'Tallinn'];

  /* ---------- word pools ---------- */
  const WORDS_KO = ['조용히', '오래', '함께', '천천히', '조금씩', '다시', '여기', '아직', '그대로', '묵묵히', '가만히',
    '끝까지', '곁에', '오늘도', '내일도', '봄처럼', '바람처럼', '별처럼', '물처럼', '푸르게', '멀리', '잘', '지나가',
    '머물다', '기다리다', '안녕', '잘 자', '고마워', '미안해', '사랑해', '보고싶어', '괜찮아', '다행이야', '힘내',
    '수고했어', '웃어', '울어도', '숨쉬기', '걷기', '쉬기', '돌아보기', '놓아주기', '붙잡기', '믿기', '잊기', '기억하기',
    '처음', '마지막', '어제', '내일', '새벽', '노을', '비', '눈', '바람', '햇살', '달빛', '별빛', '파도', '숲', '길', '집',
    '엄마', '아빠', '우리', '너', '나', '그때', '그곳', '그 사람', '한 번', '다시 한', '이제', '언젠가', '어딘가', '혼자',
    '둘이', '셋이', '작게', '크게', '조용한', '따뜻한', '차가운', '가벼운', '무거운', '환한', '어두운', '빈', '가득'];

  const WORDS_JA = ['しずかに', 'ながく', 'いっしょに', 'ゆっくり', '少しずつ', 'また', 'ここに', 'まだ', 'そのまま', '黙って',
    'そっと', '最後まで', 'そばに', '今日も', '明日も', '春のように', '風のように', '星のように', '水のように', '青く',
    '遠く', 'よく', '通り過ぎる', 'とどまる', '待つ', 'おやすみ', 'ありがとう', 'ごめんね', '愛してる', '会いたい',
    'だいじょうぶ', 'よかった', 'がんばって', 'おつかれ', '笑って', '泣いても', '息をする', '歩く', '休む', 'ふり返る',
    '手放す', 'つかむ', '信じる', '忘れる', '覚えている', 'はじめ', 'おわり', '昨日', '明日', '夜明け', '夕暮れ',
    '雨', '雪', '風', '陽ざし', '月あかり', '星あかり', '波', '森', '道', '家', 'かあさん', 'とうさん', 'わたしたち',
    'あなた', 'わたし', 'あのとき', 'あの場所', 'あの人', '一度', 'もう一度', 'いま', 'いつか', 'どこか', 'ひとり',
    'ふたり', '三人', '小さく', '大きく', '静かな', 'あたたかい', 'つめたい', '軽い', '重い', '明るい', '暗い', '空',
    'いっぱい'];

  const WORDS_ZH = ['静静地', '很久', '一起', '慢慢', '一点点', '再次', '这里', '还在', '依旧', '默默',
    '悄悄', '到最后', '身边', '今天', '明天', '像春天', '像风', '像星', '像水', '青绿',
    '远方', '好好地', '走过', '停留', '等待', '晚安', '谢谢', '对不起', '爱你', '想你',
    '没关系', '幸好', '加油', '辛苦了', '笑吧', '哭也', '呼吸', '走路', '歇一歇', '回头',
    '放下', '握住', '相信', '忘记', '记得', '起初', '最后', '昨天', '明天', '黎明',
    '黄昏', '雨', '雪', '风', '阳光', '月光', '星光', '浪', '森林', '路',
    '家', '妈妈', '爸爸', '我们', '你', '我', '那时', '那里', '那个人', '一次',
    '再一次', '现在', '某天', '某处', '独自', '两人', '三人', '小声', '大声', '安静',
    '温暖', '寒冷', '轻', '重', '明亮', '暗', '空', '满'];

  const WORDS_EN = [['still', 'here', 'mom'], ['first', 'light', 'again'], ['slow', 'and', 'steady'], ['for', 'our', 'dog'],
    ['home', 'by', 'morning'], ['one', 'more', 'day'], ['let', 'it', 'rest'], ['not', 'yet', 'gone'], ['hold', 'me', 'close'],
    ['soft', 'rain', 'now'], ['see', 'you', 'soon'], ['all', 'is', 'well'], ['stay', 'a', 'while'], ['out', 'of', 'words'],
    ['small', 'good', 'things'], ['after', 'the', 'storm'], ['walk', 'with', 'me'], ['somewhere', 'quiet', 'tonight']];

  const POOLS = { ko: WORDS_KO, ja: WORDS_JA, zh: WORDS_ZH, en: WORDS_EN };
  /* the world is shared: mostly the reader's language, with others passing through */
  const MIX = {
    ko: { ko: .62, en: .20, ja: .09, zh: .09 },
    en: { en: .62, ko: .14, ja: .12, zh: .12 },
    ja: { ja: .62, en: .16, ko: .11, zh: .11 },
    zh: { zh: .62, en: .16, ko: .11, ja: .11 }
  };

  function pickWords(r, uiLang) {
    const mix = MIX[uiLang] || MIX.en;
    const acc = [];
    let sum = 0;
    Object.keys(mix).forEach(k => { sum += mix[k]; acc.push([k, sum]); });
    const pick = acc.find(x => r <= x[1]) || acc[acc.length - 1];
    const lang = pick[0];
    if (lang === 'en') {
      const idx = Math.floor(rnd3() * WORDS_EN.length);
      rnd3(); rnd3();
      return WORDS_EN[idx];
    }
    const pool = POOLS[lang];
    return [pool[Math.floor(rnd3() * pool.length)], pool[Math.floor(rnd3() * pool.length)], pool[Math.floor(rnd3() * pool.length)]];
  }
  /* the demo PRNG is re-seeded per build; pickWords draws through this hook */
  let RND = Math.random;
  const rnd3 = () => RND();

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
  const DEMO_END = new Date('2026-12-03T06:40:00+09:00').getTime();

  function buildDemo() {
    const ui = L();
    const rnd = mulberry32(20261203);
    RND = rnd;
    const out = [];
    for (let i = 0; i < DEMO_COUNT; i++) {
      const u = i / (DEMO_COUNT - 1);
      const ts = DEMO_START + (DEMO_END - DEMO_START) * Math.pow(u, 0.58);
      // hills: the quiet ones collect more stones
      const hr = rnd();
      const hill = hr < 0.30 ? 'star' : hr < 0.58 ? 'wish' : hr < 0.83 ? 'empty' : 'love';
      const H = HILL_MAP[hill];
      const stone = H.stones[Math.floor(rnd() * H.stones.length)];
      const words = pickWords(rnd(), ui);
      out.push({
        id: 'd' + i,
        n: i + 1,
        ts: Math.round(ts),
        hill: hill,
        stone: stone,
        words: words,
        lang: ui,
        city: CITIES[Math.floor(rnd() * CITIES.length)],
        demo: true,
        marks: { flower: Math.floor(rnd() * 7) * (rnd() < .3 ? 3 : 1), coin: Math.floor(rnd() * 3), water: Math.floor(rnd() * 4) }
      });
    }
    RND = Math.random;
    return out;
  }

  /* ---------- text helpers ---------- */
  const nf = n => window.I18N.num(n);
  const fmtDate = (ts, withTime) => window.I18N.fmtDate(ts, withTime);
  const timeAgo = ts => window.I18N.timeAgo(ts);
  function dayKey(ts) {
    const PAD = n => String(n).padStart(2, '0');
    const d = new Date(ts);
    return d.getFullYear() + '-' + PAD(d.getMonth() + 1) + '-' + PAD(d.getDate());
  }

  /* ---------- safety filter ---------- */
  const BAD = ['씨발', '씨빨', '시발', 'ㅅㅂ', '좆', '지랄', '병신', '븅신', '개새끼', '개색기', '새끼', '미친놈', '미친년',
    '엿먹', '꺼져', '죽여', 'fuck', 'shit', 'bitch', 'cunt', 'asshole', 'bastard', 'nigger', 'rape',
    '死ね', 'きもい', 'うざい', '傻逼', '操你', '妈的'];
  const PHONE = /(0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4})|(\+?\d{1,3}[-\s]?)?\d{2,4}[-\s]\d{3,4}[-\s]\d{4}/;
  const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
  const RRN = /\d{6}[-\s]?[1-4]\d{6}/;
  const URL = /(https?:\/\/|www\.|\.(com|net|kr|io|me|co)\b)/i;
  const HANDLE = /(^|\s)@[A-Za-z0-9_]{3,}/;

  function checkText(raw) {
    const v = (raw || '').trim();
    if (!v) return { ok: false, code: 'empty', msg: t('chk.empty') };
    const lower = v.toLowerCase().replace(/\s/g, '');
    for (const w of BAD) if (lower.includes(w.toLowerCase())) return { ok: false, code: 'bad', msg: t('chk.bad') };
    if (RRN.test(v)) return { ok: false, code: 'rrn', msg: t('chk.rrn') };
    if (PHONE.test(v)) return { ok: false, code: 'phone', msg: t('chk.phone') };
    if (EMAIL.test(v)) return { ok: false, code: 'email', msg: t('chk.email') };
    if (URL.test(v)) return { ok: false, code: 'url', msg: t('chk.url') };
    if (HANDLE.test(v)) return { ok: false, code: 'handle', msg: t('chk.handle') };
    if (/(.)\1{5,}/.test(v)) return { ok: false, code: 'repeat', msg: t('chk.repeat') };
    if (/^\d{5,}$/.test(v.replace(/[\s-]/g, ''))) return { ok: false, code: 'digits', msg: t('chk.digits') };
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
    stoneName, stoneTag, stoneNote, hillName, hillTag, hillShort, hillCopy, hillMotto, hillWeather, hillPlace,
    DEMO_COUNT, buildDemo, nf, fmtDate, dayKey, timeAgo, checkText, makeCode
  };
})();
