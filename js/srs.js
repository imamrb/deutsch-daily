/* Deutsch Daily — SM-2 spaced repetition. Pure functions, easily testable. */
(function (global) {
  "use strict";
  var DAY = 86400000;
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function addDays(dateStr, days) {
    var p = dateStr.split("-").map(Number);
    var d = new Date(p[0], p[1] - 1, p[2] + days);
    return todayStr(d);
  }
  function newCard() {
    return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: todayStr(), isNew: true, introducedOn: null };
  }
  /* grade: 0 Again, 1 Hard, 2 Good, 3 Easy */
  function grade(card, g, today) {
    today = today || todayStr();
    var c = Object.assign({}, card);
    if (c.isNew && !c.introducedOn) c.introducedOn = today;
    c.isNew = false;
    if (g === 0) {
      c.lapses += 1; c.reps = 0; c.interval = 0;
      c.ease = Math.max(1.3, c.ease - 0.2);
      c.due = today; // relearn today
    } else {
      var q = g + 2; // Hard=3 Good=4 Easy=5 for SM-2 ease update
      c.ease = Math.max(1.3, c.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
      c.reps += 1;
      if (c.reps === 1) c.interval = g === 3 ? 3 : 1;
      else if (c.reps === 2) c.interval = g === 1 ? 3 : 6;
      else c.interval = Math.max(1, Math.round(c.interval * c.ease * (g === 1 ? 0.7 : g === 3 ? 1.3 : 1)));
      c.due = addDays(today, c.interval);
    }
    c.lastGrade = g; c.lastReviewed = today;
    return c;
  }
  function dueCards(cards, today, caps) {
    today = today || todayStr();
    caps = caps || {};
    var maxNew = caps.maxNew == null ? 15 : caps.maxNew;
    var maxReview = caps.maxReview == null ? 120 : caps.maxReview;
    var introducedToday = 0;
    Object.keys(cards).forEach(function (k) { if (cards[k].introducedOn === today) introducedToday++; });
    var reviews = [], fresh = [];
    Object.keys(cards).forEach(function (k) {
      var c = cards[k];
      if (c.isNew) fresh.push(k);
      else if (c.due <= today) reviews.push(k);
    });
    reviews.sort(function (a, b) { return cards[a].due < cards[b].due ? -1 : 1; });
    return {
      queue: reviews.slice(0, maxReview).concat(fresh.slice(0, Math.max(0, maxNew - introducedToday))),
      reviewCount: Math.min(reviews.length, maxReview),
      newCount: Math.min(fresh.length, Math.max(0, maxNew - introducedToday)),
      totalDue: reviews.length + fresh.length
    };
  }
  global.DD_SRS = { todayStr: todayStr, addDays: addDays, newCard: newCard, grade: grade, dueCards: dueCards, DAY: DAY };
  if (typeof module !== "undefined" && module.exports) module.exports = global.DD_SRS;
})(typeof window !== "undefined" ? window : globalThis);
