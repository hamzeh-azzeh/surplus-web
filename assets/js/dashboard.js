/* Shop dashboard: listings, pickup codes, surplus history, new offer form. */
(() => {
  const { $, $$, esc, pick, t } = UI;
  const ALLERGENS = ["wheat", "milk", "eggs", "nuts", "sesame", "soy", "fish"];
  const BUFFER = 4;      // items a shop keeps so shelves are not empty at closing
  let product = "bread", step = 1, addCat = "bread", stats;
  const picked = new Set(["wheat"]);
  const modal = bootstrap.Modal.getOrCreateInstance("#add-modal");

  /* ---------- Tonight ---------- */
  async function drawTonight() {
    const u = API.me(); if (u?.role !== "shop") return;
    $("#shop-name").textContent = pick(u.org) + UI.sep() + pick(u.area);
    $("#week-example").hidden = u.shopId === "bakery"; $("#try-line").hidden = u.shopId !== "bakery";
    const list = await API.getShopOffers(u.shopId);
    const listed = list.reduce((s, o) => s + o.total, 0), given = list.reduce((s, o) => s + (o.donated || 0), 0);
    const left = list.reduce((s, o) => s + o.qty, 0), collected = list.reduce((s, o) => s + o.collected, 0);
    const taken = listed - left - given;
    $("#kpis").innerHTML = [["kListed", listed], ["kTaken", taken], ["kCollected", collected], ["kGiven", given]]
      .map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join("");
    $("#listings").innerHTML = list.map(o => {
      const over = o.endsAt < Date.now(), state = o.status === "donated" ? "lDonated" : over ? "lClosed" : o.qty < 1 ? "soldOut" : "lOpen";
      const sold = o.total - o.qty - (o.donated || 0);
      return `<article class="listing">
        <div class="thumb">${UI.art(o.art || o.cat)}</div>
        <div class="l-main"><h3>${esc(pick(o.title))}</h3>
          <p><span class="tag ${state === "lOpen" ? "lime" : ""}">${t(state)}</span> <bdi>${UI.jd(o.price)}</bdi>${state === "lOpen" ? ` · ${t("closesIn", { time: UI.left(o.endsAt) })}` : ""}</p>
          <div class="meter" role="img" aria-label="${t("soldOf", { a: sold, b: o.total })}"><i style="--w:${sold / o.total * 100}%"></i></div>
          <p class="fine mb-0">${t("soldOf", { a: sold, b: o.total })}</p></div>
        ${o.status === "open" && o.qty > 0 ? `<button type="button" class="btn btn-outline-green" data-donate="${esc(o.id)}">${t("offerPartner", { n: o.qty })}</button>` : ""}
      </article>`;
    }).join("") || `<div class="empty"><i class="bi bi-basket" aria-hidden="true"></i><h3>${t("noListTitle")}</h3><p>${t("noListText")}</p></div>`;
  }

  /* ---------- Pickup codes ---------- */
  $("#code").addEventListener("input", e => { const d = e.target.value.replace(/\D/g, "").slice(0, 6); e.target.value = d.length > 3 ? d.slice(0, 3) + " " + d.slice(3) : d; });
  $("#try-code").addEventListener("click", () => { $("#code").value = "482 160"; $("#code").focus(); });
  $("#verify").addEventListener("submit", async e => {
    e.preventDefault();
    const code = $("#code").value.replace(/\D/g, ""), box = $("#verify-result");
    try {
      if (code.length !== 6) throw { code: "short" };
      const r = await API.verifyPickup(code);
      box.className = "result ok";
      box.innerHTML = `<i class="bi bi-check-circle-fill" aria-hidden="true"></i><div><b>${t("okTitle")}</b><p>${t("okText", { title: esc(pick(r.offer.title)), price: UI.jd(r.offer.price) })}</p></div>`;
      $("#code").value = "";
    } catch (err) {
      box.className = "result bad";
      box.innerHTML = `<i class="bi bi-x-circle-fill" aria-hidden="true"></i><div><b>${t("badTitle")}</b><p>${t("v_" + (err.code || "unknown"))}</p></div>`;
    }
  });

  /* ---------- Weekly surplus ---------- */
  const average = p => stats.days.map((_, d) => p.unsold.reduce((s, w) => s + w[d], 0) / p.unsold.length);
  async function drawWeek() {
    stats = stats || await API.getShopStats();
    const p = stats.products[product], avg = average(p), top = Math.max(...avg), worst = avg.indexOf(top);
    $("#products").innerHTML = Object.keys(stats.products).map(k => `<button type="button" class="chip" data-product="${k}" aria-pressed="${k === product}">${t("p_" + k)}</button>`).join("");
    $("#bars").setAttribute("role", "img");
    $("#bars").setAttribute("aria-label", stats.days.map((d, i) => `${t("D_" + d)} ${Math.round(avg[i])}`).join(", "));
    $("#bars").innerHTML = avg.map((v, d) => `<div class="${d === worst ? "hot" : ""}" title="${t("D_" + stats.days[d])}: ${p.unsold.map(w => w[d]).join(", ")}"><b>${Math.round(v)}</b><i style="--h:${v / top * 100}%"></i><span>${t("d_" + stats.days[d])}</span></div>`).join("");
    const cut = v => Math.max(0, Math.round(v) - BUFFER), day = t("D_" + stats.days[worst]);
    $("#advice").innerHTML = `<p class="plan-tip">${t("tipFor", { day })}</p><p class="plan-head">${cut(top) ? t("tipCut", { n: cut(top), p: t("p_" + product) }) : t("tipKeep")}</p>
      <p>${t("tipWhy", { day, n: Math.round(top), b: BUFFER })}</p>`;
    $("#plan").innerHTML = `<caption>${t("planCaption")}</caption><thead><tr><th scope="col">${t("thDay")}</th><th scope="col">${t("thMade")}</th><th scope="col">${t("thLeft")}</th><th scope="col">${t("thPlan")}</th></tr></thead><tbody>` +
      stats.days.map((d, i) => `<tr class="${i === worst ? "hot" : ""}"><th scope="row">${t("D_" + d)}</th><td>${p.made[i]}</td><td>${Math.round(avg[i])} (${Math.round(avg[i] / p.made[i] * 100)}%)</td><td>${p.made[i] - cut(avg[i])}</td></tr>`).join("") + "</tbody>";
  }
  $("#csv").addEventListener("click", () => {
    const rows = [["product", "weekday", "made", "unsold_week_1", "unsold_week_2", "unsold_week_3", "unsold_week_4"]];
    for (const [k, p] of Object.entries(stats.products)) stats.days.forEach((d, i) => rows.push([k, d, p.made[i], ...p.unsold.map(w => w[i])]));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map(r => r.join(",")).join("\n")], { type: "text/csv" }));
    a.download = "weekly-surplus.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ---------- Add an offer ---------- */
  function drawForm() {
    $$("[data-step]").forEach(f => { f.hidden = +f.dataset.step !== step; });
    $$(".steps-line i").forEach((el, i) => el.classList.toggle("on", i < step));
    $("#step-label").textContent = t("stepOf", { n: step }) + " " + t("s" + step);
    $("#back").style.visibility = step === 1 ? "hidden" : "visible";
    $("#next").textContent = t(step === 3 ? "publish" : "next");
    $("#add-cats").innerHTML = ["bread", "meal", "produce", "sweets"].map(c => `<button type="button" class="chip" data-addcat="${c}" aria-pressed="${c === addCat}">${t("c_" + c)}</button>`).join("");
    $("#add-all").innerHTML = ALLERGENS.map(a => `<button type="button" class="chip" data-all="${a}" aria-pressed="${picked.has(a)}">${t("al_" + a)}</button>`).join("");
    const kept = $$("#checks input").map(i => i.checked);
    $("#checks").innerHTML = [1, 2, 3, 4].map(i => `<div class="form-check"><input class="form-check-input" type="checkbox" id="ck${i}" ${kept[i - 1] ? "checked" : ""}><label class="form-check-label" for="ck${i}">${t("ck" + i)}</label></div>`).join("");
  }
  function validStep1() {
    const price = $("#a-price"), was = $("#a-was");
    $("#a-title").setCustomValidity($("#a-title").value.trim() ? "" : "x");
    price.setCustomValidity(+price.value < +was.value ? "" : "x");
    const bad = $$("[data-step='1'] input").filter(i => { const v = i.checkValidity(); i.classList.toggle("is-invalid", !v); return !v; });
    bad[0]?.focus(); return !bad.length;
  }
  $("#add-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (step === 1 && !validStep1()) return;
    if (step < 3) { step++; drawForm(); $(`[data-step="${step}"]`).querySelector("select, input")?.focus(); return; }
    if ($$("#checks input").some(i => !i.checked)) { $("#check-error").textContent = t("eChecks"); return; }
    const now = Date.now(), min = +$("#a-close").value;
    await API.createOffer({
      km: 0.6, // the server will work out the distance from the shop address
      cat: addCat, title: $("#a-title").value.trim(), qty: +$("#a-qty").value, price: +$("#a-price").value, was: +$("#a-was").value,
      madeAt: now - $("#a-made").value * 3600000, startsAt: now, endsAt: now + min * 60000, windowMin: min,
      storage: $("#a-store").value, allergens: ALLERGENS.filter(a => picked.has(a))
    });
    modal.hide(); UI.toast(t("published"), "broadcast");
  });
  $("#add-form").addEventListener("input", e => { if (step === 1) { $("#a-price").classList.remove("is-invalid"); e.target.classList.remove("is-invalid"); } });
  $("#back").addEventListener("click", () => { step--; drawForm(); });
  $("#add-modal").addEventListener("hidden.bs.modal", () => {
    step = 1; addCat = "bread"; picked.clear(); picked.add("wheat"); $("#add-form").reset(); $("#checks").innerHTML = ""; $("#check-error").textContent = "";
    $$(".is-invalid").forEach(i => i.classList.remove("is-invalid")); drawForm();
  });

  /* ---------- Events ---------- */
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.product) { product = d.product; drawWeek().then(() => $(`[data-product="${product}"]`).focus()); }
    if (d.addcat) { addCat = d.addcat; drawForm(); $(`[data-addcat="${addCat}"]`).focus(); }
    if (d.all) { picked.has(d.all) ? picked.delete(d.all) : picked.add(d.all); drawForm(); $(`[data-all="${d.all}"]`).focus(); }
    if (d.donate) { b.disabled = true; API.createDonation(d.donate).then(() => UI.toast(t("sentPartner"), "heart")).catch(() => UI.toast(t("err_closed"), "exclamation-circle")); }
  });
  $("#checks").addEventListener("change", () => { $("#check-error").textContent = ""; });
  window.addEventListener("datachange", drawTonight);
  window.addEventListener("authchange", drawTonight);
  window.addEventListener("langchange", () => { drawTonight(); drawWeek(); drawForm(); $("#verify-result").className = ""; $("#verify-result").innerHTML = ""; });
  setInterval(() => { if (!document.hidden) drawTonight(); }, 30000);
})();
