/* Contrast QA: compute WCAG ratios from the CSS theme variables.
   Run: node tests/contrast-check.js   (exit 1 if any pair fails)
   Body text must be >=7:1, UI/pill/chip text >=4.5:1, non-text
   indicators (step dots, heat cells) >=3:1 against the background. */
"use strict";
const fs = require("fs"), path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "css", "styles.css"), "utf8");

function varsFor(theme) {
  const vars = {};
  const blocks = theme === "light"
    ? [/:root,html\[data-theme="light"\]\{([^}]*)\}/g]
    : [new RegExp('html\\[data-theme="' + theme + '"\\]\\{([^}]*)\\}', "g")];
  for (const re of blocks) {
    let m;
    while ((m = re.exec(css))) {
      for (const decl of m[1].split(";")) {
        const kv = decl.match(/^\s*(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*$/);
        if (kv) vars[kv[1]] = kv[2];
      }
    }
  }
  // heat vars live in a later block per theme
  const heatRe = theme === "light"
    ? /:root,html\[data-theme="light"\]\{(--heat[^}]*)\}/
    : new RegExp('html\\[data-theme="' + theme + '"\\]\\{(--heat[^}]*)\\}');
  const hm = css.match(heatRe);
  if (hm) for (const decl of hm[1].split(";")) {
    const kv = decl.match(/^\s*(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*$/);
    if (kv) vars[kv[1]] = kv[2];
  }
  return vars;
}
function lum(hex) {
  const rgb = [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/* [label, fgVar, bgVar, min] — every pill/chip/badge/toggle pairing */
const PAIRS = [
  ["body text/bg", "--text", "--bg", 7], ["body text/surface", "--text", "--surface", 7],
  ["muted/bg", "--muted", "--bg", 4.5], ["muted/surface", "--muted", "--surface", 4.5],
  ["muted/surface2", "--muted", "--surface2", 4.5],
  ["primary button", "--accent-text", "--accent", 4.5],
  ["accent link/surface", "--accent", "--surface", 4.5],
  ["der/surface", "--der", "--surface", 4.5], ["die/surface", "--die", "--surface", 4.5],
  ["das/surface", "--das", "--surface", 4.5],
  ["der/vocab-tint", "--der", "--vocab-tint", 4.5],
  ["die/speaking-bg (tips col)", "--die", "--skill-speaking-bg", 4.5],
  ["das/writing-bg (tips col)", "--das", "--skill-writing-bg", 4.5],
  ["text/speaking-bg (tips col)", "--text", "--skill-speaking-bg", 4.5],
  ["text/writing-bg (tips col)", "--text", "--skill-writing-bg", 4.5],
  ["muted/surface2 (tips head)", "--muted", "--surface2", 4.5], ["die/vocab-tint", "--die", "--vocab-tint", 4.5],
  ["das/vocab-tint", "--das", "--vocab-tint", 4.5], ["text/vocab-tint", "--text", "--vocab-tint", 4.5],
  ["text/grammar-tint", "--text", "--grammar-tint", 4.5],
  ["text/example-tint", "--text", "--example-tint", 4.5],
  ["chip text/surface2", "--text", "--surface2", 4.5],
  ["done chip", "--green", "--ok-bg", 4.5], ["warn chip", "--amber", "--warn-bg", 4.5],
  ["today chip", "--accent-text", "--accent", 4.5],
  ["filter unselected", "--text", "--surface", 4.5],
  ["filter selected", "--accent-text", "--accent", 4.5],
  ["grade Again", "--red", "--bad-bg", 4.5], ["grade Hard", "--amber", "--warn-bg", 4.5],
  ["grade Good", "--green", "--ok-bg", 4.5], ["grade Easy", "--der", "--vocab-tint", 4.5],
  ["skill listening", "--skill-listening", "--skill-listening-bg", 4.5],
  ["skill speaking", "--skill-speaking", "--skill-speaking-bg", 4.5],
  ["skill writing", "--skill-writing", "--skill-writing-bg", 4.5],
  ["skill reading", "--skill-reading", "--skill-reading-bg", 4.5],
  ["error text/bad-bg", "--red", "--bad-bg", 4.5],
  ["success text/ok-bg", "--green", "--ok-bg", 4.5],
  ["swipe Know ind", "--green", "--ok-bg", 4.5],
  ["swipe Again ind", "--amber", "--warn-bg", 4.5],
  ["text/surface2 (card back)", "--text", "--surface2", 7],
  ["step dot active/bg", "--accent", "--bg", 3], ["step dot done/bg", "--green", "--bg", 3],
  ["heat4/bg", "--heat4", "--bg", 3],
];
let failed = 0;
for (const theme of ["light", "dark", "sepia", "deutschland", "deutschland-nacht", "contrast"]) {
  const v = varsFor(theme);
  let worst = null;
  for (const [label, fg, bg, min] of PAIRS) {
    if (!v[fg] || !v[bg]) { console.log(theme, "MISSING VAR", fg, bg); failed++; continue; }
    const r = ratio(v[fg], v[bg]);
    if (!worst || r / min < worst.r / worst.min) worst = { label, r, min };
    if (r < min) { console.log(`FAIL ${theme} ${label}: ${r.toFixed(2)} < ${min}`); failed++; }
  }
  if (theme.startsWith("deutschland")) {
    for (const [label, fg, bg, min] of [
      ["gold heading/bg", "--gold", "--bg", 4.5], ["gold heading/surface", "--gold", "--surface", 4.5],
      ["gold link/surface", "--gold", "--surface", 4.5],
      ["black on gold fill", "--gold-on-fill", "--gold-fill", 4.5],
      ["text/gold-tint", "--text", "--gold-tint", 4.5],
      ["gold line/bg (non-text)", "--gold-line", "--bg", 3],
    ]) {
      if (!v[fg] || !v[bg]) { console.log(theme, "MISSING VAR", fg, bg); failed++; continue; }
      const r = ratio(v[fg], v[bg]);
      if (r < min) { console.log(`FAIL ${theme} ${label}: ${r.toFixed(2)} < ${min}`); failed++; }
      else console.log(theme, label, r.toFixed(2) + ":1 (min " + min + ")");
    }
  }
  console.log(theme.padEnd(9), "worst:", worst.label, worst.r.toFixed(2) + ":1 (min " + worst.min + ")",
    "| body", ratio(v["--text"], v["--bg"]).toFixed(2) + ":1");
}
console.log(failed ? failed + " FAILURES" : "All contrast pairs pass");
process.exit(failed ? 1 : 0);
