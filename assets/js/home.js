/* Home page: offers, reservations, calculator, questions, sign-up. */
(() => {
  const { $, $$, esc, pick, t } = UI;
  const CATS = ["all", "favs", "bread", "meal", "produce", "sweets"];
  let cat = "all", openId = null;
  const modal = new bootstrap.Modal("#offer-modal");
  const drawer = bootstrap.Offcanvas.getOrCreateInstance("#pickups");

  /* ---------- Offers ---------- */
  const clock = o => {
    const urgent = o.endsAt - Date.now() < 45 * 60000;
    const pct = Math.min(100, Math.max(4, (o.endsAt - Date.now()) / 1800000 / (o.windowMin / 30) * 100));
    return `<div class="clock ${urgent ? "urgent" : ""}"><i style="--w:${pct}%"></i><span>${t("closesIn", { time: UI.left(o.endsAt) })}</span></div>`;
  };

  const heart = (o, favs) => { const on = favs.includes(o.shopId); return `<button class="heart ${on ? "on" : ""}" type="button" data-fav="${esc(o.shopId)}" aria-pressed="${on}" aria-label="${esc(t("favShop", { shop: pick(o.shop) }))}"><i class="bi bi-heart${on ? "-fill" : ""}" aria-hidden="true"></i></button>`; };

  async function drawOffers() {
    const all = await API.getOffers(), favs = API.me()?.favs || [];
    if (cat === "favs" && !favs.length) cat = "all";
    $("#cats").innerHTML = CATS.filter(c => c !== "favs" || favs.length).map(c => `<button type="button" class="chip" data-cat="${c}" aria-pressed="${c === cat}">${t("c_" + c)}</button>`).join("");
    const q = $("#q").value.trim().toLowerCase(), sort = $("#sort").value;
    const list = all.filter(o => (cat === "all" || (cat === "favs" ? favs.includes(o.shopId) : o.cat === cat)) &&
      (!q || [o.shop, o.area, o.title].flatMap(v => typeof v === "string" ? [v] : Object.values(v)).join(" ").toLowerCase().includes(q)))
      .sort((a, b) => (a.qty < 1) - (b.qty < 1) || (sort === "near" ? a.km - b.km : sort === "price" ? a.price - b.price : a.endsAt - b.endsAt));
    $("#result-count").textContent = t("results", { n: list.length });
    $("#offers").innerHTML = list.map(o => `
      <article class="offer ${o.qty < 1 ? "gone" : ""}">
        <div class="art">${UI.art(o.art || o.cat)}<span class="tag ${o.qty < 1 ? "" : "lime"}">${o.qty < 1 ? t("soldOut") : t("nLeft", { n: o.qty })}</span>${heart(o, favs)}</div>
        <div class="offer-text">
          <h3><button type="button" class="stretched-link" data-offer="${esc(o.id)}">${esc(pick(o.title))}</button></h3>
          <p>${esc(pick(o.shop))}${UI.sep()}${esc(pick(o.area))} · <bdi>${t("km", { n: o.km })}</bdi></p>
          <p class="price"><b>${UI.jd(o.price)}</b> <s><span class="visually-hidden">${t("usual")} </span>${UI.jd(o.was)}</s></p>
          ${clock(o)}
        </div>
      </article>`).join("") || `<div class="empty"><i class="bi bi-basket" aria-hidden="true"></i><h3>${t("noneTitle")}</h3><p>${t("noneText")}</p><button type="button" class="btn btn-outline-green" id="clear">${t("clear")}</button></div>`;
  }

  async function showOffer(id) {
    const o = (await API.getOffers()).find(x => x.id === id);
    if (!o) { UI.toast(t("err_closed"), "clock"); return; }
    openId = id;
    const off = Math.round((1 - o.price / o.was) * 100);
    $("#offer-body").innerHTML = `
      <div class="art big">${UI.art(o.art || o.cat)}<button class="btn-close" type="button" data-bs-dismiss="modal" aria-label="${t("close")}"></button></div>
      <div class="modal-body">
        <p class="where">${esc(pick(o.shop))}${UI.sep()}${esc(pick(o.area))}</p>
        <h2 class="h3" id="offer-title">${esc(pick(o.title))}</h2>
        <p class="price lg"><b>${UI.jd(o.price)}</b> <s>${UI.jd(o.was)}</s> <span class="tag lime">${t("off", { n: off })}</span></p>
        <h3 class="h6">${t("passport")}</h3>${UI.passport(o)}
        <p class="pickup"><i class="bi bi-clock" aria-hidden="true"></i> ${t("pickup")} <b><bdi>${UI.time(o.startsAt)} – ${UI.time(o.endsAt)}</bdi></b></p>
        ${clock(o)}
        <div class="actions">
          <button type="button" class="btn btn-green btn-lg" data-reserve="${esc(o.id)}" ${o.qty < 1 ? "disabled" : ""}>${o.qty < 1 ? t("soldOut") : t("reserve")}</button>
          <button type="button" class="btn btn-lime btn-lg" data-gift="${esc(o.id)}" ${o.qty < 1 ? "disabled" : ""}>${t("gift")}</button>
          <button type="button" class="btn btn-link" data-share="${esc(o.id)}"><i class="bi bi-share" aria-hidden="true"></i> ${t("share")}</button>
        </div>
        <p class="fine mb-0">${t("giftNote")}</p>
      </div>`;
    modal.show();
  }

  async function reserve(id, gift) {
    try {
      const r = await API.createOrder(id, { gift });
      openId = null; modal.hide();
      UI.toast(gift ? t("giftDone") : t("reserved", { code: spaced(r.code) }), gift ? "heart" : "bag-check");
      drawer.show();
    } catch (e) { UI.toast(t("err_" + e.code), "exclamation-circle"); drawOffers(); }
  }

  async function share(id) {
    const o = (await API.getOffers()).find(x => x.id === id); if (!o) return;
    const url = location.href.split("#")[0] + "#offer-" + id;
    const text = t("shareText", { title: pick(o.title), price: UI.jd(o.price) });
    try { if (navigator.share) { await navigator.share({ title: pick(o.title), text, url }); return; } }
    catch (e) { if (e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text + " " + url); UI.toast(t("copied"), "link-45deg"); }
    catch (e) { UI.toast(url, "link-45deg"); }
  }

  /* ---------- My pickups ---------- */
  const spaced = c => c.slice(0, 3) + " " + c.slice(3);
  function qrSvg(text) {
    const q = qrcode(0, "M"); q.addData(text); q.make();
    const n = q.getModuleCount(); let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
    return `<svg class="qr" viewBox="0 0 ${n + 4} ${n + 4}" role="img" aria-label="${t("qrAlt")}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#10231d"/></svg>`;
  }
  async function drawPickups() {
    const list = await API.getMyOrders();
    $("#pickup-count").textContent = list.filter(r => r.status === "reserved").length;
    const saved = list.filter(r => r.status === "collected").length;
    $("#pickup-list").innerHTML = (saved ? `<p class="saved"><b>${t("savedN", { n: saved })}</b><span>${t("savedCo2", { n: (saved * CONFIG.co2PerBox).toFixed(1) })}</span></p>` : "") +
      (list.map(r => {
        const live = r.status === "reserved";
        return `<article class="ticket ${live ? "" : "past"}">
          <h3 class="h6">${esc(pick(r.offer.title))}</h3><p>${esc(pick(r.offer.shop))}${UI.sep()}${esc(pick(r.offer.area))}</p>
          ${r.gift ? `<p class="tag green">${t(live ? "giftWait" : r.status === "collected" ? "giftGiven" : "s_cancelled")}</p>` :
          live ? `${qrSvg(r.code)}<p class="code"><bdi>${spaced(r.code)}</bdi></p><p class="fine text-center">${t("showCode", { time: UI.time(r.offer.endsAt), price: UI.jd(r.offer.price) })}</p>${clock(r.offer)}` : `<p class="tag">${t("s_" + r.status)}</p>`}
          ${live ? `<div class="d-grid gap-2 mt-3">${r.gift ? "" : `<a class="btn btn-green" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pick(r.offer.area) + ", Amman, Jordan")}">${t("directions")}</a>`}<button type="button" class="btn btn-outline-green" data-cancel="${esc(r.id)}">${t(r.gift ? "cancelGift" : "cancelRes")}</button></div>` : ""}
        </article>`;
      }).join("") || `<div class="empty"><i class="bi bi-qr-code" aria-hidden="true"></i><h3>${t("noPickTitle")}</h3><p>${t(API.me() ? "noPickText" : "pickSignIn")}</p>${API.me() ? "" : `<button class="btn btn-green" type="button" data-auth="login">${t("signIn")}</button>`}</div>`);
  }

  /* ---------- Shop preview and calculator ---------- */
  async function drawMini() {
    const s = await API.getShopStats(), avg = s.days.map((_, d) => s.products.bread.unsold.reduce((a, w) => a + w[d], 0) / 4);
    const top = Math.max(...avg);
    $("#mini-bars").innerHTML = avg.map((v, d) => `<div class="${v === top ? "hot" : ""}"><b>${Math.round(v)}</b><i style="--h:${v / top * 100}%"></i><span>${t("d_" + s.days[d])}</span></div>`).join("");
  }
  function drawCalc() {
    const v = id => +$("#c-" + id).value, items = v("items"), price = v("price"), shareP = v("share"), off = v("off"), DAYS = 26;
    const out = id => $(`output[for="c-${id}"]`);
    out("items").textContent = items; out("price").textContent = UI.jd(price);
    out("share").textContent = shareP + "%"; out("off").textContent = off + "%";
    const rescued = items * DAYS * shareP / 100;
    $("#out-back").textContent = t("jd", { n: UI.num(rescued * price * (1 - off / 100)) });
    $("#out-lost").textContent = t("jd", { n: UI.num(items * DAYS * price) });
    $("#out-items").textContent = UI.num(rescued);
  }

  /* ---------- Questions and team ---------- */
  function drawFaq() {
    const open = $("#faq .show")?.id;
    $("#faq").innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button ${open === "f" + i ? "" : "collapsed"}" type="button" data-bs-toggle="collapse" data-bs-target="#f${i}" aria-expanded="${open === "f" + i}" aria-controls="f${i}">${t("q" + i)}</button></h3><div id="f${i}" class="accordion-collapse collapse ${open === "f" + i ? "show" : ""}" data-bs-parent="#faq"><div class="accordion-body">${t("a" + i)}</div></div></div>`).join("");
  }
  function drawJoin() {
    $("#why-shelf").innerHTML = UI.shelf([{ cat: "bread" }, { cat: "produce" }, { cat: "meal" }, { cat: "sweets" }, { cat: "meal", art: "sandwich" }, { cat: "bread" }, { cat: "produce" }], 12);
    $$("[data-signed-out]").forEach(el => { el.hidden = !!API.me(); }); $$("[data-signed-in]").forEach(el => { el.hidden = !API.me(); });
  }
  function drawTeam() {
    $("#team").hidden = !CONFIG.team.length;
    $("#team-list").innerHTML = CONFIG.team.map(m => `<article><h3>${esc(m.name)}</h3><p class="where">${esc(pick(m.role))}${m.ceo ? ` · ${t("ceo")}` : ""}</p><p>${esc(pick(m.work))}</p></article>`).join("");
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.cat) { cat = d.cat; await drawOffers(); $(`[data-cat="${cat}"]`).focus(); }
    if (d.offer) showOffer(d.offer);
    if (d.reserve) UI.requireLogin(() => reserve(d.reserve, false), "whyReserve");
    if (d.gift) UI.requireLogin(() => reserve(d.gift, true), "whyGift");
    if (d.fav) UI.requireLogin(async () => { const on = await API.toggleFavourite(d.fav); UI.toast(t(on ? "favOn" : "favOff"), on ? "heart-fill" : "heart"); $(`[data-fav="${CSS.escape(d.fav)}"]`)?.focus(); }, "whyFav");
    if (d.share) share(d.share);
    if (d.cancel) API.cancelOrder(d.cancel).then(() => UI.toast(t("cancelled"), "x-circle")).catch(() => UI.toast(t("err_closed"), "exclamation-circle"));
    if (b.id === "clear") { cat = "all"; $("#q").value = ""; drawOffers(); }
  });
  $("#filters").addEventListener("submit", e => e.preventDefault());
  $("#q").addEventListener("input", drawOffers);
  $("#sort").addEventListener("change", drawOffers);
  $("#calc").addEventListener("input", drawCalc);
  $("#offer-modal").addEventListener("hidden.bs.modal", () => { openId = null; });
  $$("#menu .nav-link").forEach(a => a.addEventListener("click", () => bootstrap.Collapse.getInstance("#menu")?.hide()));

  const live = () => { drawOffers(); drawPickups(); };
  window.addEventListener("datachange", live);
  window.addEventListener("authchange", () => { live(); drawJoin(); });
  window.addEventListener("langchange", () => { live(); drawMini(); drawCalc(); drawFaq(); drawTeam(); drawJoin(); if (openId) showOffer(openId); });
  setInterval(() => { if (!document.hidden) live(); }, 30000);

  const fromLink = () => { if (location.hash.startsWith("#offer-")) showOffer(location.hash.slice(7)); };
  window.addEventListener("hashchange", fromLink);
  document.addEventListener("DOMContentLoaded", fromLink);
})();
