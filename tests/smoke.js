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
ok("v108 light default + welcome + test audio", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const audio = fs.readFileSync(__dirname + "/../js/audio.js", "utf8");
  const d = STORE.defaults();
  assert.strictEqual(d.plan.preset, "light");
  assert.strictEqual(d.plan.minutesPerDay, 30);
  assert.strictEqual(d.plan.durationWeeks, 85); /* honest Basic->B1 at 30m x 6 */
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(d.plan.startDate), "start date dynamic");
  assert.ok(Math.abs(Date.parse(d.plan.startDate) - Date.now()) < 2 * 864e5, "start = today");
  /* existing saved plan unchanged by the new default */
  const saved = STORE.migrate({ plan: { preset: "intensive", minutesPerDay: 120, durationWeeks: 26, startDate: "2026-12-21" } });
  assert.strictEqual(saved.plan.preset, "intensive");
  assert.strictEqual(saved.plan.minutesPerDay, 120);
  assert.strictEqual(saved.plan.durationWeeks, 26);
  /* honest finish: hours maths can extend the lesson schedule */
  assert.ok(app.includes("hoursWeeks") && app.includes("honestWeeks"), "honest projection");
  /* welcome: required v106 profile, Light preselected fresh, one Start,
     returning Continue, no email/guest clutter */
  for (const k of ["welcome-name", "welcome-gender", "welcome-country", "welcome-city",
    "welcome-age", "welcome-current", "welcome-target", "welcome-preset", "welcome-back",
    "Learn German", "30 minutes a day"])
    assert.ok(app.includes(k), k);
  assert.ok(!app.includes("welcome-guest") && !app.includes("welcome-email"), "welcome clutter back");
  assert.ok(app.includes('preset = returning'), "fresh pace must default Light");
  /* test audio surface: panel, unlock, voices/engine/error, guidance, deep link */
  for (const k of ["audioTestHtml", "bindAudioTest", "viewAudioTest", "#/audio-test",
    "German voices", "Selected voice", "Engine", "Last error",
    "Speech services by Google", "Install voice data",
    "Spoken Content", "android.settings.TTS_SETTINGS", "com.google.android.tts"])
    assert.ok(app.includes(k), k);
  assert.ok(audio.includes("unlock") && audio.includes("unlocked"), "audio unlock state");
  assert.ok(!/\.mp3/.test(app + audio), "hosted mp3 back");
});
ok("v108 fix-audio guide + detection + voice selector", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const audio = fs.readFileSync(__dirname + "/../js/audio.js", "utf8");
  for (const k of ["Fix audio", "guideChooserHtml", "guideStepsHtml", "data-at-device",
    "data-at-guide-back", "Samsung", "Xiaomi", "Redmi", "POCO", "Pixel",
    "userAgentData", "getHighEntropyValues", "brandFromText", "Detected",
    "data-at-voice", "at-voices"])
    assert.ok(app.includes(k), k);
  assert.ok(app.includes("/iPhone|iPad/i.test(t)"), "iOS detection must be iPhone/iPad only");
  assert.ok(audio.includes("pickGenderVoice(opts.gender, opts.voiceURI, opts.voiceMode)"),
    "selected voice must reach dialogue");
  assert.ok(!app.includes("set-voice-mode"), "duplicate voice select back in Settings");
});
ok("v108 flipped card back", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  assert.ok(!app.includes("flip-back-word"), "German word repeated on card back");
  assert.ok(app.includes("flip-meaning") && app.includes("fitFlipExample"), "meaning/fit missing");
  assert.ok(css.includes(".flip-example.fit-one-line") && css.includes("white-space:nowrap"), "one-line example");
  assert.ok(app.includes("size > 15"), "readable font floor");
});
ok("v109 tips table columns", () => {
  const css = require("fs").readFileSync(__dirname + "/../css/styles.css", "utf8");
  for (const k of [".tips-table tbody th{background:var(--vocab-tint)",
    ".tips-table thead th.art-der", ".tips-table tbody td.art-die",
    ".tips-table tbody td.art-das", "var(--skill-speaking-bg)", "var(--skill-writing-bg)"])
    assert.ok(css.includes(k), k);
});
ok("v110 tips table one row background", () => {
  const css = require("fs").readFileSync(__dirname + "/../css/styles.css", "utf8");
  const tail = css.slice(css.indexOf("v110 correction"));
  assert.ok(tail.includes(".tips-table tbody tr{background:var(--surface)}"), "row bg");
  assert.ok(tail.includes("tbody tr:nth-child(even){background:var(--surface2)}"), "zebra whole row");
  assert.ok(tail.includes("tbody th{background:transparent"), "word side no tint fill");
  assert.ok(tail.includes("tbody td{background:transparent"), "meaning side no tint fill");
  assert.ok(!tail.includes("background:var(--vocab-tint)"), "column tint back");
});
console.log("\n" + n + " smoke tests passed");
