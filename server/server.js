/* Grannmat light backend. Node built-ins only, no dependencies.
   Serves ../site and a small JSON API. Data lives in server/data/db.json.
   Run:  node server/server.js        (PORT=5182 by default)
   Behind a proxy or tunnel set TRUST_PROXY=1 so rate limits use the real client address. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PORT = +process.env.PORT || 5182;
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const SEED = require(path.join(ROOT, 'data.js'));
const CORE = require(path.join(ROOT, 'core.js'));
const SESSION_DAYS = 30;

/* ---------------- storage */
fs.mkdirSync(DATA_DIR, { recursive: true });
let db;
try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { db = CORE.fresh(SEED); }
db.sessions = db.sessions || {};
let saveT = null;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFile(tmp, JSON.stringify(db), (e) => { if (e) return console.error('save failed', e.code); fs.rename(tmp, DB_FILE, (e2) => e2 && console.error('rename failed', e2.code)); });
  }, 150);
}

/* ---------------- crypto helpers */
const rid = (n) => crypto.randomBytes(n).toString('base64url');
const rnd = () => crypto.randomInt(0, 1e9) / 1e9;
async function hashPassword(pass) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pass, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
async function verifyPassword(pass, stored) {
  const [alg, s, k] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const key = await scrypt(pass, Buffer.from(s, 'base64'), 64, { N: 16384, r: 8, p: 1 });
  const want = Buffer.from(k, 'base64');
  return want.length === key.length && crypto.timingSafeEqual(want, key);
}
const tokenKey = (t) => crypto.createHash('sha256').update(t).digest('hex'); // only the hash is stored

/* ---------------- rate limits (single process, in memory) */
const buckets = new Map();
function limited(key, max, windowMs) {
  const now = Date.now(); let b = buckets.get(key);
  if (!b || b.reset < now) { b = { n: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.n += 1; return b.n > max;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k); }, 60000).unref();
const clientIp = (req) => (TRUST_PROXY && (req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim())) || req.socket.remoteAddress || '?';

/* ---------------- http helpers */
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' https://unpkg.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com",
    "font-src 'self' https://fonts.gstatic.com https://unpkg.com",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};
const isHttps = (req) => req.socket.encrypted || (TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https');
function send(res, status, body, extra = {}) {
  const data = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(data);
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return reject(new CORE.ApiError(415, 'json_only'));
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 16 * 1024) { reject(new CORE.ApiError(413, 'too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { reject(new CORE.ApiError(400, 'bad_json')); } });
    req.on('error', reject);
  });
}
function cookies(req) {
  const out = {}; String(req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); }); return out;
}
function sessionCookie(req, token, maxAge) {
  return `gm_sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
}
function currentUser(req) {
  const t = cookies(req).gm_sid; if (!t || t.length > 100) return null;
  const s = db.sessions[tokenKey(t)];
  if (!s || s.exp < Date.now()) return null;
  return db.users[s.user] || null;
}
function startSession(req, user) {
  const token = rid(32);
  db.sessions[tokenKey(token)] = { user: user.id, exp: Date.now() + SESSION_DAYS * 864e5 };
  return sessionCookie(req, token, SESSION_DAYS * 86400);
}
// Cross-site POSTs: browsers send Origin; it must match our own host.
function sameOrigin(req) {
  const o = req.headers.origin; if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

/* ---------------- API */
async function api(req, res, url) {
  const ip = clientIp(req), m = req.method, p = url.pathname;
  if (limited('all:' + ip, 300, 60000)) return send(res, 429, { error: 'rate' });
  if (m !== 'GET' && !sameOrigin(req)) return send(res, 403, { error: 'origin' });
  const user = currentUser(req);
  try {
    if (m === 'GET' && p === '/api/health') return send(res, 200, { ok: true, mode: 'server' });
    if (m === 'GET' && p === '/api/catalog') return send(res, 200, CORE.catalog(db));
    if (m === 'GET' && p === '/api/me') return send(res, 200, { user: CORE.publicUser(user), orders: CORE.myOrders(db, user) });
    if (m === 'POST' && (p === '/api/auth/signup' || p === '/api/auth/login')) {
      if (limited('auth:' + ip, 10, 15 * 60000)) return send(res, 429, { error: 'rate' });
      const body = await readJson(req);
      const u = p.endsWith('signup') ? await CORE.signup(db, body, hashPassword, rid) : await CORE.login(db, body, verifyPassword);
      const cookie = startSession(req, u); save();
      return send(res, 200, { user: CORE.publicUser(u) }, { 'Set-Cookie': cookie });
    }
    if (m === 'POST' && p === '/api/auth/logout') {
      const t = cookies(req).gm_sid; if (t) delete db.sessions[tokenKey(t)]; save();
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
    }
    if (m === 'POST' && p === '/api/orders') { const o = CORE.order(db, user, await readJson(req), rnd); save(); return send(res, 201, { order: o }); }
    if (m === 'POST' && p === '/api/dishes') {
      if (user && limited('post:' + user.id, 20, 3600000)) return send(res, 429, { error: 'rate' });
      const d = CORE.postDish(db, user, await readJson(req), SEED, rid, rnd); save(); return send(res, 201, { dish: d, seller: db.sellers[d.seller] && { ...db.sellers[d.seller] } });
    }
    if (m === 'DELETE' && p === '/api/me') {
      CORE.deleteUser(db, user);
      Object.keys(db.sessions).forEach(k => { if (db.sessions[k].user === (user && user.id)) delete db.sessions[k]; });
      save(); return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
    }
    return send(res, 404, { error: 'not_found' });
  } catch (e) {
    if (e instanceof CORE.ApiError) return send(res, e.status, { error: e.code });
    console.error('api error', m, p, e && e.message);
    return send(res, 500, { error: 'server' });
  }
}

/* ---------------- static files */
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.glb': 'model/gltf-binary' };
function serveStatic(req, res, url) {
  let rel; try { rel = decodeURIComponent(url.pathname); } catch { rel = '/'; }
  // the GitHub Pages copy lives under /grannmat/, keep its links working here too
  if (rel === '/grannmat' || rel.startsWith('/grannmat/')) { res.writeHead(301, { ...SECURITY_HEADERS, Location: rel.slice(9) || '/' }); return res.end(); }
  if (rel.endsWith('/')) rel += 'index.html';
  const norm = path.posix.normalize(rel);
  // never serve the server code, its data (password hashes, sessions) or dotfiles
  if (/^\/(server|\.git)(\/|$)/i.test(norm) || /\/\./.test(norm)) return send(res, 404, { error: 'not_found' });
  const file = path.resolve(ROOT, '.' + norm);
  if (!file.startsWith(ROOT + path.sep)) return send(res, 403, { error: 'forbidden' });
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(path.join(ROOT, '404.html')).pipe(res);
    }
    const ext = path.extname(file);
    const headers = { ...SECURITY_HEADERS, 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': /^\.(webp|png|jpg|glb)$/.test(ext) ? 'public, max-age=86400' : 'no-cache', Vary: 'Accept-Encoding' };
    // text and 3D models shrink a lot with gzip (the box models go from 430 KB to about 85 KB)
    if (/^\.(html|css|js|json|svg|glb|webmanifest|txt)$/.test(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip' });
      return fs.createReadStream(file).pipe(zlib.createGzip({ level: 6 })).pipe(res);
    }
    res.writeHead(200, headers);
    fs.createReadStream(file).pipe(res);
  });
}

// When the app lives under a sub path (cPanel: su.acm.org/grannmat) set BASE_PATH=/grannmat.
const BASE = (process.env.BASE_PATH || '').replace(/\/+$/, '');
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  if (BASE) {
    if (url.pathname === BASE) { res.writeHead(301, { ...SECURITY_HEADERS, Location: BASE + '/' + url.search }); return res.end(); }
    if (url.pathname.startsWith(BASE + '/')) url.pathname = url.pathname.slice(BASE.length);
  }
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method' });
  serveStatic(req, res, url);
});
server.requestTimeout = 15000;
server.headersTimeout = 10000;
server.listen(PORT, () => console.log(`Grannmat on http://localhost:${PORT}`));
