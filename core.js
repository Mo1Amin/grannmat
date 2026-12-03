/* Grannmat business rules, shared by the Node server and the in-browser fallback.
   Pure functions over a plain db object; hashing and randomness are injected by the caller. */
(function (root) {
  const MIN = 60000;
  class ApiError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
  const fail = (status, code) => { throw new ApiError(status, code); };
  const isStr = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
  const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const isEmail = (v) => typeof v === 'string' && v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  // control characters go; < and > stay as text and are escaped wherever they are rendered
  const clean = (v) => String(v).trim().replace(/[\u0000-\u001f\u007f]/g, '');

  function fresh(seed, now = Date.now()) {
    return {
      v: 1,
      users: {},
      orders: [],
      sellers: JSON.parse(JSON.stringify(seed.sellers)),
      dishes: seed.dishes.map(d => ({ ...JSON.parse(JSON.stringify(d)), left: d.portions, exp: d.expMin ? now + d.expMin * MIN : undefined })),
    };
  }
  // Demo loop: surplus food whose time ran out comes back, so the page never goes empty.
  function refresh(db, now = Date.now()) {
    db.dishes.forEach(d => { if (d.expMin && d.exp < now) { d.exp = now + d.expMin * MIN; d.left = d.portions; } });
  }
  function publicUser(u) { return u ? { id: u.id, name: u.name, email: u.email, since: u.since } : null; }
  function catalog(db, now) {
    refresh(db, now);
    const sellers = {};
    Object.entries(db.sellers).forEach(([k, s]) => { sellers[k] = { name: s.name, area: s.area, since: s.since, sold: s.sold, av: s.av }; });
    const dishes = db.dishes.map(({ expMin, owner, ...d }) => d);
    return { sellers, dishes };
  }

  async function signup(db, input, hashPassword, rid) {
    const name = input && input.name, email = input && input.email, pass = input && input.pass;
    if (!isStr(name, 1, 24)) fail(422, 'name');
    if (!isEmail(email)) fail(422, 'email');
    if (typeof pass !== 'string' || pass.length < 6 || pass.length > 128) fail(422, 'pass');
    const mail = email.trim().toLowerCase();
    if (Object.values(db.users).some(u => u.email === mail)) fail(409, 'email_taken');
    const id = rid(12);
    db.users[id] = { id, name: clean(name), email: mail, pw: await hashPassword(pass), since: new Date().getFullYear(), created: Date.now() };
    return db.users[id];
  }
  async function login(db, input, verifyPassword) {
    const email = input && input.email, pass = input && input.pass;
    if (!isEmail(email) || typeof pass !== 'string' || pass.length > 128) fail(401, 'bad_credentials');
    const u = Object.values(db.users).find(x => x.email === email.trim().toLowerCase());
    // same answer for a wrong email and a wrong password
    if (!u || !(await verifyPassword(pass, u.pw))) fail(401, 'bad_credentials');
    return u;
  }

  function order(db, user, input, rnd) {
    if (!user) fail(401, 'auth');
    const items = input && input.items;
    if (!Array.isArray(items) || items.length < 1 || items.length > 10) fail(422, 'items');
    refresh(db);
    const lines = items.map(it => {
      if (!it || !isStr(it.id, 1, 40) || !isInt(it.qty, 1, 20)) fail(422, 'items');
      const d = db.dishes.find(x => x.id === it.id);
      if (!d) fail(404, 'dish');
      if (d.owner === user.id) fail(409, 'own_dish');
      if (d.left < it.qty) fail(409, 'sold_out');
      return { d, qty: it.qty };
    });
    lines.forEach(({ d, qty }) => { d.left -= qty; const s = db.sellers[d.seller]; if (s) s.sold += qty; });
    const o = {
      id: 'o_' + Date.now().toString(36) + Math.floor(rnd() * 1e6).toString(36), user: user.id,
      items: lines.map(({ d, qty }) => ({ id: d.id, qty, price: d.price, name: d.name, img: d.img, slot: d.slot })),
      total: lines.reduce((s, { d, qty }) => s + d.price * qty, 0),
      code: 'GM ' + (1000 + Math.floor(rnd() * 9000)),
      seller: (db.sellers[lines[0].d.seller] || {}).name || '',
      created: Date.now(),
    };
    db.orders.push(o);
    return o;
  }
  function myOrders(db, user) { return user ? db.orders.filter(o => o.user === user.id).slice(-20).reverse() : []; }

  function postDish(db, user, input, seed, rid, rnd) {
    if (!user) fail(401, 'auth');
    const f = input || {};
    if (!isStr(f.name, 3, 60)) fail(422, 'name');
    if (f.desc != null && !isStr(f.desc, 0, 280)) fail(422, 'desc');
    if (!isInt(f.price, 0, 500)) fail(422, 'price');
    if (!isInt(f.portions, 1, 20)) fail(422, 'portions');
    if (!seed.images.includes(f.img)) fail(422, 'img');
    const area = seed.areas.find(a => a[0] === f.area); if (!area) fail(422, 'area');
    const tags = Array.isArray(f.tags) ? f.tags.filter(t => seed.tags.includes(t)).slice(0, 5) : [];
    const alg = Array.isArray(f.alg) ? f.alg.filter(t => seed.allergens.includes(t)).slice(0, 8) : [];
    const rada = f.rada === true;
    if (rada && !isInt(f.minutes, 30, 480)) fail(422, 'minutes');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.from || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.to || '')) fail(422, 'slot');
    if (db.dishes.filter(d => d.owner === user.id).length >= 10) fail(429, 'too_many');
    const key = 'u_' + user.id;
    if (!db.sellers[key]) db.sellers[key] = { name: user.name, area: area[0], since: user.since, sold: 0, av: '#C2352F' };
    const name = clean(f.name), desc = clean(f.desc || '');
    const d = {
      id: 'd_' + rid(8), owner: user.id, seller: key, img: f.img, price: f.price, portions: f.portions, left: f.portions,
      rating: 0, count: 0, dist: 150 + Math.floor(rnd() * 700), x: Math.round(area[1] + (rnd() - 0.5) * 120), y: Math.round(area[2] + (rnd() - 0.5) * 80),
      slot: `${f.from}–${f.to}`, tags, alg, name: [name, name], desc: [desc, desc], fresh: true,
    };
    if (rada) { d.rada = true; d.expMin = f.minutes; d.exp = Date.now() + f.minutes * MIN; if (f.price > 0) d.was = Math.round(f.price * 2.2); }
    db.dishes.unshift(d);
    const { expMin, owner, ...pub } = d;
    return pub;
  }

  function deleteUser(db, user) {
    if (!user) fail(401, 'auth');
    const key = 'u_' + user.id;
    db.dishes = db.dishes.filter(d => d.owner !== user.id);
    db.orders = db.orders.filter(o => o.user !== user.id);
    delete db.sellers[key];
    delete db.users[user.id];
  }

  const CORE = { ApiError, fresh, refresh, catalog, signup, login, order, myOrders, postDish, deleteUser, publicUser, isEmail };
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE; else root.GM_CORE = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
