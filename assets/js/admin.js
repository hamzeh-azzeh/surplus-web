/* Admin: approve shops and partners before they can use the platform. */
(() => {
  const { $, esc, pick, t } = UI;
  async function draw() {
    if (API.me()?.role !== "admin") return;
    const all = await API.adminUsers(), wait = all.filter(u => u.status === "pending"), impact = await API.getImpact();
    $("#ad-kpis").innerHTML = [["adWait", wait.length], ["adShops", all.filter(u => u.role === "shop" && u.status === "active").length], ["adPartners", all.filter(u => u.role === "partner" && u.status === "active").length], ["adMoved", impact.collected + impact.delivered]].map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join("");
    $("#ad-wait").innerHTML = wait.map(u => `<article class="panel applicant"><span class="avatar big" aria-hidden="true"><i class="bi bi-${u.role === "shop" ? "shop" : "truck"}"></i></span>
      <div><h3>${esc(pick(u.org))}</h3><p>${t("role_" + u.role)}${UI.sep()}${esc(pick(u.area))}<br>${esc(pick(u.name))} · <bdi>${esc(u.email)}</bdi></p></div>
      <div class="d-flex gap-2"><button class="btn btn-green" type="button" data-decide="active" data-id="${esc(u.id)}">${t("approve")}</button><button class="btn btn-outline-green" type="button" data-decide="refused" data-id="${esc(u.id)}">${t("refuse")}</button></div></article>`).join("") || `<div class="empty"><i class="bi bi-check2-circle" aria-hidden="true"></i><h3>${t("adNoneT")}</h3><p>${t("adNone")}</p></div>`;
    $("#ad-users").innerHTML = `<thead><tr><th scope="col">${t("fName")}</th><th scope="col">${t("thRole")}</th><th scope="col">${t("thState")}</th></tr></thead><tbody>${all.map(u => `<tr><th scope="row">${esc(pick(u.org || u.name))}</th><td>${t("role_" + u.role)}</td><td><span class="tag ${u.status === "active" ? "lime" : ""}">${t("us_" + u.status)}</span></td></tr>`).join("")}</tbody>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-decide]"); if (!b) return;
    API.adminDecide(b.dataset.id, b.dataset.decide).then(() => UI.toast(t(b.dataset.decide === "active" ? "adOk" : "adNo"), "shield-check"));
  });
  ["datachange", "authchange", "langchange"].forEach(n => window.addEventListener(n, draw));
})();
