/* Donation partner: accept or refuse, record deliveries, post needs. */
(() => {
  const { $, $$, esc, pick, t } = UI;
  const CATS = ["bread", "meal", "produce", "sweets"];
  const modal = new bootstrap.Modal("#act-modal");
  let list = [], act = null;

  const card = d => {
    const late = d.useBy < Date.now();
    return `<article class="panel donation">
      <div class="thumb">${UI.art(d.art || d.cat)}</div>
      <div class="d-main"><p class="where">${esc(pick(d.shop))}${UI.sep()}${esc(pick(d.area))}</p>
        <h3>${esc(pick(d.title))} <span class="tag lime">${UI.boxes(d.qty)}</span>${d.gift ? ` <span class="tag green">${t("paidGift")}</span>` : ""}</h3>
        ${UI.passport(d)}
        <p class="useby ${late || d.useBy - Date.now() < 7200000 ? "urgent" : ""}"><i class="bi bi-clock" aria-hidden="true"></i> ${late ? t("tooLate") : t("useBy", { time: UI.time(d.useBy), left: UI.left(d.useBy) })}</p>
        <div class="d-flex flex-wrap gap-2">${d.status === "offered"
          ? `<button type="button" class="btn btn-green" data-act="accept" data-id="${esc(d.id)}" ${late ? "disabled" : ""}>${t("accept")}</button><button type="button" class="btn btn-outline-green" data-act="refuse" data-id="${esc(d.id)}">${t("refuse")}</button>`
          : `<button type="button" class="btn btn-green" data-act="deliver" data-id="${esc(d.id)}">${t("recordDel")}</button>`}</div>
      </div></article>`;
  };
  const none = (icon, k) => `<div class="empty"><i class="bi bi-${icon}" aria-hidden="true"></i><h3>${t(k + "Title")}</h3><p>${t(k + "Text")}</p></div>`;

  async function draw() {
    const u = API.me(); if (u?.role !== "partner") return;
    $("#partner-name").textContent = pick(u.org) + UI.sep() + pick(u.area);
    list = await API.getDonations();
    const by = s => list.filter(d => d.status === s), offered = by("offered").sort((a, b) => a.useBy - b.useBy), accepted = by("accepted");
    $("#n-offered").textContent = offered.length; $("#n-accepted").textContent = accepted.length;
    $("#offered").innerHTML = offered.map(card).join("") || none("inbox", "noOff");
    $("#accepted").innerHTML = accepted.map(card).join("") || none("truck", "noAcc");
    $("#log").innerHTML = list.filter(d => d.status === "delivered" || d.status === "refused").sort((a, b) => (b.deliveredAt || b.at) - (a.deliveredAt || a.at))
      .map(d => `<div><i class="bi bi-${d.status === "delivered" ? "check-circle-fill" : "x-circle"}" aria-hidden="true"></i><p><b>${esc(pick(d.title))}</b>${UI.sep()}${UI.boxes(d.qty)}<br><span>${d.status === "delivered" ? t("logDel", { place: `<bdi>${esc(pick(d.place))}</bdi>`, who: `<bdi dir="ltr">${esc(d.receiver)}</bdi>`, time: UI.time(d.deliveredAt) }) : t("logRef", { why: t("why_" + d.reason) })}</span></p></div>`).join("") || `<p class="mb-0">${t("noLog")}</p>`;

    const [needs, offers] = await Promise.all([API.getNeeds(), API.getOffers()]);
    $("#needs").innerHTML = needs.map(n => {
      const match = offers.filter(o => o.cat === n.cat).reduce((s, o) => s + o.qty, 0) + offered.filter(d => d.cat === n.cat).reduce((s, d) => s + d.qty, 0);
      return `<div class="need"><div><b>${t("c_" + n.cat)}${UI.sep()}${UI.boxes(n.qty)}</b><p>${esc(pick(n.place))}</p><p class="fine mb-0">${match ? t("match", { n: match }) : t("noMatch")}</p></div><button type="button" class="btn btn-link" data-unneed="${esc(n.id)}" aria-label="${t("removeNeed")}"><i class="bi bi-x-lg" aria-hidden="true"></i></button></div>`;
    }).join("");
  }

  function openAct(kind, id) {
    const d = list.find(x => x.id === id); if (!d) return;
    act = { kind, id };
    const body = {
      accept: () => `<p>${t("accText")}</p><div class="checks">${[1, 2, 3].map(i => `<div class="form-check"><input class="form-check-input" type="checkbox" id="pc${i}" required><label class="form-check-label" for="pc${i}">${t("pc" + i)}</label></div>`).join("")}</div>`,
      refuse: () => `<label class="form-label" for="reason">${t("reason")}</label><select class="form-select" id="reason">${["time", "temperature", "packaging", "capacity"].map(r => `<option value="${r}">${t("why_" + r)}</option>`).join("")}</select>`,
      deliver: () => `<label class="form-label" for="place">${t("delPlace")}</label><input class="form-control mb-3" id="place" required maxlength="80"><label class="form-label" for="who">${t("delWho")}</label><input class="form-control" id="who" required maxlength="6"><p class="fine mt-2 mb-0">${t("delWhy")}</p>`
    }[kind]();
    $("#act-form").innerHTML = `<div class="modal-header"><h2 class="h4 mb-0" id="act-title">${t("act_" + kind)}</h2><button class="btn-close" type="button" data-bs-dismiss="modal" aria-label="${t("close")}"></button></div>
      <div class="modal-body"><p class="where">${esc(pick(d.title))}${UI.sep()}${UI.boxes(d.qty)}</p>${body}<p class="text-danger mb-0 mt-2" role="alert" id="act-error"></p></div>
      <div class="modal-footer"><button class="btn btn-green w-100" type="submit">${t("do_" + kind)}</button></div>`;
    modal.show();
  }
  $("#act-form").addEventListener("submit", async e => {
    e.preventDefault();
    $$("input", e.target).forEach(i => { if (i.type === "text") i.value = i.value.trim(); });
    if (!e.target.checkValidity()) { $("#act-error").textContent = t(act.kind === "accept" ? "eChecksP" : "eFill"); $(":invalid", e.target).focus(); return; }
    const patch = { accept: () => ({ status: "accepted" }), refuse: () => ({ status: "refused", reason: $("#reason").value }), deliver: () => ({ status: "delivered", place: $("#place").value, receiver: $("#who").value }) }[act.kind]();
    try { await API.updateDonation(act.id, patch); modal.hide(); UI.toast(t("done_" + act.kind)); }
    catch (err) { $("#act-error").textContent = t("err_" + (err.code === "expired" ? "expired" : "closed")); draw(); }
  });
  $("#need-form").addEventListener("submit", async e => {
    e.preventDefault();
    const p = $("#nd-place"), q = $("#nd-qty"); p.value = p.value.trim();
    [p, q].forEach(i => i.classList.toggle("is-invalid", !i.checkValidity()));
    if (!e.target.checkValidity()) { $(".is-invalid", e.target).focus(); return; }
    await API.createNeed({ cat: $("#nd-cat").value, qty: +q.value, place: p.value });
    p.value = ""; UI.toast(t("needPosted"));
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.act) openAct(b.dataset.act, b.dataset.id);
    if (b.dataset.unneed) API.deleteNeed(b.dataset.unneed);
  });
  window.addEventListener("datachange", draw);
  window.addEventListener("authchange", draw);
  window.addEventListener("langchange", () => {
    const keep = $("#nd-cat").value; $("#nd-cat").innerHTML = CATS.map(c => `<option value="${c}">${t("c_" + c)}</option>`).join(""); if (keep) $("#nd-cat").value = keep;
    draw();
  });
  setInterval(() => { if (!document.hidden) draw(); }, 30000);
})();
