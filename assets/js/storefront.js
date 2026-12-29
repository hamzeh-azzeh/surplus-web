/* The interactive shop window in the hero: 40 unsold items, one evening. */
(() => {
  // One row per half hour from 19:00. Example figures: 24 sold + 9 donated + 7 recorded = 40.
  const STEPS = [
    { time: "19:00", sold: 0 }, { time: "19:30", sold: 4 }, { time: "20:00", sold: 9 }, { time: "20:30", sold: 15 },
    { time: "21:00", sold: 20 }, { time: "21:30", sold: 23 }, { time: "22:00", sold: 24 },
    { time: "22:30", sold: 24, given: 9 }, { time: "23:00", sold: 24, given: 9, noted: 7 },
    { time: "18:00", tomorrow: true, skipped: 15 }
  ];
  const TOTAL = 40, COLS = 10;
  // Fixed "random" order in which items leave the shelf
  const order = [...Array(TOTAL).keys()].sort((a, b) => (a * 17 + 5) % 41 - (b * 17 + 5) % 41);
  const host = UI.$("#storefront"), range = UI.$("#evening"), play = UI.$("#play");
  let timer = null;

  const symbols = `
    <symbol id="i-ring" viewBox="-20 -20 40 40"><circle r="12" fill="none" stroke="#9a5722" stroke-width="10"/><circle cy="-1" r="12" fill="none" stroke="#d58c37" stroke-width="7"/><path d="M-12-6l2 1M-3-14l2 1M8-10l1 2M13 0l-2 1M7 9l-2 1M-6 11l2 0M-13 4l1-2" stroke="#fff0cf" stroke-width="2.4" stroke-linecap="round"/></symbol>
    <symbol id="i-loaf" viewBox="-20 -20 40 40"><path d="M-17 13V0q0-13 17-13T17 0v13z" fill="#9a5722"/><path d="M-17 9V0q0-13 17-13T17 0v9z" fill="#d99a48"/><path d="M-9-6l4 9M0-8l4 10M9-6l3 8" stroke="#fbe0a8" stroke-width="3" stroke-linecap="round"/></symbol>
    <symbol id="i-flat" viewBox="-20 -20 40 40"><g><ellipse cy="10" rx="17" ry="5" fill="#a9652a"/><ellipse cy="7" rx="17" ry="5" fill="#e6bd78"/><ellipse cy="2" rx="17" ry="5" fill="#a9652a"/><ellipse cy="-1" rx="17" ry="5" fill="#efcb8b"/><ellipse cx="-5" cy="-2" rx="4" ry="1.4" fill="#c98a45"/><ellipse cx="6" cy="0" rx="3" ry="1.2" fill="#c98a45"/></g></symbol>
    <symbol id="i-roll" viewBox="-20 -20 40 40"><path d="M-17 10q-2-10 6-17Q0-15 11-7q8 7 6 17-5-6-9-6-8-4-16 0-4 0-9 6z" fill="#b06a28"/><path d="M-15 6q0-8 6-12Q0-13 9-6q6 4 6 12-4-5-8-5-7-4-14 0-4 0-8 5z" fill="#e0a04c"/><path d="M-6-9l-1 9M6-9l1 9" stroke="#b06a28" stroke-width="2.4" stroke-linecap="round"/></symbol>
    <symbol id="i-sold" viewBox="-20 -20 40 40"><path d="M-15-3h30v16h-30z" fill="#a97842"/><path d="M-15-3l4-7h22l4 7z" fill="#cf9f63"/><rect x="-7" y="1" width="14" height="8" rx="2" fill="#c6ef57"/><path d="M-3 5l2 2 4-4" stroke="#12463a" stroke-width="2" fill="none" stroke-linecap="round"/></symbol>
    <symbol id="i-given" viewBox="-20 -20 40 40"><path d="M-15-3h30v16h-30z" fill="#12463a"/><path d="M-15-3l4-7h22l4 7z" fill="#1f6352"/><path d="M0 11q-7-5-7-9 0-3 3-3 3 0 4 3 1-3 4-3 3 0 3 3 0 4-7 9z" fill="#fff"/></symbol>
    <symbol id="i-noted" viewBox="-20 -20 40 40"><rect x="-13" y="-10" width="26" height="23" rx="4" fill="none" stroke="#8a4a1c" stroke-width="2.5" stroke-dasharray="4 4"/><path d="M-5-3L5 7M5-3L-5 7" stroke="#8a4a1c" stroke-width="2.5" stroke-linecap="round"/></symbol>
    <symbol id="i-skip" viewBox="-20 -20 40 40"><ellipse cy="11" rx="12" ry="2" fill="#8a4a1c" opacity=".3"/></symbol>`;

  // Hillside houses behind the shop: x, y, width, height, lit windows
  const houses = [[-10, 170, 70, 330, 1], [48, 130, 58, 330, 2], [560, 150, 62, 330, 1], [612, 108, 60, 380, 2], [664, 176, 70, 330, 1]];
  const lit = houses.map(([x, y, w, h, n], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${i % 2 ? "#1b5547" : "#174b3f"}"/><rect x="${x + 8}" y="${y - 12}" width="16" height="12" fill="#1b5547"/>` +
    [0, 1, 2, 3].map(r => `<rect x="${x + 12 + (r * n % 2) * 24}" y="${y + 24 + r * 46}" width="13" height="20" rx="1" fill="${(r + i) % 3 ? "#0f3b31" : "#ffd98a"}"/>`).join("")).join("");

  // People come to the window, take a box and leave. in/out are steps of the evening.
  const person = ({ coat, shade, skin, hair, scarf, small }) => `<g transform="scale(${small ? 0.74 : 1})"><ellipse cy="2" rx="27" ry="5" fill="#051a15" opacity=".5"/>
    <path d="M-12-50h11l-1 48h-9zM2-50h11l-2 48H3z" fill="#22312c"/><path d="M-13-6h13v7h-17q0-5 4-7zM2-6h12q4 2 4 7H2z" fill="#0c1512"/>
    <path d="M-23-46q-2-52 9-64Q0-119 14-110q11 12 9 64Q0-39-23-46z" fill="${coat}"/><path d="M4-114q6 0 10 4 11 12 9 64-6 2-12 3 4-40-7-71z" fill="${shade}"/>
    ${scarf ? `<path d="M-19-104q-2-46 19-46t19 46q-19 13-38 0z" fill="${scarf}"/><ellipse cy="-129" rx="11" ry="13" fill="${skin}"/>` : `<rect x="-6" y="-118" width="12" height="12" fill="${skin}"/><ellipse cy="-130" rx="14" ry="16" fill="${skin}"/><path d="M-15-130q-2-20 15-20t15 20q-5-10-15-10t-15 10z" fill="${hair}"/>`}
    <g class="carry"><path d="M-16-22h34v-22h-34z" transform="translate(0 -26)" fill="#c9995f"/><path d="M-16-70l4-7h26l4 7z" fill="#dcb27c"/><rect x="-6" y="-64" width="14" height="9" rx="2" fill="#c6ef57"/><path d="M-20-88q-4 20 6 28M20-88q4 20-4 28" stroke="${coat}" stroke-width="9" stroke-linecap="round" fill="none"/></g></g>`;
  const people = [
    { in: 1, out: 3, x: 190, from: -60, to: 780, coat: "#b34517", shade: "#8c330e", skin: "#c98f63", scarf: "#f0d9ab" },
    { in: 2, out: 5, x: 470, from: 780, to: -60, coat: "#e9b949", shade: "#c99527", skin: "#a86f45", hair: "#2a1a12" },
    { in: 2, out: 5, x: 415, from: 760, to: -90, coat: "#d8432b", shade: "#ad2f1c", skin: "#a86f45", hair: "#2a1a12", small: 1 },
    { in: 4, out: 6, x: 285, from: -60, to: 780, coat: "#7fb5a4", shade: "#5b9382", skin: "#d9a679", hair: "#5b5148" }
  ];
  const van = `<g class="walker" data-w="van"><ellipse cx="0" cy="2" rx="120" ry="7" fill="#051a15" opacity=".5"/><path d="M-112-14v-76q0-8 8-8H36v84z" fill="#f7fbe9"/><path d="M36-80h34q8 0 13 8l18 28q3 5 3 10v20H36z" fill="#c6ef57"/><path d="M48-70h20q5 0 8 5l12 21H48z" fill="#1b5547"/><path d="M-112-30H104v16H-112z" fill="#12463a"/><path d="M-38-40q-20-14-20-26 0-9 9-9 8 0 11 8 3-8 11-8 9 0 9 9 0 12-20 26z" fill="#b34517"/><path d="M98-34h7v9h-7z" fill="#ffe9b8"/>${[-66, 62].map(x => `<circle cx="${x}" cy="-12" r="17" fill="#0c1512"/><circle cx="${x}" cy="-12" r="7" fill="#9fb3a8"/>`).join("")}</g>`;
  const stars = [[24, 120], [60, 22], [132, 14], [240, 24], [330, 12], [470, 20], [585, 14], [650, 40], [684, 84], [640, 92], [12, 26]];

  host.innerHTML = `<svg viewBox="0 0 700 560" role="img" aria-labelledby="sf-title"><title id="sf-title"></title>
    <defs>${symbols}
      <linearGradient id="glow" x2="0" y2="1"><stop stop-color="#ffe9b8"/><stop offset="1" stop-color="#f6be68"/></linearGradient>
      <linearGradient id="pool" x2="0" y2="1"><stop stop-color="#f6be68" stop-opacity=".55"/><stop offset="1" stop-color="#f6be68" stop-opacity="0"/></linearGradient>
      <clipPath id="room"><rect x="106" y="156" width="488" height="268" rx="4"/></clipPath></defs>
    ${stars.map(([x, y], i) => `<circle class="star" style="animation-delay:${i * .4}s" cx="${x}" cy="${y}" r="${1.4 + i % 3 * .6}" fill="#f4efd9"/>`).join("")}<path d="M44 40a22 22 0 1 0 14 34 18 18 0 0 1-14-34z" fill="#f4efd9"/>${lit}
    <rect y="470" width="700" height="90" fill="#0a251f"/><path d="M90 470h520l84 90H6z" fill="url(#pool)"/>
    <rect x="80" y="40" width="540" height="432" fill="#e7dcc2"/><path d="M80 40h540v10H80z" fill="#f5eedb"/>
    <path d="M80 92h26M80 230h18M80 300h24M80 372h16M602 210h18M596 292h24M604 364h16M80 440h26" stroke="#cdbf9f" stroke-width="3"/>
    <rect x="106" y="58" width="488" height="52" rx="4" fill="#12463a"/>
    <text x="350" y="94" text-anchor="middle" class="sign" id="sign"></text>
    <g id="clock" transform="translate(562 84)"><circle r="19" fill="#f5eedb"/><path id="hour" d="M0 2v-10" stroke="#10231d" stroke-width="4" stroke-linecap="round"/><path id="minute" d="M0 3v-15" stroke="#b34517" stroke-width="2.6" stroke-linecap="round"/></g>
    <rect x="98" y="148" width="504" height="284" rx="6" fill="#0e372d"/><g clip-path="url(#room)"><rect x="106" y="156" width="488" height="268" fill="url(#glow)"/>
      ${[212, 278, 344, 410].map(y => `<rect x="106" y="${y}" width="488" height="7" fill="#a8703a"/><rect x="106" y="${y + 7}" width="488" height="5" fill="#8a4a1c" opacity=".3"/>`).join("")}
      ${[...Array(TOTAL).keys()].map(i => `<use class="item" data-i="${i}" x="${116 + (i % COLS) * 47}" y="${171 + Math.floor(i / COLS) * 66}" width="44" height="44"/>`).join("")}
    </g>
    <path d="M106 156h120L106 330z" fill="#fff" opacity=".13"/>
    <path d="M86 112h528l16 34H70z" fill="#c6ef57"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${123.7 + i * 75.4} 112h37.7l${(i * 2 + 2 - 7) * 1.14 + 1} 34h-40z" fill="#f7fbe9"/>`).join("")}
    ${[...Array(14).keys()].map(i => `<path d="M${70 + i * 40} 146h40v6a20 12 0 0 1-40 0z" fill="${i % 2 ? "#f7fbe9" : "#c6ef57"}"/>`).join("")}
    <rect x="90" y="432" width="520" height="12" rx="2" fill="#f5eedb"/><rect x="106" y="444" width="488" height="28" fill="#d8caa9"/>
    <g fill="#a8501f"><path d="M92 478h34l-5 34h-24z"/><path d="M574 478h34l-5 34h-24z"/></g><g fill="#3a7d3f"><ellipse cx="100" cy="462" rx="13" ry="20"/><ellipse cx="117" cy="456" rx="12" ry="24"/><ellipse cx="582" cy="456" rx="12" ry="24"/><ellipse cx="599" cy="462" rx="13" ry="20"/></g>
    ${van}${people.map((p, i) => `<g class="walker" data-w="${i}">${person(p)}</g>`).join("")}</svg>`;

  const walkers = UI.$$(".walker", host);
  const items = UI.$$(".item", host), foods = ["ring", "loaf", "flat", "roll"];

  function draw() {
    const n = +range.value, s = STEPS[n], sold = s.sold || 0, given = s.given || 0, noted = s.noted || 0, skipped = s.skipped || 0;
    items.forEach((el, i) => {
      const k = order.indexOf(i);
      const kind = s.tomorrow ? (k < skipped ? "skip" : null) : k < sold ? "sold" : k < sold + given ? "given" : k < sold + given + noted ? "noted" : null;
      const ref = "#i-" + (kind || foods[Math.floor(i / COLS)]);
      if (el.getAttribute("href") !== ref) {
        const first = !el.hasAttribute("href");
        el.setAttribute("href", ref);
        if (!first) { el.classList.remove("pop"); void el.getBoundingClientRect(); el.classList.add("pop"); }
      }
    });
    walkers.forEach(g => {
      const w = g.dataset.w === "van" ? { in: 7, out: 8, x: 350, from: 860, to: -170 } : people[g.dataset.w];
      const away = n < w.in ? w.from : w.to, here = n >= w.in && n < w.out;
      g.style.transform = `translate(${s.tomorrow ? w.from : here ? w.x : away}px, 546px)`;
      g.classList.toggle("has-box", n > w.in); g.classList.toggle("reset", !!s.tomorrow || n === 0);
    });
    const [h, m] = s.time.split(":").map(Number);
    UI.$("#hour", host).setAttribute("transform", `rotate(${(h % 12) * 30 + m / 2})`);
    UI.$("#minute", host).setAttribute("transform", `rotate(${m * 6})`);
    UI.$("#sign", host).textContent = UI.pick(CONFIG.brand);
    const phase = s.tomorrow ? "sfTomorrow" : n === 0 ? "sf0" : n < 6 ? "sfSell" : n === 6 ? "sfClose" : n === 7 ? "sfGive" : "sfNote";
    const note = UI.t(phase, { n: sold });
    UI.$("#window-note").innerHTML = `<b>${s.tomorrow ? UI.t("nextSunday") : `<bdi>${s.time}</bdi>`}</b> ${UI.esc(note)}`;
    UI.$("#sf-title", host).textContent = UI.t("sfAlt") + " " + note;
    range.setAttribute("aria-valuetext", (s.tomorrow ? UI.t("nextSunday") : s.time) + ". " + note);
    const cells = s.tomorrow
      ? [["tShelf", TOTAL - skipped], ["tLess", skipped]]
      : [["tShelf", TOTAL - sold - given - noted], ["tSold", sold], ["tGiven", given], ["tNoted", noted]];
    UI.$("#tally").innerHTML = cells.map(([k, v]) => `<div class="${k}"><dt>${UI.t(k)}</dt><dd>${v}</dd></div>`).join("");
  }
  function stop() {
    clearInterval(timer); timer = null;
    play.innerHTML = '<i class="bi bi-play-fill" aria-hidden="true"></i>'; play.setAttribute("aria-label", UI.t("playLabel"));
  }
  function start() {
    if (+range.value === 9) { range.value = 0; draw(); }
    timer = setInterval(() => { range.value = +range.value + 1; draw(); if (+range.value === 9) stop(); }, 1900);
    play.innerHTML = '<i class="bi bi-pause-fill" aria-hidden="true"></i>'; play.setAttribute("aria-label", UI.t("pauseLabel"));
  }
  play.addEventListener("click", () => timer ? stop() : start());
  range.addEventListener("input", () => { stop(); draw(); });
  window.addEventListener("langchange", () => { draw(); play.setAttribute("aria-label", UI.t(timer ? "pauseLabel" : "playLabel")); });

  draw();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(() => { if (!timer && range.value === "0") start(); }, 1500);
})();
