/* ============================================================
   HUSHSTONE — api.js
   A small Supabase REST client written with plain fetch.
   No SDK, no CDN. Reads go to the public view / public RPCs;
   every write goes through a SECURITY DEFINER RPC, so the
   tables themselves stay closed to the browser.
   ============================================================ */
window.HSAPI = (function () {
  'use strict';

  const URL = 'https://ddpvsunnxglrcgkbhmla.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkcHZzdW5ueGdscmNna2JobWxhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMzY1NzQsImV4cCI6MjExMTgxMjU3NH0.P_ewJhTG5i6B7AgHXC-bymdTTteVW_0JQ4Uw3TGplgk';

  const BASE = URL + '/rest/v1/';
  const HEAD = {
    'apikey': KEY,
    'Authorization': 'Bearer ' + KEY,
    'Accept': 'application/json'
  };

  class ApiError extends Error {
    constructor(message, status, body) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.body = body;
    }
  }

  async function request(path, opts) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 12000) : 0;
    let res;
    try {
      res = await fetch(BASE + path, Object.assign({
        signal: ctl ? ctl.signal : undefined,
        headers: HEAD,
        cache: 'no-store'
      }, opts || {}));
    } catch (e) {
      clearTimeout(timer);
      throw new ApiError('network', 0, null);
    }
    clearTimeout(timer);
    const text = await res.text();
    let body = null;
    if (text) { try { body = JSON.parse(text); } catch (e) { body = text; } }
    if (!res.ok) {
      const msg = (body && body.message) ? body.message : ('HTTP ' + res.status);
      throw new ApiError(msg, res.status, body);
    }
    return body;
  }

  /* POST /rpc/<name> — every write and a few reads */
  function rpc(name, params) {
    return request('rpc/' + name, {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' }, HEAD),
      body: JSON.stringify(params || {})
    });
  }

  /* GET a view/table with a PostgREST query string */
  function select(view, query) {
    return request(view + (query ? '?' + query : ''), { method: 'GET' });
  }

  /* exact count without pulling rows (Content-Range: 0-0/123) */
  async function count(view, query) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 12000) : 0;
    let res;
    try {
      res = await fetch(BASE + view + '?select=stone_no&limit=1' + (query ? '&' + query : ''), {
        signal: ctl ? ctl.signal : undefined,
        cache: 'no-store',
        headers: Object.assign({ 'Prefer': 'count=exact' }, HEAD)
      });
    } catch (e) {
      clearTimeout(timer);
      throw new ApiError('network', 0, null);
    }
    clearTimeout(timer);
    if (!res.ok) throw new ApiError('HTTP ' + res.status, res.status, null);
    const range = res.headers.get('content-range') || '';
    const n = Number(range.split('/')[1]);
    return Number.isFinite(n) ? n : 0;
  }

  const PUBLIC_COLS = 'id,stone_no,hill,stone_type,words,privacy,offerings_flower,offerings_coin,offerings_water,created_at';

  return {
    URL: URL,
    rpc: rpc,
    select: select,
    count: count,
    PUBLIC_COLS: PUBLIC_COLS,
    ApiError: ApiError
  };
})();
