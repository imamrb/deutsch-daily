/* Deutsch Daily — word review engine (v111, Memrise-style).
   Pure functions, no DOM, unit-tested in tests/srs.test.js.

   One system for lesson Words + Cards: learn in batches of 5, then a
   quiz. Only the first quiz attempt of a word on a day moves its
   schedule; extra practice the same day changes nothing.

   Ladder: a correct answer moves the word one step up and sets the
   due date that many days from the actual review day:
     step 0 -> 1 day, 1 -> 3, 2 -> 7, 3 -> 16, 4 -> 35, 5 -> 90,
   correct at step 5 -> mastered (retired, never due again).
   A wrong answer: young words (step < 3) back to step 0 due tomorrow;
   mature words (step >= 3) drop two steps, due tomorrow.
   Words have no stable canonical id, so the key is German + part of
   speech, e.g. "der Hund|noun", "essen|verb", "das Essen|noun". */
(function (global) {
  "use strict";
  var LADDER = [1, 3, 7, 16, 35, 90];
  var BATCH = 5, CARDS_BATCH = 10, CHUNK = 20, MAX_NEW_CARDS_DAY = 10, MAX_REQUEUE = 2;

  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
      "-" + String(d.getDate()).padStart(2, "0");
  }
  function addDays(dateStr, days) {
    var p = String(dateStr).split("-").map(Number);
    return todayStr(new Date(p[0], p[1] - 1, p[2] + days));
  }
  function daysBetween(a, b) {
    var pa = String(a).split("-").map(Number), pb = String(b).split("-").map(Number);
    return Math.round((new Date(pb[0], pb[1] - 1, pb[2]) -
      new Date(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function hash(str) {
    var h = 2166136261, s = String(str);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  /* Deterministic rng so a question looks the same after a reload. */
  function seededRng(seed) {
    var a = hash(seed) || 1;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    var out = arr.slice(), r = rng || Math.random;
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function normPos(type, article) {
    var t = String(type || "").toLowerCase();
    if (t === "adjective") t = "adj";
    if (t === "adverb") t = "adv";
    if (["noun", "verb", "adj", "adv", "prep", "conj", "phrase"].indexOf(t) >= 0) return t;
    if (article) return "noun";
    return "other";
  }
  function bareDe(de) { return String(de || "").replace(/^(der|die|das)\s+/i, ""); }
  function keyFor(word) {
    if (typeof word === "string") return word + "|other";
    return word.de + "|" + normPos(word.type, word.article);
  }
  function nowIso(opts) { return (opts && opts.now) || new Date().toISOString(); }

  function newRecord(word, today, step, due) {
    return {
      de: word.de, pos: normPos(word.type, word.article),
      state: "learning", step: step || 0, due: due || addDays(today, LADDER[step || 0]),
      fails: 0, failStreak: 0, articleFails: 0,
      lastScored: null, enrolledOn: today, lastEvent: null,
      updatedAt: new Date().toISOString()
    };
  }

  /* Score one first attempt. Returns {record, scored, reason}.
     scored=false (record unchanged) for: same event replayed, word
     already scored today, early practice before its due day, and
     mastered words. opts: today, skippedLearn, eventId, now. */
  function score(rec, word, correct, opts) {
    opts = opts || {};
    var today = opts.today || todayStr();
    if (rec && opts.eventId && rec.lastEvent === opts.eventId)
      return { record: rec, scored: false, reason: "duplicate" };
    if (rec && rec.state === "mastered")
      return { record: rec, scored: false, reason: "mastered" };
    if (rec && rec.lastScored === today)
      return { record: rec, scored: false, reason: "already-today" };
    /* Early practice does not score — but a word enrolled by lesson
       completion (v162, never scored yet, due tomorrow) still scores
       on its first quiz attempt today. */
    if (rec && rec.due && rec.due > today &&
        !(rec.enrolledBy === "lesson" && !rec.lastScored))
      return { record: rec, scored: false, reason: "early" };
    var fresh = !rec || (rec.enrolledBy === "lesson" && !rec.lastScored);
    var r = rec ? Object.assign({}, rec) : newRecord(word, today, 0, addDays(today, 1));
    if (fresh) {
      /* New word: "I already know this" + correct starts at step 2. */
      r.step = correct && opts.skippedLearn ? 2 : 0;
      r.due = correct ? addDays(today, LADDER[r.step]) : addDays(today, 1);
    } else if (correct) {
      if (r.step >= LADDER.length - 1) { r.state = "mastered"; r.due = null; }
      else { r.step += 1; r.due = addDays(today, LADDER[r.step]); }
    } else {
      r.step = r.step >= 3 ? r.step - 2 : 0;
      r.due = addDays(today, 1);
    }
    if (correct) r.failStreak = 0;
    else { r.fails = (r.fails || 0) + 1; r.failStreak = (r.failStreak || 0) + 1; }
    r.lastScored = today;
    if (opts.eventId) r.lastEvent = opts.eventId;
    r.updatedAt = nowIso(opts);
    return { record: r, scored: true, reason: fresh ? "new" : "review" };
  }

  /* Skip without penalty (too few choices, or audio did not play):
     due tomorrow, no fail, lastScored untouched so tomorrow scores. */
  function defer(rec, word, today, opts) {
    opts = opts || {};
    if (rec && opts.eventId && rec.lastEvent === opts.eventId)
      return { record: rec, changed: false };
    if (rec && rec.state === "mastered") return { record: rec, changed: false };
    var r = rec ? Object.assign({}, rec) : newRecord(word, today, 0, addDays(today, 1));
    r.due = addDays(today, 1);
    if (opts.eventId) r.lastEvent = opts.eventId;
    r.updatedAt = nowIso(opts);
    return { record: r, changed: true };
  }

  /* Article bonus: counts article fails only, never moves the ladder. */
  function articleResult(rec, correct, opts) {
    opts = opts || {};
    if (!rec) return { record: rec, changed: false };
    if (opts.eventId && rec.lastArticleEvent === opts.eventId)
      return { record: rec, changed: false };
    var r = Object.assign({}, rec);
    if (!correct) r.articleFails = (r.articleFails || 0) + 1;
    if (opts.eventId) r.lastArticleEvent = opts.eventId;
    r.updatedAt = nowIso(opts);
    return { record: r, changed: true };
  }

  function isDue(rec, today) {
    return !!rec && rec.state !== "mastered" && !!rec.due && rec.due <= today;
  }
  /* Most overdue first; double-fails first within the same due day. */
  function dueKeys(records, today) {
    return Object.keys(records || {}).filter(function (k) {
      return isDue(records[k], today);
    }).sort(function (a, b) {
      var ra = records[a], rb = records[b];
      if (ra.due !== rb.due) return ra.due < rb.due ? -1 : 1;
      var da = (ra.failStreak || 0) >= 2 ? 0 : 1, db = (rb.failStreak || 0) >= 2 ? 0 : 1;
      if (da !== db) return da - db;
      return a < b ? -1 : 1;
    });
  }

  /* ---- Quiz choices ---- */
  function glossSegments(en) {
    return String(en || "").toLowerCase()
      .replace(/\([^)]*\)/g, " ")
      .split(/[,;/]|\bor\b/)
      .map(function (s) {
        return s.replace(/^\s*(to|the|a|an)\s+/, "").replace(/[^a-z0-9äöüß ]/g, " ")
          .replace(/\s+/g, " ").trim();
      }).filter(Boolean);
  }
  /* Shared gloss = could also be a right answer, so never a distractor. */
  function sharesGloss(a, b) {
    var sa = glossSegments(a), sb = glossSegments(b);
    return sa.some(function (x) { return sb.indexOf(x) >= 0; });
  }
  function validDistractor(word, cand) {
    if (!cand || !cand.de || !cand.en) return false;
    if (cand.de.toLowerCase() === word.de.toLowerCase()) return false;
    if (bareDe(cand.de).toLowerCase() === bareDe(word.de).toLowerCase()) return false;
    if (sharesGloss(word.en, cand.en)) return false;
    return true;
  }
  /* Same part of speech first, then same lesson, then same level;
     widen only if needed. Returns up to `count` (default 3). */
  function pickDistractors(word, pool, opts) {
    opts = opts || {};
    var count = opts.count == null ? 3 : opts.count;
    var pos = normPos(word.type, word.article);
    var tiers = [
      function (c) { return normPos(c.type, c.article) === pos && word.day && c.day === word.day; },
      function (c) { return normPos(c.type, c.article) === pos && word.level && c.level === word.level; },
      function (c) { return normPos(c.type, c.article) === pos; },
      function (c) { return word.day && c.day === word.day; },
      function (c) { return word.level && c.level === word.level; },
      function () { return true; }
    ];
    var seen = {}, out = [];
    tiers.forEach(function (tier) {
      if (out.length >= count) return;
      var cands = (pool || []).filter(function (c) {
        return tier(c) && validDistractor(word, c) && !seen[keyFor(c)] &&
          !out.some(function (o) { return sharesGloss(o.en, c.en) ||
            bareDe(o.de).toLowerCase() === bareDe(c.de).toLowerCase(); });
      });
      shuffle(cands, opts.rng).forEach(function (c) {
        if (out.length < count && !seen[keyFor(c)] &&
            !out.some(function (o) { return sharesGloss(o.en, c.en); })) {
          seen[keyFor(c)] = 1; out.push(c);
        }
      });
    });
    return out;
  }
  /* Options with the correct answer exactly once, shuffled.
     variant: normal/listening label = meaning; reverse label = German
     (nouns keep their article). */
  function makeOptions(word, distractors, variant, rng) {
    var label = function (w) { return variant === "reverse" ? w.de : w.en; };
    var seen = {}, opts = [];
    [{ w: word, correct: true }].concat(
      (distractors || []).map(function (w) { return { w: w, correct: false }; })
    ).forEach(function (o) {
      var l = String(label(o.w) || "").trim();
      var k = l.toLowerCase();
      if (!l || seen[k]) return;
      seen[k] = 1;
      opts.push({ label: l, de: o.w.de, correct: o.correct });
    });
    return shuffle(opts, rng);
  }

  /* Rough sound key: enough to keep homophones out of listening. */
  function soundKey(de) {
    return bareDe(de).toLowerCase()
      .replace(/ä/g, "e").replace(/ö/g, "o").replace(/ü/g, "i")
      .replace(/ß/g, "s").replace(/ph/g, "f").replace(/v/g, "f")
      .replace(/(.)\1+/g, "$1").replace(/h(?=[bcdfgklmnpqrstvwxz]|$)/g, "")
      .replace(/[^a-z]/g, "");
  }
  function hasHomophone(word, pool) {
    var k = soundKey(word.de);
    return (pool || []).some(function (c) {
      return c.de.toLowerCase() !== word.de.toLowerCase() && soundKey(c.de) === k;
    });
  }
  /* Review variants share one slot: at most 1 in 3 questions, step >= 2
     only, reverse OR listening, never both. Listening only when the
     audio check passes and the word has no homophone. */
  function variantFor(rec, word, today, opts) {
    opts = opts || {};
    if (!rec || rec.step < 2 || rec.state === "mastered") return "normal";
    var h = hash(keyFor(word) + "|" + today);
    if (h % 3 !== 0) return "normal";
    if (h % 2 === 0) return "reverse";
    if (!opts.audioOk) return "normal";
    if (opts.pool && hasHomophone(word, opts.pool)) return "normal";
    return "listening";
  }
  /* Article bonus after a correct meaning: about 1 in 4 nouns. */
  function articleBonusFor(word, today) {
    if (!word.article) return false;
    return hash(keyFor(word) + "|article|" + today) % 4 === 0;
  }

  /* Wrong answer comes back 3-5 questions later, at most twice, so a
     session always ends. Pure queue step, used by the UI + tests. */
  function requeue(queue, pos) {
    var entry = queue[pos];
    if (!entry || (entry.requeues || 0) >= MAX_REQUEUE)
      return { queue: queue, pos: pos + 1, requeued: false };
    var q = queue.slice();
    q.splice(pos, 1);
    var next = Object.assign({}, entry, {
      requeues: (entry.requeues || 0) + 1, variant: "normal"
    });
    var at = Math.min(pos + 4, q.length);
    q.splice(at, 0, next);
    return { queue: q, pos: pos, requeued: true };
  }
  function batches(items, size) {
    var out = [], n = size || BATCH;
    for (var i = 0; i < items.length; i += n) out.push(items.slice(i, i + n));
    return out;
  }

  /* ---- One-time migration from Know/Learning marks ----
     Know -> step 2, due spread over the next 7 days.
     Learning (old cards) -> step 0, due spread over 3 days.
     Unmarked words are not enrolled. Caller guards once-only and
     keeps the backup; the backup is never overwritten. */
  function migrateLegacy(legacy, today, posOf) {
    legacy = legacy || {};
    var known = [], seen = {};
    (legacy.knownWords || []).forEach(function (de) {
      if (de && !seen[de]) { seen[de] = 1; known.push(de); }
    });
    known.sort();
    var learning = Object.keys(legacy.cards || {})
      .filter(function (de) { return !seen[de]; }).sort();
    var records = {};
    function wordOf(de) {
      return { de: de, type: posOf ? posOf(de) : null,
        article: /^(der|die|das)\s/i.test(de) ? de.split(/\s+/)[0].toLowerCase() : null };
    }
    known.forEach(function (de, i) {
      var w = wordOf(de);
      records[keyFor(w)] = newRecord(w, today, 2, addDays(today, 1 + (i % 7)));
    });
    learning.forEach(function (de, i) {
      var w = wordOf(de);
      records[keyFor(w)] = newRecord(w, today, 0, addDays(today, i % 3));
    });
    return {
      records: records,
      backup: {
        at: new Date().toISOString(),
        knownWords: (legacy.knownWords || []).slice(),
        cards: JSON.parse(JSON.stringify(legacy.cards || {}))
      }
    };
  }

  /* ---- Merge (two tabs / cloud): newer record wins, nothing lost ---- */
  function mergeByUpdatedAt(a, b) {
    var out = {};
    [a || {}, b || {}].forEach(function (m) {
      Object.keys(m).forEach(function (k) {
        var cur = out[k], cand = m[k];
        if (!cur || String(cand.updatedAt || "") >= String(cur.updatedAt || ""))
          out[k] = cand;
      });
    });
    return out;
  }
  function mergeSrs(a, b) {
    a = a || {}; b = b || {};
    var backup = a.backup && b.backup
      ? (String(a.backup.at || "") <= String(b.backup.at || "") ? a.backup : b.backup)
      : (a.backup || b.backup || null);
    var newDay = { date: "", keys: [] };
    [a.newDay, b.newDay].forEach(function (n) {
      if (!n || !n.date) return;
      if (n.date > newDay.date) newDay = { date: n.date, keys: (n.keys || []).slice() };
      else if (n.date === newDay.date)
        (n.keys || []).forEach(function (k) {
          if (newDay.keys.indexOf(k) < 0) newDay.keys.push(k);
        });
    });
    return {
      v: 2,
      migrated: !!(a.migrated || b.migrated),
      backup: backup,
      records: mergeByUpdatedAt(a.records, b.records),
      sessions: mergeByUpdatedAt(a.sessions, b.sessions),
      newDay: newDay,
      dismissedReviewOn: String(a.dismissedReviewOn || "") >= String(b.dismissedReviewOn || "")
        ? (a.dismissedReviewOn || "") : (b.dismissedReviewOn || ""),
      lessonWordsDone: Object.assign({}, b.lessonWordsDone || {}, a.lessonWordsDone || {}),
      lessonBatch: Object.assign({}, b.lessonBatch || {}, a.lessonBatch || {}),
      seq: Math.max(a.seq || 0, b.seq || 0)
    };
  }
  function emptySrs() {
    return { v: 2, migrated: false, backup: null, records: {}, sessions: {},
      newDay: { date: "", keys: [] }, dismissedReviewOn: "",
      lessonWordsDone: {}, lessonBatch: {}, seq: 0 };
  }

  global.DD_SRS = {
    LADDER: LADDER, BATCH: BATCH, CARDS_BATCH: CARDS_BATCH, CHUNK: CHUNK,
    MAX_NEW_CARDS_DAY: MAX_NEW_CARDS_DAY, MAX_REQUEUE: MAX_REQUEUE,
    todayStr: todayStr, addDays: addDays, daysBetween: daysBetween,
    hash: hash, seededRng: seededRng, shuffle: shuffle,
    normPos: normPos, bareDe: bareDe, keyFor: keyFor,
    newRecord: newRecord, score: score, defer: defer,
    articleResult: articleResult, isDue: isDue, dueKeys: dueKeys,
    glossSegments: glossSegments, sharesGloss: sharesGloss,
    pickDistractors: pickDistractors, makeOptions: makeOptions,
    soundKey: soundKey, hasHomophone: hasHomophone,
    variantFor: variantFor, articleBonusFor: articleBonusFor,
    requeue: requeue, batches: batches,
    migrateLegacy: migrateLegacy, mergeSrs: mergeSrs, emptySrs: emptySrs
  };
  if (typeof module !== "undefined" && module.exports) module.exports = global.DD_SRS;
})(typeof window !== "undefined" ? window : globalThis);
