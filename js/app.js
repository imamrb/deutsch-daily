/* Deutsch Daily — core app. Plain JS, hash routing, localStorage state.
   Extend: add a level pack data file + curriculum entries; no logic change needed. */
(function () {
  "use strict";
  var DATA = window.DD_DATA || { levels: [], curriculum: [], grammarSheets: [], verbs: [] };
  var LESSONS = {};
  (window.DD_LESSONS || []).forEach(function (l) { LESSONS[l.day] = l; });
  var SRS = window.DD_SRS, AUD = window.DD_AUDIO;
  var KEY = "deutschdaily.v1";
  var LEVEL_ORDER = ["basic", "A1", "A2", "B1", "B2", "C1", "C2"];
  /* Guided hours to complete each level (increment). basic->B1 = 80+100+160 = 340h. */
  var LEVEL_HOURS = { A1: 80, A2: 100, B1: 160, B2: 200, C1: 250, C2: 300 };
  /* Inline SVG icons (professional UI: no emoji icons). */
  function ic(paths, filled) {
    return '<svg class="ic" viewBox="0 0 24 24" fill="' + (filled ? "currentColor" : "none") +
      '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + "</svg>";
  }
  var ICON = {
    speaker: ic('<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15 9.5a3.6 3.6 0 0 1 0 5"/><path d="M17.8 7a7 7 0 0 1 0 10"/>'),
    star: ic('<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>'),
    starFill: ic('<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>', true),
    chevron: ic('<path d="m9 5 7 7-7 7"/>'),
    check: ic('<path d="m4.5 12.5 5 5L19.5 7"/>'),
    calendar: ic('<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
    help: ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.6V14"/><circle cx="12" cy="17.2" r=".4" fill="currentColor"/>'),
    bookmark: ic('<path d="M7 4h10v16l-5-3.6L7 20z"/>'),
    search: ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>'),
    book: ic('<path d="M12 6c-1.8-1.5-4.2-2-8-2v14c3.8 0 6.2.5 8 2 1.8-1.5 4.2-2 8-2V4c-3.8 0-6.2.5-8 2z"/><path d="M12 6v14"/>'),
    repeat: ic('<path d="m17 3.5 3.5 3.5L17 10.5"/><path d="M20.5 7H8a4 4 0 0 0-4 4"/><path d="m7 20.5-3.5-3.5L7 13.5"/><path d="M3.5 17H16a4 4 0 0 0 4-4"/>'),
    chart: ic('<path d="M4 4v16h16"/><path d="M8.5 16v-5M12.5 16V8M16.5 16v-8"/>'),
    journal: ic('<path d="M6 3.5h13v17H6z"/><path d="M6 3.5v17M9.5 8h6M9.5 12h6"/>'),
    note: ic('<path d="M12 20h8"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>'),
    sliders: ic('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>')
  };


  /* Persistence via storage adapter (js/store.js) — cloud sync plugs in behind it. */
  var STORE = window.DD_STORE;
  function defaults() { return STORE.defaults(); }
  var S = STORE.load();
  function save() {
    STORE.save(S);
    if (window.DD_CLOUD) window.DD_CLOUD.schedulePush();
  }
  function setNote(k, v) {
    if (v) { S.notes[k] = v; S.notesMeta[k] = STORE.nowIso(); }
    else { delete S.notes[k]; delete S.notesMeta[k]; }
  }
  function initials(name) {
    return String(name || "G").trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0].toUpperCase(); }).join("") || "G";
  }
  function renderHeaderProfile() {
    var a = document.getElementById("profile-link");
    if (!a) return;
    if (S.user && S.user.signedIn && S.user.name) {
      a.innerHTML = '<span class="avatar" aria-hidden="true">' + esc(initials(S.user.name)) + "</span>";
      a.setAttribute("aria-label", "Profile: " + S.user.name);
    } else {
      a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.4-3.2 4-4.8 7-4.8s5.6 1.6 7 4.8"/></svg>';
      a.setAttribute("aria-label", "Profile");
    }
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  var toastTimer = null;
  function toast(msg, ms) { var t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("show"); }, ms || 2600); }
  function toastUndo(msg, undoFn) {
    var t = $("#toast");
    t.innerHTML = esc(msg) + ' <button type="button" class="toast-undo" id="toast-undo">Undo</button>';
    t.classList.add("show"); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 6000);
    var b = document.getElementById("toast-undo");
    if (b) b.addEventListener("click", function () { t.classList.remove("show"); undoFn(); });
  }
  /* Daily activity log (sync-ready): state.activity[date] = {minutes,lessons,cards,exercises} */
  function activityDay(date) {
    if (!S.activity) S.activity = {};
    var d = date || today();
    if (!S.activity[d]) S.activity[d] = { minutes: 0, lessons: 0, cards: 0, exercises: 0 };
    return S.activity[d];
  }
  function logActivity(field, n) { var a = activityDay(); a[field] = (a[field] || 0) + (n || 1); touchStreak(); }
  function recordHistory(day, action) {
    if (!S.lessonHistory) S.lessonHistory = [];
    S.lessonHistory.push(STORE.stamp({ day: day, action: action, at: today() }));
  }
  function completeLesson(day, opts) {
    opts = opts || {};
    var wasDone = S.completedDays.indexOf(day) >= 0;
    var added = LESSONS[day] ? addWordsToSrs(LESSONS[day].words) : 0;
    if (!wasDone) { S.completedDays.push(day); S.completedDays.sort(function (a, b) { return a - b; }); }
    S.blocks[day] = S.blocks[day] || {};
    ["core", "cards", "listen", "speak"].forEach(function (b) { S.blocks[day][b] = true; });
    recordHistory(day, "completed");
    logActivity("lessons", 1);
    touchStreak(); checkAchievements(); save();
    if (!opts.quiet) {
      toastUndo("Day " + day + " complete" + (added ? " — " + added + " new flashcards" : ""), function () {
        redoLesson(day, { quiet: true, undoOfComplete: true }); render();
      });
    }
    return added;
  }
  function redoLesson(day, opts) {
    opts = opts || {};
    var snapshot = {
      wasDone: S.completedDays.indexOf(day) >= 0,
      blocks: JSON.parse(JSON.stringify(S.blocks[day] || {})),
      attempts: S.exerciseAttempts && S.exerciseAttempts[day] ? JSON.parse(JSON.stringify(S.exerciseAttempts[day])) : null,
      mistakes: S.mistakes.filter(function (m) { return m.day === day; })
    };
    S.completedDays = S.completedDays.filter(function (d) { return d !== day; });
    S.blocks[day] = {};
    if (S.exerciseAttempts) delete S.exerciseAttempts[day];
    S.mistakes = S.mistakes.filter(function (m) { return m.day !== day; });
    recordHistory(day, "redone");
    save();
    if (!opts.quiet) {
      toastUndo("Day " + day + " reset — ready to redo (notes kept)", function () {
        if (snapshot.wasDone && S.completedDays.indexOf(day) < 0) {
          S.completedDays.push(day); S.completedDays.sort(function (a, b) { return a - b; });
        }
        S.blocks[day] = snapshot.blocks;
        if (snapshot.attempts) { S.exerciseAttempts = S.exerciseAttempts || {}; S.exerciseAttempts[day] = snapshot.attempts; }
        snapshot.mistakes.forEach(function (m) { S.mistakes.push(m); });
        recordHistory(day, "completed");
        save(); render();
      });
    }
  }
  function today() { return SRS.todayStr(); }
  function fmtDate(s) { if (!s) return "—"; var p = s.split("-"); return p[2] + "." + p[1] + "." + p[0]; }
  function addDaysStr(s, n) { return SRS.addDays(s, n); }
  function daysBetween(a, b) { var pa = a.split("-").map(Number), pb = b.split("-").map(Number); return Math.round((new Date(pb[0], pb[1] - 1, pb[2]) - new Date(pa[0], pa[1] - 1, pa[2])) / 86400000); }
  function audioHint() {
    var ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return "Audio could not play. Check the silent switch / volume. On iPhone: Settings > Accessibility > Spoken Content > Voices > German — download a German voice, then tap again.";
    if (/Android/i.test(ua)) return "Audio could not play. Check media volume. On Android: Settings > Accessibility > Text-to-speech output — install/select a German voice (Google Speech Services), then tap again.";
    return "Audio could not play. Check volume and that a German text-to-speech voice is installed on this device, then tap again.";
  }
  var activeSpeakBtn = null;
  function speak(text, btn) {
    if (S.settings.muted) { toast("Audio is muted — turn it on in Settings → Audio."); return; }
    if (btn && btn === activeSpeakBtn && btn.classList.contains("playing")) {
      AUD.stopSpeaking(); btn.classList.remove("playing"); btn.removeAttribute("aria-pressed");
      activeSpeakBtn = null; return; /* tap again to stop */
    }
    if (activeSpeakBtn) { activeSpeakBtn.classList.remove("playing"); activeSpeakBtn.removeAttribute("aria-pressed"); }
    activeSpeakBtn = btn || null;
    if (btn) { btn.classList.add("playing"); btn.setAttribute("aria-pressed", "true"); }
    var safety = null;
    function done() {
      if (safety) clearTimeout(safety);
      if (btn) { btn.classList.remove("playing"); btn.removeAttribute("aria-pressed"); }
      if (activeSpeakBtn === btn) activeSpeakBtn = null;
    }
    var ok = AUD.speak(text, S.settings.voiceRate, { voiceURI: S.settings.voiceURI, voiceMode: S.settings.voiceMode, pitch: S.settings.voicePitch,
      onStart: function () {},
      onEnd: done,
      onError: function () { done(); toast(audioHint(), 7000); }
    });
    if (!ok) { done(); toast(audioHint(), 7000); }
    safety = setTimeout(done, 30000);
  }
  function applySettings() {
    document.documentElement.dataset.theme = S.settings.theme;
    document.documentElement.style.setProperty("--font", S.settings.fontSize + "px");
  }

  /* ---------- Plan engine ---------- */
  function levelLessons(level) {
    var l = DATA.levels.filter(function (x) { return x.id === level; })[0];
    return l ? l.lessons : 0;
  }
  function planCalc(plan) {
    plan = plan || S.plan;
    var ci = LEVEL_ORDER.indexOf(plan.currentLevel), ti = LEVEL_ORDER.indexOf(plan.targetLevel);
    var levelsInRange = LEVEL_ORDER.slice(ci + 1, ti + 1);
    var totalLessons = levelsInRange.reduce(function (a, l) { return a + levelLessons(l); }, 0);
    var hoursNeeded = levelsInRange.reduce(function (a, l) { return a + (LEVEL_HOURS[l] || 0); }, 0);
    var weeks = plan.durationWeeks;
    if (plan.useEndDate && plan.endDate) weeks = Math.max(1, Math.ceil((daysBetween(plan.startDate, plan.endDate) + 1) / 7));
    var studyDays = Math.max(1, weeks * plan.daysPerWeek);
    /* planned hours: daily minutes + 60min weekly test/review session */
    var hoursPlanned = Math.round(weeks * (plan.daysPerWeek * plan.minutesPerDay + 60) / 60);
    var lessonsPerDay = totalLessons / studyDays;
    var done = S.completedDays.length;
    var remaining = Math.max(0, totalLessons - done);
    var daysNeeded = lessonsPerDay > 0 ? Math.ceil(remaining / lessonsPerDay) : 0;
    var projectedFinish = addDaysStr(today() > plan.startDate ? today() : plan.startDate, Math.ceil(daysNeeded * 7 / Math.max(1, plan.daysPerWeek)));
    var realistic = hoursPlanned >= hoursNeeded * 0.9;
    return { levelsInRange: levelsInRange, totalLessons: totalLessons, hoursNeeded: hoursNeeded, weeks: weeks, studyDays: studyDays, hoursPlanned: hoursPlanned, lessonsPerDay: lessonsPerDay, done: done, remaining: remaining, projectedFinish: projectedFinish, realistic: realistic };
  }
  function nextLessonDay() {
    for (var i = 1; i <= DATA.curriculum.length; i++) if (S.completedDays.indexOf(i) < 0) return i;
    return DATA.curriculum.length;
  }
  function todaysLessons() {
    var c = planCalc(), n = Math.max(1, Math.round(c.lessonsPerDay)), out = [], start = nextLessonDay();
    for (var i = 0; i < n && start + i <= DATA.curriculum.length; i++) out.push(start + i);
    return out;
  }
  function curriculumDay(day) { return DATA.curriculum.filter(function (d) { return d.day === day; })[0]; }
  /* Canonical vocabulary (js/data/wordbank.js, lazy-loaded): one word/example
     set shared with derwortschatz.com. Lesson words are enriched from it so
     lesson, flashcard, dictionary and wordbank show the same example. */
  var wordbankPromise = null;
  function canonicalWord(w) {
    return {
      de: (w.a ? w.a + " " : "") + w.d, article: w.a || null,
      plural: w.p ? "die " + w.p : null, en: w.e, emoji: w.m || "",
      example: w.xd || "", exampleEn: w.xe || "", note: w.note || "",
      verbForms: w.v || null, type: w.type, level: w.level, tags: w.tags || [], group: (w.tags || [])[0] || ""
    };
  }
  function loadWordbank() {
    if (window.DD_WORDBANK) return Promise.resolve(window.DD_WORDBANK);
    if (!wordbankPromise) {
      wordbankPromise = new Promise(function (resolve) {
        var sc = document.createElement("script");
        sc.src = "js/data/wordbank.js";
        sc.onload = function () { applyCanonical(); resolve(window.DD_WORDBANK || { words: [], groups: [] }); };
        sc.onerror = function () { resolve({ words: [], groups: [] }); };
        document.head.appendChild(sc);
      });
    }
    return wordbankPromise;
  }
  function canonicalMap() {
    var map = {};
    if (window.DD_WORDBANK) window.DD_WORDBANK.words.forEach(function (w) {
      var c = canonicalWord(w); map[c.de.toLowerCase()] = c; map[w.d.toLowerCase()] = c;
    });
    return map;
  }
  function applyCanonical() {
    var map = canonicalMap();
    Object.keys(LESSONS).forEach(function (d) {
      LESSONS[d].words.forEach(function (w) {
        var c = map[w.de.toLowerCase()] || map[w.de.replace(/^(der|die|das)\s+/i, "").toLowerCase()];
        if (c) { w.example = c.example; w.exampleEn = c.exampleEn; w.emoji = c.emoji || w.emoji; w.en = c.en; if (c.plural) w.plural = c.plural; w.note = c.note; w.verbForms = c.verbForms; }
      });
    });
  }
  function allWords() {
    var map = canonicalMap();
    Object.keys(LESSONS).forEach(function (d) {
      LESSONS[d].words.forEach(function (w) {
        var k = w.de.toLowerCase(), c = map[k];
        map[k] = Object.assign({}, c || {}, w, { day: +d, example: (c && c.example) || w.example, exampleEn: (c && c.exampleEn) || w.exampleEn, note: (c && c.note) || w.note, verbForms: (c && c.verbForms) || w.verbForms });
      });
    });
    S.customCards.forEach(function (w) { map[w.de.toLowerCase()] = Object.assign({ custom: true }, w); });
    return map;
  }
  function wordKey(w) { return w.de; }
  function addWordsToSrs(words) {
    var added = 0;
    words.forEach(function (w) { if (!S.cards[wordKey(w)]) { S.cards[wordKey(w)] = SRS.newCard(); added++; } });
    return added;
  }
  function logMinutes(min) {
    var t = today(); S.studyLog[t] = (S.studyLog[t] || 0) + min; logActivity("minutes", min); save();
  }
  function touchStreak() {
    var t = today(), st = S.streak;
    if (st.lastDate === t) return;
    if (st.lastDate === addDaysStr(t, -1)) st.count += 1;
    else if (st.lastDate && st.freezes > 0 && daysBetween(st.lastDate, t) === 2) { st.freezes -= 1; st.count += 1; toast("Streak freeze used"); }
    else st.count = 1;
    st.lastDate = t;
  }
  function checkAchievements() {
    var words = Object.keys(S.cards).length, defs = [
      ["first-lesson", S.completedDays.length >= 1, "First lesson complete"],
      ["streak-7", S.streak.count >= 7, "7-day streak"],
      ["words-100", words >= 100, "100 words in your deck"],
      ["words-500", words >= 500, "500 words in your deck"],
      ["a1-done", S.completedDays.length >= 42, "A1 complete"],
      ["a2-done", S.completedDays.length >= 84, "A2 complete"],
      ["b1-done", S.completedDays.length >= 132, "B1 complete"]
    ];
    defs.forEach(function (d) {
      if (d[1] && S.achievements.indexOf(d[0]) < 0) { S.achievements.push(d[0]); toast(d[2]); }
    });
  }

  /* ---------- Shared UI ---------- */
  function emojiHtml(w) { return w.emoji ? '<span class="word-emoji" aria-hidden="true">' + esc(w.emoji) + "</span>" : ""; }
  function articleHtml(w) {
    if (w.article) return emojiHtml(w) + '<span class="art-' + w.article + '">' + esc(w.article) + "</span> " + esc(w.de.replace(/^(der|die|das)\s+/i, ""));
    return emojiHtml(w) + esc(w.de);
  }
  function tappable(text) {
    return esc(text).split(/(\s+)/).map(function (tok) {
      if (!/[A-Za-zÄÖÜäöüß]/.test(tok)) return tok;
      return '<button type="button" class="tap-word" data-tap="' + esc(tok.replace(/[^A-Za-zÄÖÜäöüß-]/g, "")) + '">' + tok + "</button>";
    }).join("");
  }
  function starBtn(key, label) {
    var on = S.bookmarks.indexOf(key) >= 0;
    return '<button type="button" class="btn small" data-star="' + esc(key) + '" aria-label="Bookmark ' + esc(label || key) + '" aria-pressed="' + on + '">' + (on ? ICON.starFill + " Saved" : ICON.star + " Save") + "</button>";
  }
  function wordNoteHtml(w) {
    var k = "word:" + w.de, has = !!(S.notes[k] && S.notes[k].trim());
    return '<button type="button" class="btn small note-btn' + (has ? " has-note" : "") + '" data-note-toggle="' + esc(w.de) +
      '" aria-expanded="false" aria-label="' + (has ? "Edit note for " : "Add note for ") + esc(w.de) + '">' + ICON.note +
      (has ? ' Note<span class="note-dot" aria-hidden="true"></span>' : " Note") + "</button>" +
      '<div class="word-note-editor" data-note-editor="' + esc(w.de) + '" hidden>' +
      '<label class="small">Your note for ' + esc(w.de) +
      '<textarea data-word-note="' + esc(w.de) + '" placeholder="Mnemonic, confusion, your own example…">' + esc(S.notes[k] || "") + "</textarea></label>" +
      '<div class="row"><button type="button" class="btn small primary" data-note-save-word="' + esc(w.de) + '">Save note</button>' +
      (has ? '<button type="button" class="btn small danger" data-note-del-word="' + esc(w.de) + '">Delete</button>' : "") +
      "</div></div>";
  }
  function bindWordNotes(root) {
    $all("[data-note-toggle]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var ed = null;
        $all("[data-note-editor]", root).forEach(function (x) { if (x.dataset.noteEditor === b.dataset.noteToggle) ed = x; });
        if (!ed) return;
        ed.hidden = !ed.hidden;
        b.setAttribute("aria-expanded", String(!ed.hidden));
        if (!ed.hidden) { var ta = $("textarea", ed); if (ta) ta.focus(); }
      });
    });
    $all("[data-note-save-word]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var ta = null;
        $all("[data-word-note]", root).forEach(function (x) { if (x.dataset.wordNote === b.dataset.noteSaveWord) ta = x; });
        setNote("word:" + b.dataset.noteSaveWord, ta ? ta.value.trim() : "");
        save(); toast("Note saved"); render();
      });
    });
    $all("[data-note-del-word]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        setNote("word:" + b.dataset.noteDelWord, ""); save(); toast("Note deleted"); render();
      });
    });
  }
  function emptyState(title, text, href, cta) {
    return '<div class="card empty"><h2>' + esc(title) + '</h2><p class="muted">' + esc(text) + "</p>" +
      (href ? '<a class="btn primary" href="' + href + '">' + esc(cta) + "</a>" : "") + "</div>";
  }
  function bindCommon(root) {
    $all("[data-speak]", root).forEach(function (b) {
      if (!b.getAttribute("aria-label") && !b.textContent.trim()) b.setAttribute("aria-label", "Listen: " + b.dataset.speak);
      b.addEventListener("click", function () { speak(b.dataset.speak, b); });
    });
    $all("[data-star]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.star, i = S.bookmarks.indexOf(k);
        if (i >= 0) S.bookmarks.splice(i, 1); else S.bookmarks.push(k);
        save(); render();
      });
    });
    $all("[data-tap]", root).forEach(function (b) { b.addEventListener("click", function () { wordPopup(b.dataset.tap); }); });
    $all("[data-add-word]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var w = allWords()[b.dataset.addWord.toLowerCase()];
        if (w) { var n = addWordsToSrs([w]); save(); toast(n ? "Added to flashcards" : "Already in your flashcards"); }
      });
    });
    bindWordNotes(root);
  }
  function modal(html) {
    $("#modal-root").innerHTML = '<div class="modal-back" id="modal-back"><div class="modal" role="dialog" aria-modal="true">' + html + '<button class="btn block" id="modal-close">Close</button></div></div>';
    $("#modal-close").addEventListener("click", closeModal);
    var first = $("#modal-root textarea, #modal-root input, #modal-root button:not(#modal-close)") || $("#modal-close");
    if (first) first.focus();
    $("#modal-back").addEventListener("click", function (e) { if (e.target.id === "modal-back") closeModal(); });
  }
  function closeModal() { $("#modal-root").innerHTML = ""; }
  function wordPopup(raw) {
    if (!window.DD_WORDBANK) { loadWordbank().then(function () { wordPopup(raw); }); return; }
    var words = allWords(), key = null;
    Object.keys(words).forEach(function (k) {
      var bare = k.replace(/^(der|die|das)\s+/, "");
      if (bare === raw.toLowerCase() || k === raw.toLowerCase()) key = k;
    });
    if (!key) {
      modal("<h2>" + esc(raw) + '</h2><p class="muted">Not in your vocabulary yet.</p>' +
        '<button class="btn primary block" id="pop-add">Add as custom flashcard</button>');
      $("#pop-add").addEventListener("click", function () { closeModal(); location.hash = "#/flashcards"; setTimeout(function () { var i = $("#custom-de"); if (i) { i.value = raw; i.focus(); } }, 60); });
      return;
    }
    var w = words[key];
    modal("<h2>" + articleHtml(w) + '</h2><p>' + esc(w.en) + (w.plural ? ' · plural: <b>' + esc(w.plural) + "</b>" : "") + "</p>" +
      (w.example ? "<p>" + esc(w.example) + '<br><span class="muted">' + esc(w.exampleEn || "") + "</span></p>" : "") +
      (w.verbForms ? '<p class="small">' + ["ich", "du", "er", "wir", "ihr", "sie"].filter(function (k) { return w.verbForms[k]; }).map(function (k) { return k + " <b>" + esc(w.verbForms[k]) + "</b>"; }).join(" · ") + "</p>" : "") +
      (w.note ? '<p class="small muted">' + esc(w.note) + "</p>" : "") +
      '<div class="row"><button class="btn" data-speak="' + esc(w.de) + '">' + ICON.speaker + ' Listen</button>' + starBtn("word:" + w.de, w.de) + "</div>" +
      '<label>Your note<textarea id="pop-note" placeholder="Mnemonic, confusion, example…">' + esc(S.notes["word:" + w.de] || "") + "</textarea></label>" +
      '<button class="btn primary block" id="pop-save">Save note + add to flashcards</button>');
    bindCommon($("#modal-root"));
    $("#pop-save").addEventListener("click", function () {
      var v = $("#pop-note").value.trim();
      setNote("word:" + w.de, v);
      addWordsToSrs([w]); save(); closeModal(); toast("Saved");
    });
  }
  function download(name, content, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: type || "text/plain" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /* ---------- Views ---------- */
  function viewHome(el) {
    var c = planCalc(), days = todaysLessons(), due = SRS.dueCards(S.cards, today());
    var pct = c.totalLessons ? Math.min(100, Math.round(c.done / c.totalLessons * 100)) : 0;
    var milestone = [42, 84, 132, 156].filter(function (m) { return c.done < m; })[0];
    var minsToday = S.studyLog[today()] || 0;
    var tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    var tStr = tomorrow.toISOString().slice(0, 10);
    var dueTomorrow = Object.keys(S.cards).filter(function (k) { return S.cards[k].due && S.cards[k].due <= tStr; }).length;
    var active7 = 0;
    for (var di = 0; di < 7; di++) { var dd = new Date(); dd.setDate(dd.getDate() - di);
      var aa = S.activity[dd.toISOString().slice(0, 10)];
      if (aa && (aa.lessons || aa.cards || aa.exercises || aa.minutes)) active7++; }
    var paceWarn = c.done >= 6 && active7 < 4;
    S.lightDays = S.lightDays || {};
    var lightToday = !!S.lightDays[today()];
    var examNote = c.done >= 100
      ? "Time to book your telc/DTZ exam — pick a date about 4 weeks after day " + c.totalLessons + "."
      : "Exam booking reminder appears around day 100 of your plan.";
    el.innerHTML =
      '<section class="hero"><span class="chip">' + esc(S.plan.currentLevel) + " → " + esc(S.plan.targetLevel) + " · " + c.weeks + ' weeks</span>' +
      "<h1>" + (S.user && S.user.name && !S.user.guest ? "Hallo, " + esc(S.user.name.split(" ")[0]) : "Your study plan") + "</h1>" +
      '<p class="muted">One lesson a day keeps the plan on track. Start here:</p>' +
      '<p class="muted">Day ' + Math.min(c.done + 1, c.totalLessons) + " of " + c.totalLessons + " · projected finish " + fmtDate(c.projectedFinish) + "</p>" +
      '<div class="progress" aria-label="Progress ' + pct + '%"><i style="width:' + pct + '%"></i></div><p class="small muted">' + pct + "% to " + esc(S.plan.targetLevel) +
      (milestone ? " · next milestone: day " + milestone : "") + "</p>" +
      days.map(function (d, i) { var cd = curriculumDay(d); return '<a class="btn primary block next-lesson" href="#/lesson/' + d + '">' + (i === 0 ? (S.lessonStep && S.lessonStep[d] ? "Continue lesson" : "Start lesson") : "Also today") + " · Day " + d + ": " + esc(cd ? cd.title : "") + "</a>"; }).join("") +
      (function () {
        var d0 = days[0], stepNames = ["Intro", "Words", "Grammar", "Dialogue", "Exercises", "Listening", "Speaking & Writing", "Finish"];
        var step = S.lessonStep && S.lessonStep[d0] ? S.lessonStep[d0] : 0;
        var lessonDone = S.completedDays.indexOf(d0) >= 0;
        var week = Math.max(1, Math.ceil(Math.max(1, c.done) / 6));
        var testDue = c.done > 0 && c.done % 6 === 0;
        function item(done, href, label) {
          return '<a class="today-item' + (done ? " done" : "") + '" href="' + href + '"><span aria-hidden="true">' +
            (done ? "✓" : "○") + "</span> " + label + "</a>";
        }
        return '<div class="today-list" aria-label="Today checklist"><h2>Today</h2>' +
          item(lessonDone, "#/lesson/" + d0, (lessonDone ? "Lesson done" : "Lesson · Day " + d0 + " · step " + (step + 1) + "/8 " + stepNames[step])) +
          item(!due.queue.length, "#/flashcards", due.queue.length ? "Review " + due.queue.length + " flashcards" : "Flashcards cleared") +
          (testDue ? item(false, "#/test/" + week, "Weekly test " + week + " due") : "") +
          "</div>";
      })() +
      '<div class="row">' + (due.queue.length ? '<a class="btn" href="#/flashcards">Review ' + due.queue.length + " flashcards</a>" : '<a class="btn" href="#/flashcards">Flashcards</a>') +
      '<a class="btn" href="#/curriculum">All lessons</a><a class="btn" href="#/help">How it works</a></div></section>' +
      '<div class="grid">' +
      '<div class="stat"><b>' + S.streak.count + "</b><span>day streak (" + S.streak.freezes + " freezes)</span></div>" +
      '<div class="stat"><b>' + Object.keys(S.cards).length + "</b><span>words in deck</span></div>" +
      '<div class="stat"><b>' + minsToday + "′</b><span>studied today / " + S.plan.minutesPerDay + "′</span></div>" +
      '<div class="stat"><b>' + S.completedDays.length + "</b><span>lessons done</span></div></div>" +
      (paceWarn ? '<div class="card"><h2>Pace check</h2><p>You studied on ' + active7 + ' of the last 7 days. Protect the chain: even a light day (reviews only) counts toward your streak.</p></div>' : "") +
      '<div class="card"><h2>Tomorrow &amp; exam</h2><p class="muted">Reviews due by tomorrow: <b>' + dueTomorrow + '</b> cards (~' + Math.max(1, Math.round(dueTomorrow / 4)) + ' min). ' + examNote + '</p>' +
      '<div class="row"><button class="btn" id="light-day">' + (lightToday ? "Light day on — reviews only today (tap to undo)" : "Make today a light day (reviews only)") + '</button></div>' +
      (lightToday ? '<p class="small muted">Light day: just clear your flashcards. The lesson moves to tomorrow; your streak still counts.</p>' : "") + "</div>" +
      timerHtml() +
      '<div class="card"><h2>Check yourself</h2><p class="muted">A short weekly test after every 6 lessons. Phase mocks unlock as you finish each level.</p><div class="row">' +
      '<a class="btn" href="#/test/' + Math.max(1, Math.ceil(Math.max(1, c.done) / 6)) + '">Weekly test</a>' +
      '<a class="btn" href="#/mock/42">A1 mock</a><a class="btn" href="#/mock/84">A2 mock</a><a class="btn" href="#/mock/132">B1 mock</a><a class="btn" href="#/progress">Progress</a></div></div>';
    bindTimer(el);
    var ld = $("#light-day", el);
    if (ld) ld.addEventListener("click", function () {
      S.lightDays = S.lightDays || {};
      if (S.lightDays[today()]) delete S.lightDays[today()]; else { S.lightDays[today()] = true; touchStreak(); }
      save(); render();
    });
  }
  var timerState = { left: 0, total: 0, int: null, running: false };
  function timerHtml() {
    var block = Math.max(5, Math.round(S.plan.minutesPerDay / 4));
    return '<div class="card"><h2>Study timer</h2><div class="timer" id="timer-display">' + String(block).padStart(2, "0") + ':00</div>' +
      '<label>Block length (minutes)<input type="number" inputmode="numeric" id="timer-min" min="1" max="180" value="' + block + '"></label>' +
      '<div class="row"><button class="btn primary" id="timer-start">Start</button><button class="btn" id="timer-pause">Pause &amp; log</button><button class="btn" id="timer-reset">Reset</button></div></div>';
  }
  function bindTimer(el) {
    var disp = $("#timer-display", el); if (!disp) return;
    function show() { disp.textContent = String(Math.floor(timerState.left / 60)).padStart(2, "0") + ":" + String(timerState.left % 60).padStart(2, "0"); }
    function stopInt() { if (timerState.int) clearInterval(timerState.int); timerState.int = null; timerState.running = false; }
    $("#timer-start", el).addEventListener("click", function () {
      if (timerState.running) return;
      if (!timerState.left) { timerState.total = timerState.left = Math.max(1, +$("#timer-min", el).value || 30) * 60; }
      timerState.running = true;
      timerState.int = setInterval(function () {
        timerState.left--; show();
        if (timerState.left <= 0) {
          stopInt(); logMinutes(Math.round(timerState.total / 60)); touchStreak(); save();
          toast("Block done ✓ " + Math.round(timerState.total / 60) + " min logged");
          try { navigator.vibrate && navigator.vibrate(200); } catch (e) {}
          timerState.left = 0; render();
        }
      }, 1000);
    });
    $("#timer-pause", el).addEventListener("click", function () {
      if (!timerState.total) { toast("Timer not started"); return; }
      var doneMin = Math.round((timerState.total - timerState.left) / 60);
      stopInt(); if (doneMin > 0) { logMinutes(doneMin); touchStreak(); save(); toast(doneMin + " min logged ✓"); }
      timerState.left = 0; timerState.total = 0; render();
    });
    $("#timer-reset", el).addEventListener("click", function () { stopInt(); timerState.left = 0; timerState.total = 0; render(); });
    if (timerState.left) show();
  }

  function viewPlan(el) {
    var p = S.plan, c = planCalc();
    function opts(list, cur) { return list.map(function (x) { return '<option value="' + x + '"' + (x === cur ? " selected" : "") + ">" + x + "</option>"; }).join(""); }
    el.innerHTML = "<h1>Customize study plan</h1><p class='muted'>Change anything — progress is never lost. The schedule re-plans around what you already finished.</p>" +
      '<div class="card"><h2>Preset</h2><div class="row">' +
      [["intensive", "Intensive · 2h/day"], ["steady", "Steady · 1h/day"], ["light", "Light · 30 min/day"], ["custom", "Custom"]].map(function (x) {
        return '<button class="btn' + (p.preset === x[0] ? " primary" : "") + '" data-preset="' + x[0] + '">' + x[1] + "</button>";
      }).join("") + '</div><p class="small muted">Intensive reaches B1 in about 6 months. Steady takes about a year. Light keeps German alive but reaches B1 much later — the maths below is honest either way.</p>' +
      '<label>Where are you now?<select id="plan-current">' + opts(LEVEL_ORDER.slice(0, 6), p.currentLevel) + "</select></label>" +
      '<label>Target level — where do you want to get to?<select id="plan-target">' + opts(LEVEL_ORDER.slice(1), p.targetLevel) + "</select></label>" +
      '<label>How many weeks do you have?<input type="number" inputmode="numeric" id="plan-weeks" min="1" max="156" value="' + p.durationWeeks + '"></label>' +
      '<label class="check"><input type="checkbox" id="plan-use-end"' + (p.useEndDate ? " checked" : "") + "><span>Use an end date instead</span></label>" +
      '<label>End date<input type="date" id="plan-end" value="' + esc(p.endDate) + '"></label>' +
      '<label>Minutes per study day<input type="number" inputmode="numeric" id="plan-min" min="5" max="480" step="5" value="' + p.minutesPerDay + '"></label>' +
      '<label>Study days per week (6 = one rest day)<input type="number" inputmode="numeric" id="plan-days" min="1" max="7" value="' + p.daysPerWeek + '"></label>' +
      '<label>Start date<input type="date" id="plan-start" value="' + esc(p.startDate) + '"></label>' +
      '<button class="btn primary block" id="plan-save">Save plan</button></div>' +
      '<div class="card ' + (c.realistic ? "okbox" : "warn") + '"><h2>Your plan maths</h2>' +
      "<p><b>" + c.totalLessons + "</b> lessons (" + c.levelsInRange.join(" + ") + ") · <b>" + c.lessonsPerDay.toFixed(2) + "</b> lessons/day · " + c.studyDays + " study days</p>" +
      "<p>Hours planned: <b>" + c.hoursPlanned + "h</b> (incl. 1h weekly test) · hours typically needed: <b>" + c.hoursNeeded + "h</b></p>" +
      "<p>Projected finish: <b>" + fmtDate(c.projectedFinish) + "</b></p>" +
      (c.realistic ? '<p class="feedback ok">Realistic pace for ' + esc(p.targetLevel) + ".</p>"
        : '<p class="feedback bad">Friendly warning: this pace is probably too light for ' + esc(p.targetLevel) + " by that date. Nothing breaks — just add minutes or weeks, or plan the exam a little later.</p>") +
      '<p class="small muted">Hours per level used: ' + Object.keys(LEVEL_HOURS).map(function (k) { return k + " " + LEVEL_HOURS[k] + "h"; }).join(" · ") + ".</p></div>";
    $all("[data-preset]", el).forEach(function (b) { b.addEventListener("click", function () {
      var pr = b.dataset.preset; S.plan.preset = pr;
      if (pr === "intensive") { S.plan.minutesPerDay = 120; S.plan.daysPerWeek = 6; }
      if (pr === "steady") { S.plan.minutesPerDay = 60; S.plan.daysPerWeek = 6; }
      if (pr === "light") { S.plan.minutesPerDay = 30; S.plan.daysPerWeek = 6; }
      save(); render();
    }); });
    $("#plan-save", el).addEventListener("click", function () {
      var cur = $("#plan-current", el).value, tar = $("#plan-target", el).value;
      if (LEVEL_ORDER.indexOf(tar) <= LEVEL_ORDER.indexOf(cur)) { toast("Target must be above current level"); return; }
      S.plan.currentLevel = cur; S.plan.targetLevel = tar;
      S.plan.durationWeeks = Math.min(156, Math.max(1, +$("#plan-weeks", el).value || 26));
      S.plan.useEndDate = $("#plan-use-end", el).checked;
      S.plan.endDate = $("#plan-end", el).value;
      S.plan.minutesPerDay = Math.min(480, Math.max(5, +$("#plan-min", el).value || 30));
      S.plan.daysPerWeek = Math.min(7, Math.max(1, +$("#plan-days", el).value || 6));
      S.plan.startDate = $("#plan-start", el).value || today();
      if (S.plan.preset !== "custom") {
        var match = (S.plan.minutesPerDay === 120 && "intensive") || (S.plan.minutesPerDay === 60 && "steady") || (S.plan.minutesPerDay === 30 && "light");
        if (match !== S.plan.preset) S.plan.preset = "custom";
      }
      save(); toast("Plan saved"); render();
    });
  }

  var curriculumFilter = "all";
  function viewCurriculum(el) {
    var todayDay = nextLessonDay();
    var filters = [["all", "All"], ["today", "Today"], ["todo", "To do"], ["done", "Completed"], ["soon", "Coming soon"]];
    var html = "<h1>Lessons</h1><p class='muted'>A1 → B1 + exam prep now; B2/C1/C2 packs plug in later. Finished lessons stay open for review — redo any time.</p>" +
      '<div class="row"><a class="btn primary" href="#/lesson/' + todayDay + '">Go to today · Day ' + todayDay + '</a></div>' +
      '<div class="filter-row" role="group" aria-label="Filter lessons">' + filters.map(function (f) {
        return '<button type="button" class="filter-chip' + (curriculumFilter === f[0] ? " active" : "") + '" data-filter="' + f[0] + '" aria-pressed="' + (curriculumFilter === f[0]) + '">' + f[1] + "</button>";
      }).join("") + "</div>";
    DATA.levels.forEach(function (lv) {
      html += '<div class="card"><div class="row between"><h2 style="margin:0">' + lv.id + "</h2><span class='chip'>" + lv.lessons + " lessons · " + lv.hours + "h</span></div>" +
        (lv.available ? "" : '<p class="muted">Coming soon — the plan engine already counts it; content pack lands when you reach it.</p>') + "</div>";
    });
    var lastPhase = "", shown = 0;
    DATA.curriculum.forEach(function (d) {
      var done0 = S.completedDays.indexOf(d.day) >= 0, written0 = !!LESSONS[d.day];
      var show = curriculumFilter === "all" || (curriculumFilter === "today" && d.day === todayDay) ||
        (curriculumFilter === "todo" && written0 && !done0) || (curriculumFilter === "done" && done0) ||
        (curriculumFilter === "soon" && !written0);
      if (!show) return;
      shown++;
      if (d.phase !== lastPhase) { html += "<h2>" + esc(d.phase) + "</h2>"; lastPhase = d.phase; }
      var done = done0, written = written0;
      html += '<div class="lesson-row' + (done ? " done" : written ? "" : " locked") + '">' +
        '<a class="lesson-main" href="#/lesson/' + d.day + '"><span><b>Day ' + d.day + "</b> · " + esc(d.title) +
        (done ? ' <span class="chip done-chip">Completed</span>' : d.day === todayDay ? ' <span class="chip today-chip">Today</span>' : "") +
        '<br><span class="small muted">' + esc(d.grammar) + "</span></span><span>" + (done ? ICON.check : written ? ICON.chevron : '<span class="chip">Soon</span>') + "</span></a>" +
        (written ? '<button type="button" class="btn small" data-' + (done ? "redo" : "complete") + '="' + d.day + '">' + (done ? "Redo" : "Mark complete") + "</button>" : "") +
        "</div>";
    });
    if (!shown) html += emptyState("Nothing here yet", curriculumFilter === "done" ? "No completed lessons yet. Your first one is waiting." : "No lessons match this filter.", "#/lesson/" + todayDay, "Go to today's lesson");
    el.innerHTML = html;
    $all("[data-filter]", el).forEach(function (b) {
      b.addEventListener("click", function () { curriculumFilter = b.dataset.filter; render(); });
    });
    $all("[data-complete]", el).forEach(function (b) {
      b.addEventListener("click", function () { completeLesson(+b.dataset.complete); render(); });
    });
    $all("[data-redo]", el).forEach(function (b) {
      b.addEventListener("click", function () { redoLesson(+b.dataset.redo); render(); });
    });
  }

  function viewMore(el) {
    function group(title, items) {
      return "<h2>" + title + "</h2><div class='menu-grid'>" + items.map(function (i) {
        return '<a href="' + i[0] + '"><span aria-hidden="true">' + ICON[i[1]] + "</span>" + i[2] +
          (i[3] ? '<span class="menu-sub">' + i[3] + "</span>" : "") + "</a>";
      }).join("") + "</div>";
    }
    el.innerHTML = "<h1>More</h1>" +
      group("Learn", [["#/grammar", "book", "Grammar", "Cheat sheets"], ["#/verbs", "repeat", "Verb trainer", "Drill + table"],
        ["#/words", "book", "Vocabulary", "Canonical word bank"], ["#/search", "search", "Search", "Words & lessons"], ["#/bookmarks", "bookmark", "Bookmarks", "Saved words"]]) +
      group("Track", [["#/profile", "journal", "Profile", "Activity calendar"], ["#/progress", "chart", "Progress", "Levels & milestones"],
        ["#/stats", "chart", "Stats", "Minutes & mistakes"], ["#/journal", "journal", "Journal", "Writing & recordings"]]) +
      group("Plan & account", [["#/plan", "calendar", "Study plan", "Pace & target"], ["#/questions", "help", "Questions", "Ask about lessons"],
        ["#/help", "help", "How it works", "Routine & grading"], ["#/settings", "sliders", "Settings", "Account & backup"]]);
  }

  function viewHelp(el) {
    el.innerHTML = "<h1>How Deutsch Daily works</h1>" +
      '<div class="card"><h2>Your daily routine</h2><p>Open <b>Home</b> and tap today\'s lesson — that is the only decision you need to make. ' +
      "Each lesson is a guided flow: <b>Words → Grammar → Dialogue → Exercises → Listening → Speaking &amp; Writing → Finish</b>. " +
      "Use Back / Continue at the bottom, or tap a step at the top to jump. Your place is remembered if you leave.</p>" +
      '<a class="btn primary" href="#/lesson/' + nextLessonDay() + '">Start today\'s lesson</a></div>' +
      '<div class="card"><h2>The four blocks</h2><p>Your minutes per day split into four blocks: core lesson, flashcards, listening &amp; reading, speaking &amp; writing. ' +
      "Split them morning/evening if that suits your day. Tick blocks off on the Finish step; the timer on Home logs minutes for you.</p></div>" +
      '<div class="card"><h2>Flashcards &amp; grading</h2><p>Finishing a lesson adds its words to your deck. Review due cards daily and grade honestly:</p>' +
      "<ul><li><b>Again</b> — you forgot it; it comes back today.</li><li><b>Hard</b> — you remembered with effort; short interval.</li>" +
      "<li><b>Good</b> — normal recall; the interval grows.</li><li><b>Easy</b> — instant; longest interval.</li></ul>" +
      '<p class="muted">Each button shows when the card returns. Caps (15 new, 120 reviews/day) stop the queue flooding you.</p>' +
      '<a class="btn" href="#/flashcards">Open flashcards</a></div>' +
      '<div class="card"><h2>Notes, questions &amp; bookmarks</h2><p>Tap the note icon on any word to add a mnemonic — words with notes show a dot. ' +
      "Use <b>Ask about this</b> in a lesson to collect questions, then copy the list from More → Questions into chat for correction. " +
      "Save words and grammar with the star; find them under Bookmarks. Tap any German word in a dialogue for its dictionary entry.</p></div>" +
      '<div class="card"><h2>Audio</h2><p>Speaker buttons read German aloud. Choose voice, speed and pitch in Settings → Audio. If you hear nothing on iPhone: silent switch OFF + volume up (the silent switch mutes web speech). iPhone voice: Settings → Accessibility → Spoken Content → Voices → German (download a voice). Android: Settings → Accessibility → Text-to-speech output (install a German voice).</p>' +
      '<a class="btn" href="#/settings">Test audio in Settings</a></div>' +
      '<div class="card"><h2>Progress, backup &amp; sync</h2><p>Profile shows your activity calendar; Progress shows levels, streak and projected finish. ' +
      "Progress is saved on this device. Export a backup in Settings regularly, or add Firebase sign-in later for cloud sync — your data carries over.</p>" +
      '<div class="row"><a class="btn" href="#/profile">Profile</a><a class="btn" href="#/settings">Backup &amp; account</a></div></div>' +
      '<div class="card"><h2>Vocabulary</h2><p>Deutsch Daily and derwortschatz.com share one canonical word set — the same words and example sentences in lessons, flashcards, dictionary and the word bank. Vocabulary enriched from derwortschatz.com (owner\'s site). Export or import the set in Settings → Backup.</p>' +
      '<a class="btn" href="#/words">Open vocabulary</a></div>' +
      '<div class="card"><h2>Offline</h2><p>After the first load the app works offline (add it to your home screen). ' +
      "New lessons arrive with content updates when you are back online.</p></div>";
  }

  /* ---------- Lesson ---------- */
  function normAnswer(s) {
    return String(s || "").trim().toLowerCase().replace(/[.!?]+$/, "").replace(/\s+/g, " ");
  }
  function exerciseHtml(ex, idx, prefix) {
    var id = prefix + "-" + idx, h = '<div class="exercise" data-ex="' + idx + '"><p><b>' + (idx + 1) + ".</b> " + esc(ex.q) + "</p>";
    if (ex.type === "mcq") {
      h += '<div class="options">' + ex.options.map(function (o) {
        return '<button type="button" class="option" data-answer="' + esc(o) + '">' + esc(o) + "</button>";
      }).join("") + "</div>";
    } else if (ex.type === "order") {
      h += '<p class="muted small">Tap words in the right order:</p><div class="options" data-order-pool>' +
        ex.options.map(function (o) { return '<button type="button" class="option" data-word="' + esc(o) + '">' + esc(o) + "</button>"; }).join("") +
        '</div><p>Your sentence: <b data-order-built></b></p><div class="row"><button type="button" class="btn small" data-order-undo>Undo</button><button type="button" class="btn small primary" data-check>Check</button></div>';
    } else {
      if (ex.type === "dictation") h += '<button type="button" class="btn" data-speak="' + esc(ex.answer) + '">' + ICON.speaker + ' Listen</button>';
      h += '<label>Your answer<input type="text" id="' + id + '" autocomplete="off" autocapitalize="off" placeholder="Type in German…"></label>' +
        '<button type="button" class="btn small primary" data-check>Check</button>';
    }
    return h + '<p class="feedback" data-feedback aria-live="polite"></p></div>';
  }
  function bindExercises(root, exercises, ctx) {
    var score = { right: 0, done: 0 };
    $all(".exercise", root).forEach(function (box) {
      var ex = exercises[+box.dataset.ex], fb = $("[data-feedback]", box), answered = false;
      function judge(given) {
        var ok = normAnswer(given) === normAnswer(ex.answer);
        if (!answered) {
          answered = true; score.done++; if (ok) score.right++;
          logActivity("exercises", 1);
          if (ctx.day) {
            S.exerciseAttempts = S.exerciseAttempts || {};
            S.exerciseAttempts[ctx.day] = { done: score.done, right: score.right, total: exercises.length, updatedAt: STORE.nowIso() };
          }
          if (!ok && ctx.day) S.mistakes.push(STORE.stamp({ day: ctx.day, q: ex.q, given: given, correct: ex.answer, date: today() }));
          save();
        }
        fb.textContent = ok ? "✓ Richtig! " + (ex.explain || "") : "✗ Not quite — correct: " + ex.answer + (ex.explain ? " · " + ex.explain : "");
        fb.className = "feedback " + (ok ? "ok" : "bad");
        if (ctx.onScore) ctx.onScore(score);
        return ok;
      }
      $all(".option[data-answer]", box).forEach(function (b) {
        b.addEventListener("click", function () {
          var ok = judge(b.dataset.answer);
          b.classList.add(ok ? "correct" : "wrong");
          $all(".option[data-answer]", box).forEach(function (x) { if (normAnswer(x.dataset.answer) === normAnswer(ex.answer)) x.classList.add("correct"); });
        });
      });
      var built = [];
      $all("[data-word]", box).forEach(function (b) {
        b.addEventListener("click", function () {
          built.push(b.dataset.word); b.disabled = true;
          $("[data-order-built]", box).textContent = built.join(" ");
        });
      });
      var undo = $("[data-order-undo]", box);
      if (undo) undo.addEventListener("click", function () {
        var w = built.pop();
        $all("[data-word]", box).forEach(function (b) { if (b.dataset.word === w && b.disabled) b.disabled = false; });
        $("[data-order-built]", box).textContent = built.join(" ");
      });
      var check = $("[data-check]", box);
      if (check) check.addEventListener("click", function () {
        if (ex.type === "order") judge(built.join(" "));
        else judge($("input", box).value);
      });
    });
    return score;
  }


  /* Lesson presentation layer (learning-science anatomy, derived from
     existing lesson data — no schema change): intro can-do + warm-up,
     chunked words + pronunciation tips, grammar pattern/mistake callout,
     dialogue reveal/shadowing, one-at-a-time exercises + retry wrong,
     slow dictation replay, speaking/writing scaffolding. */
  function pronTip(de) {
    var w = de.toLowerCase();
    if (w.indexOf("sch") >= 0) return "sch = sh";
    if (w.indexOf("ch") >= 0) return "ch = soft hiss (ich) / throat sound (ach)";
    if (w.indexOf("ei") >= 0) return "ei sounds like eye";
    if (w.indexOf("ie") >= 0) return "ie = long ee";
    if (w.indexOf("äu") >= 0 || w.indexOf("eu") >= 0) return "eu/äu sounds like oy";
    if (w.indexOf("w") >= 0) return "w sounds like v";
    if (w.indexOf("z") >= 0) return "z sounds like ts";
    if (w.indexOf("v") >= 0) return "v often sounds like f";
    if (w.indexOf("ß") >= 0) return "ß = sharp ss";
    return "";
  }
  function enhanceLesson(el, lesson, day) {
    S.viewPrefs = S.viewPrefs || {};
    function pref(k, dflt) { return S.viewPrefs[k] || dflt; }
    function setPref(k, v) { S.viewPrefs[k] = v; save(); }
    function cardByTitle(t) {
      return Array.prototype.filter.call(el.querySelectorAll(":scope > .card"), function (c) {
        var h = c.querySelector("h2"); return h && h.textContent.indexOf(t) === 0;
      })[0];
    }
    /* 0 Intro */
    var prev = LESSONS[day - 1];
    var warm = prev ? prev.words.slice(0, 3) : lesson.words.slice(0, 3);
    var intro = document.createElement("div");
    intro.className = "card";
    intro.innerHTML = "<h2>Lesson intro</h2>" +
      "<p><b>After this lesson you can:</b> " + esc(lesson.title.toLowerCase()) +
      " — using " + esc(lesson.grammar.title.toLowerCase()) + " and " + lesson.words.length + " new words.</p>" +
      '<p class="muted small">About ' + S.plan.minutesPerDay + ' min in your plan · ' + lesson.exercises.length +
      " exercises · dialogue, dictation, speaking &amp; writing.</p>" +
      "<h3>Warm-up recall</h3><p class='small muted'>Say the German before revealing. Skippable.</p>" +
      warm.map(function (w) {
        return '<div class="row between"><span>' + esc(w.en) + '</span>' +
          '<button type="button" class="btn small" data-warm="' + esc((w.article ? w.article + " " : "") + w.de) + '">Reveal</button></div>';
      }).join("");
    var h1 = el.querySelector("h1");
    h1.parentNode.insertBefore(intro, h1.nextSibling);
    $all("[data-warm]", intro).forEach(function (b) {
      b.addEventListener("click", function () { b.outerHTML = "<b>" + esc(b.dataset.warm) + "</b>"; });
    });
    /* 1 Words: chunks of 5 + pronunciation tips */
    var wordsCard = cardByTitle("New words");
    if (wordsCard) {
      var wordEls = $all(".word", wordsCard);
      wordEls.forEach(function (we, i) {
        if (i % 5 === 0) {
          var h = document.createElement("h3");
          h.textContent = "Words " + (i + 1) + "–" + Math.min(i + 5, wordEls.length) +
            (i > 0 ? " · quick check: cover the English of the last 5 and recall" : "");
          we.parentNode.insertBefore(h, we);
        }
        var tip = pronTip(lesson.words[i] ? lesson.words[i].de : "");
        if (tip) {
          var p = document.createElement("p");
          p.className = "small muted"; p.textContent = "Pronunciation: " + tip;
          we.appendChild(p);
        }
      });
    }
    if (wordsCard) {
      var wMode = pref("words", "focus"), wIdx = 0;
      var wBar = document.createElement("div");
      wBar.className = "row between";
      wBar.innerHTML = '<span class="small muted" data-w-progress></span>' +
        '<button type="button" class="btn small" data-w-toggle></button>';
      var wh = wordsCard.querySelector("h2");
      wh.parentNode.insertBefore(wBar, wh.nextSibling);
      var wNav = document.createElement("div");
      wNav.className = "row";
      wNav.innerHTML = '<button type="button" class="btn small" data-w-prev>← Prev</button>' +
        '<button type="button" class="btn small" data-w-know>Know it</button>' +
        '<button type="button" class="btn small" data-w-learn>Still learning</button>' +
        '<button type="button" class="btn small primary" data-w-next>Next word</button>';
      wordsCard.appendChild(wNav);
      var chunkHeads = $all("h3", wordsCard);
      function drawWords() {
        var focus = wMode === "focus";
        wordEls.forEach(function (we, i) { we.hidden = focus && i !== wIdx; });
        chunkHeads.forEach(function (h) { h.hidden = focus; });
        wNav.hidden = !focus;
        wBar.querySelector("[data-w-toggle]").textContent = focus ? "List view" : "One by one";
        wBar.querySelector("[data-w-progress]").textContent = focus
          ? "Word " + (wIdx + 1) + " / " + wordEls.length : wordEls.length + " words";
      }
      wBar.querySelector("[data-w-toggle]").addEventListener("click", function () {
        wMode = wMode === "focus" ? "list" : "focus"; setPref("words", wMode); drawWords();
      });
      wNav.querySelector("[data-w-prev]").addEventListener("click", function () { wIdx = Math.max(0, wIdx - 1); drawWords(); });
      wNav.querySelector("[data-w-next]").addEventListener("click", function () { wIdx = Math.min(wordEls.length - 1, wIdx + 1); drawWords(); });
      wNav.querySelector("[data-w-know]").addEventListener("click", function () {
        wIdx = Math.min(wordEls.length - 1, wIdx + 1); drawWords();
      });
      wNav.querySelector("[data-w-learn]").addEventListener("click", function () {
        var w = lesson.words[wIdx];
        if (w) { addWordsToSrs([w]); save(); toast("Queued in flashcards: " + w.de); }
        wIdx = Math.min(wordEls.length - 1, wIdx + 1); drawWords();
      });
      drawWords();
    }
    /* 2 Grammar: pattern first + common mistake + quick check */
    var gCard = cardByTitle("Grammar");
    if (gCard && lesson.grammar.examples.length) {
      var pat = document.createElement("div");
      pat.className = "okbox card";
      pat.innerHTML = "<h3>Pattern</h3><p><b>" + esc(lesson.grammar.examples[0].de) + "</b><br>" +
        '<span class="muted">' + esc(lesson.grammar.examples[0].en) + "</span></p>" +
        '<p class="small"><b>Common mistake:</b> translating word-for-word from English. ' +
        "Say the pattern example out loud 3 times, then swap one word.</p>" +
        '<button type="button" class="btn small" id="grammar-quick">Quick check in exercises →</button>';
      var gh = gCard.querySelector("h2");
      gh.parentNode.insertBefore(pat, gh.nextSibling);
      pat.querySelector("#grammar-quick").addEventListener("click", function () {
        var chip = document.querySelector('[data-step-go="4"]'); if (chip) chip.click();
      });
    }
    /* 3 Dialogue: line-by-line reveal + shadowing */
    var dCard = cardByTitle("Dialogue");
    if (dCard) {
      var lines = $all(".dialogue-line", dCard), shown = 1;
      lines.forEach(function (l, i) { if (i >= shown) l.hidden = true; });
      var dBtn = document.createElement("button");
      dBtn.type = "button"; dBtn.className = "btn small";
      dBtn.textContent = "Reveal next line";
      var dNote = document.createElement("p");
      dNote.className = "small muted";
      dNote.textContent = "Shadowing: play a line, repeat it out loud at the same speed, then reveal the next. EN shows the translation.";
      dCard.appendChild(dNote); dCard.appendChild(dBtn);
      dBtn.addEventListener("click", function () {
        if (shown < lines.length) { lines[shown].hidden = false; shown++; }
        if (shown >= lines.length) dBtn.textContent = "All lines shown";
      });
      var dToggle = document.createElement("button");
      dToggle.type = "button"; dToggle.className = "btn small";
      function drawDialogue() {
        var full = pref("dialogue", "focus") === "list";
        lines.forEach(function (l, i) { l.hidden = !full && i >= shown; });
        dBtn.hidden = full;
        dToggle.textContent = full ? "Line by line" : "Full dialogue";
      }
      dToggle.addEventListener("click", function () {
        setPref("dialogue", pref("dialogue", "focus") === "list" ? "focus" : "list"); drawDialogue();
      });
      dCard.appendChild(dToggle); drawDialogue();
    }
    /* 4 Exercises: one at a time + retry wrong */
    var eCard = cardByTitle("Exercises");
    if (eCard) {
      var exs = $all(".exercise", eCard);
      S.exerciseIndex = S.exerciseIndex || {};
      var cur = Math.min(exs.length - 1, Math.max(0, S.exerciseIndex[day] || 0));
      exs.forEach(function (x, i) { x.hidden = i !== cur; });
      var nav = document.createElement("div");
      nav.className = "row";
      nav.innerHTML = '<button type="button" class="btn small primary" id="ex-next">Next exercise</button>' +
        '<button type="button" class="btn small" id="ex-all">Show all</button>' +
        '<button type="button" class="btn small" id="ex-retry">Retry wrong ones</button>';
      eCard.appendChild(nav);
      nav.querySelector("#ex-next").addEventListener("click", function () {
        if (cur < exs.length - 1) { exs[cur].hidden = true; cur++; exs[cur].hidden = false;
          S.exerciseIndex = S.exerciseIndex || {}; S.exerciseIndex[day] = cur; save(); }
        else toast("Last exercise — retry wrong ones or continue");
        drawExercises();
      });
      function drawExercises() {
        var overview = pref("exercises", "focus") === "list";
        exs.forEach(function (x, i) { x.hidden = !overview && i !== cur; });
        var answered = exs.filter(function (x) {
          var fb = x.querySelector("[data-feedback]"); return fb && fb.textContent;
        }).length;
        nav.querySelector("#ex-all").textContent = overview
          ? "One by one" : "Overview (" + answered + "/" + exs.length + " answered)";
        nav.querySelector("#ex-next").hidden = overview;
      }
      nav.querySelector("#ex-all").addEventListener("click", function () {
        setPref("exercises", pref("exercises", "focus") === "list" ? "focus" : "list"); drawExercises();
      });
      drawExercises();
      nav.querySelector("#ex-retry").addEventListener("click", function () {
        var wrong = exs.filter(function (x) {
          var fb = x.querySelector("[data-feedback]"); return fb && fb.classList.contains("bad");
        });
        if (!wrong.length) { toast("No wrong answers yet — nice"); return; }
        exs.forEach(function (x) { x.hidden = wrong.indexOf(x) < 0; });
        cur = exs.indexOf(wrong[0]);
        toast(wrong.length + " to retry — retrieval practice");
      });
    }
    /* 5 Listening: slow replay */
    $all("[data-dict]", el).forEach(function (box, i) {
      var slow = document.createElement("button");
      slow.type = "button"; slow.className = "btn small"; slow.textContent = "Slow replay";
      slow.addEventListener("click", function () {
        if (!S.settings.muted) AUD.speak(lesson.dictation[i].de, 0.55,
          { voiceURI: S.settings.voiceURI, voiceMode: S.settings.voiceMode, pitch: S.settings.voicePitch });
        else toast("Audio is muted — Settings → Audio");
      });
      box.insertBefore(slow, box.children[1] || null);
    });
    /* 6 Speaking & writing scaffolding + timers */
    var sCard = cardByTitle("Speaking");
    if (sCard) {
      var starter = lesson.speaking.model.split(/[.!?]/)[0];
      var sp = document.createElement("p");
      sp.className = "small muted";
      sp.innerHTML = "Sentence starter: <b>" + esc(starter) + "…</b> · Aim: speak 60 seconds without stopping.";
      sCard.insertBefore(sp, sCard.children[2] || null);
      var tBtn = document.createElement("button");
      tBtn.type = "button"; tBtn.className = "btn small"; tBtn.textContent = "60-second timer";
      tBtn.addEventListener("click", function () {
        var left = 60; tBtn.disabled = true;
        var iv = setInterval(function () {
          left--; tBtn.textContent = left + "s";
          if (left <= 0) { clearInterval(iv); tBtn.disabled = false; tBtn.textContent = "60-second timer"; toast("Time — how did it feel?"); }
        }, 1000);
      });
      sCard.appendChild(tBtn);
    }
    var wCard = cardByTitle("Writing");
    if (wCard) {
      var wp = document.createElement("p");
      wp.className = "small muted";
      wp.innerHTML = "Starters: <b>Sehr geehrte Damen und Herren, … / Liebe/r …, … / Zuerst …, dann …, deshalb …</b>" +
        " · Exam style: 4 content points, ~30 minutes. Use Check my text, then compare with the model.";
      var ta = wCard.querySelector("textarea");
      if (ta && ta.parentNode) ta.parentNode.parentNode.insertBefore(wp, ta.parentNode);
    }
  }

  function viewLesson(el, day) {
    var cd = curriculumDay(day), lesson = LESSONS[day];
    if (!cd) { el.innerHTML = "<h1>Lesson not found</h1><a class='btn' href='#/curriculum'>Back to curriculum</a>"; return; }
    if (!lesson) {
      var c = planCalc();
      el.innerHTML = "<h1>Day " + day + ": " + esc(cd.title) + "</h1><div class='card'><p>This lesson is in the next content batch.</p>" +
        "<p class='muted'>Phase " + esc(cd.phase) + " · grammar: " + esc(cd.grammar) + ". At your current pace you reach it around day " + day +
        " of " + c.totalLessons + " (projected finish " + fmtDate(c.projectedFinish) + "). New batches land weekly, always ahead of pace.</p>" +
        '<a class="btn primary" href="#/lesson/' + nextLessonDay() + '">Go to your current lesson (day ' + nextLessonDay() + ")</a></div>";
      return;
    }
    var blockMin = Math.max(5, Math.round(S.plan.minutesPerDay / 4));
    var blocks = [["core", "1 · Core lesson", blockMin], ["cards", "2 · Flashcards", blockMin], ["listen", "3 · Listening & reading", blockMin], ["speak", "4 · Speaking & writing", blockMin]];
    var done = S.completedDays.indexOf(day) >= 0;
    S.blocks[day] = S.blocks[day] || {};
    el.innerHTML =
      '<p class="muted"><a href="#/curriculum">← Curriculum</a> · ' + esc(cd.phase) + " · Week " + cd.week + "</p>" +
      "<h1>Day " + day + ": " + esc(lesson.title) + (done ? " ✓" : "") + "</h1>" +
      '<div class="card"><h2>Today\'s blocks (' + S.plan.minutesPerDay + ' min)</h2>' +
      blocks.map(function (b) {
        return '<label class="check"><input type="checkbox" data-block="' + b[0] + '"' + (S.blocks[day][b[0]] ? " checked" : "") + "><span><b>" + b[1] + "</b> · " + b[2] + " min</span></label>";
      }).join("") + '<a class="btn" href="#/flashcards">Open flashcards</a></div>' +
      '<div class="card"><h2>New words</h2><p class="small muted"><span class="art-der">der</span> masculine · <span class="art-die">die</span> feminine · <span class="art-das">das</span> neuter. Tap words in examples for the dictionary.</p>' +
      lesson.words.map(function (w, i) {
        return '<div class="word"><div class="row between"><b>' + articleHtml(w) + "</b><span>" + esc(w.en) + "</span></div>" +
          (w.plural ? '<span class="small muted">plural: ' + esc(w.plural) + "</span>" : "") +
          "<p>" + tappable(w.example) + '<br><span class="muted">' + esc(w.exampleEn || "") + "</span></p>" +
          '<div class="row"><button class="btn small" data-speak="' + esc(w.de) + '" aria-label="Listen to ' + esc(w.de) + '">' + ICON.speaker + ' Word</button>' +
          '<button class="btn small" data-speak="' + esc(w.example) + '" aria-label="Listen to example for ' + esc(w.de) + '">' + ICON.speaker + ' Example</button>' + starBtn("word:" + w.de, w.de) + wordNoteHtml(w) + "</div></div>";
      }).join("") + "</div>" +
      '<div class="card"><h2>Grammar: ' + esc(lesson.grammar.title) + "</h2><p>" + esc(lesson.grammar.explanation) + "</p>" +
      lesson.grammar.examples.map(function (e) { return "<p>" + tappable(e.de) + ' <button class="btn small" data-speak="' + esc(e.de) + '">' + ICON.speaker + '</button><br><span class="muted">' + esc(e.en) + "</span></p>"; }).join("") +
      '<div class="row">' + starBtn("grammar:" + lesson.grammar.title, lesson.grammar.title) + '<a class="btn small" href="#/grammar">All cheat sheets</a></div></div>' +
      '<div class="card"><h2>Dialogue</h2><p class="small muted">Tap a line for translation. Tap single words for the dictionary.</p>' +
      lesson.dialogue.map(function (l, i) {
        return '<div class="dialogue-line"><b>' + esc(l.speaker) + ":</b> " + tappable(l.de) +
          ' <button class="btn small" data-speak="' + esc(l.de) + '">' + ICON.speaker + '</button>' +
          '<button class="btn small" data-trans="' + i + '">EN</button><p class="muted" data-trans-text="' + i + '" hidden>' + esc(l.en) + "</p></div>";
      }).join("") + "</div>" +
      '<div class="card"><h2>Exercises</h2><p class="muted" id="ex-score">0 of ' + lesson.exercises.length + ' answered · score 0</p><div class="progress" role="progressbar" aria-label="Exercises answered" aria-valuemin="0" aria-valuemax="' + lesson.exercises.length + '" aria-valuenow="0" id="ex-progress"><i style="width:0%"></i></div>' +
      lesson.exercises.map(function (ex, i) { return exerciseHtml(ex, i, "ex"); }).join("") + "</div>" +
      '<div class="card"><h2>Listening dictation</h2>' +
      lesson.dictation.map(function (d, i) {
        return '<div class="exercise" data-dict="' + i + '"><button class="btn" data-speak="' + esc(d.de) + '">' + ICON.speaker + ' Sentence ' + (i + 1) + '</button>' +
          '<label>Type what you hear<input type="text" autocomplete="off" autocapitalize="off"></label>' +
          '<button class="btn small primary" data-dict-check>Check</button> <button class="btn small" data-dict-show>Show</button>' +
          '<p class="feedback" data-dict-fb></p></div>';
      }).join("") + "</div>" +
      '<div class="card"><h2>Speaking</h2><p>' + esc(lesson.speaking.prompt) + '</p>' +
      '<div class="row"><button class="btn primary" id="rec-start">Record</button><button class="btn" id="rec-stop" disabled>Stop</button></div>' +
      '<p id="rec-status" class="muted" aria-live="polite"></p><div id="rec-play"></div>' +
      '<button class="btn" id="speak-model-btn">Show model answer</button><div id="speak-model" hidden><p>' + tappable(lesson.speaking.model) +
      ' <button class="btn small" data-speak="' + esc(lesson.speaking.model) + '">' + ICON.speaker + '</button></p><p class="muted">' + esc(lesson.speaking.modelEn || "") + "</p></div></div>" +
      '<div class="card"><h2>Writing</h2><p>' + esc(lesson.writing.prompt) + '</p>' +
      '<label>Your text<textarea id="write-text" placeholder="Schreib hier…"></textarea></label>' +
      '<p class="small muted"><span id="write-count">0</span> words</p>' +
      '<div class="row"><button class="btn primary" id="write-save">Save to journal</button><button class="btn" id="write-check">Check my text</button><button class="btn" id="write-export">Copy for correction</button><button class="btn" id="write-model-btn">Show model</button></div>' +
      '<p class="feedback" id="write-feedback" aria-live="polite"></p>' +
      '<div id="write-model" hidden><p>' + tappable(lesson.writing.model) + "</p><h3>Checklist</h3><ul>" +
      lesson.writing.checklist.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div></div>" +
      '<div class="card"><h2>Notes &amp; questions</h2>' +
      '<label>Lesson note<textarea id="lesson-note" placeholder="What was hard? What clicked?">' + esc(S.notes["lesson:" + day] || "") + "</textarea></label>" +
      '<button class="btn" id="note-save">Save note</button>' +
      '<label>Ask about this lesson<textarea id="lesson-q" placeholder="e.g. Why is it den and not der here?"></textarea></label>' +
      '<button class="btn" id="q-save">Add to questions list</button></div>' +
      (done
        ? '<div class="card okbox"><p><b>Completed</b> — nice work. Redo resets completion and exercise attempts; your notes and bookmarks stay.</p>' +
          '<div class="row"><button class="btn" id="lesson-redo">Redo lesson</button>' +
          '<button class="btn" id="lesson-complete-again">Mark complete again</button></div></div>'
        : '<button class="btn primary block" id="lesson-complete">Mark day ' + day + ' complete</button>') +
      '<div class="row between">' + (day > 1 ? '<a class="btn" href="#/lesson/' + (day - 1) + '">← Day ' + (day - 1) + "</a>" : "<span></span>") +
      '<a class="btn" href="#/lesson/' + (day + 1) + '">Day ' + (day + 1) + " →</a></div>";

    enhanceLesson(el, lesson, day);
    /* Guided step flow: one step visible, remembered per lesson. */
    (function setupSteps() {
      var STEP_NAMES = ["Intro", "Words", "Grammar", "Dialogue", "Exercises", "Listening", "Speaking & Writing", "Finish"];
      S.lessonStep = S.lessonStep || {};
      S.lessonStepsDone = S.lessonStepsDone || {};
      var current = Math.min(7, Math.max(0, S.lessonStep[day] || 0));
      var doneSteps = S.lessonStepsDone[day] || [];
      var cards = Array.prototype.slice.call(el.querySelectorAll(":scope > .card"));
      function cardBy(title) {
        return cards.filter(function (c) { var h = c.querySelector("h2"); return h && h.textContent.indexOf(title) === 0; })[0];
      }
      var finishNodes = [cardBy("Today's blocks"), cardBy("Notes & questions")].filter(Boolean);
      var completeNode = $("#lesson-complete", el) || $("#lesson-complete-again", el);
      var okBox = el.querySelector(":scope > .card.okbox");
      if (okBox) finishNodes.push(okBox);
      if (completeNode && completeNode.parentNode === el) finishNodes.push(completeNode);
      var prevNext = el.lastElementChild;
      if (prevNext && prevNext.classList.contains("row")) finishNodes.push(prevNext);
      var stepNodes = [
        [cardBy("Lesson intro")], [cardBy("New words")], [cardBy("Grammar")], [cardBy("Dialogue")],
        [cardBy("Exercises")], [cardBy("Listening")],
        [cardBy("Speaking"), cardBy("Writing")], finishNodes
      ];
      var summary = document.createElement("div");
      summary.className = "card";
      var att = S.exerciseAttempts && S.exerciseAttempts[day];
      summary.innerHTML = "<h2>Lesson summary</h2><p>Day " + day + " · " + esc(lesson.title) + " · " + lesson.words.length + " new words" +
        (att ? " · exercises " + att.right + "/" + att.total : "") + ".</p>" +
        '<p class="muted">Tick today\'s blocks below, save a note or question, then mark the lesson complete. ' +
        'Words go into your flashcards automatically.</p>' +
        "<p class='small'>Grammar: <b>" + esc(lesson.grammar.title) + "</b> · Words: " +
        lesson.words.slice(0, 6).map(function (w) { return esc(w.de); }).join(", ") + "…</p>" +
        "<p><b>Can-do check:</b> " + esc(lesson.title) + "</p>" +
        '<div class="row">' + ["Confident", "Okay", "Need review"].map(function (r) {
          return '<button type="button" class="btn small" data-rating="' + r + '">' + r + "</button>";
        }).join("") + "</div>" +
        '<p class="small muted" data-rating-note>' + (S.selfRating && S.selfRating[day] ? "Rated: " + esc(S.selfRating[day]) : "") + "</p>" +
        '<div class="row"><a class="btn" href="#/flashcards">Review flashcards</a>' +
        (day < DATA.curriculum.length ? '<a class="btn primary" href="#/lesson/' + (day + 1) + '">Next lesson · Day ' + (day + 1) + "</a>" : "") + "</div>";
      stepNodes[7].unshift(summary);
      $all("[data-rating]", summary).forEach(function (b) {
        b.addEventListener("click", function () {
          S.selfRating = S.selfRating || {}; S.selfRating[day] = b.dataset.rating;
          if (b.dataset.rating === "Need review") addWordsToSrs(lesson.words);
          save(); summary.querySelector("[data-rating-note]").textContent = "Rated: " + b.dataset.rating +
            (b.dataset.rating === "Need review" ? " — words queued in flashcards" : "");
        });
      });
      var bar = document.createElement("div");
      bar.className = "lesson-steps";
      bar.innerHTML = '<div class="progress" role="progressbar" aria-label="Lesson progress" aria-valuemin="1" aria-valuemax="8" aria-valuenow="' + (current + 1) + '"><i></i></div>' +
        '<div class="step-chips" role="group" aria-label="Lesson steps">' + STEP_NAMES.map(function (n, i) {
          return '<button type="button" class="step-chip" data-step-go="' + i + '">' + (i + 1) + ". " + n + "</button>";
        }).join("") + "</div>" +
        '<p class="small muted" data-step-label></p>';
      var h1 = el.querySelector("h1");
      h1.parentNode.insertBefore(bar, h1.nextSibling);
      var sections = STEP_NAMES.map(function (n, i) {
        var sec = document.createElement("section");
        sec.className = "lesson-step";
        sec.dataset.step = i;
        sec.setAttribute("aria-label", "Step " + (i + 1) + " of 8: " + n);
        stepNodes[i].filter(Boolean).forEach(function (node) { sec.appendChild(node); });
        var actions = document.createElement("div");
        actions.className = "row step-actions";
        actions.innerHTML = '<button type="button" class="btn small" data-step-note>' + ICON.note + ' Lesson note</button>' +
          '<button type="button" class="btn small" data-step-question>' + ICON.help + " Ask about this</button>";
        sec.appendChild(actions);
        bar.parentNode.insertBefore(sec, bar.nextSibling);
        return sec;
      });
      /* move sections after bar in order */
      sections.forEach(function (sec) { bar.parentNode.appendChild(sec); });
      var nav = document.createElement("div");
      nav.className = "lesson-nav";
      nav.innerHTML = '<button type="button" class="btn" id="step-back">Back</button>' +
        '<span class="small muted" data-step-count></span>' +
        '<button type="button" class="btn primary" id="step-next">Continue</button>';
      el.appendChild(nav);
      function show(i, focus) {
        current = Math.min(7, Math.max(0, i));
        S.lessonStep[day] = current; save();
        sections.forEach(function (sec, j) { sec.hidden = j !== current; });
        $all("[data-step-go]", bar).forEach(function (b, j) {
          b.classList.toggle("active", j === current);
          b.classList.toggle("done", doneSteps.indexOf(j) >= 0);
          if (j === current) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
          b.innerHTML = (doneSteps.indexOf(j) >= 0 && j !== current ? "✓ " : (j + 1) + ". ") + STEP_NAMES[j];
        });
        bar.querySelector(".progress").setAttribute("aria-valuenow", current + 1);
        bar.querySelector(".progress i").style.width = Math.round((current + 1) / 8 * 100) + "%";
        bar.querySelector("[data-step-label]").textContent = "Day " + day + " · Step " + (current + 1) + "/8 · " + STEP_NAMES[current] +
          " · ~" + Math.max(2, Math.round(S.plan.minutesPerDay * (8 - current) / 8)) + " min left" +
          (current === 0 ? " · can-do + warm-up" : current === 4 ? " · one at a time, feedback explains why" : current === 7 ? " · summary and complete" : "");
        nav.querySelector("[data-step-count]").textContent = (current + 1) + " / 8";
        $("#step-back", nav).disabled = current === 0;
        $("#step-next", nav).textContent = ["Learn " + lesson.words.length + " words", "Learn grammar", "Read dialogue", "Start exercises", "Listen & write", "Speak & write", "Finish lesson", "Done"][current];
        if (focus) { window.scrollTo(0, 0); }
      }
      $all("[data-step-go]", bar).forEach(function (b) {
        b.addEventListener("click", function () { show(+b.dataset.stepGo, true); });
      });
      $("#step-back", nav).addEventListener("click", function () { show(current - 1, true); });
      $("#step-next", nav).addEventListener("click", function () {
        if (doneSteps.indexOf(current) < 0) doneSteps.push(current);
        S.lessonStepsDone[day] = doneSteps;
        if (current === 7) { save(); location.hash = "#/curriculum"; return; }
        show(current + 1, true);
      });
      function noteModal(kind) {
        var isNote = kind === "note";
        modal("<h2>" + (isNote ? "Lesson note" : "Ask about this lesson") + "</h2>" +
          '<p class="muted small">Day ' + day + " · " + esc(lesson.title) + " · Step " + (current + 1) + " " + STEP_NAMES[current] + "</p>" +
          "<label>" + (isNote ? "Your note" : "Your question") + '<textarea id="step-modal-text" placeholder="' +
          (isNote ? "What was hard? What clicked?" : "e.g. Why is it den and not der here?") + '">' +
          (isNote ? esc(S.notes["lesson:" + day] || "") : "") + "</textarea></label>" +
          '<button class="btn primary block" id="step-modal-save">' + (isNote ? "Save note" : "Add to questions") + "</button>");
        $("#step-modal-save").addEventListener("click", function () {
          var v = $("#step-modal-text").value.trim();
          if (!v) { toast(isNote ? "Write a note first" : "Type your question first"); return; }
          if (isNote) { setNote("lesson:" + day, v); var ln = $("#lesson-note", el); if (ln) ln.value = v; }
          else S.questions.push(STORE.stamp({ day: day, context: "Day " + day + " · " + STEP_NAMES[current] + ": " + lesson.title, text: v, askedAt: today(), answered: false }));
          save(); closeModal(); toast(isNote ? "Note saved" : "Question added — see More → Questions");
        });
      }
      $all("[data-step-note]", el).forEach(function (b) { b.addEventListener("click", function () { noteModal("note"); }); });
      $all("[data-step-question]", el).forEach(function (b) { b.addEventListener("click", function () { noteModal("question"); }); });
      show(current, false);
    })();
    bindCommon(el);
    $all("[data-block]", el).forEach(function (cb) { cb.addEventListener("change", function () { S.blocks[day][cb.dataset.block] = cb.checked; save(); }); });
    $all("[data-trans]", el).forEach(function (b) {
      b.addEventListener("click", function () { var t = $('[data-trans-text="' + b.dataset.trans + '"]', el); t.hidden = !t.hidden; });
    });
    bindExercises(el, lesson.exercises, { day: day, onScore: function (s) {
      $("#ex-score", el).textContent = s.done + " of " + lesson.exercises.length + " answered · score " + s.right + (s.done === lesson.exercises.length ? " — all done, continue below" : "");
      var bar = $("#ex-progress", el);
      if (bar) { bar.setAttribute("aria-valuenow", s.done); bar.firstChild.style.width = Math.round(s.done / lesson.exercises.length * 100) + "%"; }
    } });
    $all("[data-dict]", el).forEach(function (box) {
      var d = lesson.dictation[+box.dataset.dict], fb = $("[data-dict-fb]", box);
      $("[data-dict-check]", box).addEventListener("click", function () {
        var ok = normAnswer($("input", box).value) === normAnswer(d.de);
        if (!box.dataset.counted) { box.dataset.counted = "1"; logActivity("exercises", 1); save(); }
        if (ok) fb.textContent = "✓ Genau richtig!";
        else {
          var want = d.de.replace(/[.!?,]/g, "").split(/\s+/), got = $("input", box).value.replace(/[.!?,]/g, "").split(/\s+/);
          fb.innerHTML = "✗ Word check: " + want.map(function (w, wi) {
            return normAnswer(got[wi] || "") === normAnswer(w) ? esc(w) : "<b>" + esc(w) + "</b>";
          }).join(" ") + " <span class=\"muted\">(bold = missed/different)</span>";
        }
        fb.className = "feedback " + (ok ? "ok" : "bad");
        if (!ok) { S.mistakes.push(STORE.stamp({ day: day, q: "Dictation", given: $("input", box).value, correct: d.de, date: today() })); save(); }
      });
      $("[data-dict-show]", box).addEventListener("click", function () { fb.textContent = d.de + " — " + d.en; fb.className = "feedback"; });
    });
    var recorder = null;
    $("#rec-start", el).addEventListener("click", function () {
      $("#rec-status", el).textContent = "Starting microphone…";
      AUD.startRecorder().then(function (r) {
        recorder = r; $("#rec-start", el).disabled = true; $("#rec-stop", el).disabled = false;
        $("#rec-status", el).textContent = "Recording — speak now.";
      }).catch(function (e) { $("#rec-status", el).textContent = e.message; });
    });
    $("#rec-stop", el).addEventListener("click", function () {
      if (!recorder) return;
      recorder.stop().then(function (blob) {
        recorder = null; $("#rec-start", el).disabled = false; $("#rec-stop", el).disabled = true;
        var url = URL.createObjectURL(blob);
        $("#rec-play", el).innerHTML = '<audio controls src="' + url + '" style="width:100%"></audio>';
        $("#rec-status", el).textContent = "Saved to your speaking log ✓";
        AUD.saveRecording(blob, { day: day, prompt: lesson.speaking.prompt }).catch(function () {
          $("#rec-status", el).textContent = "Playback ready (storage unavailable in this browser).";
        });
      });
    });
    $("#speak-model-btn", el).addEventListener("click", function () { var m = $("#speak-model", el); m.hidden = !m.hidden; });
    $("#write-text", el).addEventListener("input", function () {
      $("#write-count", el).textContent = this.value.trim() ? this.value.trim().split(/\s+/).length : 0;
    });
    $("#write-model-btn", el).addEventListener("click", function () { var m = $("#write-model", el); m.hidden = !m.hidden; });
    $("#write-check", el).addEventListener("click", function () {
      var text = $("#write-text", el).value.trim(), fb = $("#write-feedback", el);
      if (!text) { fb.textContent = "Write something first."; return; }
      var words = text.split(/\s+/), lower = " " + text.toLowerCase() + " ";
      var connectors = ["weil", "dass", "aber", "und", "denn", "deshalb", "trotzdem", "außerdem", "zuerst", "dann", "danach", "zum beispiel", "wenn", "obwohl"]
        .filter(function (c) { return lower.indexOf(" " + c + " ") >= 0 || lower.indexOf(" " + c + ",") >= 0; });
      var checks = [
        [words.length >= 40, words.length + " words (aim 40+)"],
        [/^(sehr geehrte|liebe|lieber|hallo|guten tag)/i.test(text), "greeting"],
        [/(mit freundlichen grüßen|viele grüße|liebe grüße|bis bald|ihr|dein)/i.test(text), "sign-off"],
        [connectors.length >= 2, connectors.length + " connectors (" + (connectors.join(", ") || "none") + ")"],
        [/[.!?]$/.test(text), "ends with punctuation"]
      ];
      fb.innerHTML = checks.map(function (c) { return (c[0] ? "✓ " : "✗ ") + esc(c[1]); }).join(" · ") +
        ". Tick the 4 content points in the model checklist yourself.";
      fb.className = "feedback";
    });
    $("#write-export", el).addEventListener("click", function () {
      var text = $("#write-text", el).value.trim();
      if (!text) { toast("Write something first"); return; }
      var payload = "Please correct my German (B1 exam style, explain the 3 most important fixes):\nTask: " +
        lesson.writing.prompt + "\n\n" + text;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(payload).then(function () { toast("Copied — paste it to Muse for correction"); },
          function () { toast("Copy failed — select the text manually"); });
      } else toast("Clipboard unavailable in this browser");
    });
    $("#write-save", el).addEventListener("click", function () {
      var text = $("#write-text", el).value.trim();
      if (!text) { toast("Write something first"); return; }
      S.journal.push(STORE.stamp({ day: day, prompt: lesson.writing.prompt, text: text, words: text.split(/\s+/).length, date: today() }));
      save(); toast("Saved to journal");
    });
    $("#note-save", el).addEventListener("click", function () {
      var v = $("#lesson-note", el).value.trim();
      setNote("lesson:" + day, v);
      save(); toast("Note saved");
    });
    $("#q-save", el).addEventListener("click", function () {
      var v = $("#lesson-q", el).value.trim();
      if (!v) { toast("Type your question first"); return; }
      S.questions.push(STORE.stamp({ day: day, context: "Day " + day + ": " + lesson.title, text: v, askedAt: today(), answered: false }));
      $("#lesson-q", el).value = ""; save(); toast("Question added See More → Questions");
    });
    var completeBtn = $("#lesson-complete", el) || $("#lesson-complete-again", el);
    if (completeBtn) completeBtn.addEventListener("click", function () { completeLesson(day); render(); });
    var redoBtn = $("#lesson-redo", el);
    if (redoBtn) redoBtn.addEventListener("click", function () { redoLesson(day); render(); });
  }

  /* ---------- Flashcards ---------- */
  function viewFlashcards(el) {
    var due = SRS.dueCards(S.cards, today()), queue = due.queue.slice(), words = allWords(), idx = 0, flipped = false;
    el.innerHTML = "<h1>Flashcards</h1><p class='muted'>" + due.reviewCount + " reviews + " + due.newCount + " new today (caps: 120 reviews, 15 new). Deck: " + Object.keys(S.cards).length + " cards.</p>" +
      '<div id="card-area"></div>' +
      '<div class="card"><h2>Add your own word</h2>' +
      '<label>German (with article if noun)<input type="text" id="custom-de" placeholder="der Bahnhof"></label>' +
      '<label>Plural (optional)<input type="text" id="custom-plural" placeholder="die Bahnhöfe"></label>' +
      '<label>English<input type="text" id="custom-en" placeholder="train station"></label>' +
      '<label>Example sentence<input type="text" id="custom-example" placeholder="Der Bahnhof ist groß."></label>' +
      '<label>Emoji (optional, memory aid)<input type="text" id="custom-emoji" placeholder="🚉" maxlength="8"></label>' +
      '<button class="btn primary block" id="custom-add">Add flashcard</button></div>';
    function draw() {
      var area = $("#card-area", el);
      if (idx >= queue.length) {
        area.innerHTML = '<div class="card flashcard"><div class="front">Session complete</div><p class="muted">' +
          (queue.length ? "All due cards reviewed. Come back tomorrow — new cards unlock as you finish lessons." : "No cards due yet. Finish a lesson and its words land here automatically, or add your own word below.") +
          '</p><a class="btn primary" href="#/lesson/' + nextLessonDay() + '">Go to today\'s lesson</a></div>';
        return;
      }
      var key = queue[idx], w = words[key.toLowerCase()] || { de: key, en: "(custom)" };
      var note = S.notes["word:" + key];
      area.innerHTML = '<p class="muted small">Card ' + (idx + 1) + " / " + queue.length + (S.cards[key].isNew ? " · new" : " · review") + "</p>" +
        '<div class="card flashcard" id="fc" role="button" tabindex="0" aria-label="Flashcard, tap to flip">' +
        (w.emoji ? '<div class="fc-emoji" aria-hidden="true">' + esc(w.emoji) + "</div>" : "") +
        '<div class="front">' + articleHtml(w) + "</div>" +
        (flipped
          ? "<p><b>" + esc(w.en) + "</b>" + (w.plural ? " · plural " + esc(w.plural) : "") + "</p>" +
            (w.example ? "<p>" + esc(w.example) + '<br><span class="muted">' + esc(w.exampleEn || "") + "</span></p>" : "") +
      (w.verbForms ? '<p class="small">' + ["ich", "du", "er", "wir", "ihr", "sie"].filter(function (k) { return w.verbForms[k]; }).map(function (k) { return k + " <b>" + esc(w.verbForms[k]) + "</b>"; }).join(" · ") + "</p>" : "") +
      (w.note ? '<p class="small muted">' + esc(w.note) + "</p>" : "") +
            (note ? '<p class="note-line">' + esc(note) + "</p>" : "")
          : '<p class="muted">Tap to reveal</p>') +
        '<button class="btn" data-speak="' + esc(S.settings.flashcardAudio === "word-example" && w.example ? w.de + ". " + w.example : w.de) + '">' + ICON.speaker + ' Listen</button></div>' +
        (flipped ? '<div class="grade-grid">' +
          [["0", "Again"], ["1", "Hard"], ["2", "Good"], ["3", "Easy"]].map(function (g) {
            var iv = SRS.grade(S.cards[key], +g[0], today()).interval;
            var when = iv === 0 ? "today" : iv === 1 ? "tomorrow" : "in " + iv + " days";
            return '<button class="btn grade-btn" data-grade="' + g[0] + '" aria-label="Grade ' + g[1] + ", returns " + when + '">' + g[1] + '<span class="grade-when">' + when + "</span></button>";
          }).join("") + '</div><p class="small muted" style="text-align:center">Grade honestly — the date under each button is when the card returns.</p>' : "");
      bindCommon(area);
      var fc = $("#fc", area);
      function flip() { if (!flipped) { flipped = true; draw(); } }
      fc.addEventListener("click", function (e) { if (!e.target.closest("button[data-speak]")) flip(); });
      fc.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
      $all("[data-grade]", area).forEach(function (b) {
        b.addEventListener("click", function () {
          var g = +b.dataset.grade;
          S.cards[key] = SRS.grade(S.cards[key], g, today());
          S.reviews.total++; if (g > 0) S.reviews.correct++;
          logActivity("cards", 1);
          if (g === 0) queue.push(key); // relearn at end of session
          touchStreak(); save(); idx++; flipped = false; draw();
        });
      });
    }
    draw();
    $("#custom-add", el).addEventListener("click", function () {
      var de = $("#custom-de", el).value.trim(), en = $("#custom-en", el).value.trim();
      if (!de || !en) { toast("German + English needed"); return; }
      var m = de.match(/^(der|die|das)\s+/i);
      var w = { de: de, article: m ? m[1].toLowerCase() : null, plural: $("#custom-plural", el).value.trim() || null, en: en, emoji: $("#custom-emoji", el).value.trim(), example: $("#custom-example", el).value.trim(), exampleEn: "" };
      S.customCards.push(STORE.stamp(w)); addWordsToSrs([w]); save(); toast("Card added"); render();
    });
  }

  /* ---------- Notes / Questions / Bookmarks ---------- */
  function viewNotes(el) {
    var keys = Object.keys(S.notes);
    el.innerHTML = "<h1>Notes</h1>" +
      '<label>Search notes<input type="search" id="note-search" placeholder="Search…"></label><div id="note-list"></div>' +
      '<button class="btn" id="note-export">Export notes (.md)</button>';
    function draw(q) {
      var list = keys.filter(function (k) { return !q || (k + " " + S.notes[k]).toLowerCase().indexOf(q.toLowerCase()) >= 0; });
      $("#note-list", el).innerHTML = list.length ? list.map(function (k) {
        return '<div class="card"><b>' + esc(k.replace("lesson:", "Day ").replace("word:", "")) + '</b>' +
          '<textarea data-note="' + esc(k) + '">' + esc(S.notes[k]) + '</textarea>' +
          '<div class="row"><button class="btn small" data-note-save="' + esc(k) + '">Save</button>' +
          '<button class="btn small danger" data-note-del="' + esc(k) + '">Delete</button></div></div>';
      }).join("") : emptyState("No notes yet", "Tap the note icon on any word in a lesson to save a mnemonic. Notes with a dot are easy to find again.", "#/lesson/" + nextLessonDay(), "Open today's lesson");
      $all("[data-note-save]", el).forEach(function (b) { b.addEventListener("click", function () {
        var ta = $('textarea[data-note="' + CSS.escape(b.dataset.noteSave) + '"]', el);
        setNote(b.dataset.noteSave, ta.value.trim());
        save(); toast("Saved"); render();
      }); });
      $all("[data-note-del]", el).forEach(function (b) { b.addEventListener("click", function () {
        setNote(b.dataset.noteDel, ""); save(); render();
      }); });
    }
    draw("");
    $("#note-search", el).addEventListener("input", function () { draw(this.value); });
    $("#note-export", el).addEventListener("click", function () {
      download("deutsch-daily-notes.md", "# Deutsch Daily notes\n\n" + keys.map(function (k) { return "## " + k + "\n" + S.notes[k] + "\n"; }).join("\n"), "text/markdown");
    });
  }
  function viewQuestions(el) {
    el.innerHTML = "<h1>Questions</h1><p class='muted'>Your “Ask about this” list — copy it into chat for the Sunday correction session.</p>" +
      (S.questions.length ? S.questions.map(function (q, i) {
        return '<div class="card"><p><b>' + esc(q.context) + '</b> <span class="muted small">' + fmtDate(q.askedAt) + "</span></p><p>" + esc(q.text) + "</p>" +
          '<label class="check"><input type="checkbox" data-q-done="' + i + '"' + (q.answered ? " checked" : "") + "><span>Answered</span></label>" +
          '<button class="btn small danger" data-q-del="' + i + '">Delete</button></div>';
      }).join("") : emptyState("No questions yet", "Stuck on a word or a grammar point? Use Ask about this inside any lesson and collect questions here.", "#/lesson/" + nextLessonDay(), "Open today's lesson")) +
      '<div class="row"><button class="btn primary" id="q-copy">Copy all for chat</button><button class="btn" id="q-export">Export (.md)</button></div>';
    $all("[data-q-done]", el).forEach(function (cb) { cb.addEventListener("change", function () { var q = S.questions[+cb.dataset.qDone]; q.answered = cb.checked; q.updatedAt = STORE.nowIso(); save(); }); });
    $all("[data-q-del]", el).forEach(function (b) { b.addEventListener("click", function () { S.questions.splice(+b.dataset.qDel, 1); save(); render(); }); });
    function qText() { return S.questions.filter(function (q) { return !q.answered; }).map(function (q) { return "- [" + q.context + "] " + q.text; }).join("\n") || "No open questions."; }
    $("#q-copy", el).addEventListener("click", function () {
      var t = "My German questions:\n" + qText();
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast("Copied Paste into chat"); });
      else modal("<h2>Copy this</h2><textarea readonly>" + esc(t) + "</textarea>");
    });
    $("#q-export", el).addEventListener("click", function () { download("deutsch-daily-questions.md", "# Questions\n" + qText(), "text/markdown"); });
  }
  function viewBookmarks(el) {
    var words = allWords();
    el.innerHTML = "<h1>Bookmarks</h1>" + (S.bookmarks.length ? S.bookmarks.map(function (k) {
      var label = k.replace(/^(word|grammar|lesson):/, "");
      var w = k.indexOf("word:") === 0 ? words[label.toLowerCase()] : null;
      return '<div class="card"><div class="row between"><b>' + (w ? articleHtml(w) : esc(label)) + "</b>" + starBtn(k, label) + "</div>" +
        (w ? "<p>" + esc(w.en) + (w.example ? "<br>" + esc(w.example) : "") + '</p><div class="row"><button class="btn small" data-speak="' + esc(w.de) + '">' + ICON.speaker + ' Listen</button>' + wordNoteHtml(w) + "</div>" : "") + "</div>";
    }).join("") : emptyState("Nothing saved yet", "Tap Save on words and grammar cards to build your own review list.", "#/curriculum", "Browse lessons"));
    bindCommon(el);
  }

  /* ---------- Search / Grammar / Verbs ---------- */

  /* ---------- Vocabulary (canonical word bank) ---------- */
  function viewWords(el) {
    el.innerHTML = "<h1>Vocabulary</h1><p class='muted'>Loading the canonical word bank…</p>";
    loadWordbank().then(function (wb) {
      var groups = wb.groups || [];
      el.innerHTML = "<h1>Vocabulary</h1><p class='muted'>" + wb.words.length +
        " words — one canonical set shared with derwortschatz.com. Search, save, or add words to flashcards.</p>" +
        "<label>Search<input type='search' id='words-q' enterkeyhint='search' placeholder='Hund, dog, Bahnhof…'></label>" +
        '<div class="row"><label>Group<select id="words-group"><option value="">All groups</option>' +
        groups.map(function (g) { return '<option value="' + esc(g) + '">' + esc(g) + "</option>"; }).join("") + "</select></label>" +
        '<label>Level<select id="words-level"><option value="">All levels</option><option>A1</option><option>A2</option><option>B1</option></select></label></div>' +
        "<div id='words-results'></div>";
      function draw() {
        var q = $("#words-q", el).value.trim().toLowerCase();
        var g = $("#words-group", el).value, lv = $("#words-level", el).value;
        var hits = wb.words.filter(function (w) {
          return (!g || (w.tags || []).indexOf(g) >= 0) && (!lv || w.level === lv) &&
            (!q || (w.d + " " + w.e).toLowerCase().indexOf(q) >= 0);
        });
        $("#words-results", el).innerHTML = "<p class='muted small'>" + hits.length + " words" + (hits.length > 100 ? " (showing first 100)" : "") + "</p>" +
          hits.slice(0, 100).map(function (raw) {
            var w = canonicalWord(raw);
            return '<div class="card"><div class="row between"><b>' + articleHtml(w) + "</b>" +
              '<span class="chip">' + esc(w.level || "") + "</span></div>" +
              "<p>" + esc(w.en) + (w.plural ? " · plural " + esc(w.plural) : "") + (w.group ? ' · <span class="muted">' + esc(w.group) + "</span>" : "") + "</p>" +
              (w.example ? "<p>" + esc(w.example) + '<br><span class="muted">' + esc(w.exampleEn) + "</span></p>" : "") +
              (w.verbForms ? '<p class="small">' + ["ich", "du", "er", "wir", "ihr", "sie"].filter(function (k) { return w.verbForms[k]; }).map(function (k) { return k + " <b>" + esc(w.verbForms[k]) + "</b>"; }).join(" · ") + "</p>" : "") +
              (w.note ? '<p class="small muted">' + esc(w.note) + "</p>" : "") +
              '<div class="row"><button class="btn small" data-speak="' + esc(w.de) + '">' + ICON.speaker + ' Listen</button>' +
              '<button class="btn small" data-add-word="' + esc(w.de) + '">Add to flashcards</button>' + starBtn("word:" + w.de, w.de) + "</div></div>";
          }).join("");
        bindCommon($("#words-results", el));
      }
      ["#words-q", "#words-group", "#words-level"].forEach(function (sel) {
        $(sel, el).addEventListener("input", draw); $(sel, el).addEventListener("change", draw);
      });
      draw();
    });
  }
  function viewSearch(el) {
    el.innerHTML = "<h1>Search</h1><label>Word, lesson or grammar (German or English)<input type='search' id='search-q' enterkeyhint='search' placeholder='Bahnhof, station, Perfekt…'></label><div id='search-results'><p class='muted'>Try: Bahnhof · station · Perfekt · weil · doctor</p></div>";
    var words = allWords();
    loadWordbank().then(function () { words = allWords(); var i = $("#search-q", el); if (i && i.value.trim().length >= 2) i.dispatchEvent(new Event("input")); });
    $("#search-q", el).addEventListener("input", function () {
      var q = this.value.trim().toLowerCase(), out = $("#search-results", el);
      if (q.length < 2) { out.innerHTML = "<p class='muted'>Start typing…</p>"; return; }
      var wh = Object.keys(words).filter(function (k) { var w = words[k]; return (w.de + " " + w.en).toLowerCase().indexOf(q) >= 0; }).slice(0, 30)
        .map(function (k) { var w = words[k]; return '<div class="card"><b>' + articleHtml(w) + "</b> — " + esc(w.en) + (w.day ? ' <a href="#/lesson/' + w.day + '">Day ' + w.day + "</a>" : " (custom)") +
          (w.group ? ' <span class="chip">' + esc(w.group) + "</span>" : "") +
          '<div class="row"><button class="btn small" data-speak="' + esc(w.de) + '">' + ICON.speaker + ' Listen</button>' +
          '<button class="btn small" data-add-word="' + esc(w.de) + '">Add to flashcards</button>' + starBtn("word:" + w.de, w.de) + wordNoteHtml(w) + "</div></div>"; }).join("");
      var lh = DATA.curriculum.filter(function (d) { return (d.title + " " + d.grammar).toLowerCase().indexOf(q) >= 0; }).slice(0, 20)
        .map(function (d) { return '<a class="lesson-row" href="#/lesson/' + d.day + '"><span><b>Day ' + d.day + "</b> " + esc(d.title) + '<br><span class="small muted">' + esc(d.grammar) + "</span></span><span>' + ICON.chevron + '</span></a>"; }).join("");
      var gh = DATA.grammarSheets.filter(function (g) { return g.title.toLowerCase().indexOf(q) >= 0; })
        .map(function (g) { return '<div class="card"><a href="#/grammar">' + esc(g.title) + "</a> <span class='chip'>" + g.level + "</span></div>"; }).join("");
      out.innerHTML = (wh + lh + gh) || emptyState("No matches for \u201c" + q + "\u201d", "Try the German or English word, or add it as your own flashcard.", "#/flashcards", "Add a custom card");
      bindCommon(out);
    });
  }
  function viewGrammar(el) {
    el.innerHTML = "<h1>Grammar cheat sheets</h1>" + DATA.grammarSheets.map(function (g) {
      return '<div class="card"><div class="row between"><h2 style="margin:0">' + esc(g.title) + '</h2><span class="chip">' + g.level + "</span></div><p>" + esc(g.intro) + "</p>" +
        "<table><thead><tr>" + g.table.head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        g.table.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") +
        "</tbody></table><ul>" + g.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" +
        starBtn("grammar:" + g.title, g.title) + "</div>";
    }).join("");
    bindCommon(el);
  }
  function viewVerbs(el) {
    var verbs = DATA.verbs, drill = null;
    el.innerHTML = "<h1>Verb trainer</h1><p class='muted'>" + verbs.length + " core verbs. Drill, then check the table.</p>" +
      '<div class="card"><h2>Drill</h2><p id="verb-prompt"></p>' +
      '<label>Your form<input type="text" id="verb-input" autocomplete="off" autocapitalize="off"></label>' +
      '<div class="row"><button class="btn primary" id="verb-check">Check</button><button class="btn" id="verb-next">Next verb</button></div>' +
      '<p class="feedback" id="verb-fb"></p><p class="muted" id="verb-score"></p></div>' +
      '<label>Search verbs<input type="search" id="verb-search" placeholder="machen, go…"></label><div id="verb-table"></div>';
    var score = { right: 0, total: 0 }, pronouns = ["ich", "du", "er", "wir", "ihr", "sie"];
    function newDrill() {
      var v = verbs[Math.floor(Math.random() * verbs.length)], pr = pronouns[Math.floor(Math.random() * pronouns.length)];
      drill = { v: v, pr: pr };
      $("#verb-prompt", el).innerHTML = "<b>" + pr + " ___</b> · " + esc(v.inf) + " (" + esc(v.en) + ") · Perfekt: " + esc(v.perfekt);
      $("#verb-input", el).value = ""; $("#verb-fb", el).textContent = "";
    }
    function drawTable(q) {
      var list = verbs.filter(function (v) { return !q || (v.inf + " " + v.en).toLowerCase().indexOf(q.toLowerCase()) >= 0; });
      $("#verb-table", el).innerHTML = "<table><thead><tr><th>Verb</th><th>ich</th><th>du</th><th>er/sie/es</th><th>wir</th><th>ihr</th><th>sie/Sie</th><th>Perfekt</th></tr></thead><tbody>" +
        list.map(function (v) { return "<tr><td><b>" + esc(v.inf) + "</b><br><span class='muted small'>" + esc(v.en) + "</span></td><td>" + esc(v.present.ich) + "</td><td>" + esc(v.present.du) + "</td><td>" + esc(v.present.er) + "</td><td>" + esc(v.present.wir) + "</td><td>" + esc(v.present.ihr) + "</td><td>" + esc(v.present.sie) + "</td><td>" + esc(v.perfekt) + "</td></tr>"; }).join("") +
        "</tbody></table>";
    }
    newDrill(); drawTable("");
    $("#verb-check", el).addEventListener("click", function () {
      var given = $("#verb-input", el).value, want = drill.v.present[drill.pr], ok = normAnswer(given) === normAnswer(want);
      score.total++; if (ok) score.right++;
      var fb = $("#verb-fb", el);
      fb.textContent = ok ? "✓ Richtig: " + drill.pr + " " + want : "✗ " + drill.pr + " " + want + " (you wrote: " + given + ")";
      fb.className = "feedback " + (ok ? "ok" : "bad");
      $("#verb-score", el).textContent = "Drill score: " + score.right + " / " + score.total;
      if (ok) setTimeout(newDrill, 900);
    });
    $("#verb-next", el).addEventListener("click", newDrill);
    $("#verb-search", el).addEventListener("input", function () { drawTable(this.value); });
  }

  /* ---------- Stats / Journal ---------- */
  function viewStats(el) {
    var c = planCalc(), days = [], max = 1;
    for (var i = 13; i >= 0; i--) { var d = addDaysStr(today(), -i), m = S.studyLog[d] || 0; days.push({ d: d, m: m }); if (m > max) max = m; }
    var retention = S.reviews.total ? Math.round(S.reviews.correct / S.reviews.total * 100) : 0;
    var expected = Math.min(c.totalLessons, Math.max(0, Math.floor(Math.max(0, daysBetween(S.plan.startDate, today())) / 7 * S.plan.daysPerWeek * c.lessonsPerDay)));
    el.innerHTML = "<h1>Stats</h1>" +
      '<div class="grid"><div class="stat"><b>' + S.streak.count + "</b><span>day streak</span></div>" +
      '<div class="stat"><b>' + Object.keys(S.cards).length + "</b><span>words in deck</span></div>" +
      '<div class="stat"><b>' + retention + "%</b><span>flashcard retention (" + S.reviews.total + " reviews)</span></div>" +
      '<div class="stat"><b>' + S.completedDays.length + " / " + c.totalLessons + "</b><span>lessons (plan expects ~" + expected + " by today)</span></div></div>" +
      '<div class="card"><h2>Study minutes — last 14 days</h2><div class="bars">' +
      days.map(function (x) { return '<div class="bar" style="height:' + Math.max(3, Math.round(x.m / max * 100)) + '%" title="' + x.d + ": " + x.m + ' min"><span>' + x.m + "</span></div>"; }).join("") +
      '</div><p class="small muted">' + fmtDate(days[0].d) + " → " + fmtDate(days[13].d) + " · target " + S.plan.minutesPerDay + " min/day</p></div>" +
      '<div class="card"><h2>Test scores</h2>' + (S.testScores.length
        ? S.testScores.slice().reverse().map(function (t) { return "<p>" + esc(t.label) + ": <b>" + t.score + "%</b> <span class='muted small'>" + fmtDate(t.date) + "</span></p>"; }).join("")
        : emptyState("No test scores yet", "Take a short weekly test after every 6 lessons to check what stuck.", "#/", "Go to Home")) + "</div>" +
      '<div class="card"><h2>Mistake notebook (' + S.mistakes.length + ")</h2>" + (S.mistakes.length
        ? S.mistakes.slice(-20).reverse().map(function (m) { return "<p>Day " + m.day + ": " + esc(m.q) + '<br><span class="feedback bad">✗ ' + esc(m.given) + '</span> → <span class="feedback ok">' + esc(m.correct) + "</span></p>"; }).join("") +
          '<button class="btn" id="mistakes-clear">Clear notebook</button>'
        : '<p class="muted">No mistakes recorded. Fehler sind Freunde!</p>') + "</div>" +
      '<div class="card"><h2>Achievements</h2><p>' + (S.achievements.length ? S.achievements.map(function (a) { return '<span class="chip">' + esc(a) + "</span>"; }).join(" ") : '<span class="muted">Complete a lesson to earn the first one.</span>') + "</p></div>";
    var clr = $("#mistakes-clear", el);
    if (clr) clr.addEventListener("click", function () { S.mistakes = []; save(); render(); });
  }
  function viewJournal(el) {
    el.innerHTML = "<h1>Journal</h1><h2>Writing</h2>" + (S.journal.length
      ? S.journal.slice().reverse().map(function (j, ri) {
          var i = S.journal.length - 1 - ri;
          return '<div class="card"><p class="muted small">Day ' + j.day + " · " + fmtDate(j.date) + " · " + j.words + " words</p><p><b>" + esc(j.prompt) + "</b></p><p>" + esc(j.text) + '</p><button class="btn small danger" data-j-del="' + i + '">Delete</button></div>';
        }).join("")
      : emptyState("No writing yet", "Writing tasks in each lesson save here, so you can see your German grow.", "#/lesson/" + nextLessonDay(), "Open today's lesson")) +
      '<h2>Speaking log</h2><div id="rec-list"><p class="muted">Loading recordings…</p></div>' +
      '<button class="btn" id="journal-export">Export journal (.md)</button>';
    $all("[data-j-del]", el).forEach(function (b) { b.addEventListener("click", function () { S.journal.splice(+b.dataset.jDel, 1); save(); render(); }); });
    $("#journal-export", el).addEventListener("click", function () {
      download("deutsch-daily-journal.md", "# Writing journal\n\n" + S.journal.map(function (j) { return "## Day " + j.day + " (" + j.date + ")\n**" + j.prompt + "**\n\n" + j.text + "\n"; }).join("\n"), "text/markdown");
    });
    AUD.listRecordings().then(function (recs) {
      var box = $("#rec-list", el); if (!box) return;
      if (!recs.length) { box.innerHTML = '<p class="muted">No recordings yet — use the recorder in a lesson.</p>'; return; }
      box.innerHTML = recs.slice().reverse().map(function (r) {
        return '<div class="card"><p class="muted small">Day ' + (r.day || "?") + " · " + esc(String(r.date).slice(0, 10)) + "</p><p>" + esc(r.prompt || "") + '</p>' +
          '<audio controls src="' + URL.createObjectURL(r.blob) + '" style="width:100%"></audio>' +
          '<button class="btn small danger" data-rec-del="' + r.id + '">Delete recording</button></div>';
      }).join("");
      $all("[data-rec-del]", box).forEach(function (b) { b.addEventListener("click", function () {
        AUD.deleteRecording(+b.dataset.recDel).then(render);
      }); });
    });
  }

  /* ---------- Tests & mocks (generated from written lessons) ---------- */
  function seededShuffle(arr, seed) {
    var a = arr.slice(), s = seed || 42;
    for (var i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; var j = s % (i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function buildTest(fromDay, toDay, count, seed) {
    var pool = [], words = [];
    for (var d = fromDay; d <= toDay; d++) if (LESSONS[d]) {
      LESSONS[d].exercises.forEach(function (ex) { if (ex.type === "mcq" || ex.type === "fill") pool.push(ex); });
      LESSONS[d].words.forEach(function (w) { words.push(w); });
    }
    var qs = seededShuffle(pool, seed).slice(0, Math.ceil(count / 2));
    var wq = seededShuffle(words, seed + 7).slice(0, count - qs.length).map(function (w, i) {
      var others = seededShuffle(words.filter(function (x) { return x.en !== w.en; }), seed + i).slice(0, 3).map(function (x) { return x.en; });
      return { type: "mcq", q: "What does “" + w.de + "” mean?", options: seededShuffle(others.concat([w.en]), seed + i + 3), answer: w.en, explain: w.example || "" };
    });
    return seededShuffle(qs.concat(wq), seed + 13);
  }
  function viewTest(el, label, fromDay, toDay, count) {
    var written = Object.keys(LESSONS).map(Number).filter(function (d) { return d >= fromDay && d <= toDay; });
    if (!written.length) {
      el.innerHTML = "<h1>" + esc(label) + "</h1><div class='card'><p>No written lessons in days " + fromDay + "–" + toDay + " yet — this test unlocks as content batches land.</p>" +
        '<a class="btn primary" href="#/lesson/' + nextLessonDay() + '">Continue with day ' + nextLessonDay() + "</a></div>";
      return;
    }
    var qs = buildTest(fromDay, toDay, count, fromDay * 31 + count);
    el.innerHTML = "<h1>" + esc(label) + "</h1><p class='muted'>" + qs.length + " questions from days " + written[0] + "–" + written[written.length - 1] +
      (written.length < (toDay - fromDay + 1) ? " (written so far)" : "") + ". Answer all, then finish.</p>" +
      '<div class="card">' + qs.map(function (ex, i) { return exerciseHtml(ex, i, "t"); }).join("") +
      '<button class="btn primary block" id="test-finish">Finish &amp; save score</button><p class="feedback" id="test-result"></p></div>';
    bindCommon(el);
    var score = bindExercises(el, qs, {});
    $("#test-finish", el).addEventListener("click", function () {
      var pct = qs.length ? Math.round(score.right / qs.length * 100) : 0;
      S.testScores.push(STORE.stamp({ label: label, score: pct, date: today() }));
      touchStreak(); save();
      $("#test-result", el).textContent = "Score: " + score.right + " / " + qs.length + " = " + pct + "%" + (pct >= 60 ? " — passed (60% pass mark)" : " — keep going, review the mistakes above.");
      $("#test-result", el).className = "feedback " + (pct >= 60 ? "ok" : "bad");
      toast("Score saved");
    });
  }


  /* ---------- Welcome / local profile ---------- */
  function viewWelcome(el) {
    var u = S.user || {}, returning = !!(u.id && u.name);
    el.innerHTML = '<section class="hero"><p class="eyebrow">Deutsch Daily · German A1–C2</p>' +
      "<h1>" + (returning ? "Welcome back, " + esc(u.name.split(" ")[0]) : "Set up your profile") + "</h1>" +
      '<p class="muted">Your profile and progress are saved on this device. ' +
      "Add cloud sign-in later in Settings to sync across devices — no password needed here.</p>" +
      '<ul class="welcome-points"><li><b>One lesson a day</b> — guided steps, about ' + S.plan.minutesPerDay + ' minutes at your pace.</li>' +
      "<li><b>Words become flashcards</b> automatically, reviewed when they are due.</li>" +
      "<li><b>Progress is visible</b> — streak, activity calendar and a realistic finish date.</li></ul>" +
      (returning
        ? '<button class="btn primary block" id="welcome-back">Continue as ' + esc(u.name) + "</button>" +
          '<p class="small muted">Or update your profile below.</p>'
        : "") +
      '<label>Your name<input type="text" id="welcome-name" autocomplete="name" placeholder="Your name" value="' + esc(u.name || "") + '"></label>' +
      '<label>Email (optional)<input id="welcome-email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="' + esc(u.email || "") + '"></label>' +
      '<label>Target level<select id="welcome-target">' +
      ["A1", "A2", "B1", "B2", "C1", "C2"].map(function (l) {
        return '<option value="' + l + '"' + (S.plan.targetLevel === l ? " selected" : "") + ">" + l + "</option>";
      }).join("") + "</select></label>" +
      '<label>Study pace<select id="welcome-preset">' +
      [["intensive", "Intensive — 2 hours/day"], ["steady", "Steady — 1 hour/day"], ["light", "Light — 30 min/day"]].map(function (x) {
        return '<option value="' + x[0] + '"' + (S.plan.preset === x[0] ? " selected" : "") + ">" + x[1] + "</option>";
      }).join("") + "</select></label>" +
      '<button class="btn primary block" id="welcome-save">' + (returning ? "Save and continue" : "Start learning") + "</button>" +
      '<button class="btn block" id="welcome-guest">Continue as guest</button></section>';
    function finish(guest) {
      var name = guest ? "Guest" : $("#welcome-name", el).value.trim();
      if (!name) { toast("Please enter your name, or continue as guest"); return; }
      var preset = $("#welcome-preset", el).value;
      S.plan.targetLevel = $("#welcome-target", el).value;
      S.plan.preset = preset;
      S.plan.minutesPerDay = preset === "intensive" ? 120 : preset === "steady" ? 60 : 30;
      S.user = { id: (S.user && S.user.id && !guest) ? S.user.id : STORE.uid(), name: name,
        email: guest ? null : ($("#welcome-email", el).value.trim() || null), guest: !!guest,
        signedIn: true, createdAt: (S.user && S.user.createdAt) || STORE.nowIso(), updatedAt: STORE.nowIso() };
      save(); renderHeaderProfile(); location.hash = "#/"; render();
    }
    $("#welcome-save", el).addEventListener("click", function () { finish(false); });
    $("#welcome-guest", el).addEventListener("click", function () { finish(true); });
    var back = $("#welcome-back", el);
    if (back) back.addEventListener("click", function () {
      S.user.signedIn = true; S.user.updatedAt = STORE.nowIso();
      save(); renderHeaderProfile(); location.hash = "#/"; render();
    });
  }


  /* ---------- Activity calendar (GitHub-style heatmap) ---------- */
  function activityScore(a) {
    if (!a) return 0;
    return (a.minutes || 0) + (a.lessons || 0) * 30 + (a.cards || 0) * 2 + (a.exercises || 0) * 3;
  }
  function activityLevel(a) {
    var s = activityScore(a);
    return s <= 0 ? 0 : s < 15 ? 1 : s < 45 ? 2 : s < 90 ? 3 : 4;
  }
  function activitySummary(date, a) {
    if (!a || activityScore(a) === 0) return fmtDate(date) + ": no study activity";
    var parts = [];
    if (a.lessons) parts.push(a.lessons + (a.lessons === 1 ? " lesson" : " lessons"));
    if (a.minutes) parts.push(a.minutes + " min");
    if (a.cards) parts.push(a.cards + " cards");
    if (a.exercises) parts.push(a.exercises + " exercises");
    return fmtDate(date) + ": " + parts.join(", ");
  }
  function heatmapHtml(weeks) {
    weeks = weeks || 26;
    var end = today();
    var endDate = new Date(end + "T12:00:00");
    var startOffset = (weeks - 1) * 7 + ((endDate.getDay() + 6) % 7); /* back to Monday */
    var start = addDaysStr(end, -startOffset);
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var monthRow = "", cols = "", lastMonth = -1, totalActive = 0;
    for (var wI = 0; wI < weeks; wI++) {
      var monday = addDaysStr(start, wI * 7);
      var m = +monday.split("-")[1] - 1;
      monthRow += '<span class="heat-month">' + (m !== lastMonth ? months[m] : "") + "</span>";
      lastMonth = m;
      cols += '<span class="heat-col">';
      for (var dI = 0; dI < 7; dI++) {
        var date = addDaysStr(monday, dI);
        if (date > end) { cols += '<span class="heat-cell future"></span>'; continue; }
        var a = (S.activity || {})[date];
        if (!a && S.studyLog[date]) a = { minutes: S.studyLog[date], lessons: 0, cards: 0, exercises: 0 };
        var lvl = activityLevel(a);
        if (lvl > 0) totalActive++;
        cols += '<span class="heat-cell l' + lvl + (date === end ? " today" : "") + '" title="' + esc(activitySummary(date, a)) + '"></span>';
      }
      cols += "</span>";
    }
    return '<p><b>' + totalActive + " active days</b> <span class=\"muted small\">in the last " + weeks + " weeks · streak " +
      S.streak.count + " days (" + S.streak.freezes + ' freezes left)</span></p>' +
      '<div class="heat-scroll"><div class="heat-months">' + monthRow + "</div>" +
      '<div class="heat-body"><div class="heat-days"><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span></span></div>' +
      '<div class="heat-grid">' + cols + "</div></div></div>" +
      '<div class="heat-legend"><span>Less</span>' +
      [0, 1, 2, 3, 4].map(function (l) { return '<span class="heat-cell l' + l + '"></span>'; }).join("") +
      "<span>More</span></div>" +
      '<p class="small muted">Each square is a day: lessons, minutes, flashcards and exercises combined. Hover or long-press for details.</p>';
  }
  function levelProgressRows() {
    var c = planCalc();
    return c.levelsInRange.map(function (lv) {
      var total = levelLessons(lv), startAt = 0;
      LEVEL_ORDER.slice(1, LEVEL_ORDER.indexOf(lv)).forEach(function (x) { startAt += levelLessons(x); });
      var doneIn = Math.max(0, Math.min(total, S.completedDays.filter(function (x) { return x > startAt && x <= startAt + total; }).length));
      var lp = total ? Math.round(doneIn / total * 100) : 0;
      return '<div class="row between"><span><b>' + lv + '</b> <span class="muted small">' + doneIn + " / " + total + ' lessons</span></span><span class="muted small">' + lp + '%</span></div>' +
        '<div class="progress"><i style="width:' + lp + '%"></i></div>';
    }).join("");
  }
  function recentActivityHtml(limit) {
    var items = [];
    (S.lessonHistory || []).forEach(function (h) {
      var cd = curriculumDay(h.day);
      items.push({ at: h.updatedAt || h.at || "", date: h.at || String(h.updatedAt || "").slice(0, 10),
        text: "Day " + h.day + (cd ? " · " + cd.title : "") + (h.action === "redone" ? " — reset to redo" : " — completed") });
    });
    (S.testScores || []).forEach(function (t) {
      items.push({ at: t.updatedAt || t.date || "", date: t.date || String(t.updatedAt || "").slice(0, 10),
        text: t.label + " — " + t.score + "%" });
    });
    items.sort(function (a, b) { return String(b.at) < String(a.at) ? -1 : 1; });
    if (!items.length) return '<p class="muted">No activity yet — complete a lesson and it will show up here.</p>';
    return items.slice(0, limit || 10).map(function (i) {
      return "<p>" + esc(i.text) + ' <span class="muted small">' + fmtDate(i.date) + "</span></p>";
    }).join("");
  }

  /* ---------- Profile ---------- */
  function viewProfile(el) {
    var u = S.user || {}, c = planCalc();
    var retention = S.reviews.total ? Math.round(S.reviews.correct / S.reviews.total * 100) : 0;
    var totalMin = Object.keys(S.studyLog || {}).reduce(function (a, d) { return a + (S.studyLog[d] || 0); }, 0);
    var completions = (S.lessonHistory || []).filter(function (h) { return h.action === "completed"; }).length;
    el.innerHTML = "<h1>Profile</h1>" +
      '<div class="card"><div class="row"><span class="avatar big" aria-hidden="true">' + esc(initials(u.name || "Guest")) + "</span>" +
      "<span><b>" + esc(u.name || "Guest") + "</b>" + (u.email ? '<br><span class="muted small">' + esc(u.email) + "</span>" : "") +
      '<br><span class="muted small">' + esc(S.plan.currentLevel) + " → " + esc(S.plan.targetLevel) + " · " +
      S.plan.minutesPerDay + " min/day, " + S.plan.daysPerWeek + " days/week · finish ~" + fmtDate(c.projectedFinish) + "</span></span></div>" +
      '<div class="row"><a class="btn" href="#/plan">Study plan</a><a class="btn" href="#/settings">Account &amp; settings</a><a class="btn" href="#/progress">Progress</a></div></div>' +
      '<div class="grid">' +
      '<div class="stat"><b>' + S.streak.count + '</b><span>day streak</span></div>' +
      '<div class="stat"><b>' + S.completedDays.length + " / " + c.totalLessons + '</b><span>lessons completed</span></div>' +
      '<div class="stat"><b>' + Object.keys(S.cards).length + '</b><span>words in deck</span></div>' +
      '<div class="stat"><b>' + totalMin + '′</b><span>total study minutes</span></div>' +
      '<div class="stat"><b>' + retention + '%</b><span>SRS retention (' + S.reviews.total + ' reviews)</span></div>' +
      '<div class="stat"><b>' + completions + '</b><span>lesson completions (incl. redos)</span></div></div>' +
      '<div class="card"><h2>Activity</h2>' + heatmapHtml(26) + "</div>" +
      '<div class="card"><h2>Level progress</h2>' + levelProgressRows() + "</div>" +
      '<div class="card"><h2>Recent activity</h2>' + recentActivityHtml(12) + "</div>";
  }

  /* ---------- Progress ---------- */
  function viewProgress(el) {
    var c = planCalc(), pct = c.totalLessons ? Math.min(100, Math.round(c.done / c.totalLessons * 100)) : 0;
    var retention = S.reviews.total ? Math.round(S.reviews.correct / S.reviews.total * 100) : 0;
    var days = [], max = 1, i, d, m;
    for (i = 13; i >= 0; i--) { d = addDaysStr(today(), -i); m = S.studyLog[d] || 0; days.push({ d: d, m: m }); if (m > max) max = m; }
    var levelRows = levelProgressRows();
    var milestones = [[1, "First lesson"], [42, "A1 complete · A1 mock"], [84, "A2 complete · A2 mock"],
      [132, "B1 lessons complete · B1 mock"], [156, "Exam prep complete"]];
    el.innerHTML = "<h1>Progress</h1>" +
      '<p class="muted">' + esc(S.plan.currentLevel) + " → " + esc(S.plan.targetLevel) + " · " + S.plan.minutesPerDay +
      " min/day, " + S.plan.daysPerWeek + " days/week · projected finish <b>" + fmtDate(c.projectedFinish) + "</b> (" +
      (c.realistic ? "pace is realistic" : "pace is light for this target — see Study plan") + ")</p>" +
      '<div class="grid">' +
      '<div class="stat"><b>' + pct + '%</b><span>to ' + esc(S.plan.targetLevel) + "</span></div>" +
      '<div class="stat"><b>' + S.completedDays.length + " / " + c.totalLessons + '</b><span>lessons completed</span></div>' +
      '<div class="stat"><b>' + Object.keys(S.cards).length + '</b><span>words learned</span></div>' +
      '<div class="stat"><b>' + retention + '%</b><span>SRS retention (' + S.reviews.total + ' reviews)</span></div></div>' +
      '<div class="card"><h2>Level progress</h2>' + levelRows + "</div>" +
      '<div class="card"><h2>Activity — last 26 weeks</h2>' + heatmapHtml(26) + "</div>" +
      '<div class="card"><h2>Study minutes — last 14 days</h2><div class="bars">' +
      days.map(function (x) { return '<div class="bar" style="height:' + Math.max(3, Math.round(x.m / max * 100)) + '%" title="' + x.d + ": " + x.m + ' min"><span>' + x.m + "</span></div>"; }).join("") +
      '</div><p class="small muted">Target ' + S.plan.minutesPerDay + ' min/day</p></div>' +
      '<div class="card"><h2>Test &amp; mock scores</h2>' + (S.testScores.length
        ? S.testScores.slice().reverse().map(function (t) { return "<p>" + esc(t.label) + ": <b>" + t.score + "%</b> <span class='muted small'>" + fmtDate(t.date) + "</span></p>"; }).join("")
        : emptyState("No scores yet", "Weekly tests and phase mocks live on Home.", "#/", "Go to Home")) + "</div>" +
      '<div class="card"><h2>Milestones</h2>' + milestones.map(function (ms) {
        var hit = S.completedDays.length >= ms[0];
        return '<p>' + (hit ? ICON.check : ICON.chevron) + " Day " + ms[0] + " — " + ms[1] +
          (hit ? ' <span class="chip">Done</span>' : "") + "</p>";
      }).join("") + "</div>";
  }

  /* ---------- Settings ---------- */

  function cloudStatusText() {
    var c = window.DD_CLOUD;
    if (!c || !c.status.configured) return "Cloud sync not configured yet. Progress is saved on this device — see Firebase setup in the project README to enable sign-in and sync.";
    if (c.status.error) return c.status.error;
    if (c.status.user) return "Signed in as " + (c.status.user.email || c.status.user.name || "cloud account") +
      (c.status.syncing ? " · syncing…" : c.status.lastSyncedAt ? " · last synced " + c.status.lastSyncedAt.slice(0, 16).replace("T", " ") : "");
    return "Sign in to sync progress across devices.";
  }
  function accountHtml() {
    var u = S.user || {}, c = window.DD_CLOUD, configured = !!(c && c.status.configured);
    var cloudUser = c && c.status.user;
    var h = '<div class="card"><h2>Account</h2>';
    if (u.signedIn && u.name) {
      h += '<div class="row"><span class="avatar big" aria-hidden="true">' + esc(initials(u.name)) + "</span>" +
        "<span><b>" + esc(u.name) + "</b>" + (u.email ? '<br><span class="muted small">' + esc(u.email) + "</span>" : "") +
        '<br><span class="muted small">Profile on this device' + (u.guest ? " (guest)" : "") + "</span></span></div>" +
        '<label>Name<input type="text" id="profile-name" value="' + esc(u.name) + '"></label>' +
        '<label>Email (optional)<input type="email" inputmode="email" id="profile-email" value="' + esc(u.email || "") + '"></label>' +
        '<div class="row"><button class="btn" id="profile-save">Save profile</button>' +
        '<button class="btn" id="profile-signout">Sign out</button></div>' +
        '<p class="small muted">Signing out keeps all progress on this device.</p>';
    } else {
      h += '<p class="muted">No profile yet.</p><a class="btn primary" href="#/welcome">Set up profile</a>';
    }
    h += '<h3>Cloud sync</h3><p class="muted" id="cloud-status">' + esc(cloudStatusText()) + "</p>";
    if (configured && !cloudUser) {
      h += '<button class="btn primary block" id="cloud-google">Sign in with Google</button>' +
        '<label>Email<input type="email" inputmode="email" id="cloud-email" autocomplete="email"></label>' +
        '<label>Password<input type="password" id="cloud-password" autocomplete="current-password"></label>' +
        '<div class="row"><button class="btn" id="cloud-signin">Sign in</button>' +
        '<button class="btn" id="cloud-signup">Create account</button></div>';
    } else if (configured && cloudUser) {
      h += '<div class="row"><button class="btn primary" id="cloud-sync">Sync now</button>' +
        '<button class="btn" id="cloud-signout">Sign out of cloud</button></div>';
    } else {
      h += '<p class="small muted">Setup: <a href="https://github.com/imamrb/deutsch-daily#firebase-setup-optional-sign-in--sync" target="_blank" rel="noopener">Firebase setup guide</a> — one config file to fill in, then Google and email sign-in appear here.</p>';
    }
    return h + "</div>";
  }
  function bindAccount(el) {
    var saveBtn = $("#profile-save", el);
    if (saveBtn) saveBtn.addEventListener("click", function () {
      var name = $("#profile-name", el).value.trim();
      if (!name) { toast("Name cannot be empty"); return; }
      S.user.name = name; S.user.email = $("#profile-email", el).value.trim() || null;
      S.user.guest = false; S.user.updatedAt = STORE.nowIso();
      save(); renderHeaderProfile(); toast("Profile saved"); render();
    });
    var out = $("#profile-signout", el);
    if (out) out.addEventListener("click", function () {
      S.user.signedIn = false; S.user.updatedAt = STORE.nowIso();
      save(); renderHeaderProfile(); location.hash = "#/welcome"; render();
    });
    function cloudErr(e) { toast(e && e.message ? e.message : "Cloud sign-in failed"); }
    var g = $("#cloud-google", el);
    if (g) g.addEventListener("click", function () { window.DD_CLOUD.signInGoogle().then(function () { render(); }).catch(cloudErr); });
    var si = $("#cloud-signin", el);
    if (si) si.addEventListener("click", function () {
      window.DD_CLOUD.signInEmail($("#cloud-email", el).value.trim(), $("#cloud-password", el).value)
        .then(function () { render(); }).catch(cloudErr);
    });
    var su = $("#cloud-signup", el);
    if (su) su.addEventListener("click", function () {
      window.DD_CLOUD.signUpEmail($("#cloud-email", el).value.trim(), $("#cloud-password", el).value)
        .then(function () { render(); }).catch(cloudErr);
    });
    var sy = $("#cloud-sync", el);
    if (sy) sy.addEventListener("click", function () {
      window.DD_CLOUD.syncNow().then(function () { toast("Progress synced"); render(); }).catch(cloudErr);
    });
    var so = $("#cloud-signout", el);
    if (so) so.addEventListener("click", function () {
      window.DD_CLOUD.signOut().then(function () { render(); }).catch(cloudErr);
    });
  }
  function audioStatusText() {
    if (!AUD.status) return "";
    var st = AUD.status(S.settings.voiceURI, S.settings.voiceMode);
    var ua = navigator.userAgent || "";
    var hint = /Android/i.test(ua)
      ? "On Android: Settings > Accessibility > Text-to-speech output — install a German voice."
      : "On iPhone: Settings > Accessibility > Spoken Content > Voices > German — download one, then reopen this page.";
    if (!st.supported) return "Audio: speech is not supported in this browser.";
    if (st.germanVoice) {
      var base = "German voice ready: " + st.germanVoice.name + " (" + st.germanVoice.lang + "). Tap Test audio — you should hear German.";
      if (S.settings.voiceMode === "specific" && S.settings.voiceURI && !st.savedVoiceFound) base += " Your saved voice is not on this device, so the best German voice here is used.";
      return base;
    }
    if (st.voicesLoaded) return "No German voice found on this device yet. " + hint;
    return "Loading voices… tap Test audio; if silent, check volume/silent switch. " + hint;
  }
  function voiceOptionsHtml() {
    var list = AUD.voices ? AUD.voices() : [];
    var html = '<option value=""' + (!S.settings.voiceURI ? " selected" : "") + ">Auto (best German)</option>";
    list.filter(function (v) { return v.german; }).forEach(function (v) {
      html += '<option value="' + esc(v.voiceURI) + '"' + (S.settings.voiceURI === v.voiceURI ? " selected" : "") + ">" +
        esc(v.name) + " (" + esc(v.lang) + (v.localService ? ", on device" : ", online") + ")</option>";
    });
    return html;
  }
  function viewSettings(el) {
    el.innerHTML = "<h1>Settings</h1>" +
      '<div class="card"><h2>Study plan</h2><p class="muted">' + esc(S.plan.currentLevel) + " → " + esc(S.plan.targetLevel) + ", " + S.plan.minutesPerDay + " min/day, " + S.plan.daysPerWeek + " days/week</p>" +
      '<a class="btn primary" href="#/plan">Customize plan</a></div>' +
      '<div class="card"><h2>App</h2>' +
      '<label>Theme<select id="set-theme"><option value="dark"' + (S.settings.theme === "dark" ? " selected" : "") + '>Dark</option><option value="light"' + (S.settings.theme === "light" ? " selected" : "") + ">Light</option></select></label>" +
      '<label>Font size<input type="number" inputmode="numeric" id="set-font" min="14" max="22" value="' + S.settings.fontSize + '"></label>' +
      '<div class="row"><button class="btn primary" id="set-save">Save settings</button></div></div>' +
      '<div class="card"><h2>Audio</h2>' +
      '<label>Voice<select id="set-voice-mode" aria-label="Voice mode">' +
      '<option value="auto"' + (S.settings.voiceMode === "auto" ? " selected" : "") + ">Auto (best German, on-device first)</option>" +
      '<option value="random"' + (S.settings.voiceMode === "random" ? " selected" : "") + ">Random German voice per word</option>" +
      '<option value="specific"' + (S.settings.voiceMode === "specific" ? " selected" : "") + ">Choose a voice…</option></select></label>" +
      '<label id="voice-specific-wrap"' + (S.settings.voiceMode === "specific" ? "" : " hidden") + '>German voice<select id="set-voice-uri" aria-label="German voice">' + voiceOptionsHtml() + "</select></label>" +
      '<div class="row" role="group" aria-label="Speed presets">' +
      [[0.5, "0.5× slow"], [0.85, "0.85× normal"], [1, "1.0×"], [1.25, "1.25× fast"]].map(function (pr) {
        return '<button type="button" class="btn small" data-rate-preset="' + pr[0] + '">' + pr[1] + "</button>";
      }).join("") + "</div>" +
      '<label>Speed <span id="voice-rate-label">' + Number(S.settings.voiceRate).toFixed(2) + '×</span>' +
      '<input type="range" id="set-voice" min="0.5" max="1.5" step="0.05" value="' + S.settings.voiceRate + '" aria-label="Voice speed"></label>' +
      '<label>Pitch <span id="voice-pitch-label">' + Number(S.settings.voicePitch || 1).toFixed(2) + "</span>" +
      '<input type="range" id="set-pitch" min="0.8" max="1.2" step="0.05" value="' + (S.settings.voicePitch || 1) + '" aria-label="Voice pitch"></label>' +
      '<label>Flashcard audio<select id="set-fc-audio" aria-label="Flashcard audio">' +
      '<option value="word-example"' + (S.settings.flashcardAudio === "word-example" ? " selected" : "") + ">Word + example sentence</option>" +
      '<option value="word"' + (S.settings.flashcardAudio === "word" ? " selected" : "") + ">Word only</option></select></label>" +
      '<label class="check"><input type="checkbox" id="set-muted"' + (S.settings.muted ? " checked" : "") + "><span>Mute audio</span></label>" +
      '<p class="small muted" id="audio-status">' + esc(audioStatusText()) + '</p>' +
      '<button class="btn" id="test-audio" data-speak="Guten Tag! Ich lerne Deutsch in Berlin.">' + ICON.speaker + " Test audio</button>" +
      '<p class="small muted">Tap a speaker button again to stop playback. iPhone: silent switch OFF + volume up — the silent switch mutes web speech.</p></div>' +
      accountHtml() +
      '<div class="card"><h2>Backup</h2><p class="muted">Export a backup file regularly, or use cloud sync above.</p>' +
      '<div class="row"><button class="btn" id="backup-export">Export backup (JSON)</button>' +
      '<label class="btn">Import backup<input type="file" id="backup-import" accept="application/json" hidden></label></div>' +
      '<button class="btn" id="ics">Download daily reminder (.ics)</button>' +
      '<h3>Vocabulary (shared with derwortschatz.com)</h3>' +
      '<p class="muted">One canonical word set for both sites. Export it in derwortschatz import format, or import a derwortschatz JSON file here.</p>' +
      '<div class="row"><button class="btn" id="vocab-export">Export vocabulary (derwortschatz JSON)</button>' +
      '<label class="btn">Import derwortschatz JSON<input type="file" id="vocab-import" accept="application/json" hidden></label></div></div>' +
      '<div class="card warn"><h2>Reset</h2><p class="muted">Deletes progress, notes, cards and journal in this browser.</p>' +
      '<button class="btn danger" id="reset">Reset everything</button></div>';
    bindCommon(el); bindAccount(el);
    if (AUD.onVoicesChanged) AUD.onVoicesChanged(function () {
      var a = $("#audio-status", el); if (a) a.textContent = audioStatusText();
      var sel = $("#set-voice-uri", el); if (sel) sel.innerHTML = voiceOptionsHtml();
    });
    function saveAudioSettings() {
      S.settings.voiceMode = $("#set-voice-mode", el).value;
      $("#voice-specific-wrap", el).hidden = S.settings.voiceMode !== "specific";
      S.settings.voiceURI = $("#set-voice-uri", el).value;
      S.settings.flashcardAudio = $("#set-fc-audio", el).value;
      S.settings.muted = $("#set-muted", el).checked;
      S.settings.voiceRate = Math.min(1.5, Math.max(0.5, +$("#set-voice", el).value || 0.9));
      S.settings.voicePitch = Math.min(1.2, Math.max(0.8, +$("#set-pitch", el).value || 1));
      $("#voice-rate-label", el).textContent = S.settings.voiceRate.toFixed(2) + "×";
      $("#voice-pitch-label", el).textContent = S.settings.voicePitch.toFixed(2);
      save();
      var a = $("#audio-status", el); if (a) a.textContent = audioStatusText();
    }
    $all("[data-rate-preset]", el).forEach(function (b) {
      b.addEventListener("click", function () { $("#set-voice", el).value = b.dataset.ratePreset; saveAudioSettings(); });
    });
    ["#set-voice-mode", "#set-voice-uri", "#set-voice", "#set-pitch", "#set-fc-audio", "#set-muted"].forEach(function (sel) {
      var n = $(sel, el); if (n) { n.addEventListener("input", saveAudioSettings); n.addEventListener("change", saveAudioSettings); }
    });
    $("#set-save", el).addEventListener("click", function () {
      S.settings.theme = $("#set-theme", el).value;
      S.settings.fontSize = Math.min(22, Math.max(14, +$("#set-font", el).value || 17));
      saveAudioSettings();
      save(); applySettings(); toast("Settings saved");
    });
    $("#backup-export", el).addEventListener("click", function () {
      download("deutsch-daily-backup-" + today() + ".json", STORE.exportState(S), "application/json");
    });
    $("#backup-import", el).addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        S = STORE.importState(t); save(); applySettings(); renderHeaderProfile(); toast("Backup imported"); render();
      }).catch(function () { toast("That file is not a valid backup"); });
    });
    $("#ics", el).addEventListener("click", function () {
      var d = S.plan.startDate.replace(/-/g, "");
      var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Deutsch Daily//EN", "BEGIN:VEVENT",
        "UID:deutsch-daily-" + d + "@deutsch-daily", "DTSTAMP:" + d + "T070000Z",
        "DTSTART:" + d + "T070000", "DTEND:" + d + "T073000",
        "RRULE:FREQ=DAILY;COUNT=" + (planCalc().weeks * 7),
        "SUMMARY:Deutsch Daily — German study block",
        "DESCRIPTION:Open https://imamrb.github.io/deutsch-daily/ and do today's lesson.",
        "BEGIN:VALARM", "TRIGGER:-PT5M", "ACTION:DISPLAY", "DESCRIPTION:German time", "END:VALARM",
        "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      download("deutsch-daily-reminder.ics", ics, "text/calendar");
    });
    $("#vocab-export", el).addEventListener("click", function () {
      loadWordbank().then(function (wb) {
        var byGroup = {};
        (wb.words || []).forEach(function (w) {
          var g = (w.tags || [])[0] || "Vocabulary";
          (byGroup[g] = byGroup[g] || { group: g, section: w.section || "", words: [] }).words.push(
            { d: w.d, e: w.e, type: w.type, a: w.a, p: w.p, m: w.m, xd: w.xd, xe: w.xe, note: w.note, v: w.v, f: w.f, level: w.level });
        });
        download("deutsch-daily-vocabulary-derwortschatz.json", JSON.stringify(Object.values(byGroup), null, 1), "application/json");
        toast("Vocabulary exported (" + (wb.words || []).length + " words)");
      });
    });
    $("#vocab-import", el).addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        var data = JSON.parse(t), entries = [];
        (function collect(x) {
          if (Array.isArray(x)) x.forEach(collect);
          else if (x && typeof x === "object") { if (x.d && x.e) entries.push(x); else Object.values(x).forEach(collect); }
        })(data);
        var have = {}; S.customCards.forEach(function (c) { have[c.de.toLowerCase()] = true; });
        var added = 0;
        entries.forEach(function (w) {
          var de = (w.a ? w.a + " " : "") + w.d;
          if (have[de.toLowerCase()]) return;
          have[de.toLowerCase()] = true;
          S.customCards.push(STORE.stamp({ de: de, article: w.a || null, plural: w.p ? "die " + String(w.p).replace(/^(der|die|das)\s+/i, "") : null,
            en: w.e, emoji: w.m || "", example: w.xd || "", exampleEn: w.xe || "", note: w.note || "", verbForms: w.v || null }));
          added++;
        });
        addWordsToSrs(S.customCards.slice(-added)); save();
        toast(added + " words imported to flashcards");
      }).catch(function () { toast("That file is not valid derwortschatz JSON"); });
    });
    $("#reset", el).addEventListener("click", function () {
      modal("<h2>Reset everything?</h2><p>This deletes all progress in this browser. Export a backup first if unsure.</p>" +
        '<button class="btn danger block" id="reset-yes">Yes, delete everything</button>');
      $("#reset-yes").addEventListener("click", function () {
        S = defaults(); save(); applySettings(); renderHeaderProfile(); closeModal(); location.hash = "#/"; render(); toast("Reset done");
      });
    });
  }

  /* ---------- Router ---------- */
  var lastHash = null;
  function render() {
    var hash = location.hash || "#/", parts = hash.replace(/^#\//, "").split("/");
    var routeChanged = hash !== lastHash;
    lastHash = hash;
    var el = $("#app"), route = parts[0] || "";
    closeModal();
    try {
      if ((!S.user || !S.user.signedIn) && route !== "welcome") viewWelcome(el);
      else if (route === "welcome") viewWelcome(el);
      else if (route === "") viewHome(el);
      else if (route === "plan") viewPlan(el);
      else if (route === "lesson") viewLesson(el, Math.max(1, +parts[1] || 1));
      else if (route === "flashcards") viewFlashcards(el);
      else if (route === "curriculum") viewCurriculum(el);
      else if (route === "notes") viewNotes(el);
      else if (route === "questions") viewQuestions(el);
      else if (route === "bookmarks") viewBookmarks(el);
      else if (route === "search") viewSearch(el);
      else if (route === "words") viewWords(el);
      else if (route === "grammar") viewGrammar(el);
      else if (route === "verbs") viewVerbs(el);
      else if (route === "stats") viewStats(el);
      else if (route === "progress") viewProgress(el);
      else if (route === "profile") viewProfile(el);
      else if (route === "journal") viewJournal(el);
      else if (route === "settings") viewSettings(el);
      else if (route === "more") viewMore(el);
      else if (route === "help") viewHelp(el);
      else if (route === "test") { var w = Math.max(1, +parts[1] || 1); viewTest(el, "Weekly test " + w, (w - 1) * 6 + 1, w * 6, 18); }
      else if (route === "mock") { var m = +parts[1] || 42; viewTest(el, (m === 42 ? "A1" : m === 84 ? "A2" : "B1") + " mock exam", Math.max(1, m - 41), m, 30); }
      else viewHome(el);
    } catch (err) {
      el.innerHTML = "<h1>Something went wrong</h1><p class='muted'>" + esc(err.message) + "</p><a class='btn primary' href='#/'>Back home</a>";
    }
    var navMap = { "": "home", curriculum: "curriculum", lesson: "curriculum", flashcards: "flashcards", notes: "notes" };
    var active = navMap[route] || "more";
    $all(".bottom-nav a").forEach(function (a) {
      if (a.dataset.nav === active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    $all(".bottom-nav a").forEach(function (a) { a.classList.toggle("active", a.dataset.nav === active); });
    renderHeaderProfile();
    if (routeChanged) window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    if (e.key === " ") { var fc = document.querySelector("#fc"); if (fc) { e.preventDefault(); fc.click(); } return; }
    if (/^[1-4]$/.test(e.key)) {
      var grades = document.querySelectorAll("[data-grade]");
      if (grades.length) { grades[+e.key - 1] && grades[+e.key - 1].click(); return; }
      var opts = Array.prototype.filter.call(document.querySelectorAll(".option[data-answer]"), function (b) { return !b.disabled && b.offsetParent !== null; });
      if (opts[+e.key - 1]) opts[+e.key - 1].click();
    }
  });
  window.addEventListener("offline", function () { toast("You are offline — lessons and progress still work on this device.", 5000); });
  window.addEventListener("online", function () { toast("Back online"); });
  applySettings(); save(); render();
  setTimeout(function () { loadWordbank(); }, 2500); /* canonical examples everywhere, without blocking first paint */
  if (window.DD_CLOUD) window.DD_CLOUD.init({
    getState: function () { return S; },
    setState: function (merged) { S = STORE.migrate(merged); STORE.save(S); applySettings(); render(); },
    onStatus: function () {
      var n = document.getElementById("cloud-status");
      if (n) n.textContent = cloudStatusText();
      if (location.hash === "#/settings") render();
    }
  });
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();
