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

/* v111 word reviews: ladder replaces SM-2 grades (full suite in
   tests/srs.test.js) */
ok("srs ladder", () => {
  assert.deepStrictEqual(SRS.LADDER, [1, 3, 7, 16, 35, 90]);
  const w = { de: "der Hund", en: "dog", type: "noun", article: "der" };
  const r = SRS.score(null, w, true, { today: "2026-12-18" }).record;
  assert.strictEqual(r.due, "2026-12-19");
  assert.strictEqual(SRS.score(r, w, true, { today: "2026-12-18" }).scored, false);
});
/* sound map (v70): no generic tap/nav sounds, ever */
ok("sound map: meaningful only", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(!app.includes('sfx("tap")') && !app.includes('sfx("nav")'), "generic tap/nav sound back");
  for (const k of ["correct","wrong","complete","flip","toggle","undo"])
    assert.ok(app.includes('sfx("' + k + '")') || app.includes('"' + k + '"'), k);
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
ok("quiz sets state, lists show status only", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  // v111 owner: Know/Learning buttons gone everywhere; the quiz sets
  // the state, lists only display it (status dots).
  for (const k of ["data-mark-know","data-mark-learn","data-word-know","data-word-learn",
      "markButtonsHtml","data-w-know","data-w-learn","data-grade","data-fc-grade"])
    assert.ok(!app.includes(k), k+" back");
  assert.ok(app.includes("data-state-dot"), "list status dots missing");
  assert.ok(app.includes("mountSession") && !app.includes("I already know this"), "I already know button removed v197");
  assert.ok(!app.includes("data-add-word"), "redundant + button back");
  assert.ok(!/var listWrap =/.test(app), "listWrap var collision back (v97)");
});
ok("session resume + segmented words toggle", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  // v111: sessions persist, so reload/pause resumes the next question;
  // Learn/List is a segmented control.
  assert.ok(app.includes("findSession") && app.includes("saveSession"));
  assert.ok(app.includes('data-w-mode="learn"') && app.includes('data-w-mode="list"'));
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
  assert.ok(app.includes("srs-emoji"), "learn card emoji missing");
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
  assert.ok(!("startDate" in d.plan) && !("endDate" in d.plan), "no plan date fields");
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
    "Speech services by Google", "Preferred engine", "Install voice data",
    "Spoken Content", "Read &amp; Speak", "iosMajor", "com.google.android.tts"])
    assert.ok(app.includes(k), k);
  assert.ok(audio.includes("unlock") && audio.includes("unlocked"), "audio unlock state");
  assert.ok(!/\.mp3/.test(app + audio), "hosted mp3 back");
});
ok("v108 fix-audio guide + detection + voice selector", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const audio = fs.readFileSync(__dirname + "/../js/audio.js", "utf8");
  for (const k of ["Fix audio", "guideChooserHtml", "guideStepsHtml", "#/audio-fix/",
    "viewAudioFix", "#/audio-fix", "Back to Test", "Samsung", "Xiaomi", "Redmi", "POCO", "Pixel",
    "userAgentData", "getHighEntropyValues", "brandFromText", "Detected",
    "data-at-voice", "at-voices"])
    assert.ok(app.includes(k), k);
  assert.ok(app.includes("/iPhone|iPad/i.test(t)"), "iOS detection must be iPhone/iPad only");
  assert.ok(audio.includes("pickGenderVoice(opts.gender, opts.voiceURI, opts.voiceMode)"),
    "selected voice must reach dialogue");
  assert.ok(!app.includes("set-voice-mode"), "duplicate voice select back in Settings");
});
ok("v111 learn card back", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  // back = meaning + plural + example translation, no German repeat
  assert.ok(app.includes("srs-meaning") && app.includes("srs-card"), "learn card missing");
  assert.ok(css.includes(".srs-option.correct") && css.includes(".srs-option.wrong"));
  assert.ok(css.includes(".at-voices") && css.includes("border-radius:16px"),
    "grouped inset voice list missing");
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
  const tail = css.slice(css.indexOf("v110 correction"), css.indexOf("v111 word reviews"));
  assert.ok(tail.includes(".tips-table tbody tr{background:var(--surface)}"), "row bg");
  assert.ok(tail.includes("tbody tr:nth-child(even){background:var(--surface2)}"), "zebra whole row");
  assert.ok(tail.includes("tbody th{background:transparent"), "word side no tint fill");
  assert.ok(tail.includes("tbody td{background:transparent"), "meaning side no tint fill");
  assert.ok(!tail.includes("background:var(--vocab-tint)"), "column tint back");
});

ok("v115 fix audio wizard one step", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  for (const k of ["guideSteps(brand)", "guideStepIndex", "data-guide-next", "data-guide-back",
    "Done — back to Test sound", "at-wizard-count", "at-wizard-bar"])
    assert.ok(app.includes(k), k);
  assert.ok(app.includes("Step ' + (guideStepIndex + 1)"), "Step x of y missing");
  assert.ok(!app.includes("guideStepsHtml(brand) + \"</div>\" +"), "all-steps list back");
  for (const k of [".at-wizard-step{font-size:1.25rem", ".at-wizard-nav .btn{min-height:56px"])
    assert.ok(css.includes(k), k);
});

ok("v116 test audio result colours", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  assert.ok(app.includes("You should hear: <b>"), "sentence not emphasised");
  for (const k of [".at-heard-row .btn.primary{background:var(--accent);color:var(--accent-text)",
    ".at-heard-row .btn:not(.primary){background:var(--surface);color:var(--text)",
    ".at-result-line{color:var(--text)", ".at-say{color:var(--text)"])
    assert.ok(css.includes(k), k);
});

ok("v122 welcome wizard + add to home screen", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  for (const k of ["welcome-step-label", "welcome-view-one", "welcome-view-list",
    "welcome-prev", "welcome-next", "welcome-skip", "data-home-platform",
    "Add to Home Screen", "beforeinstallprompt", "deferredInstallPrompt",
    "display-mode: standalone", "Start learning", "Skip for now",
    "persistWelcome", "validateProfile"])
    assert.ok(app.includes(k), k);
  assert.ok(app.includes('homePlatform !== "iphone"'), "install btn must hide on iPhone steps");
  assert.ok(css.includes(".w-nav .w-next") && css.includes(".w-home-steps"), "wizard css");
});

ok("v165 today lesson done shows last completed lesson tree", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes("function lastCompletedLessonToday()"), "helper gone");
  assert.ok(app.includes('h.at === today() && h.action === "completed"'),
    "must read today's completions from history");
  assert.ok(app.includes('"#/lesson/" + lastDone'), "row must open that lesson tree");
  assert.ok(!app.includes("Lesson · all complete"), "all-complete row must show last lesson");
});
ok("v166 profile time spent, home more/light day removed", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes("Time spent") && app.includes("14 days") && app.includes("Target "), "profile time spent missing");
  assert.ok(!app.includes("Light day") && !app.includes("light day"), "light day back");
  const home = app.slice(app.indexOf("function viewHome(el)"), app.indexOf("function viewPlan(el)"));
  assert.ok(!home.includes("<summary>More</summary>"), "home More section back");
  assert.ok(app.includes('if (currentRoute !== "lesson") return;'), "time must track active lesson study only");
});
ok("v168 lesson task no (done today) text, Done badge only", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const home = app.slice(app.indexOf("function viewHome(el)"), app.indexOf("function viewPlan(el)"));
  assert.ok(!/done today/i.test(home), "(done today) text back on Today tasks");
  assert.ok(home.includes('" Lesson · Day " + lastDone, "Done"'),
    "done lesson row must be Lesson · Day N + Done badge");
});
ok("v169 watch out strong traps only", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const m = app.match(/var cautionRe = (\/.+\/i);/);
  assert.ok(m, "cautionRe gone");
  const re = eval(m[1]);
  for (const s of ["Careful: ich will means I want.", "Watch out for stem changes.",
    "Do not confuse dass with das.", "Never use darauf for a person.",
    "Note worden, not geworden!", "Similar words are often a trap."])
    assert.ok(re.test(s), "strong trap missed: " + s);
  for (const s of ["The verb is always second.", "Only the masculine changes.",
    "Note that sie can mean her.", "Remember der becomes den.",
    "Sein is irregular.", "You must learn the article."])
    assert.ok(!re.test(s), "weak sentence earned Watch out: " + s);
});
ok("v123 example flipped side only", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const front = app.slice(app.indexOf("srs-face-front"), app.indexOf("srs-face-back"));
  assert.ok(!front.includes("srs-example") && !front.includes("data-srs-speak-ex"),
    "example leaked to card front");
  /* v170 owner: swipe Cards unchanged; derwortschatz design only in
     Profile Words/Verbs lists (.list-card), Perfekt + note always. */
  assert.ok(app.includes("list-card") && app.includes("listBadgesHtml") &&
    app.includes("derivePerfekt") && app.includes("verbNoteFallback") &&
    app.includes('id="verb-filter-btn"'), "v170 list design missing");
  assert.ok(!app.includes("Next batch") && !app.includes('" done · "'), "batch counter back");
  assert.ok(!app.includes('"New words " +'), "learn counter back");
});

ok("v124 copy search term, no open settings", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes("at-copy-btn") && app.includes("Copied ✓"), "copy button/feedback missing");
  assert.ok(!app.includes("android.settings.SETTINGS") && !app.includes(">Open Settings<"),
    "open settings button back");
});

ok("v134 iphone search term by ios version in step 1", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes('Your iPhone uses <b>iOS " + ios + "</b>'), "detected iOS version not named in step 1");
  assert.ok(app.includes('ios < 26) ? "Spoken Content" : "Read &amp; Speak"'), "term by version mapping gone");
  assert.ok(app.includes("<b>iOS 26 or newer:</b>") && app.includes("<b>iOS 18 or older:</b>"),
    "unknown-version fallback must label both terms");
  assert.ok(!app.includes("otherTerm"), "confusing other-term step back");
});

ok("v139 cards stats + deck visible", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  assert.ok(app.includes("cardsStatsHtml()") && app.includes("cardsDeckHtml()"), "stats/deck helpers gone");
  assert.ok((app.match(/cardsDeckHtml\(\)/g) || []).length >= 3,
    "deck must show on home, paused and done screens");
  assert.ok(app.includes("cards-deck"), "deck section gone");
  assert.ok(!css.includes("padding-top:18vh"), "done zone pushes stats/deck off-screen again");
});

ok("v140 cards stats above primary with emoji+text", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  for (const k of ['"🌱"', '"⭐"', '"✨"', '"Learning"', '"Mastered"', '"New left"'])
    assert.ok(app.includes(k), k);
  const home = app.slice(app.indexOf("function drawCardsHome()"), app.indexOf("function deckHtml()"));
  assert.ok(home.indexOf("cardsStatsHtml()") < home.indexOf("srs-home-actions"),
    "stats must be above Learn new words");
  assert.ok(home.indexOf("cardsDeckHtml()") > home.indexOf("srs-home-actions"),
    "deck must be below the primary action");
});

ok("v141 deck folded by default", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes('<details class="accordion cards-deck"><summary>Deck'),
    "deck must be a folded details/summary");
  assert.ok(!app.includes('cards-deck" open') && !app.includes("cards-deck' open"),
    "deck must start collapsed");
});

ok("v142 cards home pattern + review learning words", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  assert.ok(app.includes('class="home-stats cards-stats"'), "stats strip (Home pattern) gone");
  assert.ok(app.includes('class="card cards-primary"'), "primary card gone");
  assert.ok(app.includes("startLearningReview"),
    "review learning words option gone");
  assert.ok(app.includes('kind: "review", surface: "cards", practice: true'),
    "learning review must be a practice session");
  assert.ok((app.match(/if \(!sess\.practice\)/g) || []).length >= 2,
    "practice must not defer/reschedule words");
  assert.ok(css.includes(".cards-primary"), "primary card css gone");
  const home = app.slice(app.indexOf("function drawCardsHome()"), app.indexOf("function deckHtml()"));
  assert.ok(home.indexOf("cardsStatsHtml()") < home.indexOf("cards-primary") &&
    home.indexOf("cards-primary") < home.indexOf("cardsDeckHtml()"),
    "order must be stats row, primary card, folded deck");
});
ok("v161 weekly test gated on week lessons complete", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes("function dueWeeklyTest()"), "dueWeeklyTest helper gone");
  assert.ok(app.includes("var week = dueWeeklyTest();"), "Home must gate weekly test");
  assert.ok(!app.includes("Math.ceil(Math.max(1, c.done) / 6)"), "old ungated week calc back");
  assert.ok(app.includes('" Lesson · Day "'), "Today must show next lesson");
});
ok("v167 no XP/quests, declutter 1-6", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(!/\bXP\b|questHtml|dailyQuests|today-xp/.test(app), "XP/quest UI back");
  const home = app.slice(app.indexOf("function viewHome"), app.indexOf("function viewPlan"));
  assert.ok(home.includes("\"streak\"") && home.includes("learned today"), "streak/time must stay");
  assert.ok(!app.includes("function viewStats") && !app.includes("function viewProfile("), "Stats/detail pages back");
  assert.ok((app.match(/badgeShelfHtml\(\)/g) || []).length <= 1, "badges back (Progress removed v179)");
  assert.ok(!app.includes("function viewProgress") && !app.includes('#/progress">'), "Progress page back");
  assert.ok(app.includes('route === "progress") viewProfileDetails'), "legacy progress redirect gone");
  assert.ok((app.match(/heatmapHtml\(26\)/g) || []).length >= 1, "heatmap gone");
  assert.strictEqual((app.match(/Minutes · 14 days/g) || []).length, 0, "minutes copy back");
  assert.ok(app.includes("Time spent"), "Profile time spent gone");
});

ok("v171 force reload cannot hang", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const fr = app.slice(app.indexOf("function bindForceReload"), app.indexOf("function bindForceReload") + 3000);
  assert.ok(fr.includes("setTimeout(go, 2500)"), "hard deadline missing");
  assert.ok(fr.includes("Promise.all(jobs).then(go, go)"), "jobs must settle into go");
  assert.ok(!fr.includes('fetch(p, { cache: "no-store" })'), "hanging asset fetches back");
  assert.ok(fr.includes("try { save(); } catch"), "save must not block leaving");
});

ok("v172 Today always Lesson/Cards/Test, SW no stale app.js", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const sw = fs.readFileSync(__dirname + "/../sw.js", "utf8");
  const home = app.slice(app.indexOf("function viewHome"), app.indexOf("function viewPlan"));
  assert.ok(home.includes(">Today</h2>"), "Today heading gone");
  assert.ok(home.includes("Lesson · Day") && home.includes("Cards"), "Lesson/Cards rows gone");
  assert.ok(home.includes("nextWeeklyTest()") && home.includes("After Day"), "Test row must show when not due");
  assert.ok(!sw.includes("ignoreSearch: true"), "SW ignoreSearch serves stale versioned assets");
  assert.ok(sw.includes('e.request.mode === "navigate"'), "navigation must be network-first");
  assert.ok(app.includes('updateViaCache: "none"'), "SW update check must bypass HTTP cache");
});

ok("v173 home stats streak/minutes/words", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  const home = app.slice(app.indexOf("function viewHome"), app.indexOf("function viewPlan"));
  assert.ok(home.includes('" day" : " days"') && home.includes('"streak"'), "1 day streak label gone");
  assert.ok(home.includes('"learned today"'), "minutes learned label gone");
  assert.ok(home.includes('wordsToday + "/" + SRS.MAX_NEW_CARDS_DAY') && home.includes('"words today"'), "0/10 words today gone");
  assert.ok(css.includes(".home-stats-3{grid-template-columns:repeat(3"), "home stats must be 3 columns");
});

ok("v173 account edit route (card tap superseded v185)", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes('href="#/settings/account">Edit account</a>'), "Edit account must stay reachable from details");
  assert.ok(app.includes('accountHtml(section === "account")'), "account section must open");
  assert.ok(app.includes('viewSettings(el, parts[1])'), "settings sub-route gone");
});

ok("v174 profile card details (tap target superseded v185)", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes('<a class="profile-tab-head card" href="#/profile/details"'), "card tap must open details, not Settings");
  assert.ok(app.includes('href="#/profile/details"'), "card tap must open details");
  assert.ok(app.includes("function viewProfileDetails"), "details view gone");
  const det = app.slice(app.indexOf("function viewProfileDetails"), app.indexOf("function viewHelp"));
  for (const k of ["streak", "lessons done", "words learned", "time spent", "Activity", "timeSpentHtml()", "heatmapHtml(26)"])
    assert.ok(det.includes(k), k);
  assert.ok(!/\bXP\b|quest|badge/i.test(det), "gimmick in details");
});

ok("v175 Home Resume card after Progress, before Today", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const home = app.slice(app.indexOf("function viewHome"), app.indexOf("function viewPlan"));
  const iStats = home.indexOf("home-stats-3"), iProg = home.indexOf("home-progress-label");
  const iResume = home.indexOf("resumeHtml(d0)"), iToday = home.indexOf(">Today</h2>");
  assert.ok(iStats > -1 && iProg > iStats, "stats then Progress");
  assert.ok(iResume > iProg, "Resume must sit after Progress");
  assert.ok(iToday > iResume, "Resume must sit before Today tasks");
  assert.ok(app.includes('class="unit-card resume-card"'), "resume card markup gone");
});

ok("v176 Time spent only in Profile details, not Profile tab", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const tab = app.slice(app.indexOf("function viewProfileTab"), app.indexOf("function isNightTheme"));
  const det = app.slice(app.indexOf("function viewProfileDetails"), app.indexOf("function viewHelp"));
  assert.ok(!tab.includes("timeSpentHtml()") && !tab.includes("Time spent"), "Time spent back on Profile tab main");
  assert.ok(det.includes("timeSpentHtml()"), "Time spent gone from Profile details");
  assert.ok(!det.includes("at-back") && !det.includes("Back to Profile"), "details must have no back button");
  assert.ok(det.includes('"<h1>Profile</h1>"') && det.includes("profile-tab-head"), "details must look like Profile page");
  assert.ok(app.includes('profile: "profile"'), "Profile tab must highlight on profile/details");
  assert.ok(det.includes('">Activity</h2>') && det.includes("heatmapHtml(26)"), "Activity map must be visible v179");
  assert.ok(det.includes("<summary>Recent activity</summary>"), "detailed activity must be folded");
});

ok("v177 Account/Profile duplicate fields merged", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.strictEqual((app.match(/id="set-name"/g) || []).length, 1, "one Name field");
  assert.strictEqual((app.match(/id="profile-email"/g) || []).length, 1, "one Email field");
  assert.ok(!app.includes('id="profile-name"'), "duplicate Account name field back");
  assert.ok(!app.includes('id="cloud-email"'), "duplicate cloud email field back");
  assert.ok(!app.includes("<summary>Your profile</summary>"), "duplicate Your profile section back");
  assert.ok(!app.includes("<summary>Account</summary>"), "Account section must merge into Profile");
  assert.ok(app.includes("<summary>Profile</summary>"), "single Profile section gone");
  assert.ok(app.includes("S.user.name = full") && app.includes("S.settings.name = first"),
    "one Save must write both name stores");
});

ok("v178 lesson sections toggles, tree+completion adapt", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const store = fs.readFileSync(__dirname + "/../js/store.js", "utf8");
  for (const k of ["words","grammar","dialogue","listening","speaking"])
    assert.ok(app.includes('"' + k + '"') && store.includes(k + ": true"), k);
  for (const k of ["quiz","writing"])
    assert.ok(app.includes('"' + k + '"') && store.includes(k + ": false"), k + " must default off");
  assert.ok(app.includes("function enabledSteps()") && app.includes("function sectionOn(i)"), "helpers gone");
  assert.ok(app.includes("st.enabled.map") && app.includes("steps.map(function (i, pos)"), "tree/list must use enabled steps");
  assert.ok(app.includes("enabledSteps().every"), "completion must follow enabled steps only");
  assert.ok(app.includes("nextEnabledAfter(0)") && app.includes("nextEnabledAfter(i)"), "Intro/Skip flow must skip disabled");
  assert.ok(app.includes('data-lesson-section="') && app.includes("Keep at least one section on"), "Settings toggles gone");
  assert.ok(!app.includes("/8 done") && !app.includes('"/8"'), "hard-coded /8 count back");
  const prof = app.slice(app.indexOf("function viewProfileTab"), app.indexOf("function isNightTheme"));
  assert.ok(prof.includes('["#/plan", "calendar", "🗓️ Study plan"]'), "Study plan must be in Profile tab");
  const sett = app.slice(app.indexOf("function viewSettings"));
  assert.ok(!sett.includes('href="#/plan">Plan</a>'), "Plan link must not be in Settings");
});

ok("v180 study plan weeks calculated from remaining/pace/days", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const calc = app.slice(app.indexOf("function planCalc"), app.indexOf("/* Weeks a pace honestly needs"));
  assert.ok(calc.includes("remainingHours / weeklyHours"), "weeks must derive from remaining hours and pace");
  assert.ok(calc.includes("S.completedDays.filter"), "progress must reduce remaining lessons");
  assert.ok(!calc.includes("plan.durationWeeks"), "stored weeks must not drive the plan");
  assert.ok(!app.includes('id="plan-weeks"'), "manual Weeks input back");
  assert.ok(app.includes('id="plan-weeks-left"') && app.includes("refreshWeeks"), "live weeks display gone");
  assert.ok(app.includes('addEventListener("input", refreshWeeks)'), "pace edits must update weeks live");
});


ok("v181 finish from remaining lessons, no start/end fields", () => {
  const fs=require("fs"); const app=fs.readFileSync(__dirname+"/../js/app.js","utf8"); const calc = app.slice(app.indexOf("function planCalc"), app.indexOf("/* Weeks a pace honestly needs"));
  assert.ok(calc.includes("addDaysStr(today(), calendarDays)"), "finish = today + remaining pace");
  assert.ok(!calc.includes("plan.startDate") && !calc.includes("plan.endDate"), "dates drive finish");
  assert.ok(!app.includes('id="plan-start"') && !app.includes('id="plan-end"') && !app.includes('id="plan-use-end"'), "date inputs back");
});

ok("v182 Continue Day N on Profile tab (superseded v188)", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const prof = app.slice(app.indexOf("function viewProfileTab"), app.indexOf("function isNightTheme"));
  assert.ok(!prof.includes('Continue \\u00b7 Day '), "Continue button back on Profile tab");
});

ok("v183 no Finish step, lesson auto-completes", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(!app.includes('"Speaking", "Finish"]') && !app.includes('"Speaking & Writing", "Finish"]'), "Finish step back in step names");
  assert.ok(!app.includes("✓ Finish lesson") && !app.includes('id="lesson-complete"'), "Finish/manual complete back");
  assert.ok(!app.includes("<h2>Blocks") && !app.includes("data-rating"), "Finish card content back");
  assert.ok(app.includes("enabled.every(function (i) { return doneSteps.indexOf(i) >= 0; })"), "legacy all-sections-done must auto-complete");
  assert.ok(app.includes("lessonComplete = true"), "last section must auto-complete lesson");
  assert.ok(app.includes("[el.querySelector(\".intro-card\"), noteCard]"), "note/question must live in Intro");
  assert.ok(app.includes("Intro always stays."), "settings copy stale");
  assert.ok(!app.includes(">Tap to flip"), "tap-to-flip text back on Cards");
});


ok("v184 Continue removed from Profile details (tab too, v188)", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const tab = app.slice(app.indexOf("function viewProfileTab"), app.indexOf("function isNightTheme"));
  const det = app.slice(app.indexOf("function viewProfileDetails"), app.indexOf("function viewHelp"));
  assert.ok(!tab.includes('Continue \\u00b7 Day '), "Continue must stay off Profile tab");
  assert.ok(!det.includes("Continue"), "Continue must be removed from Profile details/list view");
  assert.ok(det.includes("Edit account"), "Edit account stays in Profile details");
});

ok("v185 words multi-filter + Study selection into Cards SRS", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const words = app.slice(app.indexOf("function viewWords"), app.indexOf("function viewSearch"));
  assert.ok(words.includes('id="words-filter-btn"') && words.includes('id="words-filters" hidden'), "words filter must be hidden until tapped");
  assert.ok(words.includes("wordsSelLevels") && words.includes("wordsSelCats"), "words multi-select state gone");
  assert.ok(!words.includes('id="words-group"') && !words.includes('id="words-level"'), "single-select dropdowns back");
  assert.ok(words.includes('id="words-study"') && words.includes('startStudySelection(currentHits.map(canonicalWord)'), "words Study must open selection in Cards");
  const verbs = app.slice(app.indexOf("function viewVerbs"), app.indexOf("function viewVerbQuiz"));
  assert.ok(verbs.includes('id="verb-study"') && verbs.includes('id="verb-quiz-link"'), "verbs Study + Quiz separate buttons gone");
  assert.ok(verbs.includes("startStudySelection(currentList.map(verbStudyWord)"), "verbs Study must open selection in Cards");
  assert.ok(app.includes("function studyBatch") && app.includes("SRS.CARDS_BATCH"), "study batch cap gone");
  assert.ok(app.includes("pendingStudy") && app.includes('kind: "learn", surface: "cards"'), "study must run as Cards SRS session");
  assert.ok(app.includes("Study done"), "study done state gone");
});

ok("v185 profile card tap details not Settings, no Continue in details/list", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const tab = app.slice(app.indexOf("function viewProfileTab"), app.indexOf("function isNightTheme"));
  const det = app.slice(app.indexOf("function viewProfileDetails"), app.indexOf("function viewHelp"));
  assert.ok(tab.includes('<a class="profile-tab-head card" href="#/profile/details"'), "whole profile card must open details");
  assert.ok(!tab.includes("#/settings/account"), "profile tab card must not go to Settings");
  assert.ok(!det.includes("Continue"), "Continue must stay out of profile details/list");
  assert.ok(det.includes("Edit account"), "Edit account stays in details");
});

ok("v186 verb Listen speaks all forms + Perfekt", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes("function verbSpeakText") && app.includes("function derivePresent"), "verb speech builder gone");
  assert.ok(app.includes('"er, sie, es", "er"') && app.includes('"sie, Sie", "sie"'), "pronouns must be spoken");
  assert.ok(app.includes('parts.push("Perfekt: " + perfekt + ".")'), "Perfekt must be spoken last");
  const verbs = app.slice(app.indexOf("function viewVerbs"), app.indexOf("function viewVerbQuiz"));
  assert.ok(verbs.includes("verbSpeakText(v.inf, v.present, v.perfekt)"), "Verbs Listen must speak forms");
  assert.ok(app.includes("verbSpeakText(w.de, verbForms, derivePerfekt(w.de))"), "Words-list verb Listen must speak forms");
  assert.ok(app.includes("present: c.present || w.v || derivePresent(w.d)"), "verbs without stored forms need derived grid");
});

ok("v187 Writing/Test-Quiz sections default off; v191 no Cards section", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes('[4, "quiz", "📝 Test / Quiz"]'), "Test / Quiz section missing");
  assert.ok(app.includes('[7, "writing", "✍️ Writing"]'), "Writing section missing");
  assert.ok(app.includes("SECTION_DEFAULT_OFF = { quiz: 1, writing: 1 }"), "new sections must default off");
  assert.ok(!app.includes('"Speaking & Writing"]'), "combined Speaking & Writing step back");
  assert.ok(!app.includes("lesson-cards-start") && !app.includes('[8, "cards"'),
    "Cards lesson section must stay removed");
});

ok("v190 cards Study/Review two buttons, no Resume/Paused label", () => {
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  const home = app.slice(app.indexOf("function drawCardsHome()"), app.indexOf("function deckHtml()"));
  assert.ok(home.includes('id="srs-study"') && home.includes('id="srs-review"'), "Study + Review buttons missing");
  assert.ok(home.includes("cards-two-actions") && css.includes(".cards-two-actions"), "two-button layout missing");
  assert.ok(!home.includes("srs-resume") && !home.includes(">Resume<"), "Resume button back");
  assert.ok(!home.includes("No reviews due today") && !home.includes("paused</p>") && !home.includes('"Paused'), "paused/no-reviews text back");
  assert.ok(home.includes('pausedLeft(studyPaused) + " left"') && home.includes('pausedLeft(reviewPaused) + " left"'), "paused sublabel must be count left only");
  assert.ok(home.includes("new words") && home.includes('" due"') && home.includes('" learning"'),
    "Study=new words, Review=due/learning sublabels missing");
  assert.ok(home.includes("mountCardsSession(studyPaused)") && home.includes("mountCardsSession(reviewPaused)"),
    "paused session must resume from its own button");
  assert.ok(home.includes("startLearningReview()"), "Review must practice learning when nothing due");
});

ok("v191 English-first card in Cards + lesson Words", () => {
  new (require("vm").Script)(require("fs").readFileSync(__dirname + "/../js/app.js", "utf8"));
  const fs = require("fs");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = fs.readFileSync(__dirname + "/../css/styles.css", "utf8");
  const learn = app.slice(app.indexOf("function drawLearn()"), app.indexOf("function currentEntry()"));
  const front = learn.slice(learn.indexOf("srs-face-front"), learn.indexOf("srs-face-back"));
  assert.ok(front.includes("srs-meaning") && front.includes("esc(w.en)"), "front must be English");
  assert.ok(!front.includes("articleWordHtml") && !front.includes("srs-audio") &&
    !front.includes("srs-corner"), "front leaks German/audio/type");
  assert.ok(learn.includes("srs-corner-type") && learn.includes("srs-corner-level"), "corners flipped only");
  assert.ok(learn.includes("verbGridHtml(verbForms)") && learn.includes("srs-meta muted"), "verb grid + muted meta");
  assert.ok(learn.includes("\\uD83D\\uDD0A Listen") && learn.includes("\\uD83D\\uDD0A Example"), "audio emoji buttons");
  assert.ok(css.includes(".srs-face-back .srs-example{width:100%;text-align:center}"), "example centered");
  assert.ok(css.includes(".srs-emoji{display:flex;justify-content:center"), "emoji centered");
  assert.ok(!app.includes("wordbank.js?v=185") && app.includes("wordbank.js?v=\" + APP_VERSION"),
    "dynamic asset stamp must follow APP_VERSION");
  assert.ok(app.includes("listBadgesHtml(badges, null)"), "listing must not show level");
  assert.ok(css.includes(".list-card.open .word-row-en{font-size:1.3rem"), "expanded meaning bigger");
});

ok("v192 full telc A1+A2 mocks (15+15+form/message+3 Teile, 36/60)", () => {
  const fs = require("fs");
  const X = require("../js/data/exam.js");
  const app = fs.readFileSync(__dirname + "/../js/app.js", "utf8");
  for (const k of ["telcA1", "telcA2"]) {
    const m = X.modes[k];
    assert.ok(m && m.scoring.type === "total" && m.scoring.max === 60 && m.scoring.pass === 36, k + " scoring");
    assert.deepStrictEqual(m.sections.map(x => x.id), ["listening", "reading", "writing", "speaking"], k + " order");
    const count = id => { const sec = m.sections.find(x => x.id === id); let n = 0;
      (sec.texts || sec.clips || []).forEach(t => n += t.items.length); return n; };
    assert.strictEqual(count("listening"), 15, k + " Hören 15");
    assert.strictEqual(count("reading"), 15, k + " Lesen 15");
    const w = m.sections.find(x => x.id === "writing");
    assert.strictEqual(w.task.form.length, 5, k + " form 5");
    assert.strictEqual(m.sections.find(x => x.id === "speaking").parts.length, 3, k + " Sprechen 3 Teile");
    const ids = new Set();
    m.sections.forEach(sec => {
      (sec.texts || sec.clips || []).forEach(t => t.items.forEach(i => {
        assert.ok(!ids.has(i.id), "dup " + i.id); ids.add(i.id);
        assert.ok(i.options.includes(i.answer), i.id + " answer not in options");
        assert.strictEqual(new Set(i.options).size, i.options.length, i.id + " dup options");
      }));
      (sec.task && sec.task.form || []).forEach(i => {
        assert.ok(i.options.includes(i.answer), i.id + " form answer");
      });
    });
  }
  assert.ok(app.includes("data-exam-full") && app.includes('scoring.type === "total"'), "full mock wiring");
  assert.ok(app.includes("t.form.map(itemHtml)"), "form rendered in writing");
  assert.ok(!app.includes("listNoteHtml") && !app.includes('srs-note">\\uD83D\\uDCA1'),
    "💡 notes must stay removed from Words/Cards");
});

ok("v193 cards Study = 10 random, full list at current level", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const pool = app.slice(app.indexOf("function newWordsPool()"),
    app.indexOf("function newCardsLeftToday()"));
  assert.ok(pool.includes("DD_WORDBANK.words") && pool.includes("Math.random"),
    "must shuffle the full word list");
  assert.ok(pool.includes("Leben in Deutschland"), "Einbürgerungstest section stays out");
  assert.ok(pool.includes("studyLevel()") && pool.includes("raw.level !== level"),
    "full list filtered to current level");
  assert.ok(!pool.includes("nextLessonDay") && !pool.includes("customCards"),
    "not current lesson, no bookmark/custom-first selection");
  assert.ok(pool.includes("enrolledDe") && pool.includes("busy[k]"),
    "already-enrolled / in-session words skipped");
  const css = require("fs").readFileSync(__dirname + "/../css/styles.css", "utf8");
  assert.ok(css.includes(".srs-card{height:min(400px,calc(100dvh - 384px))"),
    "compact card, Next visible above tab bar");
});

ok("v194 Words listing footer = Verbs footer", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const row = app.slice(app.indexOf("function wordRowHtml"), app.indexOf("function grammarExplanationHtml"));
  assert.ok(row.includes('listAudioHtml(w.de, w.example, starBtn("word:" + w.de, w.de),'), "Words footer Listen/Example/bookmark");
  assert.ok(!row.includes("wordNoteHtml"), "note button must not be in Words listing footer");
  const verbs = app.slice(app.indexOf("function viewVerbs"), app.indexOf("function viewVerbQuiz"));
  assert.ok(verbs.includes('listAudioHtml(v.inf, v.example, starBtn("word:" + v.inf, v.inf),'), "Verbs footer unchanged");
});

ok("v196 Cards button left, wrong answer drops progress, Next stops audio", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const css = require("fs").readFileSync(__dirname + "/../css/styles.css", "utf8");
  const mount = app.slice(app.indexOf("function mountCardsSession"), app.indexOf("function drawCardsDone"));
  assert.ok(!mount.includes("<h1>Cards</h1>"), "Cards title header back in session");
  assert.ok(mount.includes("noHeadLabel: true"), "Study label header must stay hidden");
  assert.ok(mount.includes("saveSession(sess)") && mount.includes("drawCardsHome()"), "Cards button must save + go Cards home");
  assert.ok(!mount.includes("Paused"), "Paused wording must stay removed");
  assert.ok(app.includes('data-srs-cards>Cards</button>'), "left Cards button missing");
  assert.ok(!app.includes("data-srs-pause"), "Pause button must stay removed");
  assert.ok(css.includes(".srs-head-cards-only{justify-content:flex-start}"), "Cards button must sit left");
  assert.ok(app.includes("sess.wrongByKey[entry.key]"), "wrong answers must count against progress");
  assert.ok(app.includes("total: sess.keys.length + pendingWrong"), "wrong answer must grow progress total (bar drops)");
  assert.ok(app.includes("paintProgress(); /* wrong answer"), "bar must repaint immediately on answer");
  const adv = app.slice(app.indexOf("function advanceLearn"), app.indexOf("function drawLearn"));
  assert.ok(adv.includes("AUD.stopSpeaking()"), "Next must stop audio");
  const fb = app.slice(app.indexOf("function bindFeedbackNext"), app.indexOf("function drawQuiz"));
  assert.ok(fb.includes("AUD.stopSpeaking()"), "feedback Next must stop audio");
  assert.ok(app.includes("flip stops audio"), "flip must stop audio");
  assert.ok(app.includes('window.addEventListener("blur"'), "focus loss must stop audio");
  assert.ok(app.includes("visibilitychange"), "hiding app must stop audio");
  assert.ok(app.includes('container.addEventListener("focusin"'), "focus change must stop audio");
});


ok("v198 Lessons has no search", () => {
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  const curr = app.slice(app.indexOf("function viewCurriculum"), app.indexOf("function timeSpentHtml"));
  assert.ok(!curr.includes("curr-search") && !curr.includes("Search lessons"),
    "Lessons search must stay removed");
  assert.ok(curr.includes('data-status') && curr.includes('level-tabs'),
    "level tabs + status filter stay");
});

console.log("\n" + n + " smoke tests passed");

