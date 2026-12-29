/* ------------------------------------------------------------------
   DATA LAYER. Every page talks to the data only through window.API.
   Accounts are in auth.js. API.need("shop") stops anyone without that role.

   Today it is a demo: data lives in this browser (localStorage), so an
   offer published in the dashboard shows up on the home page, and a code
   reserved there can be verified in the dashboard.

   To connect the real backend, replace the body of each function with a
   fetch() to the endpoint named above it. The pages will not need changes.
   ------------------------------------------------------------------ */
(() => {
  const KEY = "surplus-demo-v2";
  const MIN = 60000, HOUR = 60 * MIN;
  let memory = null; // used when localStorage is blocked

  const both = (en, ar) => ({ en, ar });
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function seed() {
    const now = Date.now();
    const offer = (id, shopId, shop, area, cat, title, qty, total, price, was, km, madeH, startM, endM, storage, allergens, art) => ({
      id, art, shopId, shop, area, cat, title, qty, total, price, was, km, storage, allergens, seed: true, createdAt: now,
      madeAt: now - madeH * HOUR, startsAt: now + startM * MIN, endsAt: now + endM * MIN,
      windowMin: endM - startM, status: "open", collected: 0
    });
    const bakery = both("Sample Bakery", "مخبز تجريبي");
    return {
      seededAt: now,
      offers: [
        offer("bread-box", "bakery", bakery, both("Jabal Amman", "جبل عمّان"), "bread", both("Bread and pastry box", "صندوق خبز ومعجنات"), 3, 8, 1.5, 4, 0.6, 9, -20, 40, "room", ["wheat", "milk", "sesame"]),
        offer("cooked-meal", "kitchen", both("Sample Kitchen", "مطبخ تجريبي"), both("Al-Weibdeh", "اللويبدة"), "meal", both("Cooked meal box", "صندوق وجبة مطبوخة"), 5, 6, 2.25, 5.5, 1.2, 3, 0, 120, "hot", ["milk", "nuts"]),
        offer("fruit-veg", "market", both("Sample Market", "سوق تجريبي"), both("Shmeisani", "الشميساني"), "produce", both("Fruit and veg box", "صندوق خضار وفواكه"), 2, 10, 1.75, 4.5, 2, 12, 30, 180, "room", []),
        offer("sweets-tray", "sweets", both("Sample Sweets", "حلويات تجريبية"), both("Sweifieh", "الصويفية"), "sweets", both("Mixed sweets tray", "صينية حلويات مشكلة"), 4, 7, 2.5, 6, 3.4, 8, 0, 95, "room", ["wheat", "nuts", "milk"]),
        offer("sandwich-box", "cafe", both("Sample Café", "مقهى تجريبي"), both("Abdoun", "عبدون"), "meal", both("Sandwich and salad box", "صندوق ساندويش وسلطة"), 1, 5, 1.95, 4.75, 2.8, 5, -10, 62, "chilled", ["wheat", "eggs", "milk"], "sandwich"),
        offer("ring-box", "bakery", bakery, both("Jabal Amman", "جبل عمّان"), "bread", both("Sesame ka’ak box", "صندوق كعك بالسمسم"), 6, 10, 1, 2.5, 0.6, 7, 0, 150, "room", ["wheat", "sesame"])
      ],
      orders: [
        { id: "seed-order", code: "482160", offerId: "bread-box", status: "reserved", gift: false, at: now - 12 * MIN }
      ].map(r => ({ ...r, seed: true, offer: { title: both("Bread and pastry box", "صندوق خبز ومعجنات"), shop: bakery, shopId: "bakery", cat: "bread", price: 1.5, was: 4, endsAt: now + 40 * MIN } })),
      donations: [
        { id: "d1", shop: both("Sample Hotel", "فندق تجريبي"), area: both("Fifth Circle", "الدوار الخامس"), title: both("Rice and vegetable trays", "صواني أرز وخضار"), cat: "meal", qty: 14, storage: "hot", allergens: ["milk"], madeAt: now - 2 * HOUR, useBy: now + 100 * MIN, status: "offered", at: now - 9 * MIN },
        { id: "d2", shop: both("Sample Market", "سوق تجريبي"), area: both("Shmeisani", "الشميساني"), title: both("Fruit crates", "صناديق فواكه"), cat: "produce", qty: 6, storage: "room", allergens: [], madeAt: now - 14 * HOUR, useBy: now + 10 * HOUR, status: "accepted", at: now - 50 * MIN },
        { id: "d3", shop: bakery, area: both("Jabal Amman", "جبل عمّان"), title: both("Flatbread bags", "أكياس خبز"), cat: "bread", qty: 9, storage: "room", allergens: ["wheat"], madeAt: now - 20 * HOUR, useBy: now + 4 * HOUR, status: "delivered", place: both("Community kitchen, East Amman", "مطبخ مجتمعي، شرق عمّان"), receiver: "R.K.", at: now - 3 * HOUR, deliveredAt: now - HOUR }
      ].map(d => ({ ...d, seed: true })),
      needs: [
        { id: "n1", cat: "bread", qty: 20, place: both("Family centre, Marka", "مركز أسري، ماركا"), when: "evening" },
        { id: "n2", cat: "meal", qty: 30, place: both("Community kitchen, East Amman", "مطبخ مجتمعي، شرق عمّان"), when: "today" }
      ].map(n => ({ ...n, seed: true }))
    };
  }

  function read() {
    let db = memory;
    try { db = JSON.parse(localStorage.getItem(KEY)) || memory; } catch (e) { /* storage blocked */ }
    if (!db || !Array.isArray(db.offers)) { db = seed(); persist(db); }
    // Sample offers are only useful while they are open, so renew them after 3 hours.
    // Everything people added themselves is kept.
    else if (Date.now() - db.seededAt > 3 * HOUR) {
      const fresh = seed(), own = k => db[k].filter(x => !x.seed);
      db = { seededAt: fresh.seededAt, ...Object.fromEntries(["offers", "orders", "donations", "needs"].map(k => [k, [...own(k), ...fresh[k]]])) };
      persist(db);
    }
    return db;
  }
  function persist(db) {
    memory = db;
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage blocked */ }
  }
  function write(db) { persist(db); window.dispatchEvent(new Event("datachange")); }
  addEventListener("storage", e => { if (e.key === KEY) window.dispatchEvent(new Event("datachange")); });

  const fail = code => { throw Object.assign(new Error(code), { code }); };
  const isOpen = o => o.status === "open" && o.endsAt > Date.now();
  // The listing an order came from, if it is still the same one
  const live = (db, r) => db.offers.find(o => o.id === r.offerId && o.endsAt === r.offer.endsAt);
  const copy = v => JSON.parse(JSON.stringify(v));

  window.API = {
    _db: { read, write },

    // GET /offers?near=
    async getOffers() { return copy(read().offers.filter(isOpen)); },

    // GET /shops/{id}/offers
    async getShopOffers(shopId) { return copy(read().offers.filter(o => o.shopId === shopId)); },

    // POST /offers
    async createOffer(data) {
      const u = API.need("shop"), db = read();
      const o = { ...data, id: uid("o"), shopId: u.shopId, shop: u.org, area: u.area, total: data.qty, status: "open", collected: 0, createdAt: Date.now() };
      db.offers.unshift(o); write(db); return copy(o);
    },

    // POST /orders   The server must reduce stock atomically.
    async createOrder(offerId, { gift = false } = {}) {
      const u = API.need(), db = read(), o = db.offers.find(x => x.id === offerId);
      if (!o || !isOpen(o)) fail("closed");
      if (o.qty < 1) fail("soldout");
      o.qty--;
      let code;
      do { code = String(Math.floor(100000 + Math.random() * 900000)); } while (db.orders.some(x => x.code === code));
      const order = { id: uid("r"), code, offerId, status: "reserved", userId: u.id, gift, at: Date.now(), offer: copy(o) };
      db.orders.unshift(order);
      if (gift) db.donations.unshift({
        id: uid("d"), orderId: order.id, userId: u.id, gift: true, shop: o.shop, area: o.area, title: o.title, cat: o.cat, art: o.art, qty: 1,
        storage: o.storage, allergens: o.allergens, madeAt: o.madeAt, useBy: o.endsAt, status: "offered", at: Date.now()
      });
      write(db); return copy(order);
    },

    // GET /orders
    async getMyOrders() {
      const u = API.me(); if (!u) return [];
      return copy(read().orders.filter(r => r.userId === u.id).map(r =>
        ({ ...r, status: r.status === "reserved" && !r.gift && r.offer.endsAt < Date.now() ? "expired" : r.status })));
    },

    // POST /orders/{id}/cancel
    async cancelOrder(id) {
      const u = API.need(), db = read(), r = db.orders.find(x => x.id === id && x.userId === u.id);
      if (!r || r.status !== "reserved") fail("closed");
      if (r.gift && db.donations.some(d => d.orderId === id && d.status !== "offered")) fail("closed");
      r.status = "cancelled";
      const o = live(db, r); if (o) o.qty++;
      db.donations = db.donations.filter(d => d.orderId !== id);
      write(db);
    },

    // POST /pickups/verify   One use only. The server must check the code.
    async verifyPickup(code) {
      const u = API.need("shop"), db = read(), r = db.orders.find(x => x.code === String(code).replace(/\D/g, ""));
      if (!r) fail("unknown");
      if (r.offer.shopId !== u.shopId) fail("othershop");
      if (r.status === "collected") fail("used");
      if (r.status === "cancelled") fail("cancelled");
      if (r.gift) fail("gift");
      if (r.offer.endsAt < Date.now()) fail("expired");
      r.status = "collected"; r.collectedAt = Date.now();
      const o = live(db, r); if (o) o.collected++;
      write(db);
      if (r.userId) API._credit(r.userId, r.offer, false);
      return copy(r);
    },

    // POST /donations   Closes the listing and offers what is left to the partner.
    async createDonation(offerId) {
      const u = API.need("shop"), db = read(), o = db.offers.find(x => x.id === offerId && x.shopId === u.shopId);
      if (!o || o.status !== "open" || o.qty < 1) fail("closed");
      const d = {
        id: uid("d"), shop: o.shop, area: o.area, title: o.title, cat: o.cat, art: o.art, qty: o.qty, storage: o.storage,
        allergens: o.allergens, madeAt: o.madeAt, useBy: Math.max(o.endsAt, Date.now()) + HOUR, status: "offered", at: Date.now()
      };
      db.donations.unshift(d); o.status = "donated"; o.donated = o.qty; o.qty = 0;
      write(db); return copy(d);
    },

    // GET /donations
    async getDonations() { return copy(read().donations); },

    // PATCH /donations/{id}
    async updateDonation(id, patch) {
      API.need("partner");
      const db = read(), d = db.donations.find(x => x.id === id);
      const allowed = { offered: ["accepted", "refused"], accepted: ["delivered"] };
      if (!d || !(allowed[d.status] || []).includes(patch.status)) fail("closed");
      if (patch.status === "accepted" && d.useBy < Date.now()) fail("expired");
      Object.assign(d, patch);
      if (patch.status === "delivered") d.deliveredAt = Date.now();
      const order = d.orderId && db.orders.find(r => r.id === d.orderId);
      if (order && patch.status === "delivered") order.status = "collected";
      if (order && patch.status === "refused") {
        order.status = "cancelled";
        const o = live(db, order); if (o) o.qty++;
      }
      write(db);
      if (order && patch.status === "delivered") API._credit(order.userId, order.offer, true);
      return copy(d);
    },

    // GET /needs, POST /needs, DELETE /needs/{id}
    async getNeeds() { return copy(read().needs); },
    async createNeed(n) { API.need("partner"); const db = read(); db.needs.unshift({ ...n, id: uid("n") }); write(db); },
    async deleteNeed(id) { API.need("partner"); const db = read(); db.needs = db.needs.filter(n => n.id !== id); write(db); },

    // GET /shops/{id}/stats   Four sample weeks of unsold items per weekday (Sat to Fri).
    async getShopStats() {
      return {
        days: ["sat", "sun", "mon", "tue", "wed", "thu", "fri"],
        products: {
          bread:    { made: [90, 90, 90, 90, 90, 110, 70], unsold: [[9, 19, 7, 10, 8, 12, 6], [8, 21, 6, 9, 7, 11, 5], [10, 17, 8, 11, 8, 13, 6], [9, 19, 7, 10, 9, 12, 7]] },
          pastries: { made: [60, 50, 50, 50, 50, 70, 45], unsold: [[5, 8, 4, 5, 6, 9, 3], [6, 7, 5, 4, 7, 11, 4], [4, 9, 4, 6, 5, 10, 3], [5, 8, 3, 5, 6, 10, 2]] },
          kaak:     { made: [40, 40, 40, 40, 40, 50, 30], unsold: [[3, 5, 3, 4, 6, 4, 2], [4, 6, 2, 3, 7, 5, 3], [3, 4, 3, 4, 8, 4, 2], [2, 5, 4, 5, 7, 3, 1]] }
        }
      };
    },

    // GET /impact   Counts collected boxes and delivered donations only.
    async getImpact() {
      const db = read();
      return {
        collected: db.orders.filter(r => r.status === "collected" && !r.gift).length,
        delivered: db.donations.filter(d => d.status === "delivered").reduce((s, d) => s + d.qty, 0)
      };
    },

    async resetDemo() { API._resetSamples(); write(seed()); }
  };
})();
