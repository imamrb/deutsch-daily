/* Deutsch Daily — German TTS + voice recorder (IndexedDB storage).
   TTS notes (iOS Safari + Android Chrome): voices load asynchronously
   (getVoices() is often [] until voiceschanged); synthesis can sit paused;
   cancel() before speak() can swallow the first utterance; Chrome stalls on
   long utterances (~15s) unless resume() is called periodically; Chrome may
   garbage-collect utterances with no JS reference, silently killing speech.
   speak() handles all of these: voice cache + voiceschanged, cancel+resume,
   sentence chunking, no-start watchdog with one retry, resume() keep-alive
   while speaking, and utterance references held until end/error. Utterances
   are created AND spoken synchronously inside the tap handler — never wait
   for voices (async delay loses tap activation on Xiaomi HyperOS/Android;
   speak with lang de-DE + best available voice, voiceschanged fills cache
   for the next tap). Cancel only if speaking/pending, with a short delay
   before re-speaking on Android (cancel-then-speak race). Watchdog/error
   retry once with the default voice (voice=null).
   Voice choice: saved voiceURI if present on this device, else best German
   voice (Google Deutsch / de-DE preferred) — voices differ iOS vs Android. */
(function (global) {
  "use strict";
  var synth = ("speechSynthesis" in global) ? global.speechSynthesis : null;
  var cachedVoices = [];
  var voiceListeners = [];
  var generation = 0; /* increments per speak() call; stale callbacks ignored */
  var lastError = "";
  var isAndroid = /Android/i.test((global.navigator && global.navigator.userAgent) || "");
  var pickedCache = { key: null, voice: null }; /* v81 latency: no getVoices+sort per tap */
  var warmed = false;
  var unlocked = false; /* a tap has started speech (browser gesture gate passed) */

  function loadVoices() {
    if (!synth) return cachedVoices;
    try {
      var v = synth.getVoices() || [];
      if (v.length) cachedVoices = v;
    } catch (e) { /* keep cache */ }
    return cachedVoices;
  }
  function isGerman(v) { return /^de([-_]|$)/i.test(v.lang || "") || /german|deutsch/i.test(v.name || ""); }
  function voiceScore(v) {
    var score = 0;
    if (/^de[-_]DE$/i.test(v.lang || "")) score += 40;
    else if (/^de([-_]|$)/i.test(v.lang || "")) score += 30;
    if (v.localService) score += 60; /* proven pattern: de-DE on-device voice first */
    if (/google deutsch/i.test(v.name || "")) score += 20; /* Android Chrome */
    if (/anna|petra|markus|yannick|helena/i.test(v.name || "")) score += 10; /* iOS German voices */
    if (v.default) score += 2;
    return score;
  }
  function sortedVoices() {
    return loadVoices().slice().sort(function (a, b) {
      var d = (isGerman(b) ? 1 : 0) - (isGerman(a) ? 1 : 0);
      return d || voiceScore(b) - voiceScore(a) || String(a.name).localeCompare(String(b.name));
    });
  }
  function voices() {
    return sortedVoices().map(function (v) {
      return { name: v.name, lang: v.lang, voiceURI: v.voiceURI || v.name, german: isGerman(v), isDefault: !!v.default, localService: !!v.localService };
    });
  }
  function pickVoice(voiceURI, mode) {
    var cacheKey = (mode || "auto") + "|" + (voiceURI || "");
    if (mode !== "random" && pickedCache.key === cacheKey && cachedVoices.length)
      return pickedCache.voice;
    var list = sortedVoices(), i, picked = null;
    if (mode === "random") {
      var de = list.filter(isGerman);
      if (de.length) return de[Math.floor(Math.random() * de.length)];
    }
    if (mode === "specific" && voiceURI) {
      for (i = 0; i < list.length; i++) if ((list[i].voiceURI || list[i].name) === voiceURI) { picked = list[i]; break; }
      /* saved voice not on this device (iOS vs Android differ): fall through */
    }
    if (!picked) for (i = 0; i < list.length; i++) if (isGerman(list[i])) { picked = list[i]; break; }
    if (mode !== "random" && list.length) pickedCache = { key: cacheKey, voice: picked };
    return picked;
  }
  /* v81 latency: prime engine+voices on first user interaction anywhere,
     so first word tap doesn't pay iOS voice-load/engine-start cost.
     Silent utterance (volume 0); real speak() cancels it synchronously. */
  function warmUp(voiceURI, mode) {
    if (warmed || !synth) return;
    warmed = true;
    loadVoices();
    pickVoice(voiceURI, mode === "random" ? "auto" : mode);
    try {
      if (!synth.speaking && !synth.pending &&
          typeof global.SpeechSynthesisUtterance !== "undefined") {
        var u = new global.SpeechSynthesisUtterance(" ");
        u.lang = "de-DE"; u.volume = 0; u.rate = 1;
        var v = pickVoice(voiceURI, mode === "random" ? "auto" : mode);
        if (v) u.voice = v;
        synth.speak(u);
      }
    } catch (e) { /* priming is best-effort */ }
  }
  if (synth) {
    loadVoices();
    var onVoices = function () {
      pickedCache = { key: null, voice: null };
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
  /* v84 dialogue gender voices: name heuristics over German voices,
     cached per gender; pitch-shift fallback if no matching voice. */
  var FEMALE_VOICE = /anna|katja|amala|petra|helena|marlene|vicki|zira|female|frau|google deutsch/i;
  var MALE_VOICE = /stefan|conrad|yannick|markus|klaus|hans|male|herr|david|daniel/i;
  var genderCache = {};
  function genderOfVoice(v) {
    var n = (v && v.name) || "";
    if (MALE_VOICE.test(n)) return "male";
    if (FEMALE_VOICE.test(n)) return "female";
    return null;
  }
  function pickGenderVoice(gender, voiceURI, mode) {
    var de = sortedVoices().filter(isGerman);
    /* v108: a voice the user tapped+saved in the selector is used
       everywhere. In dialogue it speaks its own gender's lines (or
       all lines if its gender is unknown — user choice wins); the
       other gender keeps the best matching voice / pitch shift, so
       Anna and Imam still sound different. */
    if (mode === "specific" && voiceURI) {
      var saved = null;
      for (var j = 0; j < de.length; j++)
        if ((de[j].voiceURI || de[j].name) === voiceURI) { saved = de[j]; break; }
      if (saved && (!genderOfVoice(saved) || genderOfVoice(saved) === gender))
        return { voice: saved, pitchDelta: 0, matched: true, selected: true };
    }
    var key = gender + "|" + de.map(function (v) { return v.name; }).join(",");
    if (genderCache[key]) return genderCache[key];
    var match = null;
    for (var i = 0; i < de.length; i++)
      if (genderOfVoice(de[i]) === gender) { match = de[i]; break; }
    var out = match
      ? { voice: match, pitchDelta: 0, matched: true }
      : { voice: de[0] || null, pitchDelta: gender === "female" ? 0.15 : -0.1, matched: false };
    genderCache[key] = out;
    return out;
  }
  function status(voiceURI, mode) {
    var v = synth ? pickVoice(voiceURI, mode === "random" ? "auto" : mode) : null;
    var savedFound = false;
    if (voiceURI) savedFound = loadVoices().some(function (x) { return (x.voiceURI || x.name) === voiceURI; });
    return {
      supported: !!synth,
      voicesLoaded: cachedVoices.length,
      germanCount: loadVoices().filter(isGerman).length,
      germanVoice: v ? { name: v.name, lang: v.lang, voiceURI: v.voiceURI || v.name, localService: !!v.localService } : null,
      unlocked: unlocked,
      savedVoiceFound: savedFound,
      speaking: !!(synth && synth.speaking),
      pending: !!(synth && synth.pending),
      paused: !!(synth && synth.paused),
      lastError: lastError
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
    var voice, pitchDelta = 0;
    if (opts.gender === "female" || opts.gender === "male") {
      var gv = pickGenderVoice(opts.gender, opts.voiceURI, opts.voiceMode);
      voice = gv.voice; pitchDelta = gv.pitchDelta;
    } else voice = pickVoice(opts.voiceURI, opts.voiceMode);
    var liveUtterances = []; /* hold refs: Chrome GC bug kills unreferenced utterances */
    var keepAlive = null;
    var started = false, finished = 0, retried = false, watchdog = null, queued = false;

    function makeUtterance(chunk, isFirst) {
      var u = new global.SpeechSynthesisUtterance(chunk);
      u.lang = "de-DE";
      u.rate = Math.min(1.5, Math.max(0.5, rate || 0.9));
      u.pitch = Math.min(1.35, Math.max(0.7, (opts.pitch || 1) + pitchDelta));
      u.volume = 1;
      if (voice) u.voice = voice;
      u.onstart = function () {
        if (gen !== generation) return;
        if (!started) { started = true; unlocked = true; lastError = ""; if (watchdog) clearTimeout(watchdog); if (opts.onStart) opts.onStart(); }
      };
      u.onend = function () {
        if (gen !== generation) return;
        finished++;
        if (finished >= chunks.length) { cleanup(); if (opts.onEnd) opts.onEnd(); }
      };
      u.onerror = function (e) {
        if (gen !== generation) return;
        var err = (e && e.error) || "error";
        if (err === "canceled" || err === "interrupted") return; /* superseded */
        lastError = err;
        if (!started && !retried &&
            /synthesis-failed|language-unavailable|voice-unavailable|audio-busy|network/i.test(err)) {
          retried = true; finished = 0; voice = null; /* default voice + lang de-DE */
          try { synth.cancel(); } catch (x) {}
          setTimeout(function () { if (gen === generation && !started) queueAll(); }, isAndroid ? 80 : 0);
          return;
        }
        cleanup();
        if (opts.onError) opts.onError(err);
      };
      return u;
    }
    function cleanup() {
      if (watchdog) clearTimeout(watchdog);
      if (keepAlive) { clearInterval(keepAlive); keepAlive = null; }
      liveUtterances = [];
    }
    function queueAll() { queued = true; armWatchdog();
      liveUtterances = chunks.map(function (chunk, i) { return makeUtterance(chunk, i === 0); });
      liveUtterances.forEach(function (u) { synth.speak(u); });
      /* Chrome long-utterance stall: periodic resume() keep-alive. */
      if (keepAlive) clearInterval(keepAlive);
      keepAlive = setInterval(function () {
        if (gen !== generation) { clearInterval(keepAlive); keepAlive = null; return; }
        try { if (typeof synth.resume === "function") synth.resume(); } catch (e) {}
      }, 5000);
    }
    function startQueue() {
      if (gen !== generation) return;
      try {
        var busy = synth.speaking || synth.pending;
        if (synth.paused && typeof synth.resume === "function") synth.resume();
        if (busy && isAndroid) {
          synth.cancel();
          /* Android/HyperOS only: cancel-then-speak same tick can swallow
             the new utterance; 50ms lets the engine reset. */
          setTimeout(function () {
            if (gen !== generation) return;
            if (typeof synth.resume === "function") synth.resume();
            queueAll();
          }, 50);
        } else {
          if (busy) synth.cancel(); /* iOS: cancel+speak same tick, no timer */
          queueAll(); /* synchronous speak() inside the tap handler */
        }
      } catch (e) { cleanup(); if (opts.onError) opts.onError("exception"); }
    }
    startQueue();
    function armWatchdog() {
    /* Watchdog: iOS sometimes accepts speak() but never starts (paused engine,
       cancel-swallow). Retry once with cancel+resume. */
    if (watchdog) clearTimeout(watchdog);
    watchdog = setTimeout(function () {
      if (gen !== generation || started || retried) return;
      retried = true;
      try {
        synth.cancel();
        if (typeof synth.resume === "function") synth.resume();
        finished = 0;
        voice = null; /* retry with default voice + lang de-DE */
        lastError = "no-start";
        setTimeout(function () { if (gen === generation && !started) queueAll(); }, isAndroid ? 80 : 0);
        watchdog = setTimeout(function () {
          if (gen !== generation || started) return;
          cleanup();
          if (opts.onError) opts.onError("no-start");
        }, 900);
      } catch (e) {
        if (opts.onError) opts.onError("exception");
      }
    }, 600);
    }
    return true;
  }
  /* Tap-to-unlock helper for the Test Audio panel: called synchronously
     inside the tap, loads voices and un-pauses the engine; the test
     utterance itself is what passes the browser gesture gate. */
  function unlock() {
    loadVoices();
    if (synth && synth.paused && typeof synth.resume === "function") {
      try { synth.resume(); } catch (e) {}
    }
    return status();
  }
  function stopSpeaking() {
    generation++;
    if (synth) try { synth.cancel(); } catch (e) {}
  }
  function pauseSpeaking() { if (synth) try { synth.pause(); } catch (e) {} }
  function resumeSpeaking() { if (synth) try { synth.resume(); } catch (e) {} }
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
  global.DD_AUDIO = { speak: speak, warmUp: warmUp, unlock: unlock, stopSpeaking: stopSpeaking, pauseSpeaking: pauseSpeaking, resumeSpeaking: resumeSpeaking, status: status, onVoicesChanged: onVoicesChanged, pickVoice: pickVoice, pickGenderVoice: pickGenderVoice, genderOfVoice: genderOfVoice, voices: voices, splitChunks: splitChunks, startRecorder: startRecorder, saveRecording: saveRecording, listRecordings: listRecordings, deleteRecording: deleteRecording };
})(typeof window !== "undefined" ? window : globalThis);
