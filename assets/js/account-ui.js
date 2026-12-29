/* Sign-in window, account menu and page locks. Used on every page. */
(() => {
  const { $, $$, esc, pick, t } = UI;
  let mode = "login", role = "buyer", after = null, invite = "";
  const page = n => UI.page(n);
  const initial = u => esc([...pick(u.name)][0] || "?");

  document.body.insertAdjacentHTML("beforeend", `<div class="modal fade" id="auth" tabindex="-1" aria-labelledby="auth-title"><div class="modal-dialog modal-dialog-centered modal-xl modal-fullscreen-md-down"><div class="modal-content auth"><aside class="auth-side" id="auth-side"></aside><div class="auth-main" id="auth-main"></div></div></div></div>`);
  const modal = new bootstrap.Modal("#auth");

  /* ---------- Sign-in window ---------- */
  const field = (id, label, attrs, error) => `<div><label class="form-label" for="${id}">${t(label)}</label><input class="form-control" id="${id}" ${attrs}><div class="invalid-feedback">${t(error)}</div></div>`;
  const passField = (id, label, auto) => `<div><label class="form-label" for="${id}">${t(label)}</label><div class="pass"><input class="form-control" id="${id}" type="password" autocomplete="${auto}" required maxlength="128" dir="ltr"><button type="button" data-peek="${id}" aria-label="${t("showPass")}"><i class="bi bi-eye" aria-hidden="true"></i></button></div>${auto === "new-password" ? `<div class="strength" data-for="${id}"><i></i><i></i><i></i><span>${t("passHint")}</span></div>` : ""}</div>`;

  function draw() {
    const reg = mode === "register", keep = {};
    $$("#auth-main input").forEach(i => { if (i.type !== "password" && i.type !== "checkbox") keep[i.id] = i.value; });
    $("#auth-side").innerHTML = `<p class="side-title">${t(reg ? "side_" + role : "side_login")}</p>${UI.shelf([{ cat: "bread" }, { cat: "produce" }, { cat: "sweets" }, { cat: "meal" }, { cat: "bread" }], 6)}
      <ul class="ticks">${[1, 2, 3].map(i => `<li>${t(`b_${reg ? role : "buyer"}${i}`)}</li>`).join("")}</ul>`;
    $("#auth-main").innerHTML = `
      <button class="btn-close" type="button" data-bs-dismiss="modal" aria-label="${t("close")}"></button>
      <h2 class="h3" id="auth-title">${t(reg ? "regTitle" : "logTitle")}</h2>
      ${after?.why ? `<p class="why">${t(after.why)}</p>` : ""}
      ${reg && invite ? `<p class="why"><i class="bi bi-gift" aria-hidden="true"></i> ${t("invitedNote")}</p>` : ""}
      <form id="auth-form" novalidate>
        ${reg ? `<fieldset class="role-pick"><legend class="form-label">${t("iAm")}</legend>${[["buyer", "bag-heart"], ["shop", "shop"], ["partner", "truck"]].map(([r, i]) => `<div><input class="btn-check" type="radio" name="role" id="ro-${r}" value="${r}" ${r === role ? "checked" : ""}><label for="ro-${r}"><i class="bi bi-${i}" aria-hidden="true"></i>${t("role_" + r)}</label></div>`).join("")}</fieldset>
        <div class="two">${field("au-name", "fName", 'autocomplete="name" required maxlength="60"', "eName")}${field("au-area", "fArea", 'autocomplete="address-level2" required maxlength="60"', "eArea")}</div>
        ${role !== "buyer" ? field("au-org", role === "shop" ? "fShop" : "fOrg", 'autocomplete="organization" required maxlength="60"', "eOrg") : ""}` : ""}
        ${field("au-email", "fEmail", 'type="email" autocomplete="username" required maxlength="120" dir="ltr"', "eEmail")}
        ${passField("au-pass", "fPass", reg ? "new-password" : "current-password")}
        ${reg ? `<div class="form-check"><input class="form-check-input" type="checkbox" id="au-ok" required><label class="form-check-label" for="au-ok">${t("fAgree")}</label><div class="invalid-feedback">${t("eAgree")}</div></div>
          <details class="stored"><summary>${t("whatStored")}</summary><p>${t("storedText")}</p></details>`
          : `<div class="form-check"><input class="form-check-input" type="checkbox" id="au-keep"><label class="form-check-label" for="au-keep">${t("keepIn")}</label></div>`}
        <p class="form-error" id="auth-error" role="alert"></p>
        <button class="btn btn-green btn-lg w-100" type="submit" id="auth-go">${t(reg ? "regBtn" : "logBtn")}</button>
      </form>
      <p class="switch">${t(reg ? "haveAcc" : "noAcc")} <button class="btn btn-link p-0" type="button" data-auth="${reg ? "login" : "register"}">${t(reg ? "logBtn" : "regBtn")}</button></p>
      <div class="samples"><p>${t("sampleTitle")}</p><div class="chips">${["buyer", "shop", "partner", "admin"].map(r => `<button class="chip" type="button" data-sample="${r}">${t("role_" + r)}</button>`).join("")}</div></div>`;
    Object.entries(keep).forEach(([id, v]) => { const i = document.getElementById(id); if (i) i.value = v; });
  }

  // Only one Bootstrap window may be open at a time, so close others first.
  function open(newMode, options = {}) {
    mode = newMode; if (options.role) role = options.role;
    if (!$("#auth").classList.contains("show")) after = options.then || options.why ? options : null;
    draw();
    const other = $(".modal.show:not(#auth), .offcanvas.show");
    if (!other) return modal.show();
    const offcanvas = other.classList.contains("offcanvas");
    other.addEventListener(offcanvas ? "hidden.bs.offcanvas" : "hidden.bs.modal", () => modal.show(), { once: true });
    (offcanvas ? bootstrap.Offcanvas : bootstrap.Modal).getInstance(other).hide();
  }
  UI.requireLogin = (then, why) => API.me() ? then() : open("login", { then, why });
  UI.openAuth = open;

  function done(u, fresh) {
    const next = after; after = null;
    $("#auth").addEventListener("hidden.bs.modal", () => {
      if (next?.then) next.then();
      else if (u.role !== "buyer") { const target = { shop: "dashboard", partner: "partner", admin: "admin" }[u.role]; if (!$(`[data-gate="${u.role}"]`)?.getClientRects().length) location.href = page(target); }
    }, { once: true });
    modal.hide(); UI.toast(t(fresh ? "welcomeNew" : "welcome", { name: pick(u.name) }), "person-check");
  }

  $("#auth").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target, btn = $("#auth-go"), err = $("#auth-error"), val = id => $("#" + id)?.value || "";
    $$("input", f).forEach(i => { if (i.required && !["password", "checkbox", "radio"].includes(i.type)) i.value = i.value.trim(); i.classList.toggle("is-invalid", !i.checkValidity()); });
    const bad = $(".is-invalid", f); err.textContent = bad?.id === "au-pass" ? t("ePass") : "";
    if (bad) { bad.focus(); return; }
    btn.disabled = true; btn.textContent = t("working");
    try {
      const reg = mode === "register";
      const u = reg ? await API.register({ role, name: val("au-name"), email: val("au-email"), password: val("au-pass"), area: val("au-area"), org: val("au-org"), invite })
        : await API.login({ email: val("au-email"), password: val("au-pass"), keep: $("#au-keep").checked });
      if (reg) invite = "";
      done(u, reg);
    } catch (x) {
      err.textContent = t("au_" + (x.code || "failed")); btn.disabled = false; btn.textContent = t(mode === "register" ? "regBtn" : "logBtn");
      $(x.code === "exists" ? "#au-email" : "#au-pass").focus();
    }
  });
  $("#auth").addEventListener("change", e => { if (e.target.name === "role") { role = e.target.value; draw(); $("#ro-" + role).focus(); } });
  $("#auth").addEventListener("shown.bs.modal", () => $(mode === "register" ? "#au-name" : "#au-email")?.focus());
  $("#auth").addEventListener("hidden.bs.modal", () => { after = null; $("#auth-main").innerHTML = ""; });
  document.addEventListener("input", e => {
    e.target.classList.remove("is-invalid");
    const bar = $(`.strength[data-for="${e.target.id}"]`); if (!bar) return;
    const s = API.passwordStrength(e.target.value);
    bar.dataset.level = s; $("span", bar).textContent = t(e.target.value ? "str" + s : "passHint");
  });

  /* ---------- Account menu ---------- */
  function menu() {
    const u = API.me();
    $$("[data-user]").forEach(box => {
      box.innerHTML = !u ? `<button class="btn btn-lime signin" type="button" data-auth="login">${t("signIn")}</button>` : `
        <div class="dropdown"><button class="avatar" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="${t("accMenu")}">${initial(u)}<span class="dot" hidden></span></button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li class="who"><b>${esc(pick(u.name))}</b><span>${t("role_" + u.role)}${u.org ? `${UI.sep()}${esc(pick(u.org))}` : ""}</span></li>
          <li><a class="dropdown-item" href="${page("account")}"><i class="bi bi-person" aria-hidden="true"></i> ${t("myAccount")}</a></li>
          ${u.role === "shop" ? `<li><a class="dropdown-item" href="${page("dashboard")}"><i class="bi bi-shop" aria-hidden="true"></i> ${t("navShop")}</a></li>` : ""}
          ${u.role === "partner" ? `<li><a class="dropdown-item" href="${page("partner")}"><i class="bi bi-truck" aria-hidden="true"></i> ${t("navPartner")}</a></li>` : ""}
          ${u.role === "admin" ? `<li><a class="dropdown-item" href="${page("admin")}"><i class="bi bi-shield-check" aria-hidden="true"></i> ${t("navAdmin")}</a></li>` : ""}
          <li><hr class="dropdown-divider"></li>
          <li><button class="dropdown-item" type="button" data-logout><i class="bi bi-box-arrow-right" aria-hidden="true"></i> ${t("signOut")}</button></li></ul></div>`;
    });
    if (u) API.getAlerts().then(a => $$("[data-user] .dot").forEach(d => { d.hidden = !a.length; }));
  }

  /* ---------- Page locks: <div data-gate="shop"> ---------- */
  function gates() {
    const u = API.me();
    $$("[data-gate]").forEach(box => {
      const need = box.dataset.gate, ok = u && u.status === "active" && (need === "any" || u.role === need);
      let lock = box.previousElementSibling;
      if (!lock?.classList.contains("lock")) { lock = document.createElement("div"); lock.className = "lock"; box.before(lock); }
      box.hidden = !ok; lock.hidden = !!ok;
      if (ok) { lock.innerHTML = ""; return; }
      const waiting = u && (need === "any" || u.role === need), refused = waiting && u.status === "refused";
      const key = !u ? "lockOut" : refused ? "lockRefused" : waiting ? "lockWait" : "lockRole";
      const v = { role: t("role_" + (need === "any" ? "buyer" : need)), mine: u ? t("role_" + u.role) : "", org: u?.org ? pick(u.org) : "" };
      lock.innerHTML = `<div class="lock-art">${UI.shelf([], 10)}</div><div><h1 class="h2">${esc(t(key + "T", v))}</h1><p class="sub">${esc(t(key, v))}</p>
        <div class="d-flex flex-wrap gap-2">${!u ? `<button class="btn btn-green btn-lg" type="button" data-auth="login">${t("signIn")}</button>${need !== "admin" ? `<button class="btn btn-outline-green btn-lg" type="button" data-auth="register" data-role="${need === "any" ? "buyer" : need}">${t("regBtn")}</button>` : ""}` : `<a class="btn btn-green btn-lg" href="${page("home")}">${t("navHome")}</a>`}
        ${waiting && !refused ? "" : `<button class="btn btn-lime btn-lg" type="button" data-sample="${need === "any" ? "buyer" : need}">${t("trySample", v)}</button>`}</div>
        ${waiting && !refused ? `<p class="fine mt-4 mb-0">${t("lockDemo")} <a href="${page("admin")}">${t("navAdmin")}</a></p>` : ""}</div>`;
    });
  }

  document.addEventListener("click", e => {
    const b = e.target.closest("button, a"); if (!b) return;
    const d = b.dataset;
    if (d.auth) { if (b.closest("#auth")) { mode = d.auth; draw(); $(mode === "register" ? "#au-name" : "#au-email").focus(); } else open(d.auth, { role: d.role }); }
    if (d.sample) { const u = API.sampleLogin(d.sample); if (b.closest("#auth")) done(u); else { UI.toast(t("welcome", { name: pick(u.name) }), "person-check"); window.scrollTo(0, 0); } }
    if ("logout" in d) { API.logout(); UI.toast(t("signedOut"), "box-arrow-right"); }
    if (d.peek) { const i = $("#" + d.peek), show = i.type === "password"; i.type = show ? "text" : "password"; b.setAttribute("aria-label", t(show ? "hidePass" : "showPass")); b.innerHTML = `<i class="bi bi-eye${show ? "-slash" : ""}" aria-hidden="true"></i>`; }
  });

  /* ---------- Tell people when a favourite shop lists something ---------- */
  let known = null;
  async function watch() {
    const list = await API.getAlerts();
    if (known) list.filter(o => !known.has(o.id)).forEach(o => UI.toast(t("alertNew", { shop: pick(o.shop), title: pick(o.title) }), "bell"));
    known = new Set([...(known || []), ...list.map(o => o.id)]);
    $$("[data-user] .dot").forEach(d => { d.hidden = !list.length; });
  }

  const fromInvite = () => {
    const m = location.hash.match(/^#invite-([A-Z0-9]{4,12})$/i);
    if (m && !API.me()) { invite = m[1].toUpperCase(); open("register", { role: "buyer" }); }
  };
  window.addEventListener("datachange", watch);
  window.addEventListener("authchange", () => { known = null; menu(); gates(); watch(); });
  window.addEventListener("langchange", () => { menu(); gates(); if ($("#auth").classList.contains("show")) draw(); });
  window.addEventListener("hashchange", fromInvite);
  document.addEventListener("DOMContentLoaded", () => { watch(); fromInvite(); });
})();
