/* Shared helpers: language, text, toasts, countdowns, product art. */
(() => {
  const LANG_KEY = "surplus-lang";
  const root = document.documentElement;
  const english = new Map(); // original English text of static elements

  const UI = window.UI = {
    lang: root.lang === "ar" ? "ar" : "en",
    $: (s, el = document) => el.querySelector(s),
    $$: (s, el = document) => [...el.querySelectorAll(s)],
    esc: v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    pick: v => (v && typeof v === "object" ? v[UI.lang] || v.en : v),
    // Text used by scripts: UI.t("key", {name: value})
    t(key, vars = {}) {
      const s = (UI.lang === "ar" ? I18N.ar[key] : I18N.en[key]) ?? I18N.en[key] ?? key;
      return s.replace(/\{(\w+)\}/g, (_, k) => k === "brand" ? UI.pick(CONFIG.brand) : vars[k] ?? "");
    },
    jd: n => UI.t("jd", { n: Number(n).toFixed(2) }),
    num: n => Math.round(n).toLocaleString("en-US"),
    time: ts => new Date(ts).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    page: name => (name === "home" ? "index" : name) + ".html",
    // A shop shelf filled with boxes: used for impact, sign-in and locked pages
    shelf: (boxes, slots) => `<div class="shelf" role="img" aria-label="${UI.t("shelfAlt", { n: boxes.length })}">${Array.from({ length: slots }, (_, i) => `<span>${boxes[i] ? UI.art(boxes[i].art || boxes[i].cat, true) : ""}</span>`).join("")}</div>`,
    sep: () => UI.lang === "ar" ? "، " : ", ",
    boxes(n) { // Arabic has separate forms for 1, 2, 3 to 10, and 11 or more
      const form = UI.lang === "ar" ? (n === 1 ? "1" : n === 2 ? "2" : n >= 3 && n <= 10 ? "Few" : "") : n === 1 ? "1" : "";
      return UI.t("nBoxes" + form, { n });
    },
    left(ts) {
      const m = Math.max(0, Math.ceil((ts - Date.now()) / 60000));
      return m >= 60 && m % 60 === 0 ? UI.t("leftHr", { h: m / 60 }) : m >= 60 ? UI.t("leftH", { h: Math.floor(m / 60), m: m % 60 }) : UI.t("leftM", { m });
    },
    allergens: list => list.length ? list.map(a => UI.t("al_" + a)).join(UI.sep()) : UI.t("al_none"),

    toast(message, icon = "check-circle") {
      let box = UI.$("#toasts");
      if (!box) {
        box = document.createElement("div");
        box.id = "toasts"; box.className = "toast-container position-fixed bottom-0 start-50 translate-middle-x p-3";
        box.setAttribute("aria-live", "polite"); document.body.append(box);
      }
      const el = document.createElement("div");
      el.className = "toast note"; el.setAttribute("role", "status");
      el.innerHTML = `<i class="bi bi-${icon}" aria-hidden="true"></i><span></span>`;
      el.lastChild.textContent = message; box.append(el);
      el.addEventListener("hidden.bs.toast", () => el.remove());
      new bootstrap.Toast(el, { delay: 4200 }).show();
    },

    passport: o => `<dl class="passport">
      <div><dt>${UI.t("made")}</dt><dd>${UI.time(o.madeAt)}</dd></div>
      <div><dt>${UI.t("stored")}</dt><dd>${UI.t("st_" + o.storage)}</dd></div>
      <div><dt>${UI.t("allergens")}</dt><dd>${UI.esc(UI.allergens(o.allergens))}</dd></div>
      <div><dt>${UI.t("checklist")}</dt><dd><span class="tag lime">${UI.t("confirmed")}</span></dd></div></dl>`,

    setLang(lang) {
      UI.lang = lang; root.lang = lang; root.dir = lang === "ar" ? "rtl" : "ltr";
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* storage blocked */ }
      const css = UI.$("#bootstrap-css"), href = `assets/vendor/bootstrap/bootstrap${lang === "ar" ? ".rtl" : ""}.min.css`;
      if (css.getAttribute("href") !== href) css.setAttribute("href", href);

      UI.$$("[data-t]").forEach(el => {
        const k = el.dataset.t;
        if (!english.has(el)) english.set(el, el.textContent);
        const s = lang === "ar" ? I18N.ar[k] ?? english.get(el) : english.get(el);
        el.textContent = s.replace(/\{brand\}/g, UI.pick(CONFIG.brand));
      });
      // data-ta="placeholder:key,aria-label:key" translates attributes
      UI.$$("[data-ta]").forEach(el => el.dataset.ta.split(",").forEach(p => { const [a, k] = p.split(":"); el.setAttribute(a, UI.t(k)); }));
      UI.$$("[data-brand]").forEach(el => { el.textContent = UI.pick(CONFIG.brand); });
      UI.$$("[data-lang]").forEach(b => { b.textContent = lang === "ar" ? "English" : "العربية"; b.lang = lang === "ar" ? "en" : "ar"; });
      window.dispatchEvent(new Event("langchange"));
    },

    // Simple illustration of an open box for each food category
    art(cat, bare = false) {
      const ring = (x, y, r = 24) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="none" stroke="#a9652a" stroke-width="${r * .62}"/><circle r="${r}" fill="none" stroke="#d9943f" stroke-width="${r * .46}"/><g fill="#fff0cf">${[0, 50, 95, 150, 200, 250, 305].map((a, i) => `<ellipse cx="${(r + (i % 2 ? 3 : -3)) * Math.cos(a / 57.3)}" cy="${(r + (i % 2 ? 3 : -3)) * Math.sin(a / 57.3)}" rx="2.4" ry="1.4" transform-origin="center"/>`).join("")}</g></g>`;
      const ball = (x, y, r, c, d, stem = "") => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}"/><path d="M${-r * .1} ${r}A${r} ${r} 0 0 0 ${r} ${-r * .1}A${r * 1.15} ${r * 1.15} 0 0 1 ${-r * .1} ${r}" fill="${d}"/><ellipse cx="${-r * .35}" cy="${-r * .42}" rx="${r * .2}" ry="${r * .12}" fill="#fff" opacity=".55" transform="rotate(-35)"/>${stem}</g>`;
      const loaf = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-46" y="-19" width="92" height="38" rx="19" fill="#a9652a"/><rect x="-46" y="-19" width="92" height="32" rx="16" fill="#dba04e"/><path d="M-22-14l10 20M-2-15l10 20M18-14l9 18" stroke="#fbe0a8" stroke-width="5" stroke-linecap="round"/></g>`;
      const sprig = `<path d="M0-18q3-9 10-10M0-18q-6-7-11-6M0-18v-9" stroke="#2f6b3c" stroke-width="4" stroke-linecap="round" fill="none"/>`;
      const inside = {
        bread: loaf(112, 74, -28) + loaf(214, 70, 24) + ring(160, 68, 25) + ring(98, 96, 18) + ring(226, 96, 18),
        meal: `<ellipse cx="160" cy="94" rx="92" ry="38" fill="#e9b949"/><ellipse cx="152" cy="86" rx="76" ry="28" fill="#f6d272"/><g fill="#fff3c4">${[96, 118, 140, 168, 192, 214].map((x, i) => `<rect x="${x}" y="${78 + (i % 3) * 7}" width="10" height="4" rx="2" transform="rotate(${i * 37} ${x} 84)"/>`).join("")}</g><path d="M126 78q4-34 40-34 34 0 38 26 2 18-22 20-40 4-56-12z" fill="#a8551f"/><path d="M134 72q6-22 32-22 24 0 30 18-30-8-62 4z" fill="#d07a35"/><path d="M200 70l24-16" stroke="#f7ecd6" stroke-width="9" stroke-linecap="round"/><circle cx="226" cy="52" r="7" fill="#f7ecd6"/><g fill="#4f8f3a"><circle cx="112" cy="76" r="5"/><circle cx="122" cy="98" r="4"/><circle cx="208" cy="98" r="5"/></g>`,
        produce: `<path d="M74 92q8-46 60-62 14 2 8 16-14 44-52 58z" fill="#3a7d3f"/><path d="M84 90q10-36 50-52" stroke="#8cc46f" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M204 96q-6-52 28-62 24 6 18 40-6 30-46 22z" fill="#4b2450"/><path d="M228 34q4-12 14-14" stroke="#3a7d3f" stroke-width="8" stroke-linecap="round"/><path d="M216 80q-2-26 14-34" stroke="#8c5a92" stroke-width="5" fill="none" stroke-linecap="round"/>` + ball(146, 74, 27, "#d8432b", "#a92d1b", `<path d="M0-24l-9-5M0-24l9-5M0-24v-9M0-24l-6 5M0-24l6 5" stroke="#2f6b3c" stroke-width="4" stroke-linecap="round"/>`) + ball(196, 82, 24, "#f0962e", "#cc7216") + ball(104, 96, 20, "#f2d23c", "#cfa91c"),
        sweets: `${[[104, 82], [138, 66], [172, 82], [138, 98], [206, 66], [206, 98]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0-19L31 0 0 19-31 0z" fill="#b8702a"/><path d="M0-23L31-4 0 15-31-4z" fill="#eab452"/><ellipse cy="-4" rx="10" ry="5" fill="#7ba23f"/></g>`).join("")}${ball(238, 86, 19, "#f0d9ab", "#cfae74")}${ball(80, 100, 17, "#f0d9ab", "#cfae74")}`
      , sandwich: [[104, 78, -12], [160, 66, 6], [216, 78, 14]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-34 24L0-34 34 24z" fill="#a9652a"/><path d="M-27 20L0-26 27 20z" fill="#f3d9a4"/><path d="M-30 2q8 9 15 0t15 0 15 0 15 0v9h-60z" fill="#5f9e3f"/><path d="M-31 10h62l3 7h-68z" fill="#d8432b"/><path d="M-34 17h68v8h-68z" fill="#e6bd78"/></g>`).join("") + ball(84, 98, 14, "#d8432b", "#a92d1b") + ball(240, 98, 14, "#d8432b", "#a92d1b")
      }[cat] || "";
      const bg = { bread: "#ead9b8", meal: "#f3cf8a", produce: "#cfe3b4", sweets: "#f0cfb8", sandwich: "#cfe3b4" }[cat];
      return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bare ? "" : `<rect width="320" height="180" fill="${bg}"/><ellipse cx="172" cy="164" rx="124" ry="10" fill="#10231d" opacity=".16"/>`}<path d="M62 74L36 54 62 44z M258 74l28-20-28-10z" fill="#a87a48"/><path d="M62 44h196v60H62z" fill="#7d5530"/>${inside}<path d="M56 98h208l-10 58q-1 8-9 8H75q-8 0-9-8z" fill="#c9995f"/><path d="M56 98h208l-2 11H58z" fill="#dcb27c"/><path d="M210 109h52l-8 47q-1 8-9 8h-27z" fill="#b08048" opacity=".55"/><rect x="92" y="122" width="46" height="26" rx="5" fill="#c6ef57"/><path d="M100 131h30M100 139h18" stroke="#12463a" stroke-width="4" stroke-linecap="round"/></svg>`;
    }
  };

  document.addEventListener("click", e => {
    if (e.target.closest("[data-lang]")) UI.setLang(UI.lang === "ar" ? "en" : "ar");
    if (e.target.closest("[data-reset]")) API.resetDemo().then(() => UI.toast(UI.t("resetDone"), "arrow-counterclockwise"));
  });
  document.addEventListener("DOMContentLoaded", () => {
    UI.setLang(UI.lang);
    const mail = UI.$("#contact-mail");
    if (mail && CONFIG.contactEmail) { mail.hidden = false; mail.href = "mailto:" + CONFIG.contactEmail; mail.textContent = CONFIG.contactEmail; }
  });
})();
