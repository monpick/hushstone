/* ============================================================
   HUSHSTONE — data.js
   World constants, word handling, and input validation.
   The world itself now lives on the server (see api.js); this
   file only holds what stays the same on every device.
   Names live in i18n.js so every language stays in one place.
   ============================================================ */
window.HUSH = (function () {
  'use strict';

  const t = (k, v) => window.I18N.t(k, v);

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
  /* the collection stones: sold in the shop, each one carries the
     base material the server already knows (used only if the live
     database has not been widened yet) */
  const SPECIAL_STONES = [
    { key: 'geode', en: 'AMETHYST GEODE', base: 'amethyst', premium: true },
    { key: 'obsidian', en: 'STAR OBSIDIAN', base: 'basalt', premium: true },
    { key: 'celadon', en: 'CELADON JADE', base: 'jade', premium: true },
    { key: 'gilded', en: 'GILDED JADE', base: 'jade', premium: true }
  ];
  STONES.forEach(s => { s.base = s.key; s.premium = false; });
  SPECIAL_STONES.forEach(s => STONES.push(s));
  const STONE_MAP = {};
  STONES.forEach(s => STONE_MAP[s.key] = s);
  const isPremiumStone = k => !!(STONE_MAP[k] && STONE_MAP[k].premium);
  const baseStone = k => (STONE_MAP[k] ? (STONE_MAP[k].base || k) : k);
  const freeStones = () => STONES.filter(s => !s.premium);
  const specialStones = () => STONES.filter(s => s.premium);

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

  /* ---------- words ----------
     One text column holds either three words (joined with " · ")
     or a single line. These helpers keep both readable. */
  function wordsFromRaw(raw) {
    if (raw == null) return null;
    const s = String(raw).trim();
    if (!s) return null;
    if (s.indexOf(' · ') >= 0) return s.split(' · ').map(w => w.trim()).filter(Boolean);
    return [s];
  }
  function wordsText(words) {
    if (!words) return '';
    return Array.isArray(words) ? words.join(' · ') : String(words);
  }
  function wordsEntity(raw) {
    if (raw == null) return null;
    const w = wordsFromRaw(raw);
    return w ? w.join(' · ') : null;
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

  /* UTC date (the one-stone-a-day rule runs on UTC midnight) */
  const utcDayKey = ts => new Date(ts).toISOString().slice(0, 10);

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

  /* ---------- anonymous identifiers ---------- */
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function randHex(n) {
    const bytes = new Uint8Array(Math.ceil(n / 2));
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, n);
  }
  function makeCode() {
    let s = '';
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    for (let i = 0; i < 16; i++) s += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16);
  }

  /* the recovery code itself never leaves the device: only its SHA-256 */
  async function sha256Hex(str) {
    const buf = new TextEncoder().encode(str);
    if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
      const d = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    /* insecure contexts only: tiny fallback so the app still runs locally */
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < str.length; i++) {
      h1 = Math.imul(h1 ^ str.charCodeAt(i), 16777619) >>> 0;
      h2 = Math.imul(h2 ^ str.charCodeAt(i), 2246822519) >>> 0;
    }
    return (h1.toString(16) + h2.toString(16)).padStart(32, '0').repeat(2).slice(0, 64);
  }
  function recoveryHash(code) {
    return sha256Hex(String(code || '').replace(/-/g, '').toUpperCase());
  }

  return {
    STONES, STONE_MAP, HILLS, HILL_MAP, SPECIAL_STONES, isPremiumStone, baseStone, freeStones, specialStones,
    stoneName, stoneTag, stoneNote, hillName, hillTag, hillShort, hillCopy, hillMotto, hillWeather, hillPlace,
    wordsFromRaw, wordsText, wordsEntity,
    nf, fmtDate, dayKey, utcDayKey, timeAgo, checkText, makeCode, randHex, sha256Hex, recoveryHash
  };
})();
