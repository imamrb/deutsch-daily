/* Deutsch Daily service worker — bump CACHE on every content push. */
var CACHE = "deutsch-daily-v177";
var ASSETS = ["./", "index.html", "css/styles.css?v=177", "js/grammar-tips.js?v=177", "js/app.js?v=177", "js/store.js?v=177", "js/cloud.js?v=177", "js/firebase-config.js?v=177", "js/srs.js?v=177", "js/audio.js?v=177",
  "js/data/curriculum.js?v=177", "js/data/level-a1.js?v=177", "js/data/level-a2.js?v=177", "js/data/level-b1.js?v=177", "js/data/level-exam.js?v=177", "js/data/wordbank.js?v=177", "js/data/exam.js?v=177", "manifest.webmanifest?v=177", "icon.svg?v=177"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  if (e.request.url.indexOf("version.json") >= 0) return; /* always network */
  /* v172: never ignoreSearch — ?v= stamps must miss the old cache or
     stale app.js is served forever. Navigation is network-first so a
     new index.html (with new stamps) lands immediately; cache is the
     offline fallback only. */
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put("index.html", copy); }); }
      return res;
    }).catch(function () { return caches.match("index.html"); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
