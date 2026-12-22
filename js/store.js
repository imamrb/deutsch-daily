/* Deutsch Daily — storage adapter.
   All persistence goes through DD_STORE so a cloud sync provider
   (Firebase, see js/cloud.js) can replace/augment localStorage
   without touching app logic.
   Interface: defaults(), load(), save(state), exportState(state),
   importState(text), clear(), uid(), nowIso(), stamp(record). */
(function (global) {
  "use strict";
  var KEY = "deutschdaily.v1"; /* key kept for backward compatibility; schema version is state.version */

  function nowIso() { return new Date().toISOString(); }
  function uid() {
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }
  function stamp(rec) {
    if (!rec.id) rec.id = uid();
    rec.updatedAt = nowIso();
    return rec;
  }

  function todayLocal() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function defaults() {
    return {
      version: 3,
      updatedAt: nowIso(),
      user: { id: null, name: null, email: null, guest: false, signedIn: false, createdAt: null, updatedAt: null },
      sync: { provider: null, lastSyncedAt: null },
      /* v108 owner: Light (30 min/day) is the default pace for new/reset
         users only — migrate() keeps any saved plan untouched. 85 weeks
         is the honest Basic->B1 duration at that pace (340 guided hours
         / 4h a week incl. the weekly test hour); start = today, never a
         hard-coded date in the past. */
      plan: { preset: "light", currentLevel: "basic", targetLevel: "B1", durationWeeks: 85, endDate: "", useEndDate: false, minutesPerDay: 30, daysPerWeek: 6, startDate: todayLocal() },
      settings: { voiceRate: 0.85, voiceURI: "", voiceMode: "auto", voicePitch: 1, muted: false, flashcardAudio: "word-example", fontSize: 17, theme: "deutschland-nacht", themeExplicit: false, fontFamily: "system", name: "Imam", gender: "male", country: "BD", city: "Berlin", age: "" }, designV2: true,
      completedDays: [], blocks: {}, streak: { count: 0, lastDate: "", freezes: 2 },
      cards: {}, customCards: [], notes: {}, notesMeta: {}, questions: [], bookmarks: [],
      mistakes: [], testScores: [], examResults: [], speakingSessions: [], journal: [], studyLog: {}, achievements: [],
      activity: {}, lessonHistory: [], exerciseAttempts: {},
      lessonStepsDone: {}, lessonStep: {}, stepEvidence: {}, viewPrefs: {},
      lightDays: {}, knownWords: [], exerciseIndex: {}, selfRating: {},
      gamification: { xp: 0, xpLog: {}, xpEvents: {}, combo: 0, bestCombo: 0, perfectLessons: [], revengeCleared: 0, unlocks: [], frame: "", leaderboard: { xp: 0, level: 1, title: "A1 Starter", updatedAt: null } },
      reviews: { total: 0, correct: 0 }
    };
  }

  /* Upgrade any older state (v1 or partial) to the current schema without data loss. */
  function migrate(s) {
    var d = defaults();
    if (!s || typeof s !== "object") return d;
    var hadDesignV2 = !!s.designV2;
    Object.keys(d).forEach(function (k) { if (s[k] == null) s[k] = d[k]; });
    s.plan = Object.assign(d.plan, s.plan || {});
    var hadTheme = !!(s.settings && s.settings.theme);
    var hadExplicit = !!(s.settings && s.settings.themeExplicit != null);
    s.settings = Object.assign(d.settings, s.settings || {});
    /* v64: Deutschland Nacht is the default for new/reset users. Existing
       states keep whatever theme they have (explicit choice preserved). */
    if (hadTheme && !hadExplicit) s.settings.themeExplicit = true;
    s.streak = Object.assign(d.streak, s.streak || {});
    s.reviews = Object.assign(d.reviews, s.reviews || {});
    s.user = Object.assign(d.user, s.user || {});
    s.sync = Object.assign(d.sync, s.sync || {});
    if (!hadDesignV2) { s.settings.theme = "light"; s.designV2 = true; } /* professional redesign: light default, once */
    /* sync-ready records: stable ids + updatedAt (deterministic legacy ids) */
    ["questions", "journal", "customCards", "testScores", "examResults", "speakingSessions", "mistakes", "lessonHistory"].forEach(function (list) {
      if (!Array.isArray(s[list])) s[list] = [];
      s[list].forEach(function (rec, i) {
        if (!rec.id) rec.id = "legacy-" + list + "-" + i + "-" + String(rec.date || rec.askedAt || "");
        if (!rec.updatedAt) rec.updatedAt = rec.date ? rec.date + "T00:00:00.000Z" : "1970-01-01T00:00:00.000Z";
      });
    });
    if (!s.notesMeta || typeof s.notesMeta !== "object") s.notesMeta = {};
    Object.keys(s.notes || {}).forEach(function (k) {
      if (!s.notesMeta[k]) s.notesMeta[k] = "1970-01-01T00:00:00.000Z";
    });
    /* v3: daily activity + lesson history; backfill minutes from studyLog */
    if (!s.activity || typeof s.activity !== "object") s.activity = {};
    if (!s.exerciseAttempts || typeof s.exerciseAttempts !== "object") s.exerciseAttempts = {};
    Object.keys(s.studyLog || {}).forEach(function (d) {
      var a = s.activity[d] || (s.activity[d] = { minutes: 0, lessons: 0, cards: 0, exercises: 0 });
      a.minutes = Math.max(a.minutes || 0, s.studyLog[d] || 0);
      ["lessons", "cards", "exercises"].forEach(function (k) { if (typeof a[k] !== "number") a[k] = 0; });
    });
    Object.keys(s.activity).forEach(function (d) {
      var a = s.activity[d];
      ["minutes", "lessons", "cards", "exercises"].forEach(function (k) { if (typeof a[k] !== "number") a[k] = 0; });
    });
    if (!s.gamification || typeof s.gamification !== "object") s.gamification = d.gamification;
    s.gamification = Object.assign(d.gamification, s.gamification);
    ["xpLog","xpEvents"].forEach(function(k){ if(!s.gamification[k]||typeof s.gamification[k]!=="object") s.gamification[k]={}; });
    ["perfectLessons","unlocks"].forEach(function(k){ if(!Array.isArray(s.gamification[k])) s.gamification[k]=[]; });
    if (!s.gamification.leaderboard) s.gamification.leaderboard = d.gamification.leaderboard;
    /* schema guard (debate P0): every known field present + right type,
       so cloud merge / new code never meets undefined. */
    ["lessonStepsDone","lessonStep","stepEvidence","viewPrefs","lightDays",
     "exerciseIndex","selfRating","cards","blocks","notes","activity",
     "exerciseAttempts","studyLog"].forEach(function (k) {
      if (!s[k] || typeof s[k] !== "object" || Array.isArray(s[k])) s[k] = {};
    });
    ["completedDays","customCards","questions","bookmarks","mistakes","testScores",
     "examResults","speakingSessions","journal","achievements","lessonHistory",
     "knownWords"].forEach(function (k) { if (!Array.isArray(s[k])) s[k] = []; });
    Object.keys(s.lessonStepsDone).forEach(function (d) {
      if (!Array.isArray(s.lessonStepsDone[d])) s.lessonStepsDone[d] = [];
      s.lessonStepsDone[d] = s.lessonStepsDone[d].filter(function (i, j, a) {
        return i >= 0 && i < 8 && a.indexOf(i) === j;
      });
    });
    s.version = 3;
    if (!s.updatedAt) s.updatedAt = nowIso();
    return s;
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) return defaults();
      return migrate(JSON.parse(raw));
    } catch (e) { return defaults(); }
  }
  function save(state) {
    state.updatedAt = nowIso();
    try { global.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    return state;
  }
  function exportState(state) { return JSON.stringify(state, null, 2); }
  function importState(text) {
    var data = JSON.parse(text);
    if (!data || typeof data !== "object" || !data.plan) throw new Error("bad backup");
    return migrate(data);
  }
  function clear() { try { global.localStorage.removeItem(KEY); } catch (e) {} }

  var api = { KEY: KEY, defaults: defaults, migrate: migrate, load: load, save: save,
    exportState: exportState, importState: importState, clear: clear,
    uid: uid, nowIso: nowIso, stamp: stamp };
  global.DD_STORE = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
