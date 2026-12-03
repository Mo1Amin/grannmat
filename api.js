/* Grannmat API client. Talks to the Node server when one answers /api/health;
   otherwise runs the same rules (core.js) inside the browser so the static GitHub Pages copy still works. */
(function (root) {
  const SEED = root.GM_SEED, CORE = root.GM_CORE;
  const enc = new TextEncoder();
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rid = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return b64(a).replace(/[+/=]/g, ''); };
  const rnd = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; };
  async function pbkdf2(pass, salt) {
    const key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
    return crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
  }
  const hashPassword = async (pass) => { const salt = crypto.getRandomValues(new Uint8Array(16)); return `pbkdf2$${b64(salt)}$${b64(await pbkdf2(pass, salt))}`; };
  const verifyPassword = async (pass, stored) => { const [alg, s, k] = String(stored).split('$'); if (alg !== 'pbkdf2') return false; return b64(await pbkdf2(pass, unb64(s))) === k; };

  /* ---------- server driver */
  async function call(method, url, body) {
    const r = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    let data = {}; try { data = await r.json(); } catch (e) {}
    if (!r.ok) { const err = new Error(data.error || 'server'); err.code = data.error || 'server'; err.status = r.status; throw err; }
    return data;
  }
  const remote = {
    mode: 'server',
    catalog: () => call('GET', 'api/catalog'),
    me: () => call('GET', 'api/me'),
    signup: (b) => call('POST', 'api/auth/signup', b),
    login: (b) => call('POST', 'api/auth/login', b),
    logout: () => call('POST', 'api/auth/logout', {}),
    order: (b) => call('POST', 'api/orders', b),
    postDish: (b) => call('POST', 'api/dishes', b),
    deleteMe: () => call('DELETE', 'api/me'),
  };

  /* ---------- in-browser driver: same rules, stored in this browser only */
  const KEY = 'gm-db-v1', SKEY = 'gm-local-session';
  const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 1) return d; } catch (e) {} return CORE.fresh(SEED); };
  const store = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const sess = { get() { try { return localStorage.getItem(SKEY); } catch (e) { return null; } }, set(v) { try { v ? localStorage.setItem(SKEY, v) : localStorage.removeItem(SKEY); } catch (e) {} } };
  const wrap = async (fn) => { try { return await fn(); } catch (e) { if (e instanceof CORE.ApiError) { const err = new Error(e.code); err.code = e.code; err.status = e.status; throw err; } throw e; } };
  const delay = (ms) => new Promise(r => setTimeout(r, ms));
  function who(db) { const id = sess.get(); return id && db.users[id] || null; }
  const local = {
    mode: 'local',
    catalog: async () => { const db = load(); const c = CORE.catalog(db); store(db); return c; },
    me: async () => { const db = load(); const u = who(db); return { user: CORE.publicUser(u), orders: CORE.myOrders(db, u) }; },
    signup: (b) => wrap(async () => { await delay(250); const db = load(); const u = await CORE.signup(db, b, hashPassword, rid); store(db); sess.set(u.id); return { user: CORE.publicUser(u) }; }),
    login: (b) => wrap(async () => { await delay(250); const db = load(); const u = await CORE.login(db, b, verifyPassword); sess.set(u.id); return { user: CORE.publicUser(u) }; }),
    logout: async () => { sess.set(null); return { ok: true }; },
    order: (b) => wrap(async () => { await delay(900); const db = load(); const o = CORE.order(db, who(db), b, rnd); store(db); return { order: o }; }),
    postDish: (b) => wrap(async () => { await delay(400); const db = load(); const d = CORE.postDish(db, who(db), b, SEED, rid, rnd); store(db); return { dish: d, seller: db.sellers[d.seller] }; }),
    deleteMe: (b) => wrap(async () => { const db = load(); CORE.deleteUser(db, who(db)); store(db); sess.set(null); return { ok: true }; }),
  };

  const API = { driver: local, get mode() { return API.driver.mode; } };
  API.init = async () => {
    if (/\.github\.io$/.test(location.hostname)) return API.mode; // static hosting, no server to ask
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
      const r = await fetch('api/health', { cache: 'no-store', signal: ctl.signal }); clearTimeout(t);
      if (r.ok && /json/.test(r.headers.get('content-type') || '') && (await r.json()).ok) API.driver = remote;
    } catch (e) {}
    return API.mode;
  };
  ['catalog', 'me', 'signup', 'login', 'logout', 'order', 'postDish', 'deleteMe'].forEach(k => { API[k] = (...a) => API.driver[k](...a); });
  root.GM_API = API;
})(window);
