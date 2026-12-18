/* Deutsch Daily service worker — bump CACHE on every content push. */
var CACHE = "deutsch-daily-v70";
var ASSETS = ["./", "index.html", "css/styles.css", "js/app.js", "js/store.js", "js/cloud.js", "js/firebase-config.js", "js/srs.js", "js/audio.js",
  "js/data/curriculum.js", "js/data/level-a1.js", "js/data/level-a2.js", "js/data/level-b1.js", "js/data/level-exam.js", "js/data/wordbank.js", "js/data/exam.js", "manifest.webmanifest", "icon.svg"];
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
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
