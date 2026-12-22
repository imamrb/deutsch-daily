/* Deutsch Daily smoke tests — no deps. Run: node tests/smoke.js
   Covers debate-P0 safety net: schema guard, cloud merge of the fields
   that used to be dropped, SRS grading intervals. */
"use strict";
const assert = require("assert");
const STORE = require("../js/store.js");
const CLOUD = require("../js/cloud.js");
const SRS = require("../js/srs.js");
let n = 0;
function ok(name, fn) { fn(); n++; console.log("ok -", name); }

/* schema guard: defaults + migrate fill every known field */
ok("defaults has P0 fields", () => {
  const d = STORE.defaults();
  for (const k of ["lessonStepsDone","lessonStep","stepEvidence","viewPrefs",
    "lightDays","knownWords","exerciseIndex","selfRating"])
    assert.ok(k in d, k);
});
ok("migrate repairs partial/corrupt state", () => {
  const s = STORE.migrate({ plan: {}, lessonStepsDone: { 3: [0, 1, 1, 99] },
    knownWords: "nope", viewPrefs: [1] });
  assert.deepStrictEqual(s.lessonStepsDone[3], [0, 1]);
  assert.deepStrictEqual(s.knownWords, []);
  assert.deepStrictEqual(s.viewPrefs, {});
  assert.ok(s.stepEvidence && s.lightDays);
});

/* cloud merge: union/max/newest for previously-unmerged fields */
function base(extra) {
  return Object.assign(STORE.defaults(), {
    updatedAt: "2026-12-18T10:00:00.000Z" }, extra || {});
}
ok("merge unions steps/evidence/knownWords/lightDays", () => {
  const local = base({ lessonStepsDone: { 5: [0, 1] },
    stepEvidence: { 5: { 2: true, 6: { speak: true } } },
    knownWords: ["der Hund"], lightDays: { "2026-12-18": true },
    viewPrefs: { words: "list" }, lessonStep: { 5: 2 },
    exerciseIndex: { 5: 3 }, selfRating: { 5: "Okay" } });
  const remote = base({ updatedAt: "2026-12-18T09:00:00.000Z",
    lessonStepsDone: { 5: [1, 2], 6: [0] },
    stepEvidence: { 5: { 3: true, 6: { write: true } } },
    knownWords: ["die Katze"], lightDays: { "2026-12-17": true },
    viewPrefs: { flashcards: "swipe", words: "focus" }, lessonStep: { 5: 1, 6: 0 },
    exerciseIndex: { 5: 7 }, selfRating: { 6: "Confident" } });
  const m = CLOUD.mergeStates(local, remote);
  assert.deepStrictEqual(m.lessonStepsDone[5], [0, 1, 2]);
  assert.deepStrictEqual(m.lessonStepsDone[6], [0]);
  assert.strictEqual(m.stepEvidence[5][2], true);
  assert.strictEqual(m.stepEvidence[5][3], true);
  assert.deepStrictEqual(m.stepEvidence[5][6], { speak: true, write: true });
  assert.deepStrictEqual(m.knownWords.sort(), ["der Hund", "die Katze"]);
  assert.ok(m.lightDays["2026-12-18"] && m.lightDays["2026-12-17"]);
  assert.strictEqual(m.viewPrefs.words, "list"); /* newest wins */
  assert.strictEqual(m.viewPrefs.flashcards, "swipe");
  assert.strictEqual(m.lessonStep[5], 2);
  assert.strictEqual(m.exerciseIndex[5], 7);
  assert.strictEqual(m.selfRating[6], "Confident");
});
ok("merge output passes schema guard", () => {
  const m = CLOUD.mergeStates(base(), base({ lessonStepsDone: null }));
  for (const k of ["lessonStepsDone","stepEvidence","viewPrefs","lightDays","knownWords"])
    assert.ok(m[k] && typeof m[k] === "object", k);
  const e = CLOUD.ensureShape(null);
  assert.deepStrictEqual(e.completedDays, []);
});

/* SRS intervals used by grade buttons */
ok("srs grade intervals", () => {
  const c = SRS.newCard();
  assert.strictEqual(SRS.grade(c, 0, "2026-12-18").interval, 0);
  assert.strictEqual(SRS.grade(c, 2, "2026-12-18").interval, 1);
  assert.strictEqual(SRS.grade(c, 3, "2026-12-18").interval, 3);
});
/* sound map (v70): no generic tap/nav sounds, ever */
ok("sound map: meaningful only", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(!app.includes('sfx("tap")') && !app.includes('sfx("nav")'), "generic tap/nav sound back");
  for (const k of ["know","learning","correct","wrong","complete","flip","toggle","undo"])
    assert.ok(app.includes('sfx("' + k + '")') || app.includes('sfx(g === 0'), k);
  assert.ok(app.includes("sfxLast"), "throttle missing");
});
/* popup system (v82): one component family, queued toast stays gone */
ok("popup system unified", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = require("fs").readFileSync(__dirname + "/../css/styles.css", "utf8");
  for (const k of ["toastAction","toastKind","pop-sheet","pop-grabber","pop-close"])
    assert.ok(app.includes(k) || css.includes(k), k);
  for (const k of ["--pop-bg","--pop-radius","backdrop-filter","prefers-reduced-motion"])
    assert.ok(css.includes(k), k);
  assert.ok(!app.includes("Queued in flashcards"), "queued toast back");
});
/* v89: home stat strip (no pill overlap), revenge drill, anki export */
ok("home stats + revenge + anki", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = require("fs").readFileSync(__dirname + "/../css/styles.css", "utf8");
  for (const k of ["home-stats","home-stat","viewRevenge","#/revenge","anki-export","revengeQueue"])
    assert.ok(app.includes(k) || css.includes(k), k);
  assert.ok(css.includes("grid-template-columns:repeat(4,minmax(0,1fr))"), "stat grid minmax");
  assert.ok(!app.includes("home-chips"), "old home pill row back");
});
ok("cheat sheets + dialogue default", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = require("fs").readFileSync(__dirname + "/../css/styles.css", "utf8");
  for (const k of ["sheet-table","sheet-scroll"]) assert.ok(app.includes(k)||css.includes(k),k);
  assert.ok(!app.includes('pref("dialogue"'), "dialogue pref persistence back");
  // v103 owner: line-by-line removed, all dialogue lines shown
  assert.ok(!/Line by line|dlgFull|dToggle/.test(app), "line-by-line back");
});
ok("lemmatisation lookup", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  for (const k of ["lookupWord","IRREGULAR_LEMMAS","lemmaCandidates","sepIndex","pop-lemma"]) assert.ok(app.includes(k),k);
});
ok("words list compact grid", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = require("fs").readFileSync(__dirname + "/../css/styles.css", "utf8");
  assert.ok(css.includes("word-row-lesson") && css.includes('"ex ex actions"'));
  assert.ok(!app.includes("data-w-search"), "lesson word search strip back");
});
ok("know/learning swipe only", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  // v100 owner: no Know/Learning buttons in any list view; swipe only
  for (const k of ["data-mark-know","data-mark-learn","data-word-know","data-word-learn","markButtonsHtml"])
    assert.ok(!app.includes(k), k+" back in list view");
  // v103 owner: words card order Know first, then Learning
  assert.ok(app.indexOf("data-w-know") > -1 && app.indexOf("data-w-know") < app.indexOf("data-w-learn"), "swipe must be Know|Learning");
  assert.ok(app.includes("data-state-dot"), "list status dots missing");
  assert.ok(!app.includes("data-add-word"), "redundant + button back");
  assert.ok(!/var listWrap =/.test(app), "listWrap var collision back (v97)");
});
ok("view switch resets transient state", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes("wIdx = 0; wHistory = []"));
  assert.ok(app.includes("queue = queue.slice(idx); idx = 0; flipped = false; lastGrade = null;"));
});
ok("grammar tips coverage", () => {
  // v102 owner: every lesson gets a topic-matched tip, no generic filler
  const fs = require("fs");
  global.window = {};
  for (const f of ["level-a1","level-a2","level-b1","level-exam"]) {
    const prev = global.window.DD_LESSONS || [];
    eval(fs.readFileSync(__dirname + "/../js/data/" + f + ".js", "utf8"));
    global.window.DD_LESSONS = prev.concat(global.window.DD_LESSONS.filter(l => !prev.find(x => x.day === l.day)));
  }
  const tips = require("../js/grammar-tips.js");
  const seen = {};
  for (const l of global.window.DD_LESSONS) {
    const t = tips.tipFor(l);
    assert.ok(t && t.formula && t.tip, "no tip day " + l.day + " " + l.grammar.title);
    seen[t.formula] = (seen[t.formula] || 0) + 1;
  }
  assert.ok(Object.keys(seen).length >= 60, "tips too generic: " + Object.keys(seen).length);
  assert.ok(Math.max(...Object.values(seen)) <= 8, "one tip repeated everywhere");
});
ok("v103 fix pass guards", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes("Back to lesson"), "cheat sheet back link missing");
  assert.ok(app.includes("flip-back-emoji"), "flipped card emoji missing");
  assert.ok(!app.includes("step-gate-hint"), "gate hint back");
  assert.ok(!app.includes("soon-chip"), "soon chips back");
  assert.ok(app.includes("Retry mistakes") && !app.includes("Mistake revenge"), "revenge label back");
  global.window = {};
  eval(fs.readFileSync(__dirname + "/../js/data/wordbank.js", "utf8"));
  const words = global.window.DD_WORDBANK.words;
  const seen = new Set();
  for (const w of words) { assert.ok(!seen.has(w.d), "duplicate word " + w.d); seen.add(w.d); }
  assert.strictEqual(words.find(w => w.d === "November").a, "der");
});
console.log("\n" + n + " smoke tests passed");
