/* Deutsch Daily — German TTS + voice recorder (IndexedDB storage). */
(function (global) {
  "use strict";
  function speak(text, rate) {
    if (!("speechSynthesis" in global)) { alert("Speech is not supported in this browser."); return false; }
    try {
      global.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text).replace(/^(der|die|das)\s+/i, "$1 "));
      u.lang = "de-DE"; u.rate = rate || 0.9;
      var voices = global.speechSynthesis.getVoices() || [];
      var de = voices.filter(function (v) { return /^de/i.test(v.lang); })[0];
      if (de) u.voice = de;
      global.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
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
  global.DD_AUDIO = { speak: speak, startRecorder: startRecorder, saveRecording: saveRecording, listRecordings: listRecordings, deleteRecording: deleteRecording };
})(typeof window !== "undefined" ? window : globalThis);
