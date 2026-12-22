/* Deutsch Daily service worker — bump CACHE on every content push. */
var CACHE = "deutsch-daily-v136";
var ASSETS = ["./", "index.html", "css/styles.css?v=136", "js/grammar-tips.js?v=136", "js/app.js?v=136", "js/store.js?v=136", "js/cloud.js?v=136", "js/firebase-config.js?v=136", "js/srs.js?v=136", "js/audio.js?v=136",
  "js/data/curriculum.js?v=136", "js/data/level-a1.js?v=136", "js/data/level-a2.js?v=136", "js/data/level-b1.js?v=136", "js/data/level-exam.js?v=136", "js/data/wordbank.js?v=136", "js/data/exam.js?v=136", "manifest.webmanifest?v=136", "icon.svg?v=136"];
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
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
