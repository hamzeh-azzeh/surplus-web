/* ------------------------------------------------------------------
   ACCOUNTS: register, sign in, roles, approval, favourites, history.

   Passwords are never stored. Only a salted PBKDF2 hash is kept.
   This demo keeps accounts in this browser, so they do not follow a
   person to another device. A public launch needs the same functions on
   the server (endpoints are named above each one), because browser code
   can be changed by its user and must not be trusted to check roles.
   ------------------------------------------------------------------ */
(() => {
  const USERS = "surplus-users-v1", SESSION = "surplus-session-v1";
  const DAY = 86400000, ROUNDS = 600000;
  const ROLES = ["buyer", "shop", "partner"]; // admin can never be chosen at sign-up
  let memory = null, tabSession = null;       // used when browser storage is blocked

  const fail = code => { throw Object.assign(new Error(code), { code }); };
  const both = (en, ar) => ({ en, ar });
  const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
  const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
  const changed = () => window.dispatchEvent(new Event("authchange"));
  const mail = e => String(e).trim().toLowerCase();

  /* ---------- Storage ---------- */
  function samples() {
    const now = Date.now(), base = { sample: true, status: "active", favs: [], history: [], invited: 0, seen: 0, createdAt: now - 40 * DAY };
    const h = (cat, title, days, price, was, gift = false) => ({ cat, title, at: now - days * DAY, price, was, gift });
    return [
      { ...base, id: "sample-buyer", role: "buyer", name: both("Lina (sample)", "لينا (تجريبي)"), email: "buyer@example.com", area: both("Jabal Amman", "جبل عمّان"), code: "LINA24", favs: ["bakery"], invited: 2, history: [
        h("bread", both("Bread and pastry box", "صندوق خبز ومعجنات"), 1, 1.5, 4), h("produce", both("Fruit and veg box", "صندوق خضار وفواكه"), 4, 1.75, 4.5),
        h("sweets", both("Mixed sweets tray", "صينية حلويات مشكلة"), 9, 2.5, 6), h("meal", both("Cooked meal box", "صندوق وجبة مطبوخة"), 13, 2.25, 5.5, true),
        h("bread", both("Sesame ka’ak box", "صندوق كعك بالسمسم"), 20, 1, 2.5)] },
      { ...base, id: "sample-shop", role: "shop", shopId: "bakery", org: both("Sample Bakery", "مخبز تجريبي"), name: both("Sami (sample)", "سامي (تجريبي)"), email: "shop@example.com", area: both("Jabal Amman", "جبل عمّان"), code: "SAMI24" },
      { ...base, id: "sample-partner", role: "partner", org: both("Sample partner organisation", "جهة شريكة تجريبية"), name: both("Rana (sample)", "رنا (تجريبي)"), email: "partner@example.com", area: both("East Amman", "شرق عمّان"), code: "RANA24" },
      { ...base, id: "sample-admin", role: "admin", name: both("Admin (sample)", "المشرف (تجريبي)"), email: "admin@example.com", area: both("Amman", "عمّان"), code: "ADMN24" },
      { ...base, id: "sample-pending", role: "shop", status: "pending", shopId: "sample-pending", org: both("Sample Corner Café", "مقهى الزاوية التجريبي"), name: both("Omar (sample)", "عمر (تجريبي)"), email: "cafe@example.com", area: both("Al-Weibdeh", "اللويبدة"), code: "OMAR24", createdAt: now - DAY }
    ];
  }
  function load() {
    let list = memory;
    try { list = JSON.parse(localStorage.getItem(USERS)) || memory; } catch (e) { /* storage blocked */ }
    if (!Array.isArray(list)) { list = samples(); save(list); }
    return list;
  }
  function save(list) {
    memory = list;
    try { localStorage.setItem(USERS, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
  }
  function edit(id, change) {
    const list = load(), u = list.find(x => x.id === id);
    if (u) { change(u); save(list); changed(); }
    return u;
  }
  addEventListener("storage", e => { if (e.key === USERS || e.key === SESSION) changed(); });

  /* ---------- Session ----------
     "Keep me signed in" off: this tab only, so two tabs can hold two roles.
     "Keep me signed in" on: this browser, for 30 days. */
  function session() {
    let s = tabSession;
    try { s = JSON.parse(sessionStorage.getItem(SESSION)) || JSON.parse(localStorage.getItem(SESSION)) || tabSession; } catch (e) { /* storage blocked */ }
    return s && s.exp > Date.now() ? s : null;
  }
  function startSession(id, keep) {
    const s = { id, exp: Date.now() + (keep ? 30 : 1) * DAY };
    tabSession = s;
    try {
      sessionStorage.removeItem(SESSION);
      (keep ? localStorage : sessionStorage).setItem(SESSION, JSON.stringify(s));
    } catch (e) { /* storage blocked */ }
    changed();
  }
  function endSession() {
    const s = session(); tabSession = null;
    try {
      sessionStorage.removeItem(SESSION);
      const kept = JSON.parse(localStorage.getItem(SESSION));
      if (kept && s && kept.id === s.id) localStorage.removeItem(SESSION);
    } catch (e) { /* storage blocked */ }
    changed();
  }

  /* ---------- Passwords ---------- */
  async function hash(password, salt) {
    if (!window.crypto?.subtle) fail("insecure"); // browsers allow this on https and localhost only
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: ROUNDS }, key, 256));
  }
  const COMMON = /^(password|12345678|qwerty|abc12345|iloveyou|11111111)/i;
  const strength = p => p.length < 8 || COMMON.test(p) ? 0 : 1 + (p.length >= 12) + (/\p{L}/u.test(p) && /\d/.test(p) && /[^\p{L}\d]/u.test(p) ? 1 : 0);

  const publicUser = u => {
    if (!u) return null;
    const { hash: a, salt: b, fails: c, lockUntil: d, ...rest } = u;
    return JSON.parse(JSON.stringify({ ...rest, hasPassword: !!a }));
  };

  Object.assign(window.API, {
    passwordStrength: strength,

    // GET /me
    me() { const s = session(); return s ? publicUser(load().find(u => u.id === s.id)) : null; },

    // Used by store.js before every protected action
    need(...roles) {
      const u = API.me();
      if (!u) fail("signin");
      if (roles.length && !roles.includes(u.role)) fail("forbidden");
      if (u.status !== "active") fail("pending");
      return u;
    },

    // POST /auth/register   Shops and partners wait for an admin.
    async register({ role, name, email, password, area, org, invite }) {
      if (!ROLES.includes(role)) fail("forbidden");
      email = mail(email);
      if (!strength(password)) fail("weak");
      if (load().some(u => u.email === email)) fail("exists");
      const salt = random(16), digest = await hash(password, salt), list = load(), id = "u" + random(8);
      if (list.some(u => u.email === email)) fail("exists");
      const inviter = invite && list.find(u => u.code === invite);
      if (inviter) inviter.invited++;
      list.push({
        id, role, name: name.trim(), email, area: area.trim(), org: role === "buyer" ? undefined : org.trim(), shopId: role === "shop" ? id : undefined,
        status: role === "buyer" ? "active" : "pending", salt, hash: digest, code: random(4).toUpperCase(),
        favs: [], history: [], invited: 0, seen: Date.now(), createdAt: Date.now()
      });
      save(list); startSession(id, false);
      return API.me();
    },

    // POST /auth/login   Five wrong passwords pause the account for one minute.
    async login({ email, password, keep }) {
      const u = load().find(x => x.email === mail(email));
      if (u?.lockUntil > Date.now()) fail("locked");
      const digest = await hash(password, u?.salt || "no-such-account"); // same work either way
      if (!u || !u.hash || digest !== u.hash) {
        if (u) edit(u.id, x => { x.fails = (x.fails || 0) + 1; if (x.fails >= 5) { x.fails = 0; x.lockUntil = Date.now() + 60000; } });
        fail("badlogin");
      }
      edit(u.id, x => { x.fails = 0; delete x.lockUntil; });
      startSession(u.id, keep);
      return API.me();
    },

    // Demo only. Remove together with samples() before launch.
    sampleLogin(role) { startSession("sample-" + role, false); return API.me(); },

    // POST /auth/logout
    logout() { endSession(); },

    // PATCH /me
    async updateProfile({ name, area }) { const u = API.me() || fail("signin"); edit(u.id, x => { x.name = name.trim(); x.area = area.trim(); }); },
    async changePassword(oldPass, newPass) {
      const me = API.me() || fail("signin"), u = load().find(x => x.id === me.id);
      if (!u.hash || await hash(oldPass, u.salt) !== u.hash) fail("badpass");
      if (!strength(newPass)) fail("weak");
      const salt = random(16), digest = await hash(newPass, salt);
      edit(u.id, x => { x.salt = salt; x.hash = digest; });
    },

    // DELETE /me   Removes the account with its orders and listings.
    async deleteAccount() {
      const u = API.me() || fail("signin");
      if (u.sample) fail("sample");
      const db = API._db.read();
      for (const r of db.orders.filter(r => r.userId === u.id && r.status === "reserved")) {
        const o = db.offers.find(o => o.id === r.offerId && o.endsAt === r.offer.endsAt); if (o) o.qty++;
      }
      db.orders = db.orders.filter(r => r.userId !== u.id);
      db.donations = db.donations.filter(d => d.userId !== u.id || d.status !== "offered");
      if (u.shopId) db.offers = db.offers.filter(o => o.shopId !== u.shopId);
      save(load().filter(x => x.id !== u.id)); endSession(); API._db.write(db);
    },

    // PUT /me/favourites/{shopId}
    async toggleFavourite(shopId) {
      const u = API.me() || fail("signin"), on = !u.favs.includes(shopId);
      edit(u.id, x => { x.favs = on ? [...x.favs, shopId] : x.favs.filter(s => s !== shopId); });
      return on;
    },

    // GET /me/alerts   Open offers from favourite shops that are new to this person
    async getAlerts() {
      const u = API.me(); if (!u) return [];
      return (await API.getOffers()).filter(o => u.favs.includes(o.shopId) && o.qty > 0 && o.createdAt > u.seen);
    },
    markAlertsSeen() { const u = API.me(); if (u) edit(u.id, x => { x.seen = Date.now(); }); },

    // Called when a box is collected or a gift is delivered
    _credit(userId, offer, gift) {
      edit(userId, x => { x.history.unshift({ cat: offer.cat, art: offer.art, title: offer.title, at: Date.now(), price: offer.price, was: offer.was, gift }); });
    },

    // GET /admin/users, PATCH /admin/users/{id}
    async adminUsers() { API.need("admin"); return load().map(publicUser); },
    async adminDecide(id, status) {
      API.need("admin");
      if (!["active", "refused"].includes(status)) fail("forbidden");
      edit(id, x => { if (x.role !== "admin") x.status = status; });
    },

    _resetSamples() { save([...samples(), ...load().filter(u => !u.sample)]); changed(); }
  });
})();
