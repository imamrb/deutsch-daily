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
  function logActivity(field, n) { var a = activityDay(); a[field] = (a[field] || 0) + (n || 1); }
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
  var AUDIO_HINT = "Audio could not play. Check the silent switch / volume. On iPhone: Settings > Accessibility > Spoken Content > Voices > German — download a German voice, then tap again.";
  function speak(text, btn) {
    if (btn) { btn.classList.add("playing"); btn.setAttribute("aria-pressed", "true"); }
    var safety = null;
    function done() { if (safety) clearTimeout(safety); if (btn) { btn.classList.remove("playing"); btn.removeAttribute("aria-pressed"); } }
    var ok = AUD.speak(text, S.settings.voiceRate, {
      onStart: function () {},
      onEnd: done,
      onError: function () { done(); toast(AUDIO_HINT, 7000); }
    });
    if (!ok) { done(); toast(AUDIO_HINT, 7000); }
    /* Safety: never leave a button stuck in playing state. */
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
  function allWords() {
    var map = {};
    Object.keys(LESSONS).forEach(function (d) { LESSONS[d].words.forEach(function (w) { map[w.de.toLowerCase()] = Object.assign({ day: +d }, w); }); });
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
  function bindCommon(root) {
    $all("[data-speak]", root).forEach(function (b) { b.addEventListener("click", function () { speak(b.dataset.speak, b); }); });
    $all("[data-star]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.star, i = S.bookmarks.indexOf(k);
        if (i >= 0) S.bookmarks.splice(i, 1); else S.bookmarks.push(k);
        save(); render();
      });
    });
    $all("[data-tap]", root).forEach(function (b) { b.addEventListener("click", function () { wordPopup(b.dataset.tap); }); });
  }
  function modal(html) {
    $("#modal-root").innerHTML = '<div class="modal-back" id="modal-back"><div class="modal" role="dialog" aria-modal="true">' + html + '<button class="btn block" id="modal-close">Close</button></div></div>';
    $("#modal-close").addEventListener("click", closeModal);
    $("#modal-back").addEventListener("click", function (e) { if (e.target.id === "modal-back") closeModal(); });
  }
  function closeModal() { $("#modal-root").innerHTML = ""; }
  function wordPopup(raw) {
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
    el.innerHTML =
      '<section class="hero"><span class="chip">' + esc(S.plan.currentLevel) + " → " + esc(S.plan.targetLevel) + " · " + c.weeks + ' weeks</span>' +
      "<h1>" + (c.done === 0 ? "Your study plan" : "Continue your plan") + "</h1>" +
      '<p class="muted">Day ' + Math.min(c.done + 1, c.totalLessons) + " of " + c.totalLessons + " · projected finish " + fmtDate(c.projectedFinish) + "</p>" +
      '<div class="progress" aria-label="Progress ' + pct + '%"><i style="width:' + pct + '%"></i></div><p class="small muted">' + pct + "% to " + esc(S.plan.targetLevel) +
      (milestone ? " · next milestone: day " + milestone : "") + "</p>" +
      days.map(function (d) { var cd = curriculumDay(d); return '<a class="btn primary block" href="#/lesson/' + d + '">Day ' + d + ": " + esc(cd ? cd.title : "") + "</a>"; }).join("") +
      '<div class="row"><a class="btn" href="#/flashcards">Cards due: ' + due.queue.length + '</a><a class="btn" href="#/plan">Customize plan</a></div></section>' +
      '<div class="grid">' +
      '<div class="stat"><b>' + S.streak.count + "</b><span>day streak (" + S.streak.freezes + " freezes)</span></div>" +
      '<div class="stat"><b>' + Object.keys(S.cards).length + "</b><span>words in deck</span></div>" +
      '<div class="stat"><b>' + minsToday + "′</b><span>studied today / " + S.plan.minutesPerDay + "′</span></div>" +
      '<div class="stat"><b>' + S.completedDays.length + "</b><span>lessons done</span></div></div>" +
      timerHtml() +
      '<div class="card"><h2>Weekly test</h2><p class="muted">Test yourself on the last 6 lessons, or take a phase mock.</p><div class="row">' +
      '<a class="btn" href="#/test/' + Math.max(1, Math.ceil(Math.max(1, c.done) / 6)) + '">Weekly test</a>' +
      '<a class="btn" href="#/mock/42">A1 mock</a><a class="btn" href="#/mock/84">A2 mock</a><a class="btn" href="#/mock/132">B1 mock</a><a class="btn" href="#/progress">Progress</a></div></div>';
    bindTimer(el);
  }
  var timerState = { left: 0, total: 0, int: null, running: false };
  function timerHtml() {
    var block = Math.max(5, Math.round(S.plan.minutesPerDay / 4));
    return '<div class="card"><h2>Study timer</h2><div class="timer" id="timer-display">' + String(block).padStart(2, "0") + ':00</div>' +
      '<label>Block length (minutes)<input type="number" id="timer-min" min="1" max="180" value="' + block + '"></label>' +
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
      [["intensive", "Intensive 2h"], ["steady", "Steady 1h"], ["light", "Light 30′"], ["custom", "Custom"]].map(function (x) {
        return '<button class="btn' + (p.preset === x[0] ? " primary" : "") + '" data-preset="' + x[0] + '">' + x[1] + "</button>";
      }).join("") + "</div>" +
      '<label>Current level<select id="plan-current">' + opts(LEVEL_ORDER.slice(0, 6), p.currentLevel) + "</select></label>" +
      '<label>Target level<select id="plan-target">' + opts(LEVEL_ORDER.slice(1), p.targetLevel) + "</select></label>" +
      '<label>Duration (weeks)<input type="number" id="plan-weeks" min="1" max="156" value="' + p.durationWeeks + '"></label>' +
      '<label class="check"><input type="checkbox" id="plan-use-end"' + (p.useEndDate ? " checked" : "") + "><span>Use an end date instead</span></label>" +
      '<label>End date<input type="date" id="plan-end" value="' + esc(p.endDate) + '"></label>' +
      '<label>Minutes per day<input type="number" id="plan-min" min="5" max="480" step="5" value="' + p.minutesPerDay + '"></label>' +
      '<label>Study days per week<input type="number" id="plan-days" min="1" max="7" value="' + p.daysPerWeek + '"></label>' +
      '<label>Start date<input type="date" id="plan-start" value="' + esc(p.startDate) + '"></label>' +
      '<button class="btn primary block" id="plan-save">Save plan</button></div>' +
      '<div class="card ' + (c.realistic ? "okbox" : "warn") + '"><h2>Your plan maths</h2>' +
      "<p><b>" + c.totalLessons + "</b> lessons (" + c.levelsInRange.join(" + ") + ") · <b>" + c.lessonsPerDay.toFixed(2) + "</b> lessons/day · " + c.studyDays + " study days</p>" +
      "<p>Hours planned: <b>" + c.hoursPlanned + "h</b> (incl. 1h weekly test) · hours typically needed: <b>" + c.hoursNeeded + "h</b></p>" +
      "<p>Projected finish: <b>" + fmtDate(c.projectedFinish) + "</b></p>" +
      (c.realistic ? '<p class="feedback ok">Realistic pace for ' + esc(p.targetLevel) + ".</p>"
        : '<p class="feedback bad">This pace is likely too light for ' + esc(p.targetLevel) + ". Add minutes/day or weeks — or accept a later finish. The app will still work; the exam date is what moves.</p>") +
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

  function viewCurriculum(el) {
    var html = "<h1>Curriculum</h1><p class='muted'>A1 → B1 + exam prep now; B2/C1/C2 packs plug in later. Lessons unlock in order, finished ones stay open for review.</p>";
    DATA.levels.forEach(function (lv) {
      html += '<div class="card"><div class="row between"><h2 style="margin:0">' + lv.id + "</h2><span class='chip'>" + lv.lessons + " lessons · " + lv.hours + "h</span></div>" +
        (lv.available ? "" : '<p class="muted">Coming soon — the plan engine already counts it; content pack lands when you reach it.</p>') + "</div>";
    });
    var lastPhase = "";
    DATA.curriculum.forEach(function (d) {
      if (d.phase !== lastPhase) { html += "<h2>" + esc(d.phase) + "</h2>"; lastPhase = d.phase; }
      var done = S.completedDays.indexOf(d.day) >= 0, written = !!LESSONS[d.day];
      html += '<div class="lesson-row' + (done ? " done" : written ? "" : " locked") + '">' +
        '<a class="lesson-main" href="#/lesson/' + d.day + '"><span><b>Day ' + d.day + "</b> · " + esc(d.title) +
        (done ? ' <span class="chip done-chip">Completed</span>' : "") +
        '<br><span class="small muted">' + esc(d.grammar) + "</span></span><span>" + (done ? ICON.check : written ? ICON.chevron : '<span class="chip">Soon</span>') + "</span></a>" +
        (written ? '<button type="button" class="btn small" data-' + (done ? "redo" : "complete") + '="' + d.day + '">' + (done ? "Redo" : "Mark complete") + "</button>" : "") +
        "</div>";
    });
    el.innerHTML = html;
    $all("[data-complete]", el).forEach(function (b) {
      b.addEventListener("click", function () { completeLesson(+b.dataset.complete); render(); });
    });
    $all("[data-redo]", el).forEach(function (b) {
      b.addEventListener("click", function () { redoLesson(+b.dataset.redo); render(); });
    });
  }

  function viewMore(el) {
    var items = [["#/profile", "journal", "Profile"], ["#/progress", "chart", "Progress"], ["#/plan", "calendar", "Study plan"], ["#/questions", "help", "Questions"], ["#/bookmarks", "bookmark", "Bookmarks"],
      ["#/search", "search", "Search"], ["#/grammar", "book", "Grammar"], ["#/verbs", "repeat", "Verb trainer"],
      ["#/stats", "chart", "Stats"], ["#/journal", "journal", "Journal"], ["#/settings", "sliders", "Settings"]];
    el.innerHTML = "<h1>More</h1><div class='menu-grid'>" + items.map(function (i) {
      return '<a href="' + i[0] + '"><span aria-hidden="true">' + ICON[i[1]] + "</span>" + i[2] + "</a>";
    }).join("") + "</div>";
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
          '<div class="row"><button class="btn small" data-speak="' + esc(w.de) + '">' + ICON.speaker + ' Word</button>' +
          '<button class="btn small" data-speak="' + esc(w.example) + '">' + ICON.speaker + ' Example</button>' + starBtn("word:" + w.de, w.de) + "</div>" +
          '<label class="small">Note<input type="text" data-word-note="' + esc(w.de) + '" value="' + esc(S.notes["word:" + w.de] || "") + '" placeholder="Your mnemonic…"></label></div>';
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
      '<div class="card"><h2>Exercises</h2><p class="muted" id="ex-score">Score: 0 / ' + lesson.exercises.length + "</p>" +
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
      '<div class="row"><button class="btn primary" id="write-save">Save to journal</button><button class="btn" id="write-model-btn">Show model</button></div>' +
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

    bindCommon(el);
    $all("[data-block]", el).forEach(function (cb) { cb.addEventListener("change", function () { S.blocks[day][cb.dataset.block] = cb.checked; save(); }); });
    $all("[data-word-note]", el).forEach(function (inp) {
      inp.addEventListener("change", function () {
        var v = inp.value.trim(), k = "word:" + inp.dataset.wordNote;
        setNote(k, v);
        save(); toast("Note saved");
      });
    });
    $all("[data-trans]", el).forEach(function (b) {
      b.addEventListener("click", function () { var t = $('[data-trans-text="' + b.dataset.trans + '"]', el); t.hidden = !t.hidden; });
    });
    bindExercises(el, lesson.exercises, { day: day, onScore: function (s) { $("#ex-score", el).textContent = "Score: " + s.right + " / " + lesson.exercises.length + " (" + s.done + " answered)"; } });
    $all("[data-dict]", el).forEach(function (box) {
      var d = lesson.dictation[+box.dataset.dict], fb = $("[data-dict-fb]", box);
      $("[data-dict-check]", box).addEventListener("click", function () {
        var ok = normAnswer($("input", box).value) === normAnswer(d.de);
        if (!box.dataset.counted) { box.dataset.counted = "1"; logActivity("exercises", 1); save(); }
        fb.textContent = ok ? "✓ Genau richtig!" : "✗ Listen again — or tap Show.";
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
          (queue.length ? "All due cards reviewed. Komm morgen wieder!" : "No cards due. Complete a lesson to add words, or add your own below.") +
          '</p><a class="btn primary" href="#/lesson/' + nextLessonDay() + '">Go to lesson</a></div>';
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
            (note ? '<p class="note-line">' + esc(note) + "</p>" : "")
          : '<p class="muted">Tap to reveal</p>') +
        '<button class="btn" data-speak="' + esc(w.de) + '">' + ICON.speaker + ' Listen</button></div>' +
        (flipped ? '<div class="grade-grid">' +
          [["0", "Again"], ["1", "Hard"], ["2", "Good"], ["3", "Easy"]].map(function (g) {
            return '<button class="btn" data-grade="' + g[0] + '">' + g[1] + "</button>";
          }).join("") + "</div>" : "");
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
      }).join("") : '<p class="muted">No notes yet. Add notes inside lessons and word popups.</p>';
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
      }).join("") : '<p class="muted">No questions yet. Use “Ask about this lesson” inside a lesson.</p>') +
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
        (w ? "<p>" + esc(w.en) + (w.example ? "<br>" + esc(w.example) : "") + '</p><button class="btn small" data-speak="' + esc(w.de) + '">' + ICON.speaker + ' Listen</button>' : "") + "</div>";
    }).join("") : '<p class="muted">Nothing saved yet. Use Save on words and grammar cards.</p>');
    bindCommon(el);
  }

  /* ---------- Search / Grammar / Verbs ---------- */
  function viewSearch(el) {
    el.innerHTML = "<h1>Search</h1><label>Word, lesson or grammar (German or English)<input type='search' id='search-q' placeholder='Bahnhof, station, Perfekt…'></label><div id='search-results'><p class='muted'>Start typing…</p></div>";
    var words = allWords();
    $("#search-q", el).addEventListener("input", function () {
      var q = this.value.trim().toLowerCase(), out = $("#search-results", el);
      if (q.length < 2) { out.innerHTML = "<p class='muted'>Start typing…</p>"; return; }
      var wh = Object.keys(words).filter(function (k) { var w = words[k]; return (w.de + " " + w.en).toLowerCase().indexOf(q) >= 0; }).slice(0, 30)
        .map(function (k) { var w = words[k]; return '<div class="card"><b>' + articleHtml(w) + "</b> — " + esc(w.en) + (w.day ? ' <a href="#/lesson/' + w.day + '">Day ' + w.day + "</a>" : " (custom)") +
          ' <button class="btn small" data-speak="' + esc(w.de) + '">' + ICON.speaker + '</button></div>'; }).join("");
      var lh = DATA.curriculum.filter(function (d) { return (d.title + " " + d.grammar).toLowerCase().indexOf(q) >= 0; }).slice(0, 20)
        .map(function (d) { return '<a class="lesson-row" href="#/lesson/' + d.day + '"><span><b>Day ' + d.day + "</b> " + esc(d.title) + '<br><span class="small muted">' + esc(d.grammar) + "</span></span><span>' + ICON.chevron + '</span></a>"; }).join("");
      var gh = DATA.grammarSheets.filter(function (g) { return g.title.toLowerCase().indexOf(q) >= 0; })
        .map(function (g) { return '<div class="card"><a href="#/grammar">' + esc(g.title) + "</a> <span class='chip'>" + g.level + "</span></div>"; }).join("");
      out.innerHTML = (wh + lh + gh) || "<p class='muted'>No matches. Add it as a custom flashcard from Cards.</p>";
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
        : '<p class="muted">No tests yet — take a weekly test from Home.</p>') + "</div>" +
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
      : '<p class="muted">No writing saved yet — writing tasks in lessons save here.</p>') +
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
      (returning
        ? '<button class="btn primary block" id="welcome-back">Continue as ' + esc(u.name) + "</button>" +
          '<p class="small muted">Or update your profile below.</p>'
        : "") +
      '<label>Your name<input type="text" id="welcome-name" autocomplete="name" placeholder="Your name" value="' + esc(u.name || "") + '"></label>' +
      '<label>Email (optional)<input type="text" id="welcome-email" autocomplete="email" placeholder="you@example.com" value="' + esc(u.email || "") + '"></label>' +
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
        : '<p class="muted">No scores yet — weekly tests and mocks are on Home.</p>') + "</div>" +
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
        '<label>Email (optional)<input type="text" id="profile-email" value="' + esc(u.email || "") + '"></label>' +
        '<div class="row"><button class="btn" id="profile-save">Save profile</button>' +
        '<button class="btn" id="profile-signout">Sign out</button></div>' +
        '<p class="small muted">Signing out keeps all progress on this device.</p>';
    } else {
      h += '<p class="muted">No profile yet.</p><a class="btn primary" href="#/welcome">Set up profile</a>';
    }
    h += '<h3>Cloud sync</h3><p class="muted" id="cloud-status">' + esc(cloudStatusText()) + "</p>";
    if (configured && !cloudUser) {
      h += '<button class="btn primary block" id="cloud-google">Sign in with Google</button>' +
        '<label>Email<input type="text" id="cloud-email" autocomplete="email"></label>' +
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
    var st = AUD.status();
    if (!st.supported) return "Audio: speech is not supported in this browser.";
    if (st.germanVoice) return "Audio: German voice ready (" + st.germanVoice.name + ", " + st.germanVoice.lang + "). Tap Test audio — you should hear German.";
    if (st.voicesLoaded) return "Audio: no German voice found on this device yet. On iPhone: Settings > Accessibility > Spoken Content > Voices > German — download one, then reopen this page.";
    return "Audio: loading voices… tap Test audio; if silent, check the silent switch and download a German voice in iOS Settings > Accessibility > Spoken Content > Voices.";
  }
  function viewSettings(el) {
    el.innerHTML = "<h1>Settings</h1>" +
      '<div class="card"><h2>Study plan</h2><p class="muted">' + esc(S.plan.currentLevel) + " → " + esc(S.plan.targetLevel) + ", " + S.plan.minutesPerDay + " min/day, " + S.plan.daysPerWeek + " days/week</p>" +
      '<a class="btn primary" href="#/plan">Customize plan</a></div>' +
      '<div class="card"><h2>App</h2>' +
      '<label>Theme<select id="set-theme"><option value="dark"' + (S.settings.theme === "dark" ? " selected" : "") + '>Dark</option><option value="light"' + (S.settings.theme === "light" ? " selected" : "") + ">Light</option></select></label>" +
      '<label>Font size<input type="number" id="set-font" min="14" max="22" value="' + S.settings.fontSize + '"></label>' +
      '<label>Voice speed (0.6 slow – 1.1 fast)<input type="number" id="set-voice" min="0.6" max="1.1" step="0.05" value="' + S.settings.voiceRate + '"></label>' +
      '<p class="small muted" id="audio-status">' + esc(audioStatusText()) + '</p>' +
      '<div class="row"><button class="btn" id="test-audio" data-speak="Guten Tag! Ich lerne Deutsch in Berlin.">' + ICON.speaker + ' Test audio</button>' +
      '<button class="btn primary" id="set-save">Save settings</button></div></div>' +
      accountHtml() +
      '<div class="card"><h2>Backup</h2><p class="muted">Export a backup file regularly, or use cloud sync above.</p>' +
      '<div class="row"><button class="btn" id="backup-export">Export backup (JSON)</button>' +
      '<label class="btn">Import backup<input type="file" id="backup-import" accept="application/json" hidden></label></div>' +
      '<button class="btn" id="ics">Download daily reminder (.ics)</button></div>' +
      '<div class="card warn"><h2>Reset</h2><p class="muted">Deletes progress, notes, cards and journal in this browser.</p>' +
      '<button class="btn danger" id="reset">Reset everything</button></div>';
    bindCommon(el); bindAccount(el);
    if (AUD.onVoicesChanged) AUD.onVoicesChanged(function () { var a = $("#audio-status", el); if (a) a.textContent = audioStatusText(); });
    $("#set-save", el).addEventListener("click", function () {
      S.settings.theme = $("#set-theme", el).value;
      S.settings.fontSize = Math.min(22, Math.max(14, +$("#set-font", el).value || 17));
      S.settings.voiceRate = Math.min(1.1, Math.max(0.6, +$("#set-voice", el).value || 0.9));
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
    $("#reset", el).addEventListener("click", function () {
      modal("<h2>Reset everything?</h2><p>This deletes all progress in this browser. Export a backup first if unsure.</p>" +
        '<button class="btn danger block" id="reset-yes">Yes, delete everything</button>');
      $("#reset-yes").addEventListener("click", function () {
        S = defaults(); save(); applySettings(); renderHeaderProfile(); closeModal(); location.hash = "#/"; render(); toast("Reset done");
      });
    });
  }

  /* ---------- Router ---------- */
  function render() {
    var hash = location.hash || "#/", parts = hash.replace(/^#\//, "").split("/");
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
      else if (route === "grammar") viewGrammar(el);
      else if (route === "verbs") viewVerbs(el);
      else if (route === "stats") viewStats(el);
      else if (route === "progress") viewProgress(el);
      else if (route === "profile") viewProfile(el);
      else if (route === "journal") viewJournal(el);
      else if (route === "settings") viewSettings(el);
      else if (route === "more") viewMore(el);
      else if (route === "test") { var w = Math.max(1, +parts[1] || 1); viewTest(el, "Weekly test " + w, (w - 1) * 6 + 1, w * 6, 18); }
      else if (route === "mock") { var m = +parts[1] || 42; viewTest(el, (m === 42 ? "A1" : m === 84 ? "A2" : "B1") + " mock exam", Math.max(1, m - 41), m, 30); }
      else viewHome(el);
    } catch (err) {
      el.innerHTML = "<h1>Something went wrong</h1><p class='muted'>" + esc(err.message) + "</p><a class='btn primary' href='#/'>Back home</a>";
    }
    var navMap = { "": "home", curriculum: "curriculum", lesson: "curriculum", flashcards: "flashcards", notes: "notes" };
    var active = navMap[route] || "more";
    $all(".bottom-nav a").forEach(function (a) { a.classList.toggle("active", a.dataset.nav === active); });
    renderHeaderProfile();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);
  applySettings(); save(); render();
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
