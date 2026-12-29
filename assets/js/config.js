/* ------------------------------------------------------------------
   PROJECT SETTINGS. Change the project here first.
   ------------------------------------------------------------------ */
window.CONFIG = {
  // Working name only. Change it here and it updates on every page
  // (also change the <title> and <meta> tags at the top of each .html file).
  brand: { en: "Zad", ar: "زاد" },

  contactEmail: "",          // shown in the footer when filled in
  formEndpoint: "",          // URL that receives the sign-up form as JSON (POST)

  // Impact assumptions. Weigh real boxes, then update.
  kgPerBox: 1,               // assumption
  co2PerBox: 2.7,            // kg CO2e, estimate derived from Too Good To Go 2025 figures

  // Team section stays hidden while this list is empty.
  // Example entry:
  // { name: "Full Name", role: { en: "Web", ar: "الويب" }, work: { en: "What they built", ar: "ماذا أنجز" }, ceo: false }
  team: []
};
