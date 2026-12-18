/* Deutsch Daily — German TTS + voice recorder (IndexedDB storage).
   TTS notes (iOS Safari): voices load asynchronously (getVoices() is often []
   until voiceschanged fires); synthesis can sit in a paused state; cancel()
   immediately before speak() can swallow the first utterance; long utterances
   get cut off. The speak() below handles all four: voice cache + voiceschanged,
   cancel+resume, sentence chunking, and a no-start watchdog with one retry.
   Utterances are created synchronously inside the click handler so iOS keeps
   the user-gesture context. */
(function (global) {
  "use strict";
  var synth = ("speechSynthesis" in global) ? global.speechSynthesis : null;
  var cachedVoices = [];
  var voiceListeners = [];
  var generation = 0; /* increments per speak() call; stale callbacks ignored */

  function loadVoices() {
    if (!synth) return cachedVoices;
    try {
      var v = synth.getVoices() || [];
      if (v.length) cachedVoices = v;
    } catch (e) { /* keep cache */ }
    return cachedVoices;
  }
  function pickVoice() {
    var voices = loadVoices();
    var i, v;
    for (i = 0; i < voices.length; i++) { v = voices[i]; if (/^de[-_]DE$/i.test(v.lang || "")) return v; }
    for (i = 0; i < voices.length; i++) { v = voices[i]; if (/^de([-_]|$)/i.test(v.lang || "")) return v; }
    for (i = 0; i < voices.length; i++) { v = voices[i]; if (/german|deutsch/i.test(v.name || "")) return v; }
    return null;
  }
  if (synth) {
    loadVoices();
    var onVoices = function () {
      loadVoices();
      voiceListeners.slice().forEach(function (cb) { try { cb(status()); } catch (e) {} });
    };
    if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", onVoices);
    else synth.onvoiceschanged = onVoices;
    /* Some iOS versions never fire voiceschanged until first use; poll briefly. */
    var polls = 0;
    var poll = setInterval(function () {
      polls++;
      if (loadVoices().length || polls >= 10) { clearInterval(poll); if (cachedVoices.length) onVoices(); }
    }, 300);
  }
  function status() {
    var v = synth ? pickVoice() : null;
    return {
      supported: !!synth,
      voicesLoaded: cachedVoices.length,
      germanVoice: v ? { name: v.name, lang: v.lang } : null
    };
  }
  function onVoicesChanged(cb) { if (typeof cb === "function") voiceListeners.push(cb); }

  function splitChunks(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    var parts = clean.match(/[^.!?…]+[.!?…]+["”']?\s*|[^.!?…]+$/g) || [clean];
    var chunks = [];
    parts.forEach(function (p) {
      p = p.trim();
      while (p.length > 180) {
        var cut = p.lastIndexOf(", ", 180);
        if (cut < 60) cut = p.lastIndexOf(" ", 180);
        if (cut < 60) cut = 180;
        chunks.push(p.slice(0, cut + 1).trim());
        p = p.slice(cut + 1).trim();
      }
      if (p) chunks.push(p);
    });
    return chunks;
  }

  function speak(text, rate, opts) {
    opts = opts || {};
    if (!synth || typeof global.SpeechSynthesisUtterance === "undefined") {
      if (opts.onError) opts.onError("unsupported");
      return false;
    }
    var chunks = splitChunks(text);
    if (!chunks.length) return false;
    var gen = ++generation;
    var voice = pickVoice(); /* may be null: lang de-DE still set, OS picks */
    var started = false, finished = 0, retried = false, watchdog = null;

    function makeUtterance(chunk, isFirst) {
      var u = new global.SpeechSynthesisUtterance(chunk);
      u.lang = "de-DE";
      u.rate = Math.min(1.1, Math.max(0.5, rate || 0.9));
      u.pitch = 1;
      u.volume = 1;
      if (voice) u.voice = voice;
      u.onstart = function () {
        if (gen !== generation) return;
        if (!started) { started = true; if (watchdog) clearTimeout(watchdog); if (opts.onStart) opts.onStart(); }
      };
      u.onend = function () {
        if (gen !== generation) return;
        finished++;
        if (finished >= chunks.length && opts.onEnd) opts.onEnd();
      };
      u.onerror = function (e) {
        if (gen !== generation) return;
        var err = (e && e.error) || "error";
        if (err === "canceled" || err === "interrupted") return; /* superseded */
        if (watchdog) clearTimeout(watchdog);
        if (opts.onError) opts.onError(err);
      };
      return u;
    }
    function queueAll() {
      chunks.forEach(function (chunk, i) { synth.speak(makeUtterance(chunk, i === 0)); });
    }
    try {
      /* Clear any stuck/paused queue, then speak synchronously in the gesture. */
      if (synth.speaking || synth.pending || synth.paused) synth.cancel();
      if (typeof synth.resume === "function") synth.resume();
      queueAll();
    } catch (e) {
      if (opts.onError) opts.onError("exception");
      return false;
    }
    /* Watchdog: iOS sometimes accepts speak() but never starts (paused engine,
       cancel-swallow). Retry once with cancel+resume. */
    watchdog = setTimeout(function () {
      if (gen !== generation || started || retried) return;
      retried = true;
      try {
        synth.cancel();
        if (typeof synth.resume === "function") synth.resume();
        finished = 0;
        voice = pickVoice();
        queueAll();
        watchdog = setTimeout(function () {
          if (gen !== generation || started) return;
          if (opts.onError) opts.onError("no-start");
        }, 900);
      } catch (e) {
        if (opts.onError) opts.onError("exception");
      }
    }, 600);
    return true;
  }
  function stopSpeaking() {
    generation++;
    if (synth) try { synth.cancel(); } catch (e) {}
  }
  /* IndexedDB recordings store */
  function openDb() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) { reject(new Error("IndexedDB unavailable")); return; }
      var req = global.indexedDB.open("deutschdaily", 1);
      req.onupgradeneeded = function () { req.result.createObjectStore("recordings", { keyPath: "id", autoIncrement: true }); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function saveRecording(blob, meta) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction("recordings", "readwrite");
        var req = tx.objectStore("recordings").add(Object.assign({ blob: blob, date: new Date().toISOString() }, meta || {}));
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }
  function listRecordings() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var req = db.transaction("recordings").objectStore("recordings").getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    }).catch(function () { return []; });
  }
  function deleteRecording(id) {
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var req = db.transaction("recordings", "readwrite").objectStore("recordings").delete(id);
        req.onsuccess = req.onerror = function () { resolve(); };
      });
    }).catch(function () {});
  }
  /* Recorder: returns {stop():Promise<Blob>} or throws with friendly message */
  function startRecorder() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      return Promise.reject(new Error("Recording is not supported in this browser. Read the model aloud instead."));
    }
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var chunks = [], rec = new MediaRecorder(stream);
      rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      var stopped = new Promise(function (resolve) {
        rec.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          resolve(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
        };
      });
      rec.start();
      return { stop: function () { rec.stop(); return stopped; } };
    }).catch(function () { throw new Error("Microphone permission denied. Allow mic access, or read the model aloud."); });
  }
  global.DD_AUDIO = { speak: speak, stopSpeaking: stopSpeaking, status: status, onVoicesChanged: onVoicesChanged, pickVoice: pickVoice, splitChunks: splitChunks, startRecorder: startRecorder, saveRecording: saveRecording, listRecordings: listRecordings, deleteRecording: deleteRecording };
})(typeof window !== "undefined" ? window : globalThis);
