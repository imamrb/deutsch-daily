/* Deutsch Daily word-review tests — no deps. Run: node tests/srs.test.js
   Seeded bug checks for the v111 Memrise-style system (js/srs.js +
   store/cloud safety). UI flows are covered by the browser QA pass. */
"use strict";
const assert = require("assert");
global.window = global;
const SRS = require("../js/srs.js");
const STORE = require("../js/store.js");
const CLOUD = require("../js/cloud.js");
let n = 0;
function ok(name, fn) { fn(); n++; console.log("ok -", name); }
const W = (de, en, type, article, extra) =>
  Object.assign({ de, en, type: type || (article ? "noun" : "other"),
    article: article || null }, extra || {});
const hund = W("der Hund", "dog", "noun", "der");
const T = "2026-12-22";

/* batches of 5, final batch 1-4, always terminate */
ok("batch sizes 1/4/5/6/10/11", () => {
  const sizes = (count) => SRS.batches(Array.from({ length: count }, (_, i) => i))
    .map((b) => b.length);
  assert.deepStrictEqual(sizes(1), [1]);
  assert.deepStrictEqual(sizes(4), [4]);
  assert.deepStrictEqual(sizes(5), [5]);
  assert.deepStrictEqual(sizes(6), [5, 1]);
  assert.deepStrictEqual(sizes(10), [5, 5]);
  assert.deepStrictEqual(sizes(11), [5, 5, 1]);
  assert.deepStrictEqual(sizes(15), [5, 5, 5]);
  assert.deepStrictEqual(sizes(0), []);
});

/* wrong answer re-queues 3-5 later, max twice, session always ends */
ok("requeue terminates", () => {
  let queue = ["a", "b", "c", "d", "e", "f"].map((key) => ({ key, requeues: 0 }));
  let pos = 0, steps = 0;
  while (pos < queue.length && steps < 50) {
    steps++;
    if (queue[pos].key === "a") { const r = SRS.requeue(queue, pos); queue = r.queue; pos = r.pos; }
    else pos++;
  }
  assert.ok(pos >= queue.length, "session ended");
  assert.strictEqual(steps, 8, "6 words + 2 requeues");
  /* requeue lands 3-5 later */
  const q2 = ["a", "b", "c", "d", "e", "f", "g"].map((key) => ({ key, requeues: 0 }));
  const r2 = SRS.requeue(q2, 0);
  const at = r2.queue.findIndex((e) => e.key === "a");
  assert.ok(at >= 3 && at <= 5, "requeue position " + at);
  /* small queue: goes to the end, still ends */
  const q3 = [{ key: "a", requeues: 1 }, { key: "b", requeues: 0 }];
  const r3 = SRS.requeue(q3, 0);
  assert.strictEqual(r3.queue[1].key, "a");
  const r4 = SRS.requeue(r3.queue.map((e) => ({ ...e, requeues: 2 })), 1);
  assert.strictEqual(r4.requeued, false);
});

/* first attempt only: one advancement per word per day, idempotent */
ok("one advancement per day + duplicate event", () => {
  const first = SRS.score(null, hund, true, { today: T, eventId: "e1" });
  assert.strictEqual(first.scored, true);
  assert.strictEqual(first.record.step, 0);
  assert.strictEqual(first.record.due, "2026-12-23");
  const again = SRS.score(first.record, hund, true, { today: T, eventId: "e2" });
  assert.strictEqual(again.scored, false);
  assert.strictEqual(again.reason, "already-today");
  assert.strictEqual(again.record.step, 0);
  const dup = SRS.score(first.record, hund, false, { today: "2026-12-23", eventId: "e1" });
  assert.strictEqual(dup.scored, false);
  assert.strictEqual(dup.reason, "duplicate");
  /* wrong first, then correct same day: still no second move */
  const wrong = SRS.score(null, hund, false, { today: T, eventId: "w1" });
  assert.strictEqual(wrong.record.fails, 1);
  assert.strictEqual(wrong.record.due, "2026-12-23");
  const retry = SRS.score(wrong.record, hund, true, { today: T, eventId: "w2" });
  assert.strictEqual(retry.scored, false);
  assert.strictEqual(retry.record.fails, 1);
});

/* skipped learn card: correct starts step 2, wrong step 0 */
ok("I already know this starts", () => {
  const c = SRS.score(null, hund, true, { today: T, skippedLearn: true });
  assert.strictEqual(c.record.step, 2);
  assert.strictEqual(c.record.due, SRS.addDays(T, 7));
  const w = SRS.score(null, hund, false, { today: T, skippedLearn: true });
  assert.strictEqual(w.record.step, 0);
  assert.strictEqual(w.record.due, SRS.addDays(T, 1));
});

/* ladder 1-3-7-16-35-90 then mastered, from actual review date */
ok("ladder + graduation + late review", () => {
  let rec = SRS.score(null, hund, true, { today: T }).record;
  const expect = [[1, 3], [2, 7], [3, 16], [4, 35], [5, 90]];
  let day = T;
  for (const [step, days] of expect) {
    day = rec.due;
    rec = SRS.score(rec, hund, true, { today: day }).record;
    assert.strictEqual(rec.step, step);
    assert.strictEqual(rec.due, SRS.addDays(day, days));
  }
  rec = SRS.score(rec, hund, true, { today: rec.due }).record;
  assert.strictEqual(rec.state, "mastered");
  assert.strictEqual(rec.due, null);
  assert.strictEqual(SRS.isDue(rec, "2030-01-01"), false);
  /* mastered practice changes nothing, even a fail */
  const p = SRS.score(rec, hund, false, { today: "2030-01-01" });
  assert.strictEqual(p.scored, false);
  assert.strictEqual(p.record.state, "mastered");
  /* late: interval counts from the day you actually review */
  const late = { ...SRS.newRecord(hund, T, 1, "2026-12-20"), lastScored: "2026-12-17" };
  const out = SRS.score(late, hund, true, { today: T });
  assert.strictEqual(out.record.step, 2);
  assert.strictEqual(out.record.due, SRS.addDays(T, 7));
});

/* early practice: no advancement, no fail */
ok("early practice does not move schedule", () => {
  const rec = { ...SRS.newRecord(hund, T, 2, "2026-12-29"), lastScored: T };
  const out = SRS.score(rec, hund, false, { today: "2026-12-25" });
  assert.strictEqual(out.scored, false);
  assert.strictEqual(out.reason, "early");
  assert.strictEqual(out.record.fails, 0);
  assert.strictEqual(out.record.due, "2026-12-29");
});

/* fails: young to step 0, mature drop two, both due tomorrow */
ok("young + mature fail", () => {
  const young = { ...SRS.newRecord(hund, T, 2, T), lastScored: "2026-12-15" };
  const y = SRS.score(young, hund, false, { today: T }).record;
  assert.strictEqual(y.step, 0);
  assert.strictEqual(y.due, "2026-12-23");
  const mature = { ...SRS.newRecord(hund, T, 4, T), lastScored: "2026-11-01" };
  const m = SRS.score(mature, hund, false, { today: T }).record;
  assert.strictEqual(m.step, 2);
  assert.strictEqual(m.due, "2026-12-23");
  const edge = { ...SRS.newRecord(hund, T, 3, T), lastScored: "2026-12-01" };
  assert.strictEqual(SRS.score(edge, hund, false, { today: T }).record.step, 1);
});

/* due order: most overdue first, double-fails first within the day */
ok("due order + double fails", () => {
  const mk = (de, due, streak) => ({ de, pos: "noun", state: "learning",
    step: 0, due, fails: streak, failStreak: streak, lastScored: null });
  const records = {
    "a|noun": mk("a", "2026-12-22", 0),
    "b|noun": mk("b", "2026-12-22", 2),
    "c|noun": mk("c", "2026-12-20", 0),
    "d|noun": mk("d", "2026-12-23", 5),
    "e|noun": { ...mk("e", "2026-12-19", 0), state: "mastered", due: null }
  };
  assert.deepStrictEqual(SRS.dueKeys(records, T), ["c|noun", "b|noun", "a|noun"]);
});

/* article bonus isolation */
ok("article bonus never moves ladder", () => {
  const rec = SRS.score(null, hund, true, { today: T }).record;
  const out = SRS.articleResult(rec, false, { eventId: "a1" }).record;
  assert.strictEqual(out.articleFails, 1);
  assert.strictEqual(out.step, rec.step);
  assert.strictEqual(out.due, rec.due);
  assert.strictEqual(out.fails, rec.fails);
  const dup = SRS.articleResult(out, false, { eventId: "a1" });
  assert.strictEqual(dup.changed, false);
  assert.strictEqual(dup.record.articleFails, 1);
  /* about 1 in 4 nouns, deterministic per day */
  let hits = 0;
  for (let i = 0; i < 400; i++)
    if (SRS.articleBonusFor(W("der Wort" + i, "x", "noun", "der"), T)) hits++;
  assert.ok(hits > 60 && hits < 140, "bonus share " + hits);
  assert.strictEqual(SRS.articleBonusFor(W("gehen", "to go", "verb"), T), false);
});

/* distractors: same POS first, no synonyms/shared gloss, fallback */
ok("distractor rules + fallback", () => {
  const pool = [
    hund,
    W("die Katze", "cat", "noun", "die", { day: 1, level: "A1" }),
    W("das Haus", "house", "noun", "das", { day: 1, level: "A1" }),
    W("der Baum", "tree", "noun", "der", { level: "A2" }),
    W("der Köter", "dog", "noun", "der", { day: 1, level: "A1" }),
    W("laufen", "to run", "verb", null, { day: 1, level: "A1" }),
    W("schnell", "fast", "adj", null, { day: 1, level: "A1" })
  ];
  const word = { ...hund, day: 1, level: "A1" };
  const ds = SRS.pickDistractors(word, pool, { rng: SRS.seededRng("x") });
  assert.strictEqual(ds.length, 3);
  assert.ok(ds.every((d) => d.type === "noun"), "same POS first");
  assert.ok(!ds.some((d) => d.de === "der Köter"), "shared gloss excluded");
  const opts = SRS.makeOptions(word, ds, "normal", SRS.seededRng("y"));
  assert.strictEqual(opts.filter((o) => o.correct).length, 1);
  assert.strictEqual(new Set(opts.map((o) => o.label)).size, opts.length);
  /* reverse options keep articles */
  const rev = SRS.makeOptions(word, ds, "reverse", SRS.seededRng("z"));
  assert.ok(rev.every((o) => /^(der|die|das) /.test(o.label)));
  /* tiny pool: 2 distractors = 3 options, never invented duplicates */
  const tiny = SRS.pickDistractors(word, pool.slice(0, 3), { rng: SRS.seededRng("x") });
  assert.strictEqual(tiny.length, 2);
  const none = SRS.pickDistractors(word, [hund], {});
  assert.strictEqual(none.length, 0, "caller skips scoring below 2");
  /* synonym gloss segments */
  assert.ok(SRS.sharesGloss("husband / man", "man"));
  assert.ok(!SRS.sharesGloss("dog", "cat"));
});

/* skip scoring: due tomorrow, no fail, can score tomorrow */
ok("defer (few choices / audio skip)", () => {
  const out = SRS.defer(null, hund, T, { eventId: "s1" });
  assert.strictEqual(out.record.due, "2026-12-23");
  assert.strictEqual(out.record.fails, 0);
  assert.strictEqual(out.record.lastScored, null);
  const scored = SRS.score(out.record, hund, true, { today: "2026-12-23" });
  assert.strictEqual(scored.scored, true);
  const dup = SRS.defer(out.record, hund, T, { eventId: "s1" });
  assert.strictEqual(dup.changed, false);
});

/* variants: shared slot max 1/3, step>=2, reverse XOR listening */
ok("review variants", () => {
  let variants = 0, reverse = 0, listening = 0;
  const pool = [hund, W("die Katze", "cat", "noun", "die")];
  for (let i = 0; i < 600; i++) {
    const w = W("der Wort" + i, "meaning " + i, "noun", "der");
    const rec = { ...SRS.newRecord(w, T, 3, T) };
    const v = SRS.variantFor(rec, w, T, { audioOk: true, pool });
    if (v !== "normal") variants++;
    if (v === "reverse") reverse++;
    if (v === "listening") listening++;
    /* audio check fails -> never listening */
    assert.notStrictEqual(
      SRS.variantFor(rec, w, T, { audioOk: false, pool }), "listening");
    /* young words never get variants */
    const young = { ...SRS.newRecord(w, T, 1, T) };
    assert.strictEqual(SRS.variantFor(young, w, T, { audioOk: true, pool }), "normal");
  }
  assert.ok(variants / 600 <= 0.4, "variant share " + variants);
  assert.ok(reverse > 0 && listening > 0, "both kinds appear");
  /* homophones stay out of listening */
  const meer = W("das Meer", "sea", "noun", "das");
  const mehr = W("mehr", "more", "adv");
  assert.ok(SRS.hasHomophone(meer, [meer, mehr]));
});

/* migration: staggered, once-only guard data, backup kept */
ok("migration stagger + backup", () => {
  const known = Array.from({ length: 14 }, (_, i) => "der Wort" + i);
  const cards = {};
  for (let i = 0; i < 9; i++) cards["die Sache" + i] = { reps: 2, due: T };
  cards["der Wort0"] = { reps: 5, due: T }; /* in both: Know wins */
  const out = SRS.migrateLegacy({ knownWords: known, cards }, T,
    () => "noun");
  const recs = Object.values(out.records);
  assert.strictEqual(recs.length, 14 + 9);
  const knowRecs = recs.filter((r) => r.step === 2);
  assert.strictEqual(knowRecs.length, 14);
  assert.ok(knowRecs.every((r) => r.due > T && r.due <= SRS.addDays(T, 7)));
  const learnRecs = recs.filter((r) => r.step === 0);
  assert.strictEqual(learnRecs.length, 9);
  assert.ok(learnRecs.every((r) => r.due >= T && r.due <= SRS.addDays(T, 2)));
  assert.strictEqual(out.backup.knownWords.length, 14);
  assert.ok(out.backup.cards["der Wort0"]);
  /* merge keeps the oldest backup and migrated flag (rerun safe) */
  const a = { ...SRS.emptySrs(), migrated: true, backup: out.backup, records: out.records };
  const b = { ...SRS.emptySrs(), migrated: false,
    backup: { at: "2999-01-01", knownWords: [], cards: {} }, records: {} };
  const m = SRS.mergeSrs(a, b);
  assert.strictEqual(m.migrated, true);
  assert.strictEqual(m.backup, out.backup);
  assert.strictEqual(Object.keys(m.records).length, 23);
});

/* two tabs: newer record wins, neither answer lost */
ok("two-tab merge", () => {
  const base = SRS.emptySrs();
  const r1 = { ...SRS.newRecord(hund, T, 0, "2026-12-23"),
    updatedAt: "2026-12-22T10:00:00.000Z", lastScored: T };
  const katze = W("die Katze", "cat", "noun", "die");
  const r2 = { ...SRS.newRecord(katze, T, 0, "2026-12-23"),
    updatedAt: "2026-12-22T10:00:01.000Z", lastScored: T };
  const tabA = { ...base, records: { "der Hund|noun": r1 }, seq: 5 };
  const tabB = { ...base, records: { "die Katze|noun": r2 }, seq: 5 };
  const m = SRS.mergeSrs(tabA, tabB);
  assert.strictEqual(Object.keys(m.records).length, 2);
  const newer = { ...r1, step: 3, updatedAt: "2026-12-22T11:00:00.000Z" };
  const m2 = SRS.mergeSrs({ ...base, records: { "der Hund|noun": newer } }, tabA);
  assert.strictEqual(m2.records["der Hund|noun"].step, 3);
  /* finished session is not resurrected by an older tab */
  const doneSess = { id: "s", done: true, updatedAt: "2026-12-22T11:00:00.000Z" };
  const openSess = { id: "s", done: false, updatedAt: "2026-12-22T10:00:00.000Z" };
  const m3 = SRS.mergeSrs({ ...base, sessions: { s: doneSess } },
    { ...base, sessions: { s: openSess } });
  assert.strictEqual(m3.sessions.s.done, true);
});

/* store: shape guard, save merge guard, storage-full signal */
ok("store safety", () => {
  const d = STORE.defaults();
  assert.ok(d.srs && d.srs.records && d.srs.sessions);
  const repaired = STORE.migrate({ srs: { records: { a: { de: "x" } },
    backup: { at: "t" }, migrated: true, sessions: "nope" } });
  assert.ok(repaired.srs.records.a, "records kept");
  assert.strictEqual(repaired.srs.backup.at, "t");
  assert.deepStrictEqual(repaired.srs.sessions, {});
  /* fake localStorage */
  const mem = {};
  global.localStorage = {
    getItem: (k) => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: (k) => { delete mem[k]; }
  };
  const stateA = STORE.defaults();
  stateA.srs.records["der Hund|noun"] = { de: "der Hund", updatedAt: "2026-12-22T10:00:00.000Z" };
  assert.strictEqual(STORE.save(stateA), true);
  const stateB = STORE.defaults(); /* older tab, does not know the answer */
  stateB.srs.records["die Katze|noun"] = { de: "die Katze", updatedAt: "2026-12-22T10:00:01.000Z" };
  assert.strictEqual(STORE.save(stateB), true);
  const stored = JSON.parse(mem[STORE.KEY]);
  assert.ok(stored.srs.records["der Hund|noun"], "newer answer not overwritten");
  assert.ok(stored.srs.records["die Katze|noun"]);
  /* storage full -> save returns false so the app can warn plainly */
  global.localStorage = {
    getItem: () => null,
    setItem: () => { throw new Error("QuotaExceededError"); },
    removeItem: () => {}
  };
  assert.strictEqual(STORE.save(STORE.defaults()), false);
  delete global.localStorage;
});

/* cloud merge keeps srs records + backup */
ok("cloud merge srs", () => {
  const local = Object.assign(STORE.defaults(), { updatedAt: "2026-12-22T10:00:00.000Z" });
  local.srs.migrated = true;
  local.srs.records["der Hund|noun"] = { de: "der Hund", step: 2,
    updatedAt: "2026-12-22T10:00:00.000Z" };
  const remote = Object.assign(STORE.defaults(), { updatedAt: "2026-12-22T09:00:00.000Z" });
  remote.srs.records["die Katze|noun"] = { de: "die Katze", step: 0,
    updatedAt: "2026-12-22T09:00:00.000Z" };
  const m = CLOUD.mergeStates(local, remote);
  assert.strictEqual(Object.keys(m.srs.records).length, 2);
  assert.strictEqual(m.srs.migrated, true);
  assert.ok(CLOUD.ensureShape({}).srs.records);
});

/* day rollover / timezone: local calendar days, DST-safe addDays */
ok("day rollover + DST", () => {
  assert.strictEqual(SRS.addDays("2026-12-31", 1), "2027-01-01");
  assert.strictEqual(SRS.addDays("2026-03-28", 1), "2026-03-29"); /* DST start EU */
  assert.strictEqual(SRS.addDays("2026-10-24", 1), "2026-10-25"); /* DST end EU */
  assert.strictEqual(SRS.daysBetween("2026-03-28", "2026-03-30"), 2);
  const late = new Date(2026, 11, 22, 23, 59);
  assert.strictEqual(SRS.todayStr(late), "2026-12-22");
  const early = new Date(2026, 11, 23, 0, 1);
  assert.strictEqual(SRS.todayStr(early), "2026-12-23");
  /* scored late evening, due tomorrow counts from that calendar day */
  const rec = SRS.score(null, hund, true, { today: SRS.todayStr(late) }).record;
  assert.strictEqual(rec.due, "2026-12-23");
});

/* keys: German + part of speech, homographs stay apart */
ok("word keys", () => {
  assert.strictEqual(SRS.keyFor(hund), "der Hund|noun");
  assert.strictEqual(SRS.keyFor(W("essen", "to eat", "verb")), "essen|verb");
  assert.strictEqual(SRS.keyFor(W("das Essen", "food", "noun", "das")), "das Essen|noun");
  assert.strictEqual(SRS.normPos("adjective"), "adj");
  assert.strictEqual(SRS.normPos("adverb"), "adv");
});

/* PWA update must not clear review data: SW never touches storage */
ok("service worker keeps data", () => {
  const sw = require("fs").readFileSync(__dirname + "/../sw.js", "utf8");
  assert.ok(!/localStorage|indexedDB/.test(sw), "SW touches user data");
  const app = require("fs").readFileSync(__dirname + "/../js/app.js", "utf8");
  assert.ok(app.includes("New version ready"), "update prompt missing");
  assert.ok(app.includes('" Cards · " + dueCount + " due"'), "home review line missing");
  assert.ok(!app.includes("data-w-know") && !app.includes("data-w-learn"),
    "Know/Learning buttons back");
  assert.ok(!app.includes("I already know this"), "I already know button removed v197");
  assert.ok(app.includes("data-srs-dontknow"), "Don’t know missing before answering (v136)");
  assert.ok(app.includes("Audio didn’t play"));
  assert.ok(app.includes("Word reviews are saved on this device only"),
    "settings plain line missing");
});

console.log("\n" + n + " srs tests passed");

/* v162: lesson-enrolled word (unscored, due tomorrow) scores on first quiz */
ok("lesson-enrolled unscored scores same day", () => {
  const rec = { ...SRS.newRecord(hund, T, 0, SRS.addDays(T, 1)), enrolledBy: "lesson" };
  const out = SRS.score(rec, hund, true, { today: T });
  assert.strictEqual(out.scored, true);
  assert.strictEqual(out.record.due, SRS.addDays(T, 1));
  const wrong = SRS.score(rec, hund, false, { today: T });
  assert.strictEqual(wrong.scored, true);
  assert.strictEqual(wrong.record.fails, 1);
  /* migration-style unscored record still early-blocked */
  const mig = SRS.newRecord(hund, T, 2, SRS.addDays(T, 3));
  assert.strictEqual(SRS.score(mig, hund, true, { today: T }).reason, "early");
});
