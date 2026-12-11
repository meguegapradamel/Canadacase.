const fs = require("fs");
const html = fs.readFileSync("assessment.html", "utf8");
const js = fs.readFileSync("assets/assessment.js", "utf8");
const css = fs.readFileSync("assets/assessment.css", "utf8");
const sitemap = fs.readFileSync("sitemap.xml", "utf8");
for (const marker of ['name="target_program"', 'name="education_location"', 'name="work_location"', 'name="occupation"', 'id="official-sources-list"', 'id="route-label"', 'assets/assessment.js?v=20261211-readiness-02']) {
  if (!html.includes(marker)) throw new Error("Assessment HTML missing: " + marker);
}
for (const marker of ['Programme des travailleurs qualifiés (fédéral)', 'Programme de sélection des travailleurs qualifiés (PSTQ)', 'EDE d’immigration peut être requise', 'Preuve de fonds', 'official[answers.target_program]', 'profile_assessments', 'auth.getUser()', 'window.print()', 'score CRS']) {
  if (!js.includes(marker)) throw new Error("Assessment logic missing: " + marker);
}
if (js.includes('scoreCRS') || js.includes('calculateCRS') || js.includes('admissible = true')) throw new Error("Assessment must not claim to calculate CRS or confirm eligibility");
for (const marker of ['.route-badge', '.official-source-list', '@media(max-width:620px)']) {
  if (!css.includes(marker)) throw new Error("Assessment responsive result style missing: " + marker);
}
if (!sitemap.includes('<lastmod>2026-12-11</lastmod>')) throw new Error("Assessment sitemap freshness missing");
console.log("CanadaCase personalized immigration route, official links, no-false-CRS guard, private save and mobile result checks passed");