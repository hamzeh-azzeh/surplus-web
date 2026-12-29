/* My account: shelf, history, favourites, invitations, settings. */
(() => {
  const { $, esc, pick, t } = UI;

  async function draw() {
    const u = API.me(); if (!u) return;
    const h = u.history, paid = h.filter(x => !x.gift), saved = paid.reduce((s, x) => s + x.was - x.price, 0);
    $("#ac-hello").textContent = t("hello", { name: pick(u.name) });
    $("#ac-role").textContent = [t("role_" + u.role), u.org && pick(u.org), pick(u.area)].filter(Boolean).join(UI.sep());
    $("#ac-shelf").innerHTML = UI.shelf(h.slice(0, 18), h.length > 12 ? 18 : 12);
    $("#ac-line").textContent = h.length ? t("shelfLine", { n: UI.boxes(h.length) }) : t("shelfEmpty");
    $("#ac-stats").innerHTML = [["stBoxes", h.length], ["stMoney", UI.jd(saved)], ["stCo2", t("kg", { n: (h.length * CONFIG.co2PerBox).toFixed(1) })], ["stGifts", h.length - paid.length]].map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join("");
    $("#ac-share").disabled = !h.length;

    const orders = (await API.getMyOrders()).filter(r => r.status === "reserved");
    $("#ac-now").innerHTML = orders.map(r => `<div class="row-line"><div><b>${esc(pick(r.offer.title))}</b><p>${r.gift ? t("giftWait") : t("showBy", { time: UI.time(r.offer.endsAt) })}</p></div>${r.gift ? "" : `<b class="mono"><bdi>${r.code.slice(0, 3)} ${r.code.slice(3)}</bdi></b>`}</div>`).join("") || `<p class="fine mb-0">${t("noPickText")}</p>`;
    $("#ac-history").innerHTML = h.slice(0, 8).map(x => `<div class="row-line"><div><b>${esc(pick(x.title))}</b><p>${new Date(x.at).toLocaleDateString(UI.lang === "ar" ? "ar-JO-u-nu-latn" : "en-GB", { day: "numeric", month: "long" })}</p></div><span class="tag ${x.gift ? "green" : "lime"}">${x.gift ? t("giftGiven") : UI.jd(x.price)}</span></div>`).join("") || `<p class="fine mb-0">${t("noHistory")}</p>`;

    const offers = await API.getOffers(), shops = new Map(offers.map(o => [o.shopId, o]));
    $("#ac-favs").innerHTML = u.favs.map(id => {
      const open = offers.filter(o => o.shopId === id && o.qty > 0), any = shops.get(id);
      return `<div class="row-line"><div><b>${any ? esc(pick(any.shop)) : t("quietShop")}</b><p>${open.length ? open.map(o => `<a href="${UI.page("home").split("#")[0]}#offer-${esc(o.id)}">${esc(pick(o.title))}</a>`).join(UI.sep()) : t("nothingOpen")}</p></div><button class="heart on" type="button" data-unfav="${esc(id)}" aria-label="${t("unfav")}"><i class="bi bi-heart-fill" aria-hidden="true"></i></button></div>`;
    }).join("") || `<p class="fine mb-0">${t("noFavs")}</p>`;

    const link = inviteLink(u);
    $("#ac-link").value = link; $("#ac-invited").textContent = t("invitedN", { n: u.invited });
    $("#ac-wa").href = "https://wa.me/?text=" + encodeURIComponent(t("inviteText") + " " + link);
    if (document.activeElement?.form?.id !== "ac-profile") { $("#ac-name").value = pick(u.name); $("#ac-area").value = pick(u.area); }
    $("#ac-password").hidden = !u.hasPassword; $("#ac-delete").hidden = !!u.sample; $("#ac-sample").hidden = !u.sample;
  }
  function inviteLink(u) { const url = new URL(UI.page("home"), location.href); url.hash = "invite-" + u.code; return url.href; }

  /* ---------- Share card: a picture people can post ---------- */
  async function shareCard() {
    const u = API.me(), h = u.history, c = document.createElement("canvas"), x = c.getContext("2d"), S = 1080;
    c.width = c.height = S;
    const image = svg => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" ')); });
    await document.fonts.ready;
    x.fillStyle = "#12463a"; x.fillRect(0, 0, S, S);
    const rtl = UI.lang === "ar"; x.direction = rtl ? "rtl" : "ltr"; x.textAlign = "center";
    for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? "#f7fbe9" : "#c6ef57"; x.beginPath(); x.rect(i * 120, 0, 120, 60); x.ellipse(i * 120 + 60, 60, 60, 44, 0, 0, Math.PI); x.fill(); }
    x.fillStyle = "#c6ef57"; x.font = "700 240px Alexandria, sans-serif"; x.fillText(h.length, S / 2, 365);
    x.fillStyle = "#fff"; x.font = "700 54px Alexandria, sans-serif"; x.fillText(t("cardLine"), S / 2, 455);
    x.fillStyle = "#ffdf9e"; x.beginPath(); x.roundRect(90, 520, 900, 380, 24); x.fill();
    const pics = await Promise.all(h.slice(0, 8).map(b => image(UI.art(b.art || b.cat, true))));
    [0, 1].forEach(r => { x.fillStyle = "#a8703a"; x.fillRect(90, 690 + r * 180, 900, 16); });
    pics.forEach((p, i) => x.drawImage(p, 110 + (i % 4) * 218, 572 + Math.floor(i / 4) * 180, 210, 118));
    x.fillStyle = "#d5e4da"; x.font = "400 36px 'Readex Pro', sans-serif"; x.fillText(t("cardSub", { n: (h.length * CONFIG.co2PerBox).toFixed(1) }), S / 2, 965);
    x.fillStyle = "#c6ef57"; x.font = "700 44px Alexandria, sans-serif"; x.fillText(pick(CONFIG.brand), S / 2, 1035);
    return c;
  }
  $("#ac-share").addEventListener("click", async () => {
    const c = await shareCard(), box = $("#card-body");
    box.innerHTML = ""; const img = new Image(); img.src = c.toDataURL("image/png"); img.alt = t("cardAlt", { n: API.me().history.length }); img.className = "card-img"; box.append(img);
    bootstrap.Modal.getOrCreateInstance("#card-modal").show();
    $("#card-save").onclick = () => { const a = document.createElement("a"); a.href = img.src; a.download = "my-rescued-boxes.png"; a.click(); };
    c.toBlob(blob => {
      const file = new File([blob], "my-rescued-boxes.png", { type: "image/png" }), can = navigator.canShare?.({ files: [file] });
      $("#card-share").hidden = !can;
      $("#card-share").onclick = () => navigator.share({ files: [file], text: t("inviteText") + " " + inviteLink(API.me()) }).catch(() => {});
    });
  });

  /* ---------- Settings ---------- */
  $("#ac-copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#ac-link").value); UI.toast(t("copied"), "link-45deg"); } catch (e) { $("#ac-link").select(); }
  });
  $("#ac-profile").addEventListener("submit", async e => {
    e.preventDefault();
    const f = [$("#ac-name"), $("#ac-area")]; f.forEach(i => { i.value = i.value.trim(); i.classList.toggle("is-invalid", !i.value); });
    if (f.some(i => !i.value)) return;
    document.activeElement.blur(); await API.updateProfile({ name: f[0].value, area: f[1].value }); UI.toast(t("savedOk"));
  });
  $("#ac-password").addEventListener("submit", async e => {
    e.preventDefault(); const err = $("#pw-error"), b = $("[type=submit]", e.target); err.textContent = ""; b.disabled = true;
    try { await API.changePassword($("#pw-old").value, $("#pw-new").value); e.target.reset(); UI.toast(t("passChanged"), "key"); }
    catch (x) { err.textContent = t("au_" + (x.code || "failed")); }
    b.disabled = false;
  });
  $("#ac-export").addEventListener("click", async () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ account: API.me(), orders: await API.getMyOrders() }, null, 2)], { type: "application/json" }));
    a.download = "my-data.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("#ac-delete").addEventListener("click", e => {
    const b = e.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t("delSure"); setTimeout(() => { delete b.dataset.sure; b.textContent = t("delAcc"); }, 5000); return; }
    API.deleteAccount().then(() => UI.toast(t("delDone"), "trash"));
  });
  document.addEventListener("click", e => { const b = e.target.closest("[data-unfav]"); if (b) API.toggleFavourite(b.dataset.unfav); });
  ["datachange", "authchange", "langchange"].forEach(n => window.addEventListener(n, draw));
})();
