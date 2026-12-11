const fs = require("fs");
const html = fs.readFileSync("assessment.html", "utf8");
const js = fs.readFileSync("assets/assessment.js", "utf8");
const css = fs.readFileSync("assets/assessment.css", "utf8");
const sitemap = fs.readFileSync("sitemap.xml", "utf8");\nconst workspaceHtml = fs.readFileSync("immigration-workspace.html", "utf8");\nconst workspaceJs = fs.readFileSync("assets/immigration-workspace.js", "utf8");\nconst workspaceCss = fs.readFileSync("assets/immigration-workspace.css", "utf8");\nconst immigrationPage = fs.readFileSync("immigration-canada.html", "utf8");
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
console.log("CanadaCase personalized immigration route, official links, no-false-CRS guard, private save and mobile result checks passed");\nfor (const marker of ["/immigration-workspace.html", "Checklist documentaire", "Mon plan d’action"]) { if (!workspaceHtml.includes(marker) && !immigrationPage.includes(marker)) throw new Error("Workspace HTML missing: " + marker); }\nfor (const marker of ["candidate_cases", "canadacase_workspace", "auth.getUser()", "user_id", "express_entry", "quebec", "case_title"]) { if (!workspaceJs.includes(marker)) throw new Error("Workspace persistence/security marker missing: " + marker); }\nfor (const marker of [".check-item", ".grid", "@media(max-width:700px)"]) { if (!workspaceCss.includes(marker)) throw new Error("Workspace responsive style missing: " + marker); }\nif (!sitemap.includes("immigration-workspace.html")) throw new Error("Workspace sitemap entry missing");\n