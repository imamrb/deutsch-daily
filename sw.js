/* Deutsch Daily service worker — bump CACHE on every content push. */
var CACHE = "deutsch-daily-v143";
var ASSETS = ["./", "index.html", "css/styles.css?v=143", "js/grammar-tips.js?v=143", "js/app.js?v=143", "js/store.js?v=143", "js/cloud.js?v=143", "js/firebase-config.js?v=143", "js/srs.js?v=143", "js/audio.js?v=143",
  "js/data/curriculum.js?v=143", "js/data/level-a1.js?v=143", "js/data/level-a2.js?v=143", "js/data/level-b1.js?v=143", "js/data/level-exam.js?v=143", "js/data/wordbank.js?v=143", "js/data/exam.js?v=143", "manifest.webmanifest?v=143", "icon.svg?v=143"];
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
