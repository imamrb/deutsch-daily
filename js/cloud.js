/* Deutsch Daily — optional Firebase Auth + Firestore sync.
   Guest/local mode is the default: if js/firebase-config.js exports null,
   or the SDK cannot load (offline), the app works fully without cloud.
   Progress document: Firestore users/{uid} = { state, stateUpdatedAt }.
   Merge on sign-in: union/max-progress, per-record updatedAt (see mergeStates). */
(function (global) {
  "use strict";
  var SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  var status = { configured: false, ready: false, user: null, lastSyncedAt: null, error: null, syncing: false };
  var fb = null; /* {auth, db, authMod, fsMod} */
  var hooks = { getState: null, setState: null, onStatus: null };
  var pushTimer = null;

  function emit() { if (hooks.onStatus) try { hooks.onStatus(status); } catch (e) {} }

  /* ---------- Merge (pure; unit-tested with node) ---------- */
  function newer(a, b) { return String(a || "") >= String(b || "") ? a : b; }
  function mergeRecords(a, b) {
    var map = {};
    (a || []).concat(b || []).forEach(function (rec) {
      if (!rec || !rec.id) return;
      if (!map[rec.id] || String(rec.updatedAt || "") > String(map[rec.id].updatedAt || "")) map[rec.id] = rec;
    });
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (x, y) { return String(x.updatedAt || "") < String(y.updatedAt || "") ? -1 : 1; });
  }
  function mergeStates(local, remote) {
    if (!remote) return local;
    if (!local) return remote;
    var out = JSON.parse(JSON.stringify(local));
    var localNewer = String(local.updatedAt || "") >= String(remote.updatedAt || "");
    var newest = localNewer ? local : remote;
    out.completedDays = Array.from(new Set([].concat(local.completedDays || [], remote.completedDays || []))).sort(function (a, b) { return a - b; });
    out.bookmarks = Array.from(new Set([].concat(local.bookmarks || [], remote.bookmarks || [])));
    out.achievements = Array.from(new Set([].concat(local.achievements || [], remote.achievements || [])));
    (function(){var lg=local.gamification||{},rg=remote.gamification||{},g=JSON.parse(JSON.stringify((lg.xp||0)>=(rg.xp||0)?lg:rg));
      g.xp=Math.max(lg.xp||0,rg.xp||0);g.bestCombo=Math.max(lg.bestCombo||0,rg.bestCombo||0);
      g.revengeCleared=Math.max(lg.revengeCleared||0,rg.revengeCleared||0);
      g.perfectLessons=Array.from(new Set([].concat(lg.perfectLessons||[],rg.perfectLessons||[])));
      g.unlocks=Array.from(new Set([].concat(lg.unlocks||[],rg.unlocks||[])));
      g.xpLog={};[lg.xpLog||{},rg.xpLog||{}].forEach(function(m){Object.keys(m).forEach(function(k){g.xpLog[k]=Math.max(g.xpLog[k]||0,m[k]||0);});});
      g.xpEvents=Object.assign({},rg.xpEvents||{},lg.xpEvents||{});
      out.gamification=g;})();
    out.cards = {};
    [local.cards || {}, remote.cards || {}].forEach(function (cards) {
      Object.keys(cards).forEach(function (k) {
        var cur = out.cards[k], cand = cards[k];
        if (!cur || (cand.reps || 0) > (cur.reps || 0) ||
            ((cand.reps || 0) === (cur.reps || 0) && String(cand.due || "") > String(cur.due || ""))) out.cards[k] = cand;
      });
    });
    out.notes = {}; out.notesMeta = {};
    [local, remote].forEach(function (s) {
      Object.keys(s.notes || {}).forEach(function (k) {
        var t = (s.notesMeta || {})[k] || "";
        if (!(k in out.notes) || t > (out.notesMeta[k] || "")) { out.notes[k] = s.notes[k]; out.notesMeta[k] = t; }
      });
    });
    ["questions", "journal", "customCards", "testScores", "examResults", "speakingSessions", "mistakes", "lessonHistory"].forEach(function (list) {
      out[list] = mergeRecords(local[list], remote[list]);
    });
    /* redo-aware completion: latest history action per day wins over union */
    var latestHist = {};
    (out.lessonHistory || []).forEach(function (h) {
      if (!latestHist[h.day] || String(h.updatedAt || h.at || "") >= String(latestHist[h.day].updatedAt || latestHist[h.day].at || "")) latestHist[h.day] = h;
    });
    out.completedDays = out.completedDays.filter(function (d) {
      return !latestHist[d] || latestHist[d].action === "completed";
    });
    Object.keys(latestHist).forEach(function (d) {
      if (latestHist[d].action === "completed" && out.completedDays.indexOf(+d) < 0) out.completedDays.push(+d);
    });
    out.completedDays.sort(function (a, b) { return a - b; });
    out.activity = {};
    [local.activity || {}, remote.activity || {}].forEach(function (act) {
      Object.keys(act).forEach(function (d) {
        var cur = out.activity[d] || (out.activity[d] = { minutes: 0, lessons: 0, cards: 0, exercises: 0 });
        ["minutes", "lessons", "cards", "exercises"].forEach(function (k) {
          cur[k] = Math.max(cur[k] || 0, (act[d] || {})[k] || 0);
        });
      });
    });
    out.exerciseAttempts = {};
    [local.exerciseAttempts || {}, remote.exerciseAttempts || {}].forEach(function (att) {
      Object.keys(att).forEach(function (d) {
        var cur = out.exerciseAttempts[d], cand = att[d];
        if (!cur || String(cand.updatedAt || "") >= String(cur.updatedAt || "")) out.exerciseAttempts[d] = cand;
      });
    });
    out.studyLog = {};
    [local.studyLog || {}, remote.studyLog || {}].forEach(function (log) {
      Object.keys(log).forEach(function (d) { out.studyLog[d] = Math.max(out.studyLog[d] || 0, log[d] || 0); });
    });
    out.blocks = JSON.parse(JSON.stringify(local.blocks || {}));
    Object.keys(remote.blocks || {}).forEach(function (d) {
      out.blocks[d] = Object.assign({}, out.blocks[d] || {});
      Object.keys(remote.blocks[d]).forEach(function (b) { out.blocks[d][b] = out.blocks[d][b] || remote.blocks[d][b]; });
    });
    var ls = local.streak || {}, rs = remote.streak || {};
    out.streak = String(ls.lastDate || "") >= String(rs.lastDate || "") ? ls : rs;
    out.reviews = { total: Math.max((local.reviews || {}).total || 0, (remote.reviews || {}).total || 0),
                    correct: Math.max((local.reviews || {}).correct || 0, (remote.reviews || {}).correct || 0) };
    /* Debate P0: fields that used to be dropped on merge. */
    out.lessonStepsDone = {};
    [local.lessonStepsDone || {}, remote.lessonStepsDone || {}].forEach(function (m) {
      Object.keys(m).forEach(function (d) {
        out.lessonStepsDone[d] = Array.from(new Set([].concat(
          out.lessonStepsDone[d] || [], Array.isArray(m[d]) ? m[d] : [])))
          .filter(function (i) { return i >= 0 && i < 8; })
          .sort(function (a, b) { return a - b; });
      });
    });
    /* redo wins: a day whose latest history is "redone" keeps no steps */
    Object.keys(latestHist).forEach(function (d) {
      if (latestHist[d].action !== "completed" && out.completedDays.indexOf(+d) < 0 &&
          String(latestHist[d].updatedAt || latestHist[d].at || "") >=
            String((newest.lessonStepsDone ? "" : ""))) {
        /* only clear when neither side still claims the day complete */
        if ((local.completedDays || []).indexOf(+d) < 0 &&
            (remote.completedDays || []).indexOf(+d) < 0) delete out.lessonStepsDone[d];
      }
    });
    out.stepEvidence = {};
    [local.stepEvidence || {}, remote.stepEvidence || {}].forEach(function (m) {
      Object.keys(m).forEach(function (d) {
        var day = out.stepEvidence[d] = out.stepEvidence[d] || {};
        Object.keys(m[d] || {}).forEach(function (step) {
          var v = m[d][step];
          if (v && typeof v === "object") day[step] = Object.assign({}, day[step] || {}, v);
          else if (v) day[step] = true;
        });
      });
    });
    out.knownWords = Array.from(new Set([].concat(local.knownWords || [], remote.knownWords || [])));
    out.lightDays = Object.assign({}, remote.lightDays || {}, local.lightDays || {});
    out.viewPrefs = Object.assign({}, (localNewer ? remote : local).viewPrefs || {},
      (localNewer ? local : remote).viewPrefs || {});
    out.lessonStep = Object.assign({}, (localNewer ? remote : local).lessonStep || {},
      (localNewer ? local : remote).lessonStep || {});
    out.selfRating = Object.assign({}, (localNewer ? remote : local).selfRating || {},
      (localNewer ? local : remote).selfRating || {});
    out.exerciseIndex = {};
    [local.exerciseIndex || {}, remote.exerciseIndex || {}].forEach(function (m) {
      Object.keys(m).forEach(function (d) {
        out.exerciseIndex[d] = Math.max(out.exerciseIndex[d] || 0, m[d] || 0);
      });
    });
    /* v111 word reviews: per-record newer wins (same merge as two tabs) */
    out.srs = (global.DD_SRS && global.DD_SRS.mergeSrs)
      ? global.DD_SRS.mergeSrs(local.srs || {}, remote.srs || {})
      : (newest.srs || local.srs || remote.srs || null);
    out.plan = newest.plan; out.settings = newest.settings;
    out.user = Object.assign({}, newest.user || {});
    if (local.user && local.user.id && !(out.user && out.user.id)) out.user = local.user;
    out.sync = { provider: "firebase", lastSyncedAt: newer((local.sync || {}).lastSyncedAt, (remote.sync || {}).lastSyncedAt) };
    out.version = Math.max(local.version || 1, remote.version || 1);
    out.updatedAt = newer(local.updatedAt, remote.updatedAt);
    return ensureShape(out);
  }

  /* Schema guard: merged/remote state always has every known field. */
  function ensureShape(s) {
    s = s && typeof s === "object" ? s : {};
    ["lessonStepsDone","lessonStep","stepEvidence","viewPrefs","lightDays",
     "exerciseIndex","selfRating","cards","blocks","notes","notesMeta","activity",
     "exerciseAttempts","studyLog"].forEach(function (k) {
      if (!s[k] || typeof s[k] !== "object" || Array.isArray(s[k])) s[k] = {};
    });
    ["completedDays","customCards","questions","bookmarks","mistakes","testScores",
     "examResults","speakingSessions","journal","achievements","lessonHistory",
     "knownWords"].forEach(function (k) { if (!Array.isArray(s[k])) s[k] = []; });
    if (!s.gamification || typeof s.gamification !== "object") s.gamification = { xp: 0 };
    if (!s.streak || typeof s.streak !== "object") s.streak = { count: 0, lastDate: "", freezes: 2 };
    if (!s.reviews || typeof s.reviews !== "object") s.reviews = { total: 0, correct: 0 };
    if (!s.srs || typeof s.srs !== "object" || Array.isArray(s.srs))
      s.srs = { v: 2, migrated: false, backup: null, records: {}, sessions: {},
        newDay: { date: "", keys: [] }, dismissedReviewOn: "",
        lessonWordsDone: {}, lessonBatch: {}, seq: 0 };
    ["records","sessions","lessonWordsDone","lessonBatch"].forEach(function (k) {
      if (!s.srs[k] || typeof s.srs[k] !== "object" || Array.isArray(s.srs[k])) s.srs[k] = {};
    });
    return s;
  }

  /* ---------- Firebase wiring ---------- */
  function init(h) {
    hooks = Object.assign(hooks, h || {});
    if (typeof document === "undefined") return Promise.resolve(status);
    return import("./firebase-config.js?v=111").then(function (cfg) {
      if (!cfg.firebaseConfig) { status.configured = false; emit(); return status; }
      status.configured = true;
      return Promise.all([
        import(SDK + "firebase-app.js"),
        import(SDK + "firebase-auth.js"),
        import(SDK + "firebase-firestore.js")
      ]).then(function (mods) {
        var appMod = mods[0], authMod = mods[1], fsMod = mods[2];
        var app = appMod.initializeApp(cfg.firebaseConfig);
        var auth = authMod.getAuth(app);
        var db;
        try { db = fsMod.initializeFirestore(app, { localCache: fsMod.persistentLocalCache() }); }
        catch (e) { db = fsMod.getFirestore(app); }
        fb = { auth: auth, db: db, authMod: authMod, fsMod: fsMod };
        status.ready = true;
        authMod.onAuthStateChanged(auth, function (user) {
          status.user = user ? { uid: user.uid, name: user.displayName, email: user.email, photo: user.photoURL } : null;
          emit();
          if (user) syncNow().catch(function () {});
        });
        emit();
        return status;
      });
    }).catch(function (err) {
      status.error = "Cloud unavailable (" + (err && err.message ? err.message : "offline") + "). Local mode continues.";
      emit();
      return status;
    });
  }

  function requireFb() {
    if (!fb) return Promise.reject(new Error(status.configured ? "Cloud is still loading or unavailable." : "Cloud sync not configured yet."));
    return Promise.resolve(fb);
  }
  function signInGoogle() {
    return requireFb().then(function (f) {
      return f.authMod.signInWithPopup(f.auth, new f.authMod.GoogleAuthProvider());
    });
  }
  function signInEmail(email, password) {
    return requireFb().then(function (f) { return f.authMod.signInWithEmailAndPassword(f.auth, email, password); });
  }
  function signUpEmail(email, password) {
    return requireFb().then(function (f) { return f.authMod.createUserWithEmailAndPassword(f.auth, email, password); });
  }
  function signOut() {
    return requireFb().then(function (f) { return f.authMod.signOut(f.auth); });
  }

  function docRef(f) { return f.fsMod.doc(f.db, "users", status.user.uid); }
  function push() {
    if (!fb || !status.user || !hooks.getState) return Promise.resolve(false);
    var state = hooks.getState();
    return fb.fsMod.setDoc(docRef(fb), { state: state, stateUpdatedAt: state.updatedAt }, { merge: true })
      .then(function () {
        status.lastSyncedAt = new Date().toISOString();
        if (state.sync) state.sync.lastSyncedAt = status.lastSyncedAt;
        emit(); return true;
      });
  }
  function syncNow() {
    if (!fb || !status.user || !hooks.getState || !hooks.setState) return Promise.resolve(false);
    status.syncing = true; emit();
    return fb.fsMod.getDoc(docRef(fb)).then(function (snap) {
      var remote = snap.exists() ? (snap.data() || {}).state : null;
      if (remote) hooks.setState(mergeStates(hooks.getState(), remote));
      return push();
    }).then(function (ok) { status.syncing = false; status.error = null; emit(); return ok; })
      .catch(function (err) {
        status.syncing = false;
        status.error = "Sync failed: " + (err && err.message ? err.message : err);
        emit(); throw err;
      });
  }
  /* Debounced auto-push after local state changes (signed-in only). */
  function schedulePush() {
    if (!fb || !status.user) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { push().catch(function () {}); }, 4000);
  }

  var api = { init: init, status: status, signInGoogle: signInGoogle, signInEmail: signInEmail,
    signUpEmail: signUpEmail, signOut: signOut, syncNow: syncNow, schedulePush: schedulePush,
    mergeStates: mergeStates, ensureShape: ensureShape };
  global.DD_CLOUD = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
