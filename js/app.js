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
  function levelLabel(l) { return l === "basic" ? "Basic" : l; } /* stored value stays "basic" */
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
    arrowL: '<span class="arr-badge arr-l" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H6.5"/><path d="m11.5 6-6 6 6 6"/></svg></span>',
    arrowR: '<span class="arr-badge arr-r" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h12.5"/><path d="m12.5 6 6 6-6 6"/></svg></span>',
    check: ic('<path d="m4.5 12.5 5 5L19.5 7"/>'),
    sprout: ic('<path d="M12 21v-8"/><path d="M12 13c0-3.5-2.5-6-7-6 0 4.5 2.5 7 7 6z"/><path d="M12 10c0-3 2-5 6-5 0 3.8-2 6-6 5z"/>'),
    calendar: ic('<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
    help: ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.6V14"/><circle cx="12" cy="17.2" r=".4" fill="currentColor"/>'),
    bookmark: ic('<path d="M7 4h10v16l-5-3.6L7 20z"/>'),
    bookmarkFill: ic('<path d="M7 4h10v16l-5-3.6L7 20z"/>', true),
    search: ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>'),
    book: ic('<path d="M12 6c-1.8-1.5-4.2-2-8-2v14c3.8 0 6.2.5 8 2 1.8-1.5 4.2-2 8-2V4c-3.8 0-6.2.5-8 2z"/><path d="M12 6v14"/>'),
    repeat: ic('<path d="m17 3.5 3.5 3.5L17 10.5"/><path d="M20.5 7H8a4 4 0 0 0-4 4"/><path d="m7 20.5-3.5-3.5L7 13.5"/><path d="M3.5 17H16a4 4 0 0 0 4-4"/>'),
    chart: ic('<path d="M4 4v16h16"/><path d="M8.5 16v-5M12.5 16V8M16.5 16v-8"/>'),
    journal: ic('<path d="M6 3.5h13v17H6z"/><path d="M6 3.5v17M9.5 8h6M9.5 12h6"/>'),
    note: ic('<path d="M12 20h8"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>'),
    sliders: ic('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>'),
    info: ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".4" fill="currentColor"/>'),
    dots: ic('<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>'),
    clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'),
    mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
    list: ic('<path d="M9 6h11M9 12h11M9 18h11"/><path d="m4 6 1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'),
    chat: ic('<path d="M4 5h16v11H9l-5 4z"/>'),
    headphones: ic('<path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/>'),
    flag: ic('<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>'),
    layers: ic('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
    play: ic('<path d="M7 4.5v15l13-7.5z"/>', true),
    pause: ic('<path d="M7 4.5h3.5v15H7zM13.5 4.5H17v15h-3.5z"/>', true),
    stop: ic('<rect x="6" y="6" width="12" height="12" rx="2"/>', true),
    pencil: ic('<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m13.5 6.5 3 3"/>'),
    x: ic('<path d="m6 6 12 12M18 6 6 18"/>'),
    alert: ic('<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4"/><circle cx="12" cy="17.2" r=".4" fill="currentColor"/>'),
    flame: ic('<path d="M12 3c1 3-2.5 4.5-2.5 7a2.5 2.5 0 0 0 5 0c0-1-.5-1.8-1-2.5 2 1.2 3.5 3.2 3.5 5.5a5 5 0 0 1-10 0C7 8.5 11 6.5 12 3z"/>'),
    target: ic('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>')
  };
  /* Declutter patterns (owner rule): explanations live behind an (i)
     popover / <details>, status is a badge, secondary actions in a sheet. */
  function infoBtn(text, label) {
    return '<button type="button" class="info-btn" data-info="' + esc(text) + '" aria-label="About: ' +
      esc(label || "this") + '" aria-haspopup="dialog">' + ICON.info + "</button>";
  }
  function showInfo(text, label) {
    closeInfo(); var tt = $("#toast"); if (tt) tt.classList.remove("show");
    var pop = document.createElement("div");
    pop.className = "info-pop"; pop.id = "info-pop";
    pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", label || "Info");
    var title = String(label || "Info").replace(/^About:\s*/i, "");
    pop.innerHTML = '<div class="pop-head"><span class="pop-icon pop-icon-info" aria-hidden="true">' + ICON.info + '</span>' +
      '<b class="pop-title">' + esc(title) + '</b>' +
      '<button type="button" class="pop-close" id="info-close" aria-label="Close">' + ICON.x + '</button></div>' +
      '<p class="pop-body">' + esc(text) + "</p>";
    document.body.appendChild(pop);
    pop.querySelector("#info-close").addEventListener("click", closeInfo);
    pop.querySelector("#info-close").focus({ preventScroll: true });
  }
  function closeInfo() { var p = document.getElementById("info-pop"); if (p) p.remove(); }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeInfo(); });
  document.addEventListener("click", function (e) {
    var ib = e.target.closest && e.target.closest("[data-info]");
    if (ib && !ib.dataset.infoBound) { showInfo(ib.dataset.info, ib.getAttribute("aria-label")); return; }
    var p = document.getElementById("info-pop");
    if (p && !p.contains(e.target) && !e.target.closest("[data-info]")) closeInfo();
  });
  function ringHtml(pct, label) {
    var c = 2 * Math.PI * 20, off = c * (1 - Math.min(100, Math.max(0, pct)) / 100);
    return '<span class="ring" role="img" aria-label="' + esc(label || pct + "%") + '">' +
      '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="ring-bg" cx="24" cy="24" r="20"/>' +
      '<circle class="ring-fg" cx="24" cy="24" r="20" stroke-dasharray="' + c.toFixed(1) +
      '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg><b>' + pct + "%</b></span>";
  }


  /* Persistence via storage adapter (js/store.js) — cloud sync plugs in behind it. */
  var STORE = window.DD_STORE;
  function defaults() { return STORE.defaults(); }
  var APP_VERSION = "v196";
  /* Add to Home Screen: keep Chrome/Android's install prompt for the
     Welcome step button (never auto-shown). */
  var deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferredInstallPrompt = e;
    var b = document.getElementById("welcome-install");
    var onIphone = document.querySelector('[data-home-platform="iphone"].active');
    if (b && !onIphone) b.hidden = false;
  });
  window.addEventListener("appinstalled", function () { deferredInstallPrompt = null; });
  /* v60 auto-scroll audit (owner): never leave a button/text half-clipped
     under the sticky header. ensureVisible scrolls the MINIMUM needed and
     only when the element is outside the safe area between the sticky
     header bottom and the bottom nav top. */
  function stickyTop() {
    var t = document.querySelector(".topbar"), y = t ? t.getBoundingClientRect().bottom : 0;
    var ls = document.querySelector(".lesson-steps");
    if (ls && ls.offsetParent !== null) y = Math.max(y, ls.getBoundingClientRect().bottom);
    return y;
  }
  function ensureVisible(el, margin) {
    if (!el) return;
    margin = margin == null ? 14 : margin;
    var r = el.getBoundingClientRect();
    var top = stickyTop() + margin;
    var nav = document.querySelector(".bottom-nav");
    var bottom = (nav && getComputedStyle(nav).display !== "none"
      ? nav.getBoundingClientRect().top : window.innerHeight) - margin;
    if (r.top >= top && r.bottom <= bottom) return; /* already fully visible: no scroll */
    var dy = r.top < top ? r.top - top : r.bottom - bottom;
    window.scrollTo(0, Math.max(0, window.scrollY + dy));
  }
  function focusNoJump(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    ensureVisible(el);
  }
  function pref(k, dflt) { S.viewPrefs = S.viewPrefs || {}; return S.viewPrefs[k] || dflt; }
  function setPref(k, v) { S.viewPrefs = S.viewPrefs || {}; S.viewPrefs[k] = v; save(); }
  var S = STORE.load();
  /* v105 name personalization: lessons are written for Imam (male lead)
     and Anna (female lead). A female learner's name replaces Anna, a
     male learner's name replaces Imam, in titles, dialogues (speaker +
     text), examples and prompts. Ben stays the friend either way, so
     dialogues with both men keep two distinct speakers. Agreement is
     unchanged (same gender). Applied once at load; changing the name
     in Settings reloads. Default: Imam, male. */
  function learnerName() {
    var n = String((S.settings && S.settings.name) || "Imam").trim().split(/\s+/)[0];
    return /^[\p{L}][\p{L}'-]*$/u.test(n) ? n : "Imam";
  }
  /* [code, German name, "aus ..." form, English name, demonym m, demonym f] */
  var COUNTRIES = [
    ["BD","Bangladesch","Bangladesch","Bangladesh","Bangladescher","Bangladescherin"],
    ["DE","Deutschland","Deutschland","Germany","Deutscher","Deutsche"],
    ["IN","Indien","Indien","India","Inder","Inderin"],
    ["PK","Pakistan","Pakistan","Pakistan","Pakistaner","Pakistanerin"],
    ["TR","Türkei","der Türkei","Turkey","Türke","Türkin"],
    ["SY","Syrien","Syrien","Syria","Syrer","Syrerin"],
    ["AF","Afghanistan","Afghanistan","Afghanistan","Afghane","Afghanin"],
    ["UA","Ukraine","der Ukraine","Ukraine","Ukrainer","Ukrainerin"],
    ["PL","Polen","Polen","Poland","Pole","Polin"],
    ["RO","Rumänien","Rumänien","Romania","Rumäne","Rumänin"],
    ["BG","Bulgarien","Bulgarien","Bulgaria","Bulgare","Bulgarin"],
    ["GR","Griechenland","Griechenland","Greece","Grieche","Griechin"],
    ["IT","Italien","Italien","Italy","Italiener","Italienerin"],
    ["ES","Spanien","Spanien","Spain","Spanier","Spanierin"],
    ["FR","Frankreich","Frankreich","France","Franzose","Französin"],
    ["GB","Großbritannien","Großbritannien","the United Kingdom","Brite","Britin"],
    ["US","USA","den USA","the USA","Amerikaner","Amerikanerin"],
    ["RU","Russland","Russland","Russia","Russe","Russin"],
    ["CN","China","China","China","Chinese","Chinesin"],
    ["VN","Vietnam","Vietnam","Vietnam","Vietnamese","Vietnamesin"],
    ["TH","Thailand","Thailand","Thailand","Thailänder","Thailänderin"],
    ["ID","Indonesien","Indonesien","Indonesia","Indonesier","Indonesierin"],
    ["PH","Philippinen","den Philippinen","the Philippines","Filipino","Filipina"],
    ["NP","Nepal","Nepal","Nepal","Nepalese","Nepalesin"],
    ["LK","Sri Lanka","Sri Lanka","Sri Lanka","Sri-Lanker","Sri-Lankerin"],
    ["IR","Iran","dem Iran","Iran","Iraner","Iranerin"],
    ["IQ","Irak","dem Irak","Iraq","Iraker","Irakerin"],
    ["EG","Ägypten","Ägypten","Egypt","Ägypter","Ägypterin"],
    ["MA","Marokko","Marokko","Morocco","Marokkaner","Marokkanerin"],
    ["DZ","Algerien","Algerien","Algeria","Algerier","Algerierin"],
    ["TN","Tunesien","Tunesien","Tunisia","Tunesier","Tunesierin"],
    ["NG","Nigeria","Nigeria","Nigeria","Nigerianer","Nigerianerin"],
    ["GH","Ghana","Ghana","Ghana","Ghanaer","Ghanaerin"],
    ["KE","Kenia","Kenia","Kenya","Kenianer","Kenianerin"],
    ["ET","Äthiopien","Äthiopien","Ethiopia","Äthiopier","Äthiopierin"],
    ["BR","Brasilien","Brasilien","Brazil","Brasilier","Brasilierin"],
    ["MX","Mexiko","Mexiko","Mexico","Mexikaner","Mexikanerin"],
    ["AR","Argentinien","Argentinien","Argentina","Argentinier","Argentinierin"],
    ["CO","Kolumbien","Kolumbien","Colombia","Kolumbianer","Kolumbianerin"],
    ["PE","Peru","Peru","Peru","Peruaner","Peruanerin"],
    ["JP","Japan","Japan","Japan","Japaner","Japanerin"],
    ["KR","Südkorea","Südkorea","South Korea","Südkoreaner","Südkoreanerin"],
    ["AT","Österreich","Österreich","Austria","Österreicher","Österreicherin"],
    ["CH","Schweiz","der Schweiz","Switzerland","Schweizer","Schweizerin"],
    ["NL","Niederlande","den Niederlanden","the Netherlands","Niederländer","Niederländerin"],
    ["SE","Schweden","Schweden","Sweden","Schwede","Schwedin"],
    ["NO","Norwegen","Norwegen","Norway","Norweger","Norwegerin"],
    ["DK","Dänemark","Dänemark","Denmark","Däne","Dänin"],
    ["FI","Finnland","Finnland","Finland","Finne","Finnin"],
    ["PT","Portugal","Portugal","Portugal","Portugiese","Portugiesin"],
    ["HU","Ungarn","Ungarn","Hungary","Ungar","Ungarin"],
    ["CZ","Tschechien","Tschechien","Czechia","Tscheche","Tschechin"],
    ["RS","Serbien","Serbien","Serbia","Serbe","Serbin"],
    ["HR","Kroatien","Kroatien","Croatia","Kroate","Kroatin"],
    ["BA","Bosnien","Bosnien","Bosnia","Bosnier","Bosnierin"],
    ["AL","Albanien","Albanien","Albania","Albaner","Albanerin"],
    ["MM","Myanmar","Myanmar","Myanmar","Myanmarer","Myanmarerin"],
    ["KH","Kambodscha","Kambodscha","Cambodia","Kambodschaner","Kambodschanerin"],
    ["AU","Australien","Australien","Australia","Australier","Australierin"],
    ["CA","Kanada","Kanada","Canada","Kanadier","Kanadierin"]
  ];
  function learnerCountry() {
    var code = (S.settings && S.settings.country) || "BD";
    for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i][0] === code) return COUNTRIES[i];
    return COUNTRIES[0];
  }
  function personalizeString(s) {
    var name = learnerName(), female = S.settings && S.settings.gender === "female";
    var from = female ? "Anna" : "Imam", c = learnerCountry();
    var city = String((S.settings && S.settings.city) || "Berlin").trim() || "Berlin";
    var age = parseInt(S.settings && S.settings.age, 10);
    if (name !== from) {
      s = s.replace(new RegExp("\\b" + from + "s\\b", "g"), name + "s")
           .replace(new RegExp("\\b" + from + "\\b", "g"), name);
    }
    /* Origin: the lead character's home country becomes the learner's. */
    s = female
      ? s.replace(/komme aus Deutschland/g, "komme aus " + c[2])
           .replace(/come from Germany/g, "come from " + c[3])
      : s.replace(/komme aus Bangladesch/g, "komme aus " + c[2])
           .replace(/come from Bangladesh/g, "come from " + c[3]);
    s = s.replace(/wohne in (Berlin|Marzahn)/g, "wohne in " + city)
         .replace(/live in Berlin/g, "live in " + city);
    if (age >= 5 && age <= 110) {
      s = s.replace(/achtundzwanzig Jahre alt/g, age + " Jahre alt")
           .replace(/\b28 years old\b/g, age + " years old");
    }
    return s;
  }
  function personalizeData(root, seen) {
    if (!root || typeof root !== "object") return;
    seen = seen || [];
    if (seen.indexOf(root) >= 0) return;
    seen.push(root);
    Object.keys(root).forEach(function (k) {
      if (typeof root[k] === "string") root[k] = personalizeString(root[k]);
      else personalizeData(root[k], seen);
    });
  }
  personalizeData(LESSONS);
  personalizeData(DATA);
  var storageWarned = false;
  function save() {
    if (!STORE.save(S) && !storageWarned) {
      storageWarned = true;
      toast("Storage is full — progress may not save. Export a backup in Settings.", 8000, "warn");
    }
    if (window.DD_CLOUD) window.DD_CLOUD.schedulePush();
  }
  function setNote(k, v) {
    if (v) { S.notes[k] = v; S.notesMeta[k] = STORE.nowIso(); }
    else { delete S.notes[k]; delete S.notesMeta[k]; }
  }
  function initials(name) {
    return String(name || "G").trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0].toUpperCase(); }).join("") || "G";
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  /* Universal popup system (v82, owner): toast / undo / update / info
     popover / dictionary + confirm sheets / note editor share one
     material, radius, spacing, type and motion (CSS --pop-* tokens).
     Toasts are icon + short text; kind drives the icon tint only. */
  var toastTimer = null;
  function toastKind(msg) {
    msg = String(msg || "");
    if (/Badge|complete|Perfect/i.test(msg)) return "complete";
    if (/offline|muted|failed|not valid|needed|first|must|Time up|No |cannot|unavailable|finish|Skip/i.test(msg)) return "warn";
    if (/saved|added|copied|done|logged|synced|imported|exported|Back online|Undone|reset/i.test(msg)) return "ok";
    return "info";
  }
  function toastIcon(kind) {
    return kind === "xp" ? ICON.starFill : kind === "warn" ? ICON.alert :
      kind === "ok" ? ICON.check : ICON.info;
  }
  function toastHtml(msg, kind) {
    var text = String(msg || "").replace(/^[🎉✓]\s*/, "");
    return '<span class="pop-icon pop-icon-' + kind + '" aria-hidden="true">' + toastIcon(kind) + "</span>" +
      '<span class="pop-text">' + esc(text) + "</span>";
  }
  function showToast(html, ms) {
    var t = $("#toast"); t.innerHTML = html; t.classList.add("show");
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(function () { t.classList.remove("show"); }, ms);
  }
  function toast(msg, ms, kind) { showToast(toastHtml(msg, kind || toastKind(msg)), ms || 2600); }
  function toastAction(msg, label, fn, kind) {
    showToast(toastHtml(msg, kind || toastKind(msg)) +
       '<button type="button" class="toast-action" id="toast-action"' + ">" + esc(label) + "</button>", 6000);
    var b = document.getElementById("toast-action");
    if (b) b.addEventListener("click", function () { $("#toast").classList.remove("show"); fn(); });
  }

  /* Sound effects (owner, Apple-inspired): soft sine/triangle tones,
     short natural decay, gentle envelopes, master compressor so nothing
     clips or startles. No files, no copied sounds. Default on, respects
     Mute + Sound effects toggle + volume. iOS unlock on first tap. */
  var sfxCtx = null, sfxMaster = null;
  function sfxInit() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    if (!sfxCtx) {
      sfxCtx = new AC();
      var comp = sfxCtx.createDynamicsCompressor();
      comp.threshold.value = -24; comp.knee.value = 18; comp.ratio.value = 8;
      comp.attack.value = 0.003; comp.release.value = 0.18;
      sfxMaster = sfxCtx.createGain();
      sfxMaster.connect(comp); comp.connect(sfxCtx.destination);
    }
    if (sfxCtx.state === "suspended") sfxCtx.resume();
    var vol = S.settings && S.settings.soundFxVolume != null ? +S.settings.soundFxVolume : 0.6;
    sfxMaster.gain.value = Math.min(1, Math.max(0, vol)) * 0.6; /* subtle by default (v70) */
    return true;
  }
  function sfxTone(freq, delay, dur, type, peak, glideTo) {
    /* Warm/full body (owner: too hollow): layered triangle fundamental +
       sub-octave + 2nd/3rd harmonics through a gentle lowpass, softer
       attack, longer decay. Layer gains normalised for consistent volume. */
    var t = sfxCtx.currentTime + delay;
    var total = dur * 1.4;
    var lp = sfxCtx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.value = Math.min(3800, Math.max(850, freq * 4)); lp.Q.value = 0.4;
    var g = sfxCtx.createGain();
    var level = peak * 0.62;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.016);          /* softer attack */
    g.gain.exponentialRampToValueAtTime(level * 0.55, t + total * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + total);          /* longer decay */
    lp.connect(g); g.connect(sfxMaster);
    [[1, type || "triangle", 1], [0.5, "sine", 0.55], [2, "sine", 0.26], [3, "sine", 0.09]].forEach(function (layer) {
      var o = sfxCtx.createOscillator(), og = sfxCtx.createGain();
      o.type = layer[1];
      o.frequency.setValueAtTime(freq * layer[0], t);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo * layer[0], t + total);
      og.gain.value = layer[2];
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + total + 0.03);
    });
  }
  function sfxNoise(delay, dur, fromHz, toHz, peak) { /* flip whoosh */
    var t = sfxCtx.currentTime + delay;
    var len = Math.max(1, Math.floor(sfxCtx.sampleRate * dur));
    var buf = sfxCtx.createBuffer(1, len, sfxCtx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = sfxCtx.createBufferSource(); src.buffer = buf;
    var f = sfxCtx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.1;
    f.frequency.setValueAtTime(fromHz, t);
    f.frequency.exponentialRampToValueAtTime(toHz, t + dur);
    var g = sfxCtx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(sfxMaster); src.start(t);
  }
  /* Sound map (v70, owner: not every touch needs sound). Sound marks a
     meaningful outcome only — never navigation or generic taps:
       keep: know / learning (mark + grade), correct / wrong (first answer
             only), complete (new step/lesson/level only), flip (actual
             card flip / answer reveal), toggle (switching ON only, incl.
             bookmark add), undo (rare reversal).
       silent: nav, buttons, list rows, scroll, view toggles, summaries,
             pager, search, audio/TTS, toggle OFF, re-answers, drag start.
     Sounds fire from the action handler (button, swipe and keyboard all
     count once), not pointerdown. Same sound throttled so rapid marking
     or complete+confetti never stacks/repeats. */
  var sfxLast = {}, sfxLastAny = 0;
  function sfx(name, force) { /* force: turning Sound effects ON confirms itself */
    try {
      if (!S.settings || S.settings.muted || (S.settings.soundFx === false && !force)) return;
      var now = Date.now();
      if (now - (sfxLast[name] || 0) < 350 || now - sfxLastAny < 90) return;
      if (!sfxInit()) return;
      sfxLast[name] = now; sfxLastAny = now;
      var T = sfxTone;
      if (name === "toggle") T(740, 0, .08, "triangle", .05, 932);
      else if (name === "flip") { sfxNoise(0, .18, 700, 1900, .04); T(392, .02, .13, "triangle", .026, 587); }
      else if (name === "know") { T(587, 0, .17, "triangle", .065); T(880, .08, .24, "triangle", .05); }
      else if (name === "learning") { T(330, 0, .22, "triangle", .06, 294); T(440, .1, .2, "triangle", .036); }
      else if (name === "correct") { T(523, 0, .15, "triangle", .065); T(659, .08, .17, "triangle", .06); T(880, .16, .24, "triangle", .045); }
      else if (name === "wrong") { T(165, 0, .24, "triangle", .075, 123); T(82, 0, .26, "sine", .05, 69); }
      else if (name === "complete") { [392, 523, 659, 784].forEach(function (f, i) { T(f, i * .09, .3, "triangle", .06); }); T(1175, .36, .34, "triangle", .032); }
      else if (name === "undo") T(494, 0, .13, "triangle", .045, 370);
    } catch (e) {}
  }
  /* Only two pointer-level sounds left (v70): switching a checkbox/radio
     ON (OFF is silent; already-checked radio silent; Mute-on silent) and
     Undo. Everything else sounds from its action handler — see map above.
     Audio/TTS, nav, generic buttons/rows: silent. */
  document.addEventListener("pointerdown", function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest("[data-speak],[data-exam-play],[data-no-sfx]")) return;
    var undo = t.closest("[data-w-undo],[data-fc-undo],[data-fc-list-undo]");
    if (undo) { if (!undo.disabled) sfx("undo"); return; }
    var inp = t.closest("input[type=checkbox],input[type=radio]");
    if (!inp) { var lab = t.closest("label"); if (lab) inp = lab.querySelector("input[type=checkbox],input[type=radio]"); }
    if (inp && !inp.checked && inp.id !== "set-muted") sfx("toggle", inp.id === "set-soundfx");
  }, true);
  /* Focus mode (lesson/exam/speaking): no tab nav, NO Continue pill.
     Navigation = swipe, tappable progress segments/step pills, quiet
     inline "Next: …" link at end of content, arrow keys, ‹ Back in
     header. Maximises readable space; nothing floats over content
     (owner screenshot 18 Dec: floating chevron removed). */
  function stepSegmentsHtml(names, current, done, attr) {
    return '<div class="step-segments" role="group" aria-label="Progress — tap a segment to jump">' +
      names.map(function (n, i) {
        var cls = i === current ? " current" : (done && done.indexOf(i) >= 0) || i < current ? " done" : "";
        return '<button type="button" class="step-seg' + cls + '" ' + attr + '="' + i + '"' +
          (i === current ? ' aria-current="step"' : "") +
          ' aria-label="Go to ' + esc(n) + " (" + (i + 1) + "/" + names.length + ')"><span></span></button>';
      }).join("") + "</div>";
  }
  function swipeHintHtml() {
    if (S.viewPrefs && S.viewPrefs.swipeHintSeen) return "";
    return '<p class="swipe-hint" data-swipe-hint>Swipe for next step' +
      '<button type="button" data-swipe-hint-close aria-label="Dismiss hint">✕</button></p>';
  }
  function bindSwipeHint(root) {
    var b = $("[data-swipe-hint-close]", root);
    if (b) b.addEventListener("click", function () {
      S.viewPrefs = S.viewPrefs || {}; S.viewPrefs.swipeHintSeen = true; save();
      var h = $("[data-swipe-hint]", root); if (h) h.remove();
    });
  }
  function bindStepKeys(onNext, onPrev) {
    if (window.__ddStepKeys) document.removeEventListener("keydown", window.__ddStepKeys);
    window.__ddStepKeys = function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var t = e.target;
      if (t.closest && t.closest("input,textarea,select,[contenteditable],.flip-scene,.modal")) return;
      if (!document.body.classList.contains("focus-mode")) return;
      e.preventDefault();
      if (e.key === "ArrowRight") onNext(); else onPrev();
    };
    document.addEventListener("keydown", window.__ddStepKeys);
  }
  /* guard(dir): return false to block swipe in that direction
     (exercises unanswered, writing in progress, card drag, inputs). */
  function focusSwipe(el, onNext, onPrev, guard) {
    if (window.__ddSwipeEl && window.__ddSwipeHandlers) {
      window.__ddSwipeEl.removeEventListener("touchstart", window.__ddSwipeHandlers[0]);
      window.__ddSwipeEl.removeEventListener("touchmove", window.__ddSwipeHandlers[1]);
      window.__ddSwipeEl.removeEventListener("touchend", window.__ddSwipeHandlers[2]);
    }
    $all(".swipe-edge", el).forEach(function (n) { n.remove(); });
    var indNext = document.createElement("span");
    indNext.className = "swipe-edge next"; indNext.setAttribute("aria-hidden", "true");
    indNext.innerHTML = "Next" + ICON.arrowR;
    var indPrev = document.createElement("span");
    indPrev.className = "swipe-edge prev"; indPrev.setAttribute("aria-hidden", "true");
    indPrev.innerHTML = ICON.arrowL + "Back";
    el.appendChild(indNext); el.appendChild(indPrev);
    var x0 = 0, y0 = 0, ok = false;
    function allowed(dir) { return !guard || guard(dir); }
    function ts(e) {
      var t = e.target;
      ok = !(t.closest && t.closest("input,textarea,select,button,a,details,.flip-scene,.option,.modal,.step-segments"));
      x0 = e.changedTouches[0].clientX; y0 = e.changedTouches[0].clientY;
    }
    function tm(e) {
      if (!ok) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dy) > Math.abs(dx)) { indNext.style.opacity = 0; indPrev.style.opacity = 0; return; }
      indNext.style.opacity = dx < 0 && allowed("next") ? Math.min(1, -dx / 72) : 0;
      indPrev.style.opacity = dx > 0 && allowed("prev") ? Math.min(1, dx / 72) : 0;
    }
    function te(e) {
      indNext.style.opacity = 0; indPrev.style.opacity = 0;
      if (!ok) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 72 && Math.abs(dy) < 56) {
        if (dx < 0 && allowed("next")) onNext();
        else if (dx > 0 && allowed("prev")) onPrev();
      }
    }
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchmove", tm, { passive: true });
    el.addEventListener("touchend", te, { passive: true });
    window.__ddSwipeEl = el; window.__ddSwipeHandlers = [ts, tm, te];
  }
  /* Daily activity log (sync-ready): state.activity[date] = {minutes,lessons,cards,exercises} */
  function activityDay(date) {
    if (!S.activity) S.activity = {};
    var d = date || today();
    if (!S.activity[d]) S.activity[d] = { minutes: 0, lessons: 0, cards: 0, exercises: 0 };
    return S.activity[d];
  }
  function logActivity(field, n) { var a = activityDay(); a[field] = (a[field] || 0) + (n || 1); touchStreak(); }
  function recordHistory(day, action) {
    if (!S.lessonHistory) S.lessonHistory = [];
    S.lessonHistory.push(STORE.stamp({ day: day, action: action, at: today() }));
  }
  /* v162 (owner): marking a lesson complete adds its words to
     Learning in Cards — enrolled step 0, due tomorrow. Words already
     quiz-scored keep their state; never a duplicate record. */
  function enrollLessonWords(day) {
    var lesson = LESSONS[day], added = 0;
    if (!lesson || !lesson.words) return 0;
    lesson.words.forEach(function (w) {
      var e = enrichWord(w, day), k = SRS.keyFor(e);
      if (srs().records[k] || recordForWord(e)) return;
      var rec = SRS.newRecord(e, today(), 0, addDaysStr(today(), 1));
      rec.enrolledBy = "lesson";
      srs().records[k] = rec;
      added++;
    });
    if (added) touchSrs();
    return added;
  }
  function completeLesson(day, opts) {
    opts = opts || {};
    var wasDone = S.completedDays.indexOf(day) >= 0;
    var added = 0;
    if (window.DD_WORDBANK) added = enrollLessonWords(day);
    else loadWordbank().then(function () {
      /* Word bank first, so part of speech (and the SRS key) matches
         the Words quiz exactly. */
      var n = enrollLessonWords(day);
      if (n) { save(); toast(n + " words added to Cards · due tomorrow", 3600); }
    });
    if (!wasDone) { S.completedDays.push(day); S.completedDays.sort(function (a, b) { return a - b; }); }
    S.blocks[day] = S.blocks[day] || {};
    ["core", "cards", "listen", "speak"].forEach(function (b) { S.blocks[day][b] = true; });
    recordHistory(day, "completed");
    logActivity("lessons", 1);
    if (!wasDone) { var att=(S.exerciseAttempts||{})[day]; var perfect=att&&att.total&&att.right===att.total;
      if (perfect && game().perfectLessons.indexOf(day)<0) game().perfectLessons.push(day); }
    touchStreak(); checkAchievements(); save();
    if (!opts.quiet) {
      toast("Day " + day + " complete" + (added ? " · " + added + " words added to Cards" : ""), 3600);
    }
    return added;
  }
  function redoLesson(day, opts) {
    opts = opts || {};
    S.completedDays = S.completedDays.filter(function (d) { return d !== day; });
    if (S.lessonStepsDone) delete S.lessonStepsDone[day];
    if (S.srs) { delete S.srs.lessonWordsDone[day]; delete S.srs.lessonBatch[day]; }
    S.blocks[day] = {};
    if (S.exerciseAttempts) delete S.exerciseAttempts[day];
    S.mistakes = S.mistakes.filter(function (m) { return m.day !== day; });
    recordHistory(day, "redone");
    save();
    if (!opts.quiet) {
      toast("Day " + day + " reset — ready to redo (notes kept)", 3600);
    }
  }
  function today() { return SRS.todayStr(); }
  function fmtDate(s) { if (!s) return "—"; var p = s.split("-"); return p[2] + "." + p[1] + "." + p[0]; }
  function addDaysStr(s, n) { return SRS.addDays(s, n); }
  function daysBetween(a, b) { var pa = a.split("-").map(Number), pb = b.split("-").map(Number); return Math.round((new Date(pb[0], pb[1] - 1, pb[2]) - new Date(pa[0], pa[1] - 1, pa[2])) / 86400000); }
  function audioHint() {
    var ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return "Audio could not play. Check the silent switch / volume. Download a German voice: open Settings, search \u201cRead & Speak\u201d (older iPhone: \u201cSpoken Content\u201d), tap Voices > German. Then tap again.";
    if (/Android/i.test(ua)) return "Audio could not play. Check media volume. Download the German voice in Settings — search Settings for \u201cText-to-speech\u201d, pick Google\u2019s engine, then Install voice data > Deutsch. Then tap again. Help: Settings \u2192 Audio \u2192 Test sound.";
    return "Audio could not play. Check volume and that a German text-to-speech voice is installed on this device, then tap again.";
  }
  var activeSpeakBtn = null;
  /* v81: warm TTS voices/engine on first touch anywhere (silent prime),
     so word-audio tap plays instantly instead of paying iOS load cost. */
  document.addEventListener("pointerdown", function () {
    if (AUD.warmUp) AUD.warmUp(S.settings.voiceURI, S.settings.voiceMode);
  }, { once: true, capture: true, passive: true });
  function speakerGender(name) {
    if (name && name === learnerName()) return S.settings.gender === "female" ? "female" : "male";
    if (/^(anna|maria|lena|sara|julia|laura|emma|mia|frau|mutter|oma|schwester|lehrerin|verkäuferin|ärztin)/i.test(name || "")) return "female";
    if (/^(ben|imam|tom|max|paul|jonas|lukas|herr|vater|opa|bruder|lehrer|verkäufer|arzt)/i.test(name || "")) return "male";
    return null;
  }
  function speak(text, btn, gender) {
    if (S.settings.muted) { toast("Audio is muted — turn it on in Settings → Audio."); return; }
    if (btn && btn === activeSpeakBtn && btn.classList.contains("playing")) {
      AUD.stopSpeaking(); btn.classList.remove("playing"); btn.removeAttribute("aria-pressed");
      activeSpeakBtn = null; return; /* tap again to stop */
    }
    if (activeSpeakBtn) { activeSpeakBtn.classList.remove("playing"); activeSpeakBtn.removeAttribute("aria-pressed"); }
    activeSpeakBtn = btn || null;
    if (btn) { btn.classList.add("playing"); btn.setAttribute("aria-pressed", "true"); }
    var safety = null;
    function done() {
      if (safety) clearTimeout(safety);
      if (btn) { btn.classList.remove("playing"); btn.removeAttribute("aria-pressed"); }
      if (activeSpeakBtn === btn) activeSpeakBtn = null;
    }
    var ok = AUD.speak(text, S.settings.voiceRate, { voiceURI: S.settings.voiceURI, voiceMode: S.settings.voiceMode, pitch: S.settings.voicePitch, gender: gender || null,
      onStart: function () {},
      onEnd: done,
      onError: function (err) { done(); toast(audioHint() + (err ? " (" + err + ")" : ""), 8000); }
    });
    if (!ok) { done(); toast(audioHint(), 7000); }
    /* Long verb-form sequences outlast 30s at slow rates; keep the
       playing state (tap-again-to-stop) for the whole speech. */
    safety = setTimeout(done, Math.max(30000, String(text).length * 220));
  }
  /* Flipped card back (v110): example on one line where it fits —
     shrink to a readable 15px floor, wrap only when still too long. */
  function fitFlipExample(back) {
    if (!back) return;
    var ex = back.querySelector(".flip-example");
    if (!ex) return;
    ex.classList.add("fit-one-line");
    var size = 17;
    ex.style.fontSize = size + "px";
    while (size > 15 && ex.scrollWidth > ex.clientWidth) {
      size -= 0.5; ex.style.fontSize = size + "px";
    }
    if (ex.scrollWidth > ex.clientWidth) {
      ex.classList.remove("fit-one-line"); ex.style.fontSize = "";
    }
  }
  var THEMES = [["system", "System"], ["light", "Light cream"], ["dark", "Dark soft"],
    ["sepia", "Sepia reading"], ["deutschland", "Deutschland"],
    ["deutschland-nacht", "Deutschland Nacht (default)"], ["contrast", "High contrast"]];
  var THEME_BG = { light: "#FAF6EE", dark: "#1E1C19", sepia: "#F4ECD8", deutschland: "#FBF6EC", "deutschland-nacht": "#12100E", contrast: "#FFFFFF" };
  function themePref() {
    var t = S.settings.theme;
    if (!THEMES.some(function (x) { return x[0] === t; })) t = "system"; /* migrate unknown/legacy */
    return t;
  }
  function resolvedTheme() {
    var t = themePref();
    if (t !== "system") return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  var themeInitDone = false;
  function applySettings() {
    if (!themeInitDone) {
      themeInitDone = true;
      /* New/reset users default to Deutschland Nacht (owner); an explicit
         picker choice is always preserved. */
      if ((!S.user || !S.user.id) && !S.settings.themeExplicit) S.settings.theme = "deutschland-nacht";
      S.settings.voicePitch = 1;
      var presets = [0.5, 0.85, 1, 1.25];
      if (presets.indexOf(+S.settings.voiceRate) < 0)
        S.settings.voiceRate = presets.reduce(function (best, p) {
          return Math.abs(p - S.settings.voiceRate) < Math.abs(best - S.settings.voiceRate) ? p : best; }, 0.85);
    }
    var pref = themePref(), resolved = resolvedTheme();
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePref = pref;
    document.documentElement.dataset.font = fontPref();
    document.documentElement.style.setProperty("--font", S.settings.fontSize + "px");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_BG[resolved]);
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      var name = THEMES.filter(function (x) { return x[0] === pref; })[0][1];
      btn.setAttribute("aria-label", "Theme: " + name + ". Tap to change theme");
    }
  }
  function setTheme(t) { S.settings.theme = t; S.settings.themeExplicit = true; save(); applySettings(); }
  var FONTS = [["system", "System"], ["humanist", "Humanist"],
    ["serif", "Serif reading"], ["rounded", "Rounded"]];
  function fontPref() {
    var f = S.settings.fontFamily;
    return FONTS.some(function (x) { return x[0] === f; }) ? f : "system";
  }
  function setFont(f) { S.settings.fontFamily = f; save(); applySettings(); }
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", function () {
      if (themePref() === "system") applySettings();
    });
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
    var minutesPerDay = Math.min(480, Math.max(5, +plan.minutesPerDay || 30));
    var daysPerWeek = Math.min(7, Math.max(1, +plan.daysPerWeek || 6));
    var totalLessons = 0, hoursNeeded = 0, done = 0, remaining = 0, remainingHours = 0;
    /* Count progress inside the chosen range only, level by level, so
       finishing lessons immediately lowers the weeks left (v180). */
    var offset = 0;
    LEVEL_ORDER.slice(1).forEach(function (lv) {
      var count = levelLessons(lv), hours = LEVEL_HOURS[lv] || 0;
      if (levelsInRange.indexOf(lv) >= 0) {
        var doneIn = S.completedDays.filter(function (d) {
          return d > offset && d <= offset + count;
        }).length;
        totalLessons += count; hoursNeeded += hours; done += doneIn;
        remaining += Math.max(0, count - doneIn);
        remainingHours += count ? hours * Math.max(0, count - doneIn) / count : hours;
      }
      offset += count;
    });
    /* Weeks are calculated, never typed in: remaining guided hours /
       weekly pace (daily minutes + 1h weekly test/review). Changing
       minutes, days/week, levels or completing a lesson changes it. */
    var weeklyHours = (daysPerWeek * minutesPerDay + 60) / 60;
    var weeks = remaining > 0 && weeklyHours > 0 ? Math.ceil(remainingHours / weeklyHours) : 0;
    var lessonsPerWeek = weeks > 0 ? remaining / weeks : 0;
    var lessonsPerDay = lessonsPerWeek / daysPerWeek;
    var studyDays = lessonsPerDay > 0 ? Math.ceil(remaining / lessonsPerDay) : 0;
    var hoursPlanned = Math.round(weeks * weeklyHours);
    var calendarDays = weeks * 7;
    /* Finish date is today + time for the lessons still left at this
       pace (v181) — never start date + a fixed duration. */
    var projectedFinish = addDaysStr(today(), calendarDays);
    var realistic = true;
    return { levelsInRange: levelsInRange, totalLessons: totalLessons, hoursNeeded: hoursNeeded,
      weeks: weeks, weeksLeft: weeks, studyDays: studyDays, hoursPlanned: hoursPlanned,
      lessonsPerDay: lessonsPerDay, lessonsPerWeek: lessonsPerWeek, done: done,
      remaining: remaining, remainingHours: Math.round(remainingHours),
      projectedFinish: projectedFinish, realistic: realistic,
      weeklyHours: weeklyHours, hoursWeeks: weeks };
  }
  /* Weeks a pace honestly needs for a level range (guided hours /
     weekly hours incl. the 1h weekly test). Used when a preset is
     chosen so duration, lessons/day and finish date agree. */
  function honestWeeks(currentLevel, targetLevel, minutesPerDay, daysPerWeek) {
    var ci = LEVEL_ORDER.indexOf(currentLevel), ti = LEVEL_ORDER.indexOf(targetLevel);
    var hours = LEVEL_ORDER.slice(ci + 1, ti + 1).reduce(function (a, l) { return a + (LEVEL_HOURS[l] || 0); }, 0);
    var weekly = (daysPerWeek * minutesPerDay + 60) / 60;
    return Math.max(1, Math.ceil(hours / weekly));
  }
  function nextLessonDay() {
    for (var i = 1; i <= DATA.curriculum.length; i++) if (S.completedDays.indexOf(i) < 0) return i;
    return DATA.curriculum.length;
  }
  /* Weekly test w covers Days (w-1)*6+1..w*6. It is due only once every
     lesson in that block is complete (owner v161) — never as a Today task
     while those lessons are still unfinished. Earliest due, not yet taken. */
  function dueWeeklyTest() {
    for (var w = 1; w * 6 <= DATA.curriculum.length + 5; w++) {
      var from = (w - 1) * 6 + 1, to = Math.min(w * 6, DATA.curriculum.length);
      if (from > DATA.curriculum.length) break;
      var allDone = true;
      for (var d = from; d <= to; d++) if (S.completedDays.indexOf(d) < 0) { allDone = false; break; }
      var taken = (S.testScores || []).some(function (t) { return t.label === "Weekly test " + w; });
      if (allDone && !taken) return w;
    }
    return 0;
  }
  /* Next weekly test not yet taken (v172): Today always shows a Test
     row — Due when its block is complete, otherwise when it unlocks. */
  function nextWeeklyTest() {
    for (var w = 1; (w - 1) * 6 < DATA.curriculum.length; w++) {
      var taken = (S.testScores || []).some(function (t) { return t.label === "Weekly test " + w; });
      if (!taken) return { week: w, afterDay: Math.min(w * 6, DATA.curriculum.length) };
    }
    return null;
  }
  /* Last lesson completed today (owner v165): the Today Lesson row
     shows that lesson, not the next one, and opens its lesson tree.
     History is the source; a lesson redone after completing no longer
     counts. Old data without history falls back to highest completed. */
  function lastCompletedLessonToday() {
    var last = 0;
    (S.lessonHistory || []).forEach(function (h) {
      if (h && h.at === today() && h.action === "completed" &&
          S.completedDays.indexOf(h.day) >= 0) last = h.day;
    });
    if (last) return last;
    return S.completedDays.length ? Math.max.apply(null, S.completedDays) : 0;
  }
  function todaysLessons() {
    var c = planCalc(), n = Math.max(1, Math.round(c.lessonsPerDay)), out = [], start = nextLessonDay();
    for (var i = 0; i < n && start + i <= DATA.curriculum.length; i++) out.push(start + i);
    return out;
  }
  function curriculumDay(day) { return DATA.curriculum.filter(function (d) { return d.day === day; })[0]; }
  /* Canonical vocabulary (js/data/wordbank.js, lazy-loaded): one word/example
     set shared with derwortschatz.com. Lesson words are enriched from it so
     lesson, flashcard, dictionary and wordbank show the same example. */
  var wordbankPromise = null;
  function canonicalWord(w) {
    return {
      de: (w.a ? w.a + " " : "") + w.d, article: w.a || null,
      plural: w.p ? "die " + w.p : null, en: w.e, emoji: w.m || "",
      example: w.xd || "", exampleEn: w.xe || "", note: w.note || "",
      verbForms: w.v || null, type: w.type, level: w.level, tags: w.tags || [], group: (w.tags || [])[0] || ""
    };
  }
  function loadWordbank() {
    if (window.DD_WORDBANK) return Promise.resolve(window.DD_WORDBANK);
    if (!wordbankPromise) {
      wordbankPromise = new Promise(function (resolve) {
        var sc = document.createElement("script");
        sc.src = "js/data/wordbank.js?v=" + APP_VERSION.slice(1);
        sc.onload = function () { personalizeData(window.DD_WORDBANK); applyCanonical(); resolve(window.DD_WORDBANK || { words: [], groups: [] }); };
        sc.onerror = function () { resolve({ words: [], groups: [] }); };
        document.head.appendChild(sc);
      });
    }
    return wordbankPromise;
  }
  function canonicalMap() {
    var map = {};
    if (window.DD_WORDBANK) window.DD_WORDBANK.words.forEach(function (w) {
      var c = canonicalWord(w); map[c.de.toLowerCase()] = c; map[w.d.toLowerCase()] = c;
    });
    return map;
  }
  function applyCanonical() {
    var map = canonicalMap();
    Object.keys(LESSONS).forEach(function (d) {
      LESSONS[d].words.forEach(function (w) {
        var c = map[w.de.toLowerCase()] || map[w.de.replace(/^(der|die|das)\s+/i, "").toLowerCase()];
        if (c) { w.example = c.example; w.exampleEn = c.exampleEn; w.emoji = c.emoji || w.emoji; w.en = c.en; if (c.plural) w.plural = c.plural; w.note = c.note; w.verbForms = c.verbForms; }
      });
    });
  }
  function allWords() {
    var map = canonicalMap();
    Object.keys(LESSONS).forEach(function (d) {
      LESSONS[d].words.forEach(function (w) {
        var k = w.de.toLowerCase(), c = map[k];
        map[k] = Object.assign({}, c || {}, w, { day: +d, example: (c && c.example) || w.example, exampleEn: (c && c.exampleEn) || w.exampleEn, note: (c && c.note) || w.note, verbForms: (c && c.verbForms) || w.verbForms });
      });
    });
    S.customCards.forEach(function (w) { map[w.de.toLowerCase()] = Object.assign({ custom: true }, w); });
    return map;
  }
  /* ---------- Word reviews (v111): one system, lesson Words + Cards ----------
     Learn batches of 5, then a quiz. Only the first attempt of a word
     on a day moves its schedule (js/srs.js); viewing or skipping a
     learn card enrols nothing. Know/Learning buttons
     are gone: status dots elsewhere only display this state. */
  function srs() {
    if (!S.srs || typeof S.srs !== "object") S.srs = SRS.emptySrs();
    ["records", "sessions", "lessonWordsDone", "lessonBatch"].forEach(function (k) {
      if (!S.srs[k] || typeof S.srs[k] !== "object") S.srs[k] = {};
    });
    if (!S.srs.newDay || !Array.isArray(S.srs.newDay.keys)) S.srs.newDay = { date: "", keys: [] };
    return S.srs;
  }
  function touchSrs() { var s = srs(); s.seq = (s.seq || 0) + 1; }
  var posMapCache = null;
  function canonicalPos(de) {
    if (!window.DD_WORDBANK) return null;
    if (!posMapCache) {
      posMapCache = {};
      window.DD_WORDBANK.words.forEach(function (w) {
        var full = ((w.a ? w.a + " " : "") + w.d).toLowerCase();
        if (!posMapCache[full]) posMapCache[full] = w.type;
        if (!posMapCache[w.d.toLowerCase()]) posMapCache[w.d.toLowerCase()] = w.type;
      });
    }
    return posMapCache[String(de).toLowerCase()] ||
      posMapCache[SRS.bareDe(de).toLowerCase()] || null;
  }
  function wordType(w) {
    return SRS.normPos(w.type || canonicalPos(w.de), w.article);
  }
  function enrichWord(w, day) {
    return {
      de: w.de, en: w.en || "", article: w.article || null,
      plural: w.plural || null, emoji: w.emoji || "",
      example: w.example || "", exampleEn: w.exampleEn || "",
      type: wordType(w), level: w.level || (day && LESSONS[day] ? LESSONS[day].level : null),
      day: day || w.day || null, note: w.note || "", verbForms: w.verbForms || null,
      custom: !!w.custom
    };
  }
  function recordForWord(w) {
    var recs = srs().records;
    var exact = recs[SRS.keyFor(enrichWord(w))];
    if (exact) return exact;
    var found = null;
    Object.keys(recs).forEach(function (k) { if (!found && recs[k].de === w.de) found = recs[k]; });
    return found;
  }
  function wordStatus(w) {
    var r = recordForWord(w);
    if (!r) return "";
    return r.state === "mastered" ? "mastered" : "learning";
  }
  function dueKeysToday() { return SRS.dueKeys(srs().records, today()); }
  function enrolledCount() { return Object.keys(srs().records).length; }
  /* One-time migration, after the word bank loads so part of speech is
     right. Backup kept forever; rerun is a no-op. */
  var migrationStarted = false;
  function migrateLegacyIfNeeded(done) {
    if (srs().migrated) { if (done) done(false); return; }
    if (!window.DD_WORDBANK) {
      if (!migrationStarted) {
        migrationStarted = true;
        loadWordbank().then(function () {
          migrationStarted = false;
          migrateLegacyIfNeeded(done);
          if (currentRoute === "" || currentRoute === "flashcards") render();
        });
      }
      return;
    }
    var out = SRS.migrateLegacy(
      { knownWords: S.knownWords || [], cards: S.cards || {} }, today(),
      function (de) { return canonicalPos(de); });
    var s = srs();
    if (!s.backup) s.backup = out.backup;
    Object.keys(out.records).forEach(function (k) {
      if (!s.records[k]) s.records[k] = out.records[k];
    });
    s.migrated = true;
    touchSrs(); save();
    if (done) done(true);
  }
  /* Distractor pool: canonical bank + lesson words + your own words. */
  var poolCache = null, poolCacheWithBank = false;
  function poolWords() {
    if (poolCache && poolCacheWithBank === !!window.DD_WORDBANK) return poolCache;
    var map = {}, dayOf = {};
    Object.keys(LESSONS).forEach(function (d) {
      LESSONS[d].words.forEach(function (w) {
        if (!dayOf[w.de.toLowerCase()]) dayOf[w.de.toLowerCase()] = +d;
      });
    });
    if (window.DD_WORDBANK) window.DD_WORDBANK.words.forEach(function (raw) {
      var w = enrichWord(canonicalWord(raw), dayOf[canonicalWord(raw).de.toLowerCase()] || null);
      map[SRS.keyFor(w)] = w;
    });
    Object.keys(LESSONS).forEach(function (d) {
      LESSONS[d].words.forEach(function (w) {
        var e = enrichWord(w, +d);
        if (!map[SRS.keyFor(e)]) map[SRS.keyFor(e)] = e;
        else if (!map[SRS.keyFor(e)].day) map[SRS.keyFor(e)].day = +d;
      });
    });
    (S.customCards || []).forEach(function (w) {
      var e = enrichWord(Object.assign({ custom: true }, w));
      map[SRS.keyFor(e)] = e;
    });
    poolCache = Object.keys(map).map(function (k) { return map[k]; });
    poolCacheWithBank = !!window.DD_WORDBANK;
    return poolCache;
  }
  function audioOk() {
    if (S.settings.muted || !AUD.status) return false;
    try {
      var st = AUD.status(S.settings.voiceURI, S.settings.voiceMode);
      return !!(st.supported && st.germanCount > 0);
    } catch (e) { return false; }
  }
  function unfinishedSessionKeys() {
    var keys = {};
    Object.keys(srs().sessions).forEach(function (id) {
      var sess = srs().sessions[id];
      if (sess && !sess.done) (sess.keys || []).forEach(function (k) { keys[k] = 1; });
    });
    return keys;
  }
  /* New words for Cards (owner v193): 10 picked at random from the
     full word list filtered to the current study level — not the
     current lesson, and no other selection (not bookmarks/custom
     words first). Same pool as Words browsing: the
     Einbürgerungstest section stays out. Words already in SRS or
     in an unfinished session are skipped, so a batch is always 10
     genuinely new words (fewer only when the level is nearly
     exhausted). Max 10 a day; "Study more" past the cap draws
     another random batch. */
  function newWordsPool() {
    var level = studyLevel();
    var busy = unfinishedSessionKeys(), out = [], seen = {};
    var recs = srs().records, enrolledDe = {};
    Object.keys(recs).forEach(function (k) { enrolledDe[recs[k].de] = 1; });
    function take(w) {
      var e = enrichWord(w, w.day || null), k = SRS.keyFor(e);
      if (!e.en || seen[k] || busy[k] || recs[k] || enrolledDe[e.de]) return;
      seen[k] = 1; out.push(e);
    }
    if (window.DD_WORDBANK && window.DD_WORDBANK.words.length) {
      window.DD_WORDBANK.words.forEach(function (raw) {
        if (raw.level !== level) return;
        if (raw.section === "Leben in Deutschland \uD83C\uDDE9\uD83C\uDDEA") return;
        take(canonicalWord(raw));
      });
    } else {
      /* Word bank failed to load: fall back to this level's lesson
         words (whole level, still not just the current lesson). */
      Object.keys(LESSONS).forEach(function (d) {
        if (LESSONS[d].level !== level) return;
        LESSONS[d].words.forEach(function (w) {
          take(Object.assign({}, w, { day: +d }));
        });
      });
    }
    /* Fisher–Yates shuffle: Study takes the first 10, so the batch
       is a random draw from the level's full list every time. */
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = out[i];
      out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function newCardsLeftToday() {
    var s = srs();
    var used = s.newDay.date === today() ? s.newDay.keys.length : 0;
    return Math.max(0, SRS.MAX_NEW_CARDS_DAY - used);
  }
  function findSession(surface, day) {
    var found = null;
    Object.keys(srs().sessions).forEach(function (id) {
      var sess = srs().sessions[id];
      if (sess && !sess.done && sess.surface === surface &&
          (day == null || sess.day === day)) found = sess;
    });
    return found;
  }
  function saveSession(sess) {
    sess.updatedAt = STORE.nowIso();
    srs().sessions[sess.id] = sess;
    touchSrs(); save();
  }
  function createSession(opts) {
    /* opts: kind learn|review, surface lesson|cards, day, batchIndex,
       batchCount, words[], xpKey, practice */
    var words = {}, keys = [], pool = poolWords(), canAudio = audioOk();
    opts.words.forEach(function (w) {
      var e = enrichWord(w, w.day || opts.day || null), k = SRS.keyFor(e);
      if (words[k]) return;
      words[k] = e; keys.push(k);
    });
    var sess = {
      id: opts.surface + ":" + opts.kind + ":" + today() + ":" +
        SRS.hash(keys.join("|") + "|" + Date.now()).toString(36),
      kind: opts.kind, surface: opts.surface, day: opts.day || null,
      label: opts.label || null, back: opts.back || null,
      batchIndex: opts.batchIndex || 0, batchCount: opts.batchCount || 1,
      keys: keys, words: words,
      phase: opts.kind === "learn" ? "learn" : "quiz",
      learnIdx: 0, skipped: {}, pos: 0, answered: {}, articleDone: {}, wrongByKey: {},
      pendingArticle: null, audioSkips: 0, listeningOff: false,
      xpCorrect: 0, xpKey: opts.xpKey || null, practice: !!opts.practice,
      createdOn: today(), done: false, updatedAt: STORE.nowIso(),
      queue: keys.map(function (k) {
        var w = words[k], rec = recordForWord(w);
        return {
          key: k, requeues: 0,
          variant: opts.kind === "review"
            ? SRS.variantFor(rec, w, today(), { audioOk: canAudio, pool: pool })
            : "normal",
          bonus: SRS.articleBonusFor(w, today())
        };
      })
    };
    saveSession(sess);
    return sess;
  }
  /* Study a filtered Words/Verbs selection in Cards (owner v185):
     due first, then learning, then new; mastered only if nothing
     else. One batch of 10, same SRS scoring as any Cards session —
     new words enrol when quizzed, due words score, early practice
     keeps its schedule. Explicit choice, like Learn more, so it is
     not blocked by the daily new-words cap. */
  var pendingStudy = null;
  function studyBatch(words) {
    var seen = {}, ranked = [];
    (words || []).forEach(function (w, i) {
      var e = enrichWord(w, w.day || null), k = SRS.keyFor(e);
      if (seen[k] || !e.en) return;
      seen[k] = 1;
      var rec = recordForWord(e);
      var rank = !rec ? 2 : rec.state === "mastered" ? 3 :
        SRS.isDue(rec, today()) ? 0 : 1;
      ranked.push({ w: e, rank: rank, due: rec && rec.due || "", i: i });
    });
    ranked.sort(function (a, b) {
      return (a.rank - b.rank) ||
        (a.rank === 0 ? (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) : 0) ||
        (a.i - b.i);
    });
    var live = ranked.filter(function (x) { return x.rank < 3; });
    return (live.length ? live : ranked).slice(0, SRS.CARDS_BATCH)
      .map(function (x) { return x.w; });
  }
  function startStudySelection(words, label, back, day) {
    var batch = studyBatch(words);
    if (!batch.length) { toast("Nothing to study in this selection"); return; }
    pendingStudy = { words: batch, label: label, back: back, day: day || null };
    if (currentRoute === "flashcards") render();
    else location.hash = "#/flashcards";
  }
  function finishSession(sess) {
    if (sess.done) return;
    sess.done = true; sess.phase = "done";
    if (sess.surface === "lesson" && !sess.practice) {
      srs().lessonBatch[sess.day] = sess.batchIndex + 1;
      if (sess.batchIndex + 1 >= sess.batchCount)
        srs().lessonWordsDone[sess.day] = today();
    }
    saveSession(sess);
    checkAchievements();
  }
  function articleWordHtml(w, hideArticle) {
    if (w.article && !hideArticle)
      return '<span class="art-' + w.article + '">' + esc(w.article) + "</span> " +
        esc(SRS.bareDe(w.de));
    return esc(SRS.bareDe(w.de));
  }
  /* Mount one session (learn cards and/or quiz) into a container.
     hooks: onProgress(sess), onFinish(sess), onPause() optional.
     Every answer is saved before any feedback timer runs, so a reload
     resumes at the next unanswered question. */
  function mountSession(container, sess, hooks) {
    hooks = hooks || {};
    /* Flip / Next / focus change stops audio (owner v196): leaving
       the app or tabbing away never leaves speech running. */
    if (!window.__ddAudioStopBound) {
      window.__ddAudioStopBound = true;
      window.addEventListener("blur", function () { AUD.stopSpeaking(); });
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState !== "visible") AUD.stopSpeaking();
      });
    }
    container.addEventListener("focusin", function (e) {
      if (!e.target.closest || !e.target.closest(".srs-audio-btn, [data-srs-speak], [data-srs-listen]"))
        AUD.stopSpeaking();
    });
    var pool = poolWords(), flipped = false, feedback = null, played = false;
    function progress() { if (hooks.onProgress) hooks.onProgress(sess); }
    function headHtml(label, doneCount, total) {
      if (hooks.hideHead) return "";
      var pct = total ? Math.round(doneCount / total * 100) : 0;
      return '<div class="srs-head' + (hooks.noHeadLabel ? " srs-head-cards-only" : "") + '">' +
        (hooks.onPause ? '<button type="button" class="btn small quiet-btn" data-srs-cards>Cards</button>' : "") +
        (hooks.noHeadLabel ? "" : '<span class="small muted">' + esc(label) + "</span>") +
        '</div><div class="progress srs-progress" role="progressbar" aria-label="' + esc(label) +
        '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct +
        '"><i style="width:' + pct + '%"></i></div>';
    }
    function bindPause() {
      var b = container.querySelector("[data-srs-cards]");
      if (b) b.addEventListener("click", function () {
        AUD.stopSpeaking(); hooks.onPause();
      });
    }
    /* Quiz progress (owner v196): a wrong answer moves the bar BACK.
       Progress = cleared words / (words + wrong answers still to
       re-clear): wrong grows the denominator (bar drops), clearing
       the re-queued word shrinks it again, so a finished quiz is
       100%. wrongByKey persists in the session, so reload keeps it. */
    function quizProgress() {
      if (!sess.wrongByKey) { /* legacy session: seed from answered */
        sess.wrongByKey = {};
        Object.keys(sess.answered).forEach(function (k) {
          if (sess.answered[k] && sess.answered[k].correct === false)
            sess.wrongByKey[k] = 1;
        });
      }
      var remaining = {};
      sess.queue.slice(sess.pos).forEach(function (e) { remaining[e.key] = 1; });
      var cleared = 0, pendingWrong = 0;
      sess.keys.forEach(function (k) {
        var a = sess.answered[k];
        var done = a && (a.correct || a.skipped || !remaining[k]);
        if (done) cleared++;
        else if (sess.wrongByKey[k]) pendingWrong += sess.wrongByKey[k];
      });
      return { done: cleared, total: sess.keys.length + pendingWrong };
    }
    function paintProgress() {
      var qp = quizProgress();
      var pct = qp.total ? Math.round(qp.done / qp.total * 100) : 0;
      var bar = container.querySelector(".srs-progress");
      if (!bar) return;
      bar.setAttribute("aria-valuenow", String(pct));
      var fill = bar.querySelector("i");
      if (fill) fill.style.width = pct + "%";
    }
    function draw() {
      progress();
      if (sess.done || (sess.phase === "quiz" && sess.pos >= sess.queue.length && !sess.pendingArticle)) {
        finishSession(sess);
        if (hooks.onFinish) hooks.onFinish(sess);
        return;
      }
      if (sess.phase === "learn") drawLearn();
      else if (sess.pendingArticle) drawArticle();
      else drawQuiz();
    }
    function advanceLearn(skipped) {
      AUD.stopSpeaking(); /* Next stops audio (owner v196) */
      var k = sess.keys[sess.learnIdx];
      if (skipped && k) sess.skipped[k] = true;
      sess.learnIdx++;
      flipped = false;
      if (sess.learnIdx >= sess.keys.length) { sess.phase = "quiz"; sess.pos = 0; }
      saveSession(sess);
      draw();
    }
    function drawLearn() {
      var k = sess.keys[sess.learnIdx], w = sess.words[k];
      if (!w) { sess.phase = "quiz"; saveSession(sess); draw(); return; }
      var label = sess.label || "New words"; /* one simple progress only, no batch counters (owner) */
      /* v192 owner design (Cards + lesson Words): English first —
         front = emoji + English only, nothing gives the German away.
         Flipped = emoji, German hero, type/level in the top corners,
         conjugation for verbs, muted Plural/Perfekt, centered
         example + translation, one audio background. */
      var type = wordType(w);
      var verbForms = type === "verb" ? (w.verbForms || derivePresent(w.de)) : null;
      var perfekt = type === "verb" ? derivePerfekt(w.de) : "";
      var listenBtn = '<button type="button" class="srs-audio-btn" data-srs-speak aria-label="Listen to ' +
        esc(w.de) + '">\uD83D\uDD0A Listen</button>';
      var audioBack = '<div class="srs-card-audio">' + listenBtn +
        (w.example ? '<button type="button" class="srs-audio-btn" data-srs-speak-ex aria-label="Listen to example">' +
          "\uD83D\uDD0A Example</button>" : "") + "</div>";
      var emoji = w.emoji ? '<div class="srs-emoji" aria-hidden="true"><span>' + esc(w.emoji) + "</span></div>" : "";
      container.innerHTML = headHtml(label, sess.learnIdx, sess.keys.length) +
        '<div class="srs-flip-scene"><div class="srs-card' + (flipped ? " flipped" : "") +
        '" data-srs-flip role="button" tabindex="0" aria-pressed="' + flipped +
        '" aria-label="Word card ' + esc(w.en) + ' \u2014 tap to flip">' +
        '<div class="srs-face srs-face-front">' + emoji +
          '<p class="srs-meaning">' + esc(w.en) + "</p>" +
        "</div>" +
        '<div class="srs-face srs-face-back">' +
          (type ? '<span class="srs-corner srs-corner-type">' + esc(String(type).toUpperCase()) + "</span>" : "") +
          (w.level ? '<span class="srs-corner srs-corner-level">' + esc(w.level) + "</span>" : "") +
          emoji +
          '<p class="srs-word" lang="de">' + articleWordHtml(w) + "</p>" +
          (verbForms ? verbGridHtml(verbForms) : "") +
          (w.plural ? '<p class="srs-meta muted">Plural <span lang="de">' + esc(w.plural) + "</span></p>" : "") +
          (perfekt ? '<p class="srs-meta muted">Perfekt <span lang="de">' + esc(perfekt) + "</span></p>" : "") +
          (w.example ? '<p class="srs-example srs-example-de" lang="de">' + esc(w.example) + "</p>" : "") +
          (w.exampleEn ? '<p class="srs-example muted">' + esc(w.exampleEn) + "</p>" : "") +
          audioBack +
        "</div></div></div>" +
        '<button type="button" class="btn primary block srs-next" data-srs-next>Next</button>' +
        (!flipped ? '<button type="button" class="srs-know" data-srs-know>I already know this</button>' : "");
      bindPause();
      var card = container.querySelector("[data-srs-flip]");
      function flip() {
        AUD.stopSpeaking(); /* flip stops audio (owner v196) */
        sfx("flip"); flipped = !flipped;
        card.classList.toggle("flipped", flipped);
        card.setAttribute("aria-pressed", String(flipped));
        /* know-action only before first flip; remove without re-render
           so the flip animation is never interrupted */
        var knowBtn = container.querySelector("[data-srs-know]");
        if (knowBtn && flipped) knowBtn.remove();
      }
      card.addEventListener("click", function (e) {
        if (e.target.closest(".srs-audio-btn")) return;
        flip();
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
      });
      $all("[data-srs-speak]", container).forEach(function (b) {
        b.addEventListener("click", function () {
          speak(verbForms ? verbSpeakText(w.de, verbForms, perfekt) : w.de, b);
        });
      });
      $all("[data-srs-speak-ex]", container).forEach(function (b) {
        b.addEventListener("click", function () { speak(w.example, b); });
      });
      container.querySelector("[data-srs-next]").addEventListener("click", function () {
        advanceLearn(false);
      });
      var know = container.querySelector("[data-srs-know]");
      if (know) know.addEventListener("click", function () { advanceLearn(true); });
    }
    function currentEntry() { return sess.queue[sess.pos]; }
    function drawArticle() {
      var k = sess.pendingArticle, w = sess.words[k];
      container.innerHTML = headHtml("Article", quizProgress().done, quizProgress().total) +
        '<p class="srs-prompt-word">' + esc(SRS.bareDe(w.de)) + "</p>" +
        '<p class="small muted srs-prompt-sub">der, die or das?</p>' +
        '<div class="srs-article-row" role="group" aria-label="Choose the article">' +
        ["der", "die", "das"].map(function (a) {
          return '<button type="button" class="btn srs-article" data-srs-article="' + a + '">' + a + "</button>";
        }).join("") + "</div>" +
        (feedback ? feedbackHtml() : "");
      bindPause(); bindFeedbackNext();
      $all("[data-srs-article]", container).forEach(function (b) {
        b.addEventListener("click", function () {
          if (feedback) return;
          var correct = b.dataset.srsArticle === w.article;
          var rec = recordForWord(w);
          if (rec && !sess.practice) {
            var out = SRS.articleResult(rec, correct,
              { eventId: sess.id + ":" + k + ":article" });
            if (out.changed) srs().records[k] = out.record;
          }
          sess.articleDone[k] = true;
          sess.pendingArticle = null;
          sess.pos++;
          saveSession(sess);
          sfx(correct ? "correct" : "wrong");
          if (correct) { feedback = null; draw(); }
          else {
            feedback = { correct: false, text: "Correct: " + w.de, article: true };
            /* feedback over the next question would confuse; show it
               on a plain panel with Next */
            container.innerHTML = headHtml("Article", quizProgress().done, quizProgress().total) +
              '<p class="srs-prompt-word">' + esc(SRS.bareDe(w.de)) + "</p>" + feedbackHtml();
            bindPause(); bindFeedbackNext();
          }
        });
      });
    }
    function feedbackHtml() {
      return '<div class="srs-feedback ' + (feedback.correct ? "ok" : "bad") + '" role="status">' +
        "<p>" + (feedback.correct ? "✓ " : "✗ ") + esc(feedback.text) + "</p>" +
        '<button type="button" class="btn primary block" data-srs-feedback-next>Next</button></div>';
    }
    function bindFeedbackNext() {
      var b = container.querySelector("[data-srs-feedback-next]");
      if (b) b.addEventListener("click", function () {
        AUD.stopSpeaking(); feedback = null; draw();
      });
    }
    function drawQuiz() {
      var entry = currentEntry();
      if (!entry) { draw(); return; }
      var w = sess.words[entry.key];
      var variant = entry.variant || "normal";
      if (variant === "listening" && (sess.listeningOff || !audioOk())) variant = "normal";
      var rng = SRS.seededRng(sess.id + "|" + entry.key + "|" + entry.requeues);
      var distractors = SRS.pickDistractors(w, pool, { rng: rng });
      if (distractors.length < 2) {
        /* Too few fair choices: skip scoring, due tomorrow, move on. */
        var rec0 = recordForWord(w);
        if (!sess.practice) {
          var out0 = SRS.defer(rec0, w, today(),
            { eventId: sess.id + ":" + entry.key + ":skip" });
          if (out0.changed) srs().records[entry.key] = out0.record;
        }
        if (!sess.answered[entry.key])
          sess.answered[entry.key] = { skipped: "choices" };
        sess.pos++;
        saveSession(sess);
        feedback = { correct: false, text: "Skipped — not enough choices. Due tomorrow." };
        container.innerHTML = headHtml("Quiz", quizProgress().done, quizProgress().total) + feedbackHtml();
        bindPause(); bindFeedbackNext();
        return;
      }
      var options = SRS.makeOptions(w, distractors, variant, rng);
      var qp = quizProgress();
      var total = qp.total;
      var doneCount = qp.done;
      var label = sess.label || (sess.kind === "review" ? "Review" : "Quiz");
      var prompt = "";
      if (variant === "listening") {
        prompt = '<button type="button" class="btn primary srs-listen" data-srs-listen aria-label="Play the word">' +
          ICON.speaker + (played ? " Play again" : " Play") + "</button>" +
          '<p class="small muted srs-prompt-sub">What does it mean?</p>';
      } else if (variant === "reverse") {
        prompt = '<p class="srs-prompt-word">' + esc(w.en) + "</p>" +
          '<p class="small muted srs-prompt-sub">Which German word?</p>';
      } else {
        prompt = '<p class="srs-prompt-word">' + articleWordHtml(w, entry.bonus) + "</p>" +
          '<button type="button" class="btn small quiet-btn" data-srs-speak aria-label="Listen">' +
          ICON.speaker + " Listen</button>";
      }
      container.innerHTML = headHtml(label, doneCount, total) +
        (sess.listeningOff && sess.audioSkips >= 2
          ? '<p class="small muted srs-note">Listening is off for this session.</p>' : "") +
        '<div class="srs-prompt">' + prompt + "</div>" +
        '<div class="srs-options' +
        (options.some(function (o) { return String(o.label).length > 24; })
          ? " srs-options-stack" : " srs-options-grid") +
        '" role="group" aria-label="Answers">' +
        options.map(function (o, i) {
          var text = o.label;
          if (variant === "reverse") {
            var m = text.match(/^(der|die|das)\s+(.+)$/i);
            if (m) text = '<span class="art-' + m[1].toLowerCase() + '">' + esc(m[1]) +
              "</span> " + esc(m[2]);
            else text = esc(text);
          } else text = esc(text);
          return '<button type="button" class="btn srs-option" data-srs-option="' + i + '">' +
            '<span class="srs-option-letter" aria-hidden="true">' + "ABCD"[i] + "</span>" +
            '<span class="srs-option-text">' + text + "</span></button>";
        }).join("") + "</div>" +
        '<div class="srs-actions">' +
        '<button type="button" class="btn quiet-btn" data-srs-dontknow>Don’t know</button>' +
        (variant === "listening"
          ? '<button type="button" class="btn quiet-btn" data-srs-audioskip>Audio didn’t play</button>' : "") +
        "</div>" +
        (feedback ? feedbackHtml() : "");
      bindPause(); bindFeedbackNext();
      var listenBtn = container.querySelector("[data-srs-listen]");
      if (listenBtn) listenBtn.addEventListener("click", function () {
        played = true;
        speak(w.de, this);
        this.innerHTML = ICON.speaker + " Play again";
      });
      var speakBtn = container.querySelector("[data-srs-speak]");
      if (speakBtn) speakBtn.addEventListener("click", function () {
        /* With an article bonus coming, do not speak the article. */
        speak(entry.bonus ? SRS.bareDe(w.de) : w.de, this);
      });
      $all("[data-srs-option]", container).forEach(function (b) {
        b.addEventListener("click", function () {
          answer(entry, w, variant, options[+b.dataset.srsOption], b, options);
        });
      });
      container.querySelector("[data-srs-dontknow]").addEventListener("click", function () {
        answer(entry, w, variant, null, null, options);
      });
      var skipBtn = container.querySelector("[data-srs-audioskip]");
      if (skipBtn) skipBtn.addEventListener("click", function () {
        if (feedback) return;
        var rec = recordForWord(w);
        if (!sess.practice) {
          var out = SRS.defer(rec, w, today(),
            { eventId: sess.id + ":" + entry.key + ":audio-skip" });
          if (out.changed) srs().records[entry.key] = out.record;
        }
        if (!sess.answered[entry.key])
          sess.answered[entry.key] = { skipped: "audio" };
        sess.audioSkips = (sess.audioSkips || 0) + 1;
        if (sess.audioSkips >= 2) sess.listeningOff = true;
        sess.pos++;
        played = false;
        saveSession(sess);
        draw();
      });
    }
    function answer(entry, w, variant, chosen, btn, options) {
      if (feedback) return;
      AUD.stopSpeaking();
      var correct = !!(chosen && chosen.correct);
      var first = !sess.answered[entry.key];
      if (first) {
        var rec = recordForWord(w);
        var out = SRS.score(rec, w, correct, {
          today: today(), skippedLearn: !!sess.skipped[entry.key],
          eventId: sess.id + ":" + entry.key + ":first"
        });
        if (out.scored) {
          srs().records[entry.key] = out.record;
          S.reviews.total++; if (correct) S.reviews.correct++;
          if (correct) sess.xpCorrect++;
          logActivity("cards", 1);
          comboHit(correct);
          touchStreak();
        }
        sess.answered[entry.key] = { correct: correct, scored: out.scored };
      }
      sfx(correct ? "correct" : "wrong");
      /* Mark the options, save the new position first, then feedback. */
      $all("[data-srs-option]", container).forEach(function (b, i) {
        b.disabled = true;
        if (options[i].correct) b.classList.add("correct");
        else if (btn && b === btn) b.classList.add("wrong");
      });
      var actions = container.querySelector(".srs-actions");
      if (correct) {
        /* Keep Don't know visible but disabled (owner): hiding it for
           the brief correct highlight shifted the layout. */
        if (actions) $all("button", actions).forEach(function (b) { b.disabled = true; });
      } else if (actions) actions.hidden = true; /* wrong: feedback takes its place */
      played = false;
      if (correct) {
        if (first && entry.bonus && variant !== "reverse" && !sess.articleDone[entry.key]) {
          sess.pendingArticle = entry.key;
          saveSession(sess);
          setTimeout(function () { draw(); }, 450);
        } else {
          sess.pos++;
          saveSession(sess);
          setTimeout(function () { draw(); }, 450);
        }
      } else {
        if (!sess.wrongByKey) sess.wrongByKey = {};
        sess.wrongByKey[entry.key] = (sess.wrongByKey[entry.key] || 0) + 1;
        var step = SRS.requeue(sess.queue, sess.pos);
        sess.queue = step.queue; sess.pos = step.pos;
        saveSession(sess);
        feedback = {
          correct: false,
          text: "Correct: " + (variant === "reverse" ? w.de : w.en)
        };
        var holder = document.createElement("div");
        holder.innerHTML = feedbackHtml();
        container.appendChild(holder.firstChild);
        bindFeedbackNext();
        var fb = container.querySelector(".srs-feedback");
        if (fb) fb.scrollIntoView({ block: "nearest" });
        var nextBtn = container.querySelector("[data-srs-feedback-next]");
        if (nextBtn) nextBtn.focus({ preventScroll: true });
      }
      paintProgress(); /* wrong answer: bar visibly moves back */
      progress();
    }
    draw();
    return { draw: draw, session: sess };
  }
  /* Active lesson study minutes (owner v166): only on a lesson route,
     visible + interacted in last 90s. Partial seconds persist
     (studyCarry) so short sessions add up; background/idle and
     browsing other screens never count. Day = today() at log time. */
  var lastInteract = Date.now(), lastTick = Date.now();
  ["pointerdown","keydown","touchstart","wheel"].forEach(function (ev) {
    document.addEventListener(ev, function () { lastInteract = Date.now(); }, { passive: true });
  });
  setInterval(function () {
    var now = Date.now(), dt = Math.min(20, (now - lastTick) / 1000); lastTick = now;
    if (document.visibilityState !== "visible") return;
    if (currentRoute !== "lesson") return;
    if (now - lastInteract > 90000) return;
    S.studyCarry = (S.studyCarry || 0) + dt;
    if (S.studyCarry >= 60) {
      var mins = Math.floor(S.studyCarry / 60); S.studyCarry -= mins * 60;
      logMinutes(mins);
      if (currentRoute === "") render();
    } else if (Math.floor(now / 15000) !== Math.floor((now - dt * 1000) / 15000)) save();
  }, 15000);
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
  /* ---------- Badges (streak + time are the only tracking shown; legacy gamification data kept for backup/cloud compat, never displayed) ---------- */
  function game() {
    if (!S.gamification) S.gamification = { xp:0, xpLog:{}, xpEvents:{}, combo:0, bestCombo:0, perfectLessons:[], revengeCleared:0, unlocks:[], frame:"", leaderboard:{xp:0,level:1,title:"A1 Starter",updatedAt:null} };
    var g = S.gamification;
    g.xpLog = g.xpLog || {}; g.xpEvents = g.xpEvents || {}; g.perfectLessons = g.perfectLessons || []; g.unlocks = g.unlocks || [];
    return g;
  }
  function confetti() { sfx("complete");
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 36; i++) {
      var p = document.createElement("i");
      p.style.left = (Math.random() * 100) + "%";
      p.style.animationDelay = (Math.random() * 0.35) + "s";
      p.style.background = ["var(--accent)","var(--das)","var(--die)","var(--amber)"][i % 4];
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 2400);
  }
  function comboHit(ok) {
    var g = game();
    if (ok) { g.combo = (g.combo || 0) + 1; g.bestCombo = Math.max(g.bestCombo || 0, g.combo);
    } else g.combo = 0;
  }
  function badgeDefs() {
    var words = enrolledCount(), g = game();
    return [
      ["first-lesson","🌱","First lesson",S.completedDays.length>=1],
      ["streak-3","🔥","3-day streak",S.streak.count>=3],
      ["streak-7","🔥","7-day streak",S.streak.count>=7],
      ["streak-30","🏆","30-day streak",S.streak.count>=30],
      ["words-100","📚","100 words",words>=100],
      ["words-500","📚","500 words",words>=500],
      ["words-1000","🧠","1,000 words",words>=1000],
      ["perfect-1","⭐","Perfect lesson",g.perfectLessons.length>=1],
      ["perfect-10","⭐","10 perfect lessons",g.perfectLessons.length>=10],
      ["combo-10","⚡","10 combo",(g.bestCombo||0)>=10],
      ["speaking-1","🎙️","First speaking",(S.speakingSessions||[]).length>=1],
      ["speaking-10","🎙️","10 speaking sessions",(S.speakingSessions||[]).length>=10],
      ["exam-1","📝","First exam sim",(S.examResults||[]).length>=1],
      ["revenge-1","🎯","Retry mistakes",(g.revengeCleared||0)>=1],
      ["a1-done","🎓","A1 complete",S.completedDays.length>=42],
      ["a2-done","🎓","A2 complete",S.completedDays.length>=84],
      ["b1-done","🎓","B1 complete",S.completedDays.length>=132],
      ["course-done","👑","156 days complete",S.completedDays.length>=156]
    ];
  }
  function checkAchievements() {
    badgeDefs().forEach(function (d) {
      if (d[3] && S.achievements.indexOf(d[0]) < 0) {
        S.achievements.push(d[0]); toast("Badge earned · " + d[2], 3600);
      }
    });
  }
  function badgeShelfHtml() {
    return '<h2 class="section-title">Badges</h2><div class="badge-shelf">' + badgeDefs().map(function (d) {
      var on = S.achievements.indexOf(d[0]) >= 0 || d[3];
      return '<span class="badge' + (on ? " on" : "") + '" title="' + esc(d[2]) + (on ? "" : " (locked)") + '">' + d[1] + "<small>" + esc(d[2]) + "</small></span>";
    }).join("") + "</div>";
  }

  /* Tinder-like swipe: drag w/ rotation, edge indicators, snap-back.
     Right=Know/Good, Left=Again/Learning, Up=Easy, Down=Hard, tap=flip.
     touch-action:pan-y keeps vertical page scroll; horizontal drag captured. */
  function bindSwipeCard(card, opts) {
    if (!card || card.dataset.swipeBound) return;
    card.dataset.swipeBound = "1";
    card.classList.add("swipe-card");
    var indR = document.createElement("span"); indR.className = "swipe-ind right"; indR.textContent = opts.rightLabel || "Know";
    var indL = document.createElement("span"); indL.className = "swipe-ind left"; indL.textContent = opts.leftLabel || "Learning";
    card.appendChild(indR); card.appendChild(indL);
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var x0 = 0, y0 = 0, dx = 0, dy = 0, dragging = false, moved = false, pid = null;
    function reset(animate) {
      card.style.transition = animate && !reduced ? "transform .25s ease" : "";
      card.style.transform = "";
      indR.style.opacity = 0; indL.style.opacity = 0;
      setTimeout(function () { card.style.transition = ""; card.style.transform = ""; }, 260);
    }
    card.__swipeReset = function () { dragging = false; dx = dy = 0; reset(false); };
    card.addEventListener("transitionend", function (e) {
      if (e.propertyName === "transform" && !dragging && !card.style.transform) card.style.transition = "";
    });
    card.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button,a,input,textarea,select,details,summary,label,.tap-word")) return;
      pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; dragging = true; moved = false;
    });
    card.addEventListener("pointermove", function (e) {
      if (!dragging || e.pointerId !== pid) return;
      dx = e.clientX - x0; dy = e.clientY - y0;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 12) {
        try { card.setPointerCapture(pid); } catch (err) {}
        e.preventDefault();
      }
      if (!reduced) card.style.transform = "translate(" + dx + "px," + (dy * 0.35) + "px) rotate(" + (dx / 18) + "deg)";
      indR.style.opacity = Math.max(0, Math.min(1, dx / 90));
      indL.style.opacity = Math.max(0, Math.min(1, -dx / 90));
    });
    function end(e) {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false;
      var TH = 84;
      if (dx > TH && opts.onRight) { if (opts.onRight() === false) reset(true); else fly(1); }
      else if (dx < -TH && opts.onLeft) { if (opts.onLeft() === false) reset(true); else fly(-1); }
      else if (dy < -TH && Math.abs(dy) > Math.abs(dx) && opts.onUp) { reset(true); opts.onUp(); }
      else if (dy > TH && Math.abs(dy) > Math.abs(dx) && opts.onDown) { reset(true); opts.onDown(); }
      else reset(true);
      if (moved) { card.dataset.swiped = "1"; setTimeout(function () { delete card.dataset.swiped; }, 350); }
    }
    function fly(dir) {
      if (reduced) { reset(false); return; }
      card.style.transition = "transform .22s ease";
      card.style.transform = "translate(" + (dir * 420) + "px,0) rotate(" + (dir * 14) + "deg)";
      setTimeout(function () { reset(false); }, 240);
    }
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", function () { dragging = false; reset(true); });
  }

  /* ---------- Shared UI ---------- */
  /* v79 owner: card/word status in colour, not text — dot + edge,
     aria-label/title carry the meaning (never colour alone for AT). */
  function statusDot(kind, label) {
    return '<span class="status-dot status-' + kind + '" role="img" aria-label="' + label + '" title="' + label + '"></span>';
  }
  function emojiHtml(w) { return w.emoji ? '<span class="word-emoji" aria-hidden="true">' + esc(w.emoji) + "</span>" : ""; }
  function articleHtml(w) {
    if (w.article) return emojiHtml(w) + '<span class="art-' + w.article + '">' + esc(w.article) + "</span> " + esc(w.de.replace(/^(der|die|das)\s+/i, ""));
    return emojiHtml(w) + esc(w.de);
  }
  /* Clean word row shared by Vocabulary + Search (lesson/flashcards build
     their own variants with state/grades). Emoji anchor, article colour,
     English muted, example collapsed, icon actions right. */
  /* v111: status display only — the quiz sets the state, lists show it. */
  /* v170 owner: derwortschatz list design for Profile Words + Verbs
     lists — collapsed emoji + word + meaning, expanded badges,
     label/value meta rows, example + translation, note, audio pill.
     Lesson Words and Cards flip cards keep their own builders. */
  /* Perfekt for every verb (owner: never missing in expanded list).
     Strong participles mapped; regular/separable/inseparable/-ieren
     derived by rule. Aux: sein for movement/change + bleiben/sein. */
  var STRONG_PART = {abbiegen:"abgebogen",abfahren:"abgefahren",abfliegen:"abgeflogen",abgeben:"abgegeben",ablaufen:"abgelaufen","abschließen":"abgeschlossen","abwägen":"abgewogen",abwaschen:"abgewaschen",anbieten:"angeboten",anfangen:"angefangen",anhalten:"angehalten","anhängen":"angehängt",ankommen:"angekommen",anrufen:"angerufen",ansehen:"angesehen",anziehen:"angezogen",aufschreiben:"aufgeschrieben",aufstehen:"aufgestanden",ausgeben:"ausgegeben",ausgehen:"ausgegangen","ausschließen":"ausgeschlossen",aussehen:"ausgesehen",aussprechen:"ausgesprochen",aussteigen:"ausgestiegen",austragen:"ausgetragen",ausziehen:"ausgezogen",backen:"gebacken",befehlen:"befohlen",beginnen:"begonnen",bekommen:"bekommen",beraten:"beraten",beschreiben:"beschrieben",besprechen:"besprochen",bestehen:"bestanden",bewerben:"beworben",bitten:"gebeten",bleiben:"geblieben",braten:"gebraten",brechen:"gebrochen",bringen:"gebracht",denken:"gedacht","dürfen":"gedurft",einhalten:"eingehalten",einladen:"eingeladen",einsteigen:"eingestiegen",eintragen:"eingetragen",einziehen:"eingezogen",empfehlen:"empfohlen",entscheiden:"entschieden",erkennen:"erkannt",erwerben:"erworben",essen:"gegessen",fahren:"gefahren",fallen:"gefallen",fangen:"gefangen",fernsehen:"ferngesehen",finden:"gefunden",fliegen:"geflogen",fressen:"gefressen",geben:"gegeben",geboren:"geboren",gefallen:"gefallen",gehen:"gegangen",geschehen:"geschehen",gewinnen:"gewonnen",graben:"gegraben","großschreiben":"großgeschrieben",haben:"gehabt",halten:"gehalten","hängen":"gehangen","heißen":"geheißen",helfen:"geholfen",herunterladen:"heruntergeladen",hinterlassen:"hinterlassen",hochladen:"hochgeladen",kennen:"gekannt",kennenlernen:"kennengelernt",kommen:"gekommen","können":"gekonnt",laden:"geladen",lassen:"gelassen",laufen:"gelaufen",leihen:"geliehen",lesen:"gelesen",liegen:"gelegen","lügen":"gelogen",messen:"gemessen",mitbringen:"mitgebracht",mitkommen:"mitgekommen",mitnehmen:"mitgenommen","mögen":"gemocht","müssen":"gemusst",nehmen:"genommen",nennen:"genannt",pfeifen:"gepfiffen",raten:"geraten",reiten:"geritten",riechen:"gerochen",rufen:"gerufen",saufen:"gesoffen",scheinen:"geschienen",schlafen:"geschlafen",schlagen:"geschlagen","schließen":"geschlossen",schneiden:"geschnitten",schreiben:"geschrieben",schreien:"geschrien",schwimmen:"geschwommen",sehen:"gesehen",sein:"gewesen",singen:"gesungen",sitzen:"gesessen",sollen:"gesollt",sprechen:"gesprochen",stattfinden:"stattgefunden",stechen:"gestochen",stehen:"gestanden",stehlen:"gestohlen",sterben:"gestorben","stoßen":"gestoßen",streiten:"gestritten",teilnehmen:"teilgenommen",tragen:"getragen",treffen:"getroffen",treten:"getreten",trinken:"getrunken",tun:"getan","überfliegen":"überflogen","übernehmen":"übernommen",umsteigen:"umgestiegen",umziehen:"umgezogen",unterbrechen:"unterbrochen",unternehmen:"unternommen",unterschreiben:"unterschrieben",unterstreichen:"unterstrichen",verbergen:"verborgen",verbieten:"verboten",verbinden:"verbunden",verboten:"verboten",vergessen:"vergessen",vergleichen:"verglichen",verlieren:"verloren",verschieben:"verschoben",verschreiben:"verschrieben",verschwinden:"verschwunden",versprechen:"versprochen",verstehen:"verstanden",vorschlagen:"vorgeschlagen",wachsen:"gewachsen",waschen:"gewaschen",wegbringen:"weggebracht",wehtun:"wehgetan",werden:"geworden",werfen:"geworfen",widerrufen:"widerrufen",widersprechen:"widersprochen",wiegen:"gewogen",wissen:"gewusst",wollen:"gewollt",ziehen:"gezogen","zurückbringen":"zurückgebracht","zurückfahren":"zurückgefahren","zurückgeben":"zurückgegeben","zurückgehen":"zurückgegangen","zurückkommen":"zurückgekommen","zurücklaufen":"zurückgelaufen","zurückrufen":"zurückgerufen",losfahren:"losgefahren",verlassen:"verlassen",vornehmen:"vorgenommen",einschreiben:"eingeschrieben"};
  var SEIN_VERBS = {abbiegen:1,abfahren:1,abfliegen:1,ablaufen:1,ankommen:1,aufstehen:1,ausgehen:1,aussteigen:1,bleiben:1,einsteigen:1,einziehen:1,fahren:1,fallen:1,fliegen:1,gehen:1,geschehen:1,joggen:1,klettern:1,kommen:1,landen:1,laufen:1,losfahren:1,passieren:1,reisen:1,reiten:1,schwimmen:1,sein:1,spazieren:1,steigen:1,sterben:1,umsteigen:1,umziehen:1,verschwinden:1,wachsen:1,wandern:1,werden:1,"zurückfahren":1,"zurückgehen":1,"zurückkommen":1,"zurücklaufen":1};
  var SEP_PREFIX = ["zusammen","herunter","zurück","weiter","vorher","groß","fern","fest","teil","statt","hoch","weg","vor","nach","aus","ein","auf","mit","bei","los","ab","an","zu","um"];
  function sepPrefix(inf) {
    for (var i = 0; i < SEP_PREFIX.length; i++)
      if (inf.indexOf(SEP_PREFIX[i]) === 0 && inf.length > SEP_PREFIX[i].length + 3) return SEP_PREFIX[i];
    return "";
  }
  function derivePerfekt(infRaw) {
    var inf = String(infRaw || "").trim().toLowerCase();
    if (inf.indexOf("sich ") === 0) inf = inf.slice(5).split(" ")[0];
    else if (inf.indexOf(" ") >= 0) return "";
    if (!inf) return "";
    var part = STRONG_PART[inf];
    if (!part) {
      var sep = sepPrefix(inf), base = sep ? inf.slice(sep.length) : inf;
      if (STRONG_PART[base]) part = sep + STRONG_PART[base];
      else {
        var stem = base.replace(/e?n$/, "");
        var end = /(d|t)$/.test(stem) || /[^aeiouäöü][mn]$/.test(stem) ? "et" : "t";
        if (/ieren$/.test(base)) part = sep + stem + "t";
        else if (/^(be|er|ver|ent|emp|zer|miss)/.test(base)) part = sep + stem + end;
        else part = sep + "ge" + stem + end;
      }
    }
    return (SEIN_VERBS[inf] ? "ist " : "hat ") + part;
  }
  function verbNoteFallback(infRaw, perfekt) {
    var inf = String(infRaw || "").trim().toLowerCase();
    if (inf.indexOf("sich ") === 0) return "Reflexive verb — use mich / dich / sich.";
    if (["können","müssen","wollen","dürfen","sollen","mögen","möchten"].indexOf(inf) >= 0)
      return "Modal verb — second verb goes to the end (infinitive).";
    var sep = sepPrefix(inf);
    if (sep) return "Separable: " + sep + " goes to the end. \u201CIch \u2026 " + sep + ".\u201D";
    if (perfekt && perfekt.indexOf("ist ") === 0) return "Perfekt with sein (movement / change).";
    if (perfekt && /en$/.test(perfekt)) return "Strong verb: participle ends in -en.";
    return "Regular verb: participle with ge- \u2026 -t.";
  }
  /* v186 owner: verb Listen speaks every form with a natural pause,
     not just the infinitive. Verbs without stored forms get regular
     derivation (+ stem-change map for the strong ones in the bank),
     so the spoken forms match the grid shown. */
  var DU_ER_STEM = { waschen: "wäsch", halten: "hält", laden: "läd", fahren: "fähr",
    schlagen: "schläg", sprechen: "sprich", brechen: "brich", nehmen: "nimm",
    werben: "wirb", unterhalten: "unterhält", lassen: "läss", laufen: "läuf",
    geben: "gib", sehen: "sieh", essen: "iss", treffen: "triff", helfen: "hilf",
    sterben: "stirb", werfen: "wirf", vergessen: "vergiss", lesen: "lies",
    treten: "tritt", gelten: "gilt", "übernehmen": "übernimm",
    unterbrechen: "unterbrich", widersprechen: "widersprich",
    hinterlassen: "hinterläss", verlassen: "verläss", erwerben: "erwirb" };
  function derivePresent(infRaw) {
    var inf = String(infRaw || "").trim().toLowerCase(), refl = null;
    if (inf.indexOf("sich ") === 0) { refl = inf === "sich vornehmen"
      ? ["mir", "dir", "sich", "uns", "euch", "sich"]
      : ["mich", "dich", "sich", "uns", "euch", "sich"];
      inf = inf.slice(5).split(" ")[0]; }
    else if (inf.indexOf(" ") >= 0 || !/e?n$/.test(inf) ||
      ["geboren", "verboten", "stattdessen", "sozusagen"].indexOf(inf) >= 0) return null;
    var sep = sepPrefix(inf), base = sep ? inf.slice(sep.length) : inf;
    var stem = base.replace(/e?n$/, "");
    var ich = /eln$/.test(base) ? base.slice(0, -3) + "le" : stem + "e";
    var duStem = DU_ER_STEM[base] || stem;
    var du, er;
    if (DU_ER_STEM[base]) { /* hältst/hält, lädst/lädt, nimmst/nimmt */
      du = duStem + (/(s|ß|z|x)$/.test(duStem) ? "t" : "st");
      er = /t$/.test(duStem) ? duStem : duStem + "t";
    } else {
      du = /(s|ß|z|x)$/.test(duStem) ? duStem + "t"
        : /(d|t)$/.test(duStem) ? duStem + "est" : duStem + "st";
      er = /(d|t)$/.test(duStem) || /[^aeiouäöü l r m n h][mn]$/.test(duStem)
        ? duStem + "et" : duStem + "t";
    }
    /* ihr keeps the regular stem: ihr haltet/nehmt, not hält/nimmt. */
    var ihr = /(d|t)$/.test(stem) || /[^aeiouäöü l r m n h][mn]$/.test(stem)
      ? stem + "et" : stem + "t";
    var forms = [ich, du, er, base, ihr, base], keys = ["ich", "du", "er", "wir", "ihr", "sie"], out = {};
    forms.forEach(function (f, i) {
      out[keys[i]] = f + (refl ? " " + refl[i] : "") + (sep ? " " + sep : "");
    });
    return out;
  }
  function verbSpeakText(inf, forms, perfekt) {
    var pron = [["ich", "ich"], ["du", "du"], ["er, sie, es", "er"],
      ["wir", "wir"], ["ihr", "ihr"], ["sie, Sie", "sie"]];
    var parts = [inf + "."];
    if (forms) pron.forEach(function (p) {
      if (forms[p[1]]) parts.push(p[0] + " " + forms[p[1]] + ".");
    });
    if (perfekt) parts.push("Perfekt: " + perfekt + ".");
    return parts.join(" ");
  }
  function listBadgesHtml(badges, level) {
    return '<div class="list-badges">' + badges.map(function (b) {
      return '<span class="list-badge' + (b[1] ? " " + b[1] : "") + '">' + esc(b[0]) + "</span>";
    }).join("") + (level ? '<span class="list-badge list-badge-level">' + esc(level) + "</span>" : "") + "</div>";
  }
  function listMetaHtml(label, valueHtml) {
    return '<div class="list-meta"><span class="list-meta-label">' + label +
      '</span><div class="list-meta-value">' + valueHtml + "</div></div>";
  }
  function listExampleHtml(example, exampleEn) {
    if (!example) return "";
    return listMetaHtml("Example", '<b lang="de">' + esc(example) + "</b>" +
      (exampleEn ? '<span class="list-example-en">' + esc(exampleEn) + "</span>" : ""));
  }
  function listAudioHtml(de, example, extraBtns, speakText) {
    return '<div class="word-row-actions list-audio"><button type="button" class="btn small list-audio-btn" data-speak="' + esc(speakText || de) +
      '" aria-label="Listen to ' + (speakText ? "all forms of " : "") + esc(de) + '">\uD83D\uDD0A Listen</button>' +
      (example ? '<button type="button" class="btn small list-audio-btn" data-speak="' + esc(example) +
        '" aria-label="Listen to example">\uD83D\uDD0A Example</button>' : "") +
      (extraBtns || "") + "</div>";
  }
  function verbGridHtml(forms) {
    var pron = [["ich","ich"],["du","du"],["er/sie/es","er"],["wir","wir"],["ihr","ihr"],["sie/Sie","sie"]];
    var cls = ["pron-ich","pron-du","pron-er","pron-wir","pron-ihr","pron-sie"];
    return '<div class="verb-grid">' + pron.map(function (pr, i) {
      return forms[pr[1]] ? '<div class="verb-cell"><span class="verb-pron ' + cls[i] + '">' + pr[0] +
        '</span><b lang="de">' + esc(forms[pr[1]]) + "</b></div>" : "";
    }).join("") + "</div>";
  }
  function wordRowHtml(w, extra) {
    var bare = w.de.replace(/^(der|die|das)\s+/i, "");
    var head = w.article ? '<span class="art-' + w.article + '">' + esc(w.article) + "</span> " + esc(bare) : esc(w.de);
    var st = wordStatus(w);
    var stateKind = st === "mastered" ? "done" : st === "learning" ? "learning" : "";
    var state = stateKind ? statusDot(stateKind, st === "mastered" ? "Mastered" : "Learning") +
      ' <span class="chip' + (st === "mastered" ? " done-chip" : "") + '">' + (st === "mastered" ? "Mastered" : "Learning") + "</span>"  : "";
    var type = wordType(w);
    var verbForms = type === "verb" ? (w.verbForms || derivePresent(w.de)) : null;
    var badges = [];
    if (type) badges.push([String(type).toUpperCase(), "list-badge-type"]);
    if (w.article) badges.push([w.article.toUpperCase(), "list-badge-art art-" + w.article]);
    return '<div class="word-row word-row-lesson list-card' + (stateKind ? " has-status status-edge-" + stateKind : "") + '"><span class="word-row-emoji" aria-hidden="true">' + esc(w.emoji || "\u2022") + "</span>" +
      '<div class="word-row-main"><b class="word-row-head" lang="de">' + head + "</b>" +
      '<span class="word-row-meta"><span class="word-row-en">' + esc(w.en) + "</span>" +
      (state ? " " + state : "") + (extra || "") + "</span></div>" +
      '<div class="word-row-ex list-detail">' +
      listBadgesHtml(badges, null) /* v192 listing: no level */ +
      (verbForms ? verbGridHtml(verbForms) : "") +
      (w.plural ? listMetaHtml("Plural", '<b lang="de">' + esc(w.plural) + "</b>") : "") +
      (type === "verb" && derivePerfekt(w.de) ? listMetaHtml("Perfekt", '<b lang="de">' + esc(derivePerfekt(w.de)) + "</b>" +
        ' <span class="chip">' + esc(derivePerfekt(w.de).split(" ")[0]) + "</span>") : "") +
      listExampleHtml(w.example, w.exampleEn) +
      "</div>" +
      listAudioHtml(w.de, w.example, starBtn("word:" + w.de, w.de), /* v194: same footer as Verbs */
        type === "verb" ? verbSpeakText(w.de, verbForms, derivePerfekt(w.de)) : null) +
      "</div>";
  }

  /* v97 owner: Grammar explanation is content, not hidden. Short
     paragraphs, article colour coding, and a lesson-specific
     "Watch out" lifted from that lesson's own explanation (the old
     Common mistake callout was identical generic text on all 156
     lessons). No caution sentence -> no callout, no filler. */
  function grammarExplanationHtml(lesson) {
    var sentences = (String(lesson.grammar.explanation || "").replace(/\.\.\./g, "…")
      .match(/[^.!?]+[.!?]+["']?\s*/g) || [])
      .map(function (x) { return x.trim().replace(/…/g, "..."); }).filter(Boolean);
    /* v169 owner: Watch out only for strong traps (careful / watch
       out / do-not-confuse-or-use / never use / trap / "not X!").
       Ordinary rule sentences (always/only/must/note/remember/
       irregular) stay in the explanation — 16 of 156 lessons. */
    var cautionRe = /\b(careful|watch out|do not confuse|trap|never (use|translate|for)|do not (use|normally use))\b|,\s*not [^.!?]+!|—\s*not [^.!?]+!/i;
    var ci = -1;
    for (var i = 0; i < sentences.length; i++)
      if (cautionRe.test(sentences[i]) && sentences[i].length < 220) { ci = i; break; }
    var caution = ci >= 0 ? sentences.splice(ci, 1)[0] : "";
    function rich(t, colClass) {
      var h = esc(t);
      /* English glosses in parentheses recede so the German stands out. */
      h = h.replace(/\(([^)]{2,90})\)/g, '<span class="grammar-gloss">($1)</span>');
      /* Form lists (mich/dich/ihn, wird/werden) read as one unit. */
      h = h.replace(/\b[\wÄÖÜäöüß]+(?:\/[\wÄÖÜäöüß]+){1,}\b/g, '<b class="grammar-form">$&</b>');
      h = h.replace(/\b(der|die|das|den|dem|des)\b/g, function (m) {
        if (colClass) return "<b>" + m + "</b>"; /* column colour carries gender */
        var base = m === "die" ? "die" : m === "das" ? "das" : "der";
        return '<b class="art-' + base + '">' + m + "</b>";
      });
      /* Short lead-in before a colon ("Form:", "Singular:") is a label. */
      h = h.replace(/^([^:.<]{2,42}):/, '<b class="grammar-label">$1:</b>');
      return h;
    }
    /* v101 readability: first sentence = the rule (lead), each further
       sentence its own chunked rule row instead of a paragraph wall. */
    var paras = sentences.map(function (s, j) {
      return j === 0 ? '<p class="grammar-lead">' + rich(s) + "</p>"
        : '<p class="grammar-rule">' + rich(s) + "</p>";
    });
    /* v102 owner: tips & tricks — formula, memory hook, right-vs-wrong
       contrast, matched to this lesson's grammar topic
       (js/grammar-tips.js). No match -> no box, no filler. */
    var gt = window.DD_GRAMMAR_TIPS && window.DD_GRAMMAR_TIPS.tipFor(lesson);
    var gtCol = gt && gt.table ? gt.table.head.map(function (h) {
      var m = String(h).match(/^(der|die|das)\b/); return m ? "art-" + m[1] : h === "Plural" ? "plural" : ""; }) : [];
    var gtTable = gt && gt.table ? '<div class="sheet-wrap tips-table-wrap" tabindex="0" aria-label="Grammar table">' +
      '<table class="sheet-table tips-table cols-' + gt.table.head.length + '"><thead><tr>' +
      gt.table.head.map(function (h, i) {
        return '<th scope="col"' + (gtCol[i] && gtCol[i] !== "plural" ? ' class="' + gtCol[i] + '"' : "") + ">" + rich(h, gtCol[i]) + "</th>";
      }).join("") +
      "</tr></thead><tbody>" +
      gt.table.rows.map(function (r) {
        return "<tr>" + r.map(function (c, i) {
          return i === 0 ? '<th scope="row">' + rich(c) + "</th>"
            : "<td" + (gtCol[i] && gtCol[i] !== "plural" ? ' class="' + gtCol[i] + '"' : "") + ">" + rich(c, gtCol[i]) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>" : "";
    var tips = gt ? '<div class="grammar-tips" role="note"><span class="grammar-tips-label">Tips &amp; tricks</span>' +
      '<p class="grammar-formula">' + rich(gt.formula) + "</p>" + gtTable +
      "<p>" + rich(gt.tip) + "</p>" +
      (gt.wrong && gt.right ? '<p class="grammar-contrast"><span class="grammar-wrong"><span aria-hidden="true">✕</span> ' +
        esc(gt.wrong) + '</span><span class="grammar-right"><span aria-hidden="true">✓</span> ' +
        esc(gt.right) + "</span></p>" : "") + "</div>" : "";
    return '<div class="grammar-explanation"><h3>Explanation</h3>' + paras.join("") +
      (caution ? '<div class="grammar-watch" role="note"><span class="grammar-watch-label">Watch out</span><p>' +
        rich(caution) + "</p></div>" : "") + tips + "</div>";
  }
  function tappable(text) {
    return esc(text).split(/(\s+)/).map(function (tok) {
      if (!/[A-Za-zÄÖÜäöüß]/.test(tok)) return tok;
      return '<button type="button" class="tap-word" data-tap="' + esc(tok.replace(/[^A-Za-zÄÖÜäöüß-]/g, "")) + '">' + tok + "</button>";
    }).join("");
  }
  function starBtn(key, label) {
    var on = S.bookmarks.indexOf(key) >= 0;
    return '<button type="button" class="btn small icon-only bookmark-btn" data-star="' + esc(key) + '" aria-label="' + (on ? "Remove bookmark: " : "Bookmark ") + esc(label || key) + '" aria-pressed="' + on + '">' + (on ? ICON.bookmarkFill : ICON.bookmark) + "</button>";
  }
  function wordNoteHtml(w) {
    var k = "word:" + w.de, has = !!(S.notes[k] && S.notes[k].trim());
    return '<button type="button" class="btn small icon-only note-btn' + (has ? " has-note" : "") + '" data-note-toggle="' + esc(w.de) +
      '" aria-expanded="false" aria-label="' + (has ? "Edit note for " : "Add note for ") + esc(w.de) + '">' + ICON.note +
      (has ? '<span class="note-dot" aria-hidden="true"></span>' : "") + "</button>" +
      '<div class="word-note-editor" data-note-editor="' + esc(w.de) + '" hidden>' +
      '<label class="small">Note · ' + esc(w.de) +
      '<textarea data-word-note="' + esc(w.de) + '" placeholder="Mnemonic, example…">' + esc(S.notes[k] || "") + "</textarea></label>" +
      '<div class="row"><button type="button" class="btn small" data-note-save-word="' + esc(w.de) + '">Save</button>' +
      (has ? '<button type="button" class="btn small danger" data-note-del-word="' + esc(w.de) + '">Delete</button>' : "") +
      "</div></div>";
  }
  function bindWordNotes(root) {
    $all("[data-note-toggle]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var ed = null;
        $all("[data-note-editor]", root).forEach(function (x) { if (x.dataset.noteEditor === b.dataset.noteToggle) ed = x; });
        if (!ed) return;
        var row = b.closest(".word-row"); if (row && ed.parentNode !== row) row.appendChild(ed);
        ed.hidden = !ed.hidden;
        b.setAttribute("aria-expanded", String(!ed.hidden));
        if (!ed.hidden) { var ta = $("textarea", ed); if (ta) focusNoJump(ta); }
      });
    });
    $all("[data-note-save-word]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var ta = null;
        $all("[data-word-note]", root).forEach(function (x) { if (x.dataset.wordNote === b.dataset.noteSaveWord) ta = x; });
        setNote("word:" + b.dataset.noteSaveWord, ta ? ta.value.trim() : "");
        save(); toast("Note saved"); render();
      });
    });
    $all("[data-note-del-word]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        setNote("word:" + b.dataset.noteDelWord, ""); save(); toast("Note deleted"); render();
      });
    });
  }
  function emptyState(title, text, href, cta) {
    return '<div class="empty srs-done-zone"><p class="empty-line">' + esc(title) +
      (text ? infoBtn(text, title) : "") + "</p>" +
      (href ? '<div class="done-actions"><a class="btn primary" href="' + href + '">' + esc(cta) + "</a></div>" : "") + "</div>";
  }
  function bindCommon(root) {
    $all("[data-info]", root).forEach(function (b) {
      if (b.dataset.infoBound) return; b.dataset.infoBound = "1";
      b.addEventListener("click", function () { showInfo(b.dataset.info, b.getAttribute("aria-label")); });
    });
    $all("[data-speak]", root).forEach(function (b) {
      if (!b.getAttribute("aria-label") && !b.textContent.trim()) b.setAttribute("aria-label", "Listen: " + b.dataset.speak);
      b.addEventListener("click", function () { speak(b.dataset.speak, b, b.dataset.speakGender || null); });
    });
    $all("[data-star]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.star, i = S.bookmarks.indexOf(k);
        if (i >= 0) S.bookmarks.splice(i, 1); else { S.bookmarks.push(k); sfx("toggle"); }
        save(); render();
      });
    });
    $all("[data-tap]", root).forEach(function (b) { b.addEventListener("click", function () { wordPopup(b.dataset.tap); }); });
    $all(".word-row", root).forEach(function (row) {
      if (row.dataset.expandBound) return; row.dataset.expandBound = "1";
      row.setAttribute("role", "button"); row.setAttribute("tabindex", "0");
      row.setAttribute("aria-expanded", "false");
      function toggle() {
        var open = row.classList.contains("open");
        $all(".word-row.open", root).forEach(function (r) { r.classList.remove("open"); r.setAttribute("aria-expanded", "false"); });
        if (!open) { row.classList.add("open"); row.setAttribute("aria-expanded", "true"); }
      }
      row.addEventListener("click", function (e) {
        if (e.target.closest("button,a,input,textarea,select,details,summary,label")) return;
        toggle();
      });
      row.addEventListener("keydown", function (e) {
        if ((e.key === "Enter" || e.key === " ") && e.target === row) { e.preventDefault(); toggle(); }
      });
    });
    bindWordNotes(root);
  }
  var modalReturnFocus = null;
  function modal(html, kind) {
    var tt = $("#toast"); if (tt) tt.classList.remove("show");
    modalReturnFocus = document.activeElement;
    $("#modal-root").innerHTML = '<div class="modal-back" id="modal-back">' +
      '<div class="modal pop-sheet' + (kind ? " pop-" + kind : "") + '" role="dialog" aria-modal="true">' +
      '<span class="pop-grabber" aria-hidden="true"></span>' +
      '<button type="button" class="pop-close modal-x" id="modal-close" aria-label="Close">' + ICON.x + "</button>" +
      html + "</div></div>";
    $("#modal-close").addEventListener("click", closeModal);
    var first = $("#modal-root textarea, #modal-root input, #modal-root button:not(#modal-close)") || $("#modal-close");
    if (first) first.focus({ preventScroll: true });
    $("#modal-back").addEventListener("click", function (e) { if (e.target.id === "modal-back") closeModal(); });
  }
  function closeModal() {
    $("#modal-root").innerHTML = "";
    if (modalReturnFocus && modalReturnFocus.focus) modalReturnFocus.focus({ preventScroll: true });
    modalReturnFocus = null;
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && $("#modal-back")) closeModal();
  });
  /* Force reload: drop SW + Cache Storage only. localStorage (progress)
     and IndexedDB (recordings) are never touched. */
  function forceReloadHtml() {
    /* Owner 18 Dec: version at top; Force reload lives at the bottom
       of Settings (About / Advanced), small and secondary. */
    return '<span class="muted small">Deutsch Daily ' + APP_VERSION + "</span>";
  }
  function aboutHtml() {
    return '<details class="accordion"><summary>About / Advanced</summary>' +
      '<p class="small muted">Deutsch Daily ' + APP_VERSION + "</p>" +
      '<button type="button" class="btn small quiet-btn" data-force-reload aria-label="Force reload — clear cached app files, keep progress">' +
      ICON.repeat + " Force reload</button>" +
      '<p class="small muted">Clears cached app files and loads the newest version. Progress stays.</p></details>';
  }
  function bindForceReload(root) {
    $all("[data-force-reload]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        modal("<h2>Force reload?</h2><p>Clears cached app files and loads the newest version. " +
          "<b>Your progress, notes, cards and recordings stay on this device.</b></p>" +
          '<button class="btn primary block" id="force-reload-yes">' + ICON.repeat + " Force reload</button>", "confirm");
        $("#force-reload-yes").addEventListener("click", function () {
          var btn = $("#force-reload-yes"); btn.disabled = true; btn.textContent = "Reloading…";
          /* v171: hard deadline. SW/cache promises can hang forever on
             iOS (owner: stuck on "Reloading…"), so navigation must not
             wait on them. No asset fetches either — they hang on slow
             networks and the SW just serves them from cache anyway. */
          var gone = false;
          function go() {
            if (gone) return; gone = true;
            try {
              var u = new URL(location.href);
              u.searchParams.set("fresh", Date.now());
              location.replace(u.toString());
            } catch (e) { location.reload(); }
            /* if replace was ignored and we are still here, plain reload */
            setTimeout(function () { location.reload(); }, 4000);
          }
          setTimeout(go, 2500);
          try { save(); } catch (e) {} /* flush state, never block leaving */
          var jobs = [];
          try {
            if ("serviceWorker" in navigator)
              jobs.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
                return Promise.all(regs.map(function (r) { return r.unregister(); }));
              }).catch(function () {}));
          } catch (e) {}
          try {
            if (window.caches)
              jobs.push(caches.keys().then(function (keys) {
                return Promise.all(keys.map(function (k) { return caches.delete(k); }));
              }).catch(function () {}));
          } catch (e) {}
          Promise.all(jobs).then(go, go);
        });
      });
    });
  }
  /* Lemmatisation (v91): tapped inflected forms find the base entry.
     Order: exact -> stored verbForms/plurals -> irregular map ->
     generated candidates validated against vocab -> closest matches. */
  var IRREGULAR_LEMMAS = {
    bin:"sein",bist:"sein",ist:"sein",sind:"sein",seid:"sein",war:"sein",waren:"sein",gewesen:"sein",
    habe:"haben",hast:"haben",hat:"haben",habt:"haben",hatte:"haben",hatten:"haben",gehabt:"haben",
    werde:"werden",wirst:"werden",wird:"werden",werdet:"werden",wurde:"werden",wurden:"werden",geworden:"werden",
    kam:"kommen",kamen:"kommen",gekommen:"kommen",ging:"gehen",gingen:"gehen",gegangen:"gehen",
    sah:"sehen",gesehen:"sehen",gab:"geben",gegeben:"geben",nahm:"nehmen",genommen:"nehmen",
    fuhr:"fahren",gefahren:"fahren",las:"lesen",gelesen:"lesen",sprach:"sprechen",gesprochen:"sprechen",
    schrieb:"schreiben",geschrieben:"schreiben",trank:"trinken",getrunken:"trinken",
    aß:"essen",gegessen:"essen",schlief:"schlafen",geschlafen:"schlafen",lief:"laufen",gelaufen:"laufen",
    wusste:"wissen",gewusst:"wissen",dachte:"denken",gedacht:"denken",brachte:"bringen",gebracht:"bringen",
    kann:"können",kannst:"können",könnt:"können",konnte:"können",muss:"müssen",musst:"müssen",müsst:"müssen",musste:"müssen",
    will:"wollen",willst:"wollen",wollt:"wollen",wollte:"wollen",darf:"dürfen",darfst:"dürfen",dürft:"dürfen",durfte:"dürfen",
    soll:"sollen",sollst:"sollen",sollt:"sollen",sollte:"sollen",möchte:"möchten",möchtest:"möchten",möchtet:"möchten",
    besser:"gut",besten:"gut",beste:"gut",mehr:"viel",meisten:"viel",lieber:"gern",liebsten:"gern",
    männer:"mann",frauen:"frau",kinder:"kind",häuser:"haus"
  };
  function bareWord(de) { return String(de || "").replace(/^(der|die|das)\s+/i, ""); }
  function deUmlaut(t) {
    return t.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/äu/g, "au");
  }
  function lemmaCandidates(t) {
    var out = [], seen = {};
    function add(x) { if (x && x.length > 1 && !seen[x]) { seen[x] = 1; out.push(x); } }
    [t, deUmlaut(t)].forEach(function (b) {
      add(b);
      /* verb endings -> infinitive */
      ["est","st","et","te","ten","t","e"].forEach(function (end) {
        if (b.length > end.length + 2 && b.slice(-end.length) === end) {
          var stem = b.slice(0, -end.length);
          add(stem + "en"); add(stem + "n"); add(stem);
          if (/[dt]$/.test(stem)) add(stem + "en");
        }
      });
      /* participle ge-...-t/en */
      if (/^ge/.test(b)) { var core = b.slice(2).replace(/(en|t)$/, ""); add(core + "en"); add(core + "n"); }
      /* noun plural/genitive + adjective endings */
      ["ern","en","er","es","e","s","n"].forEach(function (end) {
        if (b.length > end.length + 2 && b.slice(-end.length) === end) add(b.slice(0, -end.length));
      });
      /* comparative/superlative */
      ["sten","ste","er"].forEach(function (end) {
        if (b.length > end.length + 2 && b.slice(-end.length) === end) add(b.slice(0, -end.length));
      });
    });
    return out;
  }
  function lookupWord(raw) {
    var words = allWords();
    var tapped = String(raw || "").trim().replace(/^[„"«(]+|[.!?,;:)"»]+$/g, "");
    var t = tapped.toLowerCase();
    var byBare = {}, formIndex = {}, sepIndex = {};
    Object.keys(words).forEach(function (k) {
      var w = words[k], bare = bareWord(w.de).toLowerCase();
      if (!byBare[bare]) byBare[bare] = w;
      if (w.plural) formIndex[bareWord(w.plural).toLowerCase()] = w;
      if (w.verbForms) Object.keys(w.verbForms).forEach(function (p) {
        var form = String(w.verbForms[p]).toLowerCase(), parts = form.split(/\s+/);
        if (parts.length === 1) { if (!formIndex[form]) formIndex[form] = w; }
        else if (parts[0] && !sepIndex[parts[0]]) sepIndex[parts[0]] = w; /* separable stem: low priority, komme=kommen not ankommen */
      });
    });
    function hit(w, via) { return w ? { word: w, tapped: tapped, via: via } : null; }
    if (byBare[t]) return hit(byBare[t], "exact");
    if (formIndex[t]) return hit(formIndex[t], "form");
    if (IRREGULAR_LEMMAS[t] && byBare[IRREGULAR_LEMMAS[t]]) return hit(byBare[IRREGULAR_LEMMAS[t]], "irregular");
    if (sepIndex[t]) return hit(sepIndex[t], "form");
    var cands = lemmaCandidates(t);
    for (var i = 0; i < cands.length; i++) {
      if (byBare[cands[i]]) return hit(byBare[cands[i]], "lemma");
      if (formIndex[cands[i]]) return hit(formIndex[cands[i]], "lemma");
    }
    /* closest matches: shared prefix / small edit distance, no dead end */
    function dist(a, b) {
      var d = []; for (var i2 = 0; i2 <= b.length; i2++) d[i2] = i2;
      for (var i3 = 1; i3 <= a.length; i3++) { var prev = d[0]; d[0] = i3;
        for (var j = 1; j <= b.length; j++) { var tmp = d[j];
          d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i3 - 1] === b[j - 1] ? 0 : 1)); prev = tmp; } }
      return d[b.length];
    }
    var close = Object.keys(byBare).filter(function (b) { return b.length > 2; }).map(function (b) {
      var score = dist(t, b);
      if (b.indexOf(t.slice(0, 4)) === 0 || t.indexOf(b.slice(0, 4)) === 0) score -= 2;
      return { w: byBare[b], score: score };
    }).filter(function (x) { return x.score <= 3; })
      .sort(function (a, b) { return a.score - b.score; }).slice(0, 5)
      .map(function (x) { return x.w; });
    return { word: null, tapped: tapped, close: close };
  }
  window.__ddLookupWord = lookupWord; /* test/debug hook */
  function wordPopup(raw) {
    if (!window.DD_WORDBANK) { loadWordbank().then(function () { wordPopup(raw); }); return; }
    var found = lookupWord(raw), w = found.word;
    if (!w) {
      modal('<h2 class="pop-word">' + esc(found.tapped) + '</h2><p class="pop-sub">Not in your words yet.</p>' +
        (found.close.length ? '<p class="small muted">Closest matches</p><div class="row pop-actions">' +
          found.close.map(function (c) { return '<button class="btn small" data-close-word="' + esc(bareWord(c.de)) + '">' + esc(c.de) + "</button>"; }).join("") + "</div>" : "") +
        '<button class="btn primary block" id="pop-add">Add card</button>', "dict");
      $all("[data-close-word]").forEach(function (b) {
        b.addEventListener("click", function () { wordPopup(b.dataset.closeWord); });
      });
      $("#pop-add").addEventListener("click", function () { closeModal(); location.hash = "#/flashcards"; setTimeout(function () { var i = $("#custom-de"); if (i) { var d = i.closest("details"); if (d) d.open = true; i.value = found.tapped; focusNoJump(i); } }, 60); });
      return;
    }
    var lemmaNote = found.tapped.toLowerCase() !== bareWord(w.de).toLowerCase()
      ? '<p class="pop-lemma">' + esc(found.tapped.toLowerCase()) + " → <b>" + esc(bareWord(w.de)) + "</b></p>" : "";
    modal('<h2 class="pop-word">' + articleHtml(w) + "</h2>" + lemmaNote + '<p class="pop-sub">' + esc(w.en) + (w.plural ? ' · plural <b>' + esc(w.plural) + "</b>" : "") + "</p>" +
      (w.example ? '<p class="pop-example">' + esc(w.example) + '<span>' + esc(w.exampleEn || "") + "</span></p>" : "") +
      (w.verbForms ? '<p class="small">' + ["ich", "du", "er", "wir", "ihr", "sie"].filter(function (k) { return w.verbForms[k]; }).map(function (k) { return k + " <b>" + esc(w.verbForms[k]) + "</b>"; }).join(" · ") + "</p>" : "") +
      (w.note ? '<details class="why"><summary>Note</summary><p class="small muted">' + esc(w.note) + "</p></details>" : "") +
      '<div class="row pop-actions"><button class="btn" data-speak="' + esc(w.de) + '">' + ICON.speaker + ' Listen</button>' + starBtn("word:" + w.de, w.de) + "</div>" +
      '<label class="pop-note-label">Your note<textarea id="pop-note" placeholder="Mnemonic, example…">' + esc(S.notes["word:" + w.de] || "") + "</textarea></label>" +
      '<button class="btn primary block" id="pop-save" aria-label="Save note and add to flashcards">Save + add</button>', "dict");
    bindCommon($("#modal-root"));
    $("#pop-save").addEventListener("click", function () {
      var v = $("#pop-note").value.trim();
      setNote("word:" + w.de, v);
      if (!recordForWord(w) && !S.customCards.some(function (c) { return c.de === w.de; }))
        S.customCards.push(STORE.stamp(enrichWord(w)));
      poolCache = null;
      save(); closeModal(); toast("Saved — learn it in Cards");
    });
  }
  function download(name, content, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: type || "text/plain" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /* ---------- Views ---------- */

  /* Lesson tree (owner, 18 Dec): the winding step path lives INSIDE the
     lesson (#/lesson/:day) as its main navigation — Tree or List view.
     Home keeps only a today overview (unit card + dots) linking to it. */
  var HOME_STEP_NAMES = ["Intro", "Words", "Grammar", "Dialogue", "Test / Quiz", "Listening", "Speaking", "Writing"];
  var HOME_STEP_ICONS = ["book", "layers", "sliders", "chat", "list", "headphones", "mic", "note"];
  /* v179/v185 (owner): Settings -> Lesson sections toggles. Intro always
     on; the six learning sections can be turned off. No Finish step:
     the lesson auto-completes when every enabled section is done.
     Disabled sections never block completion. At least one learning
     section stays on (enforced in Settings). */
  /* v187 owner: Writing and Test / Quiz are their own sections, OFF
     by default — opt in here. v192: no Cards section in lessons
     (Cards tab + lesson Words SRS remain). */
  var LESSON_SECTIONS = [[1, "words", "🔤 Words"], [2, "grammar", "📖 Grammar"],
    [3, "dialogue", "💬 Dialogue"], [4, "quiz", "📝 Test / Quiz"],
    [5, "listening", "🎧 Listening"], [6, "speaking", "🗣️ Speaking"],
    [7, "writing", "✍️ Writing"]];
  var SECTION_DEFAULT_OFF = { quiz: 1, writing: 1 };
  function sectionOn(i) {
    var ls = (S.settings && S.settings.lessonSections) || {};
    var sec = LESSON_SECTIONS.filter(function (x) { return x[0] === i; })[0];
    if (!sec) return true;
    if (ls[sec[1]] != null) return ls[sec[1]] !== false;
    return !SECTION_DEFAULT_OFF[sec[1]];
  }
  function enabledSteps() {
    return [0].concat(LESSON_SECTIONS.filter(function (x) { return sectionOn(x[0]); })
      .map(function (x) { return x[0]; }));
  }
  function nextEnabledAfter(i) {
    var e = enabledSteps().filter(function (x) { return x > i; });
    return e.length ? e[0] : -1;
  }
  /* Completion integrity (debate P0): evidence per step, persisted so a
     reload cannot fake or lose it. stepEvidence[day][step] = true, or
     {speak,write} for step 6. */
  function markEvidence(day, step, sub) {
    S.stepEvidence = S.stepEvidence || {};
    var d = S.stepEvidence[day] = S.stepEvidence[day] || {};
    if (sub) { if (typeof d[step] !== "object" || !d[step]) d[step] = {}; d[step][sub] = true; }
    else d[step] = true;
    save();
  }
  function stepEvidenceOf(day, step) {
    return ((S.stepEvidence || {})[day] || {})[step];
  }
  function lessonStepState(day) {
    var lessonDone = S.completedDays.indexOf(day) >= 0;
    var enabled = enabledSteps();
    var doneSteps = ((S.lessonStepsDone || {})[day] || []).filter(function (i, j, a) {
      return enabled.indexOf(i) >= 0 && a.indexOf(i) === j;
    });
    /* v185: no Finish step — all enabled sections done (incl. legacy
       state that only lacked Finish, or sections just turned off)
       auto-completes the lesson, words join Cards as before. */
    if (!lessonDone && enabled.length &&
        enabled.every(function (i) { return doneSteps.indexOf(i) >= 0; })) {
      completeLesson(day, { quiet: true });
      lessonDone = true;
    }
    var nextIdx = -1;
    if (!lessonDone) {
      for (var k = 0; k < enabled.length; k++)
        if (doneSteps.indexOf(enabled[k]) < 0) { nextIdx = enabled[k]; break; }
    }
    return { lessonDone: lessonDone, doneSteps: doneSteps, enabled: enabled,
      total: enabled.length,
      doneCount: lessonDone ? enabled.length : doneSteps.length, nextIdx: nextIdx };
  }
  function stepDetail(day, i, lesson) {
    if (!lesson) return "";
    var att = S.exerciseAttempts && S.exerciseAttempts[day];
    return [canDo(lesson), lesson.words.length + " words", lesson.grammar.title,
      lesson.dialogue.length + " lines",
      att ? "Score " + att.right + "/" + att.total : lesson.exercises.length + " questions",
      lesson.dictation.length + " sentences", "Speak + write"][i] || "";
  }
  function unitCardHtml(day, asLink) {
    var cd = curriculumDay(day), lesson = LESSONS[day], st = lessonStepState(day);
    var goal = lesson ? canDo(lesson) : (cd ? cd.grammar : "");
    var inner = '<span class="unit-main"><span class="unit-eyebrow">Day ' + day + " · " + esc(cd ? cd.phase : "") +
      ' <span class="unit-count">' + st.doneCount + '/' + st.total + ' done</span></span>' +
      '<span class="unit-title">' + esc(cd ? cd.title : "Lesson") + "</span>" +
      (goal ? '<span class="unit-goal">' + esc(goal.charAt(0).toUpperCase() + goal.slice(1)) + "</span>" : "") +
      '</span><span class="unit-ic" aria-hidden="true">' + (st.lessonDone ? ICON.check : ICON.book) + "</span>";
    if (!asLink) return '<div class="unit-card" data-phase="' + esc(cd ? cd.phase : "") + '">' + inner + "</div>";
    return '<a class="unit-card" data-phase="' + esc(cd ? cd.phase : "") + '" href="#/lesson/' + day +
      '" aria-label="Day ' + day + " · " + esc(cd ? cd.title : "") + " — open lesson tree" +
      (st.nextIdx >= 0 ? ", next step " + HOME_STEP_NAMES[st.nextIdx] : ", completed") + '">' + inner + "</a>";
  }
  function lessonPathHtml(day) {
    var st = lessonStepState(day), lessonDone = st.lessonDone, doneSteps = st.doneSteps, nextIdx = st.nextIdx;
    var steps = st.enabled, last = steps.length - 1;
    var xsAll = [50, 68, 76, 68, 50, 32, 24, 32], rowH = 84;
    var xs = steps.map(function (_, pos) { return xsAll[pos % xsAll.length]; });
    function pt(pos) { return [xs[pos], 42 + pos * rowH]; }
    function smooth(upto) {
      if (upto < 1) return "";
      var d = "M" + pt(0)[0] + " " + pt(0)[1];
      for (var i = 1; i <= upto; i++) {
        var p0 = pt(Math.max(0, i - 2)), p1 = pt(i - 1), p2 = pt(i), p3 = pt(Math.min(last, i + 1));
        d += "C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) +
          " " + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) +
          " " + p2[0] + " " + p2[1];
      }
      return d;
    }
    return '<ol class="home-path lesson-tree" aria-label="Day ' + day + ' lesson steps">' +
      '<svg class="path-line" viewBox="0 0 100 ' + (steps.length * rowH) + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="path-track" d="' + smooth(last) + '"/>' +
      (nextIdx > 0 ? '<path class="path-done" d="' + smooth(steps.indexOf(nextIdx)) + '"/>' :
        lessonDone ? '<path class="path-done" d="' + smooth(last) + '"/>' : "") + "</svg>" +
      steps.map(function (i, pos) { var n = HOME_STEP_NAMES[i];
        var done = lessonDone || doneSteps.indexOf(i) >= 0;
        var cur = i === nextIdx;
        var cls = cur ? " current" : done ? " done" : " upcoming";
        var side = xs[pos] > 50 ? " label-left" : " label-right";
        return '<li class="path-row' + side + '" style="--x:' + xs[pos] + '%">' +
          (cur ? '<span class="path-next" aria-hidden="true">NEXT</span>' : "") +
          '<a class="path-node' + cls + '" data-path-step="' + i + '" href="#/lesson/' + day + "/step/" + i + '"' +
          (cur ? ' aria-current="step"' : "") +
          ' aria-label="' + n + (done && !cur ? ", completed" : cur ? ", next step" : ", upcoming") +
          ' — open Day ' + day + " " + n + '">' +
          '<span class="path-circle" aria-hidden="true">' +
          (done && !cur ? ICON.check : ICON[HOME_STEP_ICONS[i]]) + "</span>" +
          '<span class="path-label">' + n + "</span></a></li>";
      }).join("") + "</ol>";
  }
  function lessonListHtml(day) {
    var st = lessonStepState(day), lesson = LESSONS[day];
    return '<ol class="tree-list" aria-label="Day ' + day + ' lesson steps">' +
      st.enabled.map(function (i) { var n = HOME_STEP_NAMES[i];
        var done = st.lessonDone || st.doneSteps.indexOf(i) >= 0;
        var cur = i === st.nextIdx;
        var status = done && !cur ? "Done" : cur ? "NEXT" : "Upcoming";
        return '<li><a class="tree-row' + (cur ? " current" : done ? " done" : "") +
          '" data-path-step="' + i + '" href="#/lesson/' + day + "/step/" + i + '"' +
          (cur ? ' aria-current="step"' : "") + ' aria-label="' + n + ", " + status.toLowerCase() +
          ' — open Day ' + day + " " + n + '">' +
          '<span class="tree-ic" aria-hidden="true">' +
          (done && !cur ? ICON.check : ICON[HOME_STEP_ICONS[i]]) + "</span>" +
          '<span class="tree-main"><span class="tree-name">' + n + "</span>" +
          '<span class="tree-detail">' + esc(stepDetail(day, i, lesson)) + "</span></span>" +
          '<span class="chip' + (cur ? " next-chip" : done ? " done-chip" : "") + '">' + status + "</span></a></li>";
      }).join("") + "</ol>";
  }
  /* Step/lesson completion celebration, shown where the user lands:
     next step after Done, lesson-complete on the tree. */
  function celebrateToast(day) {
    var c = window.__ddCelebrate;
    if (!c) return false;
    if (day == null ? !c.lessonComplete : c.day !== day) return false;
    window.__ddCelebrate = null;
    var msg = c.lessonComplete
      ? "Day " + c.day + " lesson complete" +
        (c.wordsAdded ? " · " + c.wordsAdded + " words added to Cards" : "") + " — next lesson ready"
      : "✓ " + c.step + " done" + (c.next ? " — next: " + c.next : "");
    toast(msg, 3600);
    if (c.lessonComplete) confetti();
    return true;
  }
  /* Home: Resume today's lesson card after Progress, before Today (owner v175,
     restored). Opens the LESSON TREE with NEXT
     highlighted + fully visible; tap NEXT there to enter the step. */
  function resumeHtml(day) {
    var st = lessonStepState(day), cd = curriculumDay(day);
    if (st.lessonDone || st.nextIdx < 0) {
      if (day >= DATA.curriculum.length) {
        return '<a class="unit-card resume-card" href="#/exam" aria-label="All lessons complete, open Exam">' +
          '<span class="unit-main"><span class="unit-eyebrow">All ' + DATA.curriculum.length +
          ' lessons complete \u2713</span><span class="unit-title">Exam practice</span>' +
          '<span class="unit-goal">Mock tests and speaking</span></span>' +
          '<span class="resume-cta" aria-hidden="true">Exam</span></a>';
      }
      var nd = Math.min(DATA.curriculum.length, day + 1), ncd = curriculumDay(nd);
      return '<a class="unit-card resume-card" data-phase="' + esc(ncd ? ncd.phase : "") +
        '" href="#/lesson/' + nd + '" aria-label="Start Day ' + nd + " " +
        esc(ncd ? ncd.title : "") + ', open lesson tree">' +
        '<span class="unit-main"><span class="unit-eyebrow">Day ' + day + ' complete ✓ · Start Day ' + nd +
        '</span><span class="unit-title">' + esc(ncd ? ncd.title : "Lesson") + "</span>" +
        '<span class="unit-goal">Next: Intro · 0/' + enabledSteps().length + ' done</span></span>' +
        '<span class="resume-cta" aria-hidden="true">Start' + '</span></a>';
    }
    var started = st.doneCount > 0;
    return '<a class="unit-card resume-card" data-phase="' + esc(cd ? cd.phase : "") +
      '" href="#/lesson/' + day + '" aria-label="' +
      (started ? "Resume" : "Start") + " Day " + day + " " + esc(cd ? cd.title : "") +
      ", open lesson tree, next " + HOME_STEP_NAMES[st.nextIdx] + '">' +
      '<span class="unit-main"><span class="unit-eyebrow">Day ' + day + " · " + esc(cd ? cd.phase : "") +
      " · " + st.doneCount + '/' + st.total + ' done</span>' +
      '<span class="unit-title">' + esc(cd ? cd.title : "Lesson") + "</span>" +
      '<span class="unit-goal">Next: ' + HOME_STEP_NAMES[st.nextIdx] + "</span></span>" +
      '<span class="resume-cta" aria-hidden="true">' + (started ? "Resume" : "Start") + "</span></a>";
  }
  function viewHome(el) {
    migrateLegacyIfNeeded();
    var c = planCalc(), days = todaysLessons(), dueCount = dueKeysToday().length;
    var pct = c.totalLessons ? Math.min(100, Math.round(c.done / c.totalLessons * 100)) : 0;
    var minsToday = Math.max(S.studyLog[today()] || 0, (S.activity[today()] || {}).minutes || 0);
    /* Words today: distinct words scored today (lesson Words + Cards,
       one SRS advancement per word per day), toward the 10-word day. */
    var wordsToday = Math.min(SRS.MAX_NEW_CARDS_DAY, (S.activity[today()] || {}).cards || 0);
    var d0 = days[0], cd0 = curriculumDay(d0);
    var lessonDone = S.completedDays.indexOf(d0) >= 0;
    var week = dueWeeklyTest(); /* 0 = no weekly test due yet */
    var started = S.lessonStep && S.lessonStep[d0];
    function item(done, href, label, badge) {
      return '<a class="today-item' + (done ? " done" : "") + '" href="' + href + '"' + (done ? ' aria-label="Done"' : "") + '>' +
        '<span class="today-check" aria-hidden="true">' + (done ? ICON.check : "") + "</span>" +
        '<span class="today-label">' + label + "</span>" + (badge ? '<span class="chip">' + badge + "</span>" : "") + "</a>";
    }
    el.innerHTML =
      "<h1>" + (S.user && S.user.name && !S.user.guest ? "Hallo, " + esc(S.user.name.split(" ")[0]) : "Today") + "</h1>" +
      '<div class="home-stats home-stats-3" role="group" aria-label="Streak, minutes learned and words today">' +
      [[ICON.flame, S.streak.count + (S.streak.count === 1 ? " day" : " days"), "streak"],
       [ICON.clock, minsToday + "/" + S.plan.minutesPerDay + " min", "learned today"],
       [ICON.layers, wordsToday + "/" + SRS.MAX_NEW_CARDS_DAY, "words today"]]
        .map(function (x) { return '<span class="home-stat"><span class="home-stat-ic" aria-hidden="true">' + x[0] +
          '</span><b>' + x[1] + '</b><small>' + x[2] + "</small></span>"; }).join("") + "</div>" +
      (function () { var ranges = { basic: ["A2", 1, 42], A1: ["A2", 43, 84], A2: ["B1", 85, 132], B1: ["B2", 133, 156] };
        var r = ranges[S.plan.currentLevel] || ranges.basic;
        var doneIn = S.completedDays.filter(function (d) { return d >= r[1] && d <= r[2]; }).length;
        var lp = Math.round(doneIn / (r[2] - r[1] + 1) * 100);
        var from = S.plan.currentLevel === "basic" ? "A1" : S.plan.currentLevel;
        return '<p class="home-progress-label"><span>Progress ' + from + '</span><span>' + lp + '%</span></p>' +
          '<div class="progress" role="progressbar" aria-label="Progress ' + from + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + lp + '"><i style="width:' + lp + '%"></i></div>'; })() +
      resumeHtml(d0) +
      '<div class="row between today-head"><h2 class="section-title">Today</h2></div><div class="today-list" aria-label="Today checklist">' +
      (function () { var st0 = lessonStepState(d0);
        var lessonsToday = (S.activity[today()] || {}).lessons || 0;
        /* Planned count from study-plan pace, not days.length: near the
           end days.length shrinks, which would mark today Done early. */
        var planned = Math.max(1, Math.round(c.lessonsPerDay));
        if (st0.lessonDone || lessonsToday >= planned) {
          var lastDone = lastCompletedLessonToday() || d0;
          return item(true, "#/lesson/" + lastDone,
            ICON.book + " Lesson · Day " + lastDone, "Done");
        }
        var leftToday = planned - lessonsToday;
        return item(false, "#/lesson/" + d0,
          ICON.book + " Lesson · Day " + d0,
          leftToday > 1 ? leftToday + " left" : st0.doneCount + "/" + st0.total); })() +
      (function () {
        var cardsToday = (S.activity[today()] || {}).cards || 0;
        if (cardsToday > 0)
          return item(true, "#/flashcards", ICON.layers + " Cards", "Done");
        if (findSession("cards", null))
          return item(false, "#/flashcards", ICON.layers + " Cards · resume", "Paused");
        if (dueCount > 0)
          return item(false, "#/flashcards", ICON.layers + " Cards · " + dueCount + " due", "Review");
        if (enrolledCount() && newCardsLeftToday() <= 0)
          return item(true, "#/flashcards", ICON.layers + " Cards · nothing due", "Done");
        return item(false, "#/flashcards", ICON.layers + " Cards", enrolledCount() ? "" : "start");
      })() +
      (function () {
        if (week)
          return item(false, "#/test/" + week, ICON.pencil + " Test · Weekly test " + week, "Due");
        var takenToday = (S.testScores || []).filter(function (t) {
          return t.date === today() && /^Weekly test \d+$/.test(t.label || "");
        })[0];
        if (takenToday)
          return item(true, "#/profile/details", ICON.pencil + " Test · " + esc(takenToday.label), "Done");
        var nxt = nextWeeklyTest();
        return nxt
          ? item(false, "#/lesson/" + d0, ICON.pencil + " Test · Weekly test " + nxt.week,
              "After Day " + nxt.afterDay)
          : item(false, "#/exam", ICON.pencil + " Test · Exam", "");
      })() +
      "</div>";
    bindCommon(el);
    celebrateToast(null); /* lesson-complete celebration lands on Home */
  }
  function viewPlan(el) {
    var p = S.plan, c = planCalc();
    function opts(list, cur) { return list.map(function (x) { return '<option value="' + x + '"' + (x === cur ? " selected" : "") + ">" + levelLabel(x) + "</option>"; }).join(""); }
    function row(k, v) { return "<tr><th scope=\"row\">" + k + "</th><td><b>" + v + "</b></td></tr>"; }
    el.innerHTML = "<h1>Plan</h1>" +
      '<div class="row" role="group" aria-label="Preset">' +
      [["intensive", "Intensive · 2h"], ["steady", "Steady · 1h"], ["light", "Light · 30m"], ["custom", "Custom"]].map(function (x) {
        return '<button class="btn small preset-btn' + (p.preset === x[0] ? " selected" : "") + '" data-preset="' + x[0] + '" aria-pressed="' + (p.preset === x[0]) + '">' + x[1] + "</button>";
      }).join("") +
      infoBtn("From Basic to B1: Light (30 min/day) takes about 85 weeks, Steady about 49, Intensive about 27 — guided hours, 6 days a week. Changing anything re-plans around finished lessons — progress is never lost.", "Presets") + "</div>" +
      '<label>Now<select id="plan-current">' + opts(LEVEL_ORDER.slice(0, 6), p.currentLevel) + "</select></label>" +
      '<label>Target<select id="plan-target">' + opts(LEVEL_ORDER.slice(1), p.targetLevel) + "</select></label>" +
      '<label>Minutes / day<input type="number" inputmode="numeric" id="plan-min" min="5" max="480" step="5" value="' + p.minutesPerDay + '"></label>' +
      '<label>Days / week<input type="number" inputmode="numeric" id="plan-days" min="1" max="7" value="' + p.daysPerWeek + '"></label>' +
      '<div class="plan-weeks" aria-live="polite"><span>Weeks left</span><b id="plan-weeks-left">' + c.weeks + '</b><small id="plan-weeks-note">' + c.remaining + ' lessons left \u00b7 finish ' + fmtDate(c.projectedFinish) + '</small></div>' +
      '<button class="btn primary block" id="plan-save">Save plan</button>' +
      '<h2 class="section-title">Maths</h2>' +
      '<table class="maths"><tbody>' +
      row("Lessons left", c.remaining + " of " + c.totalLessons + " (" + c.levelsInRange.join(" + ") + ")") +
      row("Per day", c.lessonsPerDay.toFixed(2)) +
      row("Study days left", c.studyDays) +
      row("Hours left", c.remainingHours + "h") +
      row("Finish", fmtDate(c.projectedFinish)) +
      "</tbody></table>" +
      '<details class="accordion"><summary>Explanation</summary><p class="small muted">' +
      "Finish date is today plus the time for lessons left at this pace." +
      " Hours per level: " + Object.keys(LEVEL_HOURS).map(function (k) { return k + " " + LEVEL_HOURS[k] + "h"; }).join(" · ") +
      ". Planned hours include 1h weekly test.</p></details>";
    bindCommon(el);
    function draftPlan() {
      return { preset: p.preset, currentLevel: $("#plan-current", el).value,
        targetLevel: $("#plan-target", el).value, durationWeeks: c.weeks,
        minutesPerDay: Math.min(480, Math.max(5, +$("#plan-min", el).value || 30)),
        daysPerWeek: Math.min(7, Math.max(1, +$("#plan-days", el).value || 6)) };
    }
    function refreshWeeks() {
      var d = draftPlan(), dc = planCalc(d);
      $("#plan-weeks-left", el).textContent = dc.weeks;
      $("#plan-weeks-note", el).textContent = dc.remaining + " lessons left \u00b7 finish " + fmtDate(dc.projectedFinish);
    }
    ["plan-current", "plan-target", "plan-min", "plan-days"].forEach(function (id) {
      var n = $("#" + id, el);
      n.addEventListener("input", refreshWeeks); n.addEventListener("change", refreshWeeks);
    });
    $all("[data-preset]", el).forEach(function (b) { b.addEventListener("click", function () {
      var pr = b.dataset.preset; S.plan.preset = pr;
      if (pr === "intensive") { S.plan.minutesPerDay = 120; S.plan.daysPerWeek = 6; }
      if (pr === "steady") { S.plan.minutesPerDay = 60; S.plan.daysPerWeek = 6; }
      if (pr === "light") { S.plan.minutesPerDay = 30; S.plan.daysPerWeek = 6; }
      /* A preset is an explicit re-plan: duration follows the pace so
         lessons/day and the finish date stay honest (v110). */
      if (pr !== "custom") {
        S.plan.durationWeeks = planCalc(S.plan).weeks;
        delete S.plan.useEndDate; delete S.plan.endDate; delete S.plan.startDate;
      }
      save(); render();
    }); });
    $("#plan-save", el).addEventListener("click", function () {
      var cur = $("#plan-current", el).value, tar = $("#plan-target", el).value;
      if (LEVEL_ORDER.indexOf(tar) <= LEVEL_ORDER.indexOf(cur)) { toast("Target must be above current level"); return; }
      S.plan.currentLevel = cur; S.plan.targetLevel = tar;
      S.plan.minutesPerDay = Math.min(480, Math.max(5, +$("#plan-min", el).value || 30));
      S.plan.daysPerWeek = Math.min(7, Math.max(1, +$("#plan-days", el).value || 6));
      delete S.plan.useEndDate; delete S.plan.endDate; delete S.plan.startDate;
      S.plan.durationWeeks = planCalc(S.plan).weeks; /* legacy field, calculated */
      if (S.plan.preset !== "custom") {
        var match = (S.plan.minutesPerDay === 120 && "intensive") || (S.plan.minutesPerDay === 60 && "steady") || (S.plan.minutesPerDay === 30 && "light");
        if (match !== S.plan.preset) S.plan.preset = "custom";
      }
      save(); toast("Plan saved"); render();
    });
  }

  /* Lessons tab (v72 overhaul): level segmented tabs, week units,
     per-level progress, search + status, compact complete/redo. */
  var curriculumTab = null, curriculumStatus = "all", curriculumQuery = "", curriculumLimit = 60;
  function phaseTab(phase) { return phase === "Exam prep" ? "Exam" : phase; }
  function viewCurriculum(el) {
    var todayDay = nextLessonDay(), todayCd = curriculumDay(todayDay);
    if (!curriculumTab) curriculumTab = todayCd ? phaseTab(todayCd.phase) : "A1";
    var tabs = ["All", "A1", "A2", "B1", "📝 Exam"];
    function inTab(d) { return curriculumTab === "All" || phaseTab(d.phase) === curriculumTab; }
    var tabDays = DATA.curriculum.filter(inTab);
    var tabDone = tabDays.filter(function (d) { return S.completedDays.indexOf(d.day) >= 0; }).length;
    var pct = tabDays.length ? Math.round(tabDone / tabDays.length * 100) : 0;
    var html = '<div class="row between"><h1>Lessons</h1>' +
      '<a class="btn small primary" href="#/lesson/' + todayDay + '">Today \u00b7 Day ' + todayDay + "</a></div>" +
      '<div class="level-tabs" role="tablist" aria-label="Level">' + tabs.map(function (t) {
        var days = DATA.curriculum.filter(function (d) { return t === "All" || phaseTab(d.phase) === t; });
        var dn = days.filter(function (d) { return S.completedDays.indexOf(d.day) >= 0; }).length;
        return '<button type="button" role="tab" class="level-tab' + (curriculumTab === t ? " active" : "") +
          '" data-tab="' + t + '" aria-selected="' + (curriculumTab === t) + '">' + t +
          '<small>' + dn + "/" + days.length + "</small></button>";
      }).join("") + "</div>" +
      '<div class="curr-progress"><span>' + (curriculumTab === "All" ? "All levels" : curriculumTab) +
      " \u00b7 " + tabDone + "/" + tabDays.length + " done</span>" +
      '<span class="bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
      '<span style="width:' + pct + '%"></span></span><span>' + pct + "%</span></div>" +
      '<div class="curr-tools"><input type="search" id="curr-search" placeholder="Search lessons\u2026" ' +
      'aria-label="Search lessons" value="' + esc(curriculumQuery) + '">' +
      '<div class="filter-row" role="group" aria-label="Status">' +
      [["all", "All"], ["todo", "To do"], ["done", "Done"]].map(function (f) {
        return '<button type="button" class="filter-chip' + (curriculumStatus === f[0] ? " active" : "") +
          '" data-status="' + f[0] + '" aria-pressed="' + (curriculumStatus === f[0]) + '">' + f[1] + "</button>";
      }).join("") + "</div></div>";
    var q = curriculumQuery.trim().toLowerCase(), shown = 0, lastWeek = null, listOpen = false;
    DATA.curriculum.forEach(function (d) {
      if (!inTab(d)) return;
      var done = S.completedDays.indexOf(d.day) >= 0;
      if (curriculumStatus === "todo" && done) return;
      if (curriculumStatus === "done" && !done) return;
      if (q && (d.title + " " + d.grammar + " " + d.theme + " day " + d.day).toLowerCase().indexOf(q) < 0) return;
      shown++; if (shown > curriculumLimit) return;
      var wk = d.phase + "-" + d.week;
      if (wk !== lastWeek) {
        if (listOpen) html += "</div>";
        var weekDays = DATA.curriculum.filter(function (x) { return x.phase === d.phase && x.week === d.week; });
        var weekDone = weekDays.filter(function (x) { return S.completedDays.indexOf(x.day) >= 0; }).length;
        html += '<h2 class="unit-head"><span>Week ' + d.week + (curriculumTab === "All" ? " \u00b7 " + esc(d.phase) : "") +
          '</span><span class="unit-theme">' + esc(d.theme) + '</span><span class="chip">' +
          weekDone + "/" + weekDays.length + '</span></h2><div class="curr-list">';
        lastWeek = wk; listOpen = true;
      }
      var isToday = d.day === todayDay;
      html += '<div class="lesson-row' + (done ? " done" : "") + (isToday ? " today" : "") + '">' +
        '<a class="lesson-main" href="#/lesson/' + d.day + '">' +
        '<span class="day-badge' + (done ? " done" : isToday ? " today" : "") + '">' +
        (done ? ICON.check : d.day) + "</span>" +
        '<span class="lesson-text"><span class="lesson-title">' + esc(d.title) +
        (isToday ? ' <span class="chip today-chip">Today</span>' : "") + "</span>" +
        '<span class="lesson-grammar">' + esc(d.grammar) + "</span></span></a>" +
        '<button type="button" class="curr-toggle" data-toggle-day="' + d.day + '" aria-label="' +
        (done ? "Redo day " + d.day : "Mark day " + d.day + " complete") + '" title="' +
        (done ? "Redo" : "Mark complete") + '">' + (done ? ICON.check : "") + "</button></div>";
    });
    if (listOpen) html += "</div>";
    if (shown > curriculumLimit) html += '<button type="button" class="btn block" id="curr-more">Show more (' + (shown - curriculumLimit) + ")</button>";
    if (!shown) html += emptyState("Nothing here", "No lessons match.", "#/lesson/" + todayDay, "Today's lesson");
    el.innerHTML = html;
    bindCommon(el);
    $all("[data-tab]", el).forEach(function (b) {
      b.addEventListener("click", function () { curriculumTab = b.dataset.tab; curriculumLimit = 60; render(); });
    });
    $all("[data-status]", el).forEach(function (b) {
      b.addEventListener("click", function () { curriculumStatus = b.dataset.status; curriculumLimit = 60; render(); });
    });
    var search = $("#curr-search", el);
    if (search) search.addEventListener("input", function () {
      curriculumQuery = search.value; curriculumLimit = 60;
      var pos = search.selectionStart; render();
      var again = $("#curr-search", el); if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
    $all("[data-toggle-day]", el).forEach(function (b) {
      b.addEventListener("click", function () {
        var day = +b.dataset.toggleDay;
        if (S.completedDays.indexOf(day) >= 0) redoLesson(day); else completeLesson(day);
        render();
      });
    });
    var cm = $("#curr-more", el); if (cm) cm.addEventListener("click", function () { curriculumLimit += 96; render(); });
    var todayRow = $(".lesson-row.today", el);
    if (todayRow && !q && curriculumStatus === "all") ensureVisible(todayRow, 18);
  }

  /* Profile tab (v86, owner): replaces More. Basic profile header card
     on top (tap -> full detailed profile #/profile/detail, unchanged),
     former More menu grouped below. Header has no profile icon. */
  /* Time spent (owner v166, v179 details only): last 14 days, target from plan. */
  function timeSpentHtml() {
    var days = [], max = 1, total = 0;
    for (var i = 13; i >= 0; i--) {
      var d = addDaysStr(today(), -i);
      var m = Math.max(S.studyLog[d] || 0, (S.activity[d] || {}).minutes || 0);
      days.push({ d: d, m: m }); total += m; if (m > max) max = m;
    }
    return '<h2 class="section-title">Time spent \u00b7 14 days</h2><div class="bars" role="img" aria-label="Minutes studied each of the last 14 days, ' + total + ' minutes total">' +
      days.map(function (x) { return '<div class="bar" style="height:' + Math.max(3, Math.round(x.m / max * 100)) + '%" title="' + x.d + ": " + x.m + ' min">' + (x.m ? "<span>" + x.m + "</span>" : "") + "</div>"; }).join("") +
      '</div><p class="small muted">' + total + " min \u00b7 Target " + S.plan.minutesPerDay + " min/day</p>";
  }
  function viewProfileTab(el) {
    var u = S.user || {}, c = planCalc();
    var pct = c.totalLessons ? Math.round(S.completedDays.length / c.totalLessons * 100) : 0;
    var chev = '<span class="menu-chev" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></span>';
    function group(title, items) {
      return '<h2 class="section-title">' + title + '</h2><div class="menu-list">' + items.map(function (i) {
        return '<a href="' + i[0] + '">' + i[2] + chev + "</a>"; /* emoji+text label, no duplicate icon v179 */
      }).join("") + "</div>";
    }
    el.innerHTML = "<h1>Profile</h1>" +
      /* Whole card tap -> details, not Settings (owner v185).
         Edit account lives in details. */
      '<a class="profile-tab-head card" href="#/profile/details" aria-label="Your activity and progress details">' +
      '<span class="pt-top"><span class="pt-account-link">' +
      '<span class="avatar big" aria-hidden="true">' + esc(initials(u.name || "Guest")) + "</span>" +
      '<span class="profile-tab-id"><b>' + esc(u.name || "Guest") + "</b>" +
      '<span class="pt-level">' + esc(levelLabel(S.plan.currentLevel)) + " \u2192 " + esc(levelLabel(S.plan.targetLevel)) + "</span>" +
      '<span class="pt-stats">' + ICON.flame + " " + S.streak.count + "-day streak</span></span></span>" +
      '<span class="pt-details-link" aria-hidden="true">' + chev + "</span></span>" +
      '<span class="pt-progress">' +
      '<span class="progress" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></span>' +
      '<span class="pt-pct">' + pct + "% lessons</span></span></a>" +
      /* No Continue button on Profile (owner v189): Home Resume and
         Today Lesson carry that action. */
      dayNightHtml() +
      group("Learn", [["#/revenge", "target", "🎯 Retry mistakes"], ["#/speaking", "speaker", "🗣️ Speaking"], ["#/exam", "check", "📝 Exam"], ["#/grammar", "book", "📖 Grammar"], ["#/verbs", "repeat", "🔁 Verbs"],
        ["#/words", "layers", "🔤 Words"], ["#/bookmarks", "bookmark", "🔖 Saved"]]) +
      group("Track", [["#/journal", "journal", "📓 Journal"], ["#/questions", "chat", "💬 Questions"]]) +
      group("More", [["#/plan", "calendar", "🗓️ Study plan"],
        ["#/audio-test", "headphones", "🎧 Test audio"], ["#/help", "help", "❓ Help"], ["#/settings", "sliders", "⚙️ Settings"]]);
    $all("[data-daynight]", el).forEach(function (b) {
      b.addEventListener("click", function () { setDayNight(b.dataset.daynight); render(); });
    });
  }
  /* Day/Night quick switch (v87): preserves theme family
     (Deutschland <-> Nacht, Light <-> Dark); Sepia/Contrast/System
     map to Deutschland / Deutschland Nacht. Settings picker stays in
     sync because both write S.settings.theme via setTheme(). */
  function isNightTheme() {
    var r = resolvedTheme();
    return r === "dark" || r === "deutschland-nacht";
  }
  function setDayNight(mode) {
    var pref = themePref(), night = mode === "night";
    var next;
    if (pref === "light" || pref === "dark") next = night ? "dark" : "light";
    else next = night ? "deutschland-nacht" : "deutschland";
    setTheme(next);
  }
  function dayNightHtml() {
    var night = isNightTheme();
    var sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    var moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/></svg>';
    return '<div class="segmented daynight" role="group" aria-label="Day or night theme">' +
      '<button type="button" data-daynight="day" aria-pressed="' + !night + '" class="' + (!night ? "active" : "") + '">' + sun + "Day</button>" +
      '<button type="button" data-daynight="night" aria-pressed="' + night + '" class="' + (night ? "active" : "") + '">' + moon + "Night</button></div>";
  }


  /* Profile details (owner v174): tap card -> activity, time spent,
     words learned, streak, lessons. Helpful + motivating only:
     real numbers, one plain next step, no gimmicks. */
  function viewProfileDetails(el) {
    var u = S.user || {}, c = planCalc();
    var recs = Object.keys(srs().records).map(function (k) { return srs().records[k]; });
    var mastered = recs.filter(function (r) { return r.state === "mastered"; }).length;
    var learning = recs.length - mastered;
    var totalMins = 0;
    Object.keys(S.activity || {}).forEach(function (d) {
      totalMins += Math.max(S.studyLog[d] || 0, (S.activity[d] || {}).minutes || 0);
    });
    Object.keys(S.studyLog || {}).forEach(function (d) {
      if (!S.activity[d]) totalMins += S.studyLog[d] || 0;
    });
    var timeText = totalMins >= 60
      ? Math.floor(totalMins / 60) + "h " + (totalMins % 60) + "m" : totalMins + " min";
    var next = nextLessonDay();
    var line = S.completedDays.length >= c.totalLessons
      ? "All lessons done — exam practice next."
      : S.completedDays.length
        ? S.completedDays.length + (S.completedDays.length === 1 ? " lesson" : " lessons") +
          " done. Next: Day " + next + "."
        : "Start with Day 1 — a little every day adds up.";
    /* No back button (owner v179 correction): details is a Profile
       page — Profile title, same header card, Profile tab active.
       Bottom nav Profile returns to the tab main. */
    var pct = c.totalLessons ? Math.round(S.completedDays.length / c.totalLessons * 100) : 0;
    el.innerHTML = "<h1>Profile</h1>" +
      '<div class="profile-tab-head card">' +
      '<span class="pt-top"><span class="pt-account-link">' +
      '<span class="avatar big" aria-hidden="true">' + esc(initials(u.name || "Guest")) + "</span>" +
      '<span class="profile-tab-id"><b>' + esc(u.name || "Guest") + "</b>" +
      '<span class="pt-level">' + esc(levelLabel(S.plan.currentLevel)) + " \u2192 " + esc(levelLabel(S.plan.targetLevel)) + "</span>" +
      '<span class="pt-stats">' + ICON.flame + " " + S.streak.count + "-day streak</span></span></span></span>" +
      '<span class="pt-progress">' +
      '<span class="progress" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></span>' +
      '<span class="pt-pct">' + pct + "% lessons</span></span></div>" +
      '<p class="muted">' + line + "</p>" +
      '<div class="grid">' +
      '<div class="stat"><b>' + S.streak.count + (S.streak.count === 1 ? " day" : " days") + '</b><span>streak</span></div>' +
      '<div class="stat"><b>' + S.completedDays.length + " / " + c.totalLessons + '</b><span>lessons done</span></div>' +
      '<div class="stat"><b>' + recs.length + '</b><span>words learned</span></div>' +
      '<div class="stat"><b>' + timeText + '</b><span>time spent</span></div></div>' +
      '<p class="small muted">' + learning + " words learning · " + mastered + " mastered</p>" +
      timeSpentHtml() +
      /* Activity folded (owner v179): tap to expand heatmap + recent. */
      '<h2 class="section-title">Activity</h2>' + heatmapHtml(26) +
      '<details class="accordion"><summary>Recent activity</summary>' + recentActivityHtml(5) + "</details>" +
      /* v179: Progress page removed; important details folded here. */
      '<details class="accordion"><summary>Levels</summary>' + levelProgressRows() + "</details>" +
      '<details class="accordion"><summary>Scores</summary>' +
      ((S.testScores||[]).length ? S.testScores.slice().reverse().slice(0,10).map(function(t){return "<p>"+esc(t.label)+": <b>"+t.score+'%</b> <span class="muted small">'+fmtDate(t.date)+"</span></p>";}).join("") : '<p class="small muted">No test scores yet.</p>') +
      ((S.examResults||[]).length ? S.examResults.slice().reverse().slice(0,5).map(function(r){return "<p><b>"+esc(r.label)+"</b> · "+esc(r.prediction)+' <span class="muted small">'+fmtDate(r.date)+"</span></p>";}).join("") : "") +
      ((S.speakingSessions||[]).length ? '<p class="small muted">Speaking: '+S.speakingSessions.length+" sessions</p>" : "") + "</details>" +
      '<details class="accordion"><summary>Mistakes · ' + S.mistakes.length + "</summary>" +
      (S.mistakes.length ? S.mistakes.slice(-20).reverse().map(function(m){return "<p>Day "+m.day+": "+esc(m.q)+'<br><span class="feedback bad">✗ '+esc(m.given)+'</span> → <span class="feedback ok">'+esc(m.correct)+"</span></p>";}).join("") +
        '<div class="row"><a class="btn primary" href="#/revenge">Retry mistakes</a><button class="btn small" id="mistakes-clear">Clear</button></div>'
        : '<p class="small muted">None yet.</p>') + "</details>" +
      '<div class="done-actions"><a class="btn block" href="#/settings/account">Edit account</a></div>';
    var clr = $("#mistakes-clear", el);
    if (clr) clr.addEventListener("click", function () { S.mistakes = []; save(); render(); });
    bindCommon(el);
  }

  function viewHelp(el) {
    function acc(title, body, open) {
      return '<details class="accordion"' + (open ? " open" : "") + "><summary>" + title + "</summary>" + body + "</details>";
    }
    el.innerHTML = "<h1>Help</h1>" +
      acc("Daily routine",
        "<p><b>Resume</b> on Home opens today's lesson <b>tree</b> — it shows every part (Intro, Words, Grammar, " +
        "Dialogue, Exercises, Listening, Speaking): ✓ done, <b>NEXT</b> highlighted. " +
        "Switch to <b>List</b> view if you prefer rows. Each part shows only its own content " +
        "and progress; do the work in each part, tap <b>✓ Done</b> and the next part opens automatically. <b>Skip</b> moves on and the part stays to do. " +
        "Back to Lesson leaves without marking done.</p>" +
        '<a class="btn primary" href="#/lesson/' + nextLessonDay() + '">Today\'s lesson</a>', true) +
      acc("Lesson complete",
        "<p>When every part in the tree is done, the lesson completes by itself — " +
        "no Finish step. Its words join Cards for review tomorrow.</p>") +
      acc("Words &amp; Cards",
        "<p>Learn 5 words, then a short quiz — in the lesson and in Cards. " +
        "Right answers come back after 1, 3, 7, 16, 35, then 90 days. " +
        "Wrong answers come back tomorrow. One scored try per word per day; " +
        "extra practice is free.</p>" +
        '<p class="muted">Cards: review chunks of 20, up to 10 new words a day.</p><a class="btn" href="#/flashcards">Cards</a>') +
      acc("Notes &amp; questions",
        "<p>Note icon on any word adds a mnemonic (dot = note saved). Lesson note/question: Intro → Note &amp; question. " +
        "Copy questions from Profile → Questions for correction. Tap a German word for its dictionary entry.</p>") +
      acc("Audio",
        "<p>Speaker buttons read German aloud; voice/speed in Settings → Audio. No sound on iPhone: " +
        "silent switch OFF + volume up. German voice: open Settings, search “Read &amp; Speak” " +
        "(older iPhone: “Spoken Content”), tap Voices → German. " +
        "Android: search Settings for “Text-to-speech”, pick Google’s engine, Install voice data → Deutsch.</p>" +
        '<a class="btn" href="#/settings">Settings</a>') +
      acc("Profile &amp; backup",
        "<p>Saved on this device. Export a backup in Settings, or sign in for cloud sync.</p>" +
        '<div class="row"><a class="btn" href="#/profile/details">Profile</a><a class="btn" href="#/settings">Backup</a></div>') +
      acc("Words",
        "<p>One canonical word set shared with derwortschatz.com — same words and examples everywhere.</p>" +
        '<a class="btn" href="#/words">Words</a>') +
      acc("Offline", "<p>Works offline after first load. Add to home screen for app-like use.</p>");
  }

  /* ---------- Lesson ---------- */
  function normAnswer(s) {
    return String(s || "").trim().toLowerCase().replace(/[.!?]+$/, "").replace(/\s+/g, " ");
  }
  /* What goes in the blank, derived from the answer/options so the
     label matches the choices: article, preposition, pronoun, ending. */
  function blankKind(ex) {
    var words = (ex.options && ex.options.length ? ex.options : [ex.answer])
      .map(function (w) { return String(w || "").trim().toLowerCase(); }).filter(Boolean);
    if (!words.length) return "word";
    function allIn(set) { return words.every(function (w) { return set.indexOf(w) >= 0; }); }
    if (allIn(["der","die","das","den","dem","des","ein","eine","einen","einem","einer","eines",
      "kein","keine","keinen","keinem","keiner","mein","meine","meinen","meinem","meiner",
      "dein","deine","sein","seine","ihr","ihre","unser","unsere","euer","eure",
      "dieser","diese","dieses","diesen","diesem","jeder","jede","jedes","jeden","jedem",
      "alle","allen","allem","welcher","welche","welches","welchen","welchem"])) return "article";
    if (allIn(["in","an","auf","mit","zu","von","bei","nach","aus","für","ohne","um","durch",
      "gegen","über","unter","vor","hinter","neben","zwischen","seit","bis","während",
      "wegen","trotz","statt","entlang","gegenüber"])) return "preposition";
    if (allIn(["ich","du","er","sie","es","wir","ihr","mich","dich","ihn","uns","euch",
      "mir","dir","ihm","ihnen","sich","man"])) return "pronoun";
    if (words.every(function (w) { return /^-?[a-zäöüß]{1,3}$/.test(w) &&
      ["e","en","er","es","em","st","t","n","s","-e","-en","-er","-es","-em","-st","-t","-n","-s"].indexOf(w) >= 0; }))
      return "ending";
    if (allIn(["bin","bist","ist","sind","seid","war","waren","habe","hast","hat","haben","habt",
      "werde","wirst","wird","werden","werdet","kann","kannst","können","könnt","muss","musst",
      "müssen","müsst","will","willst","wollen","wollt","darf","darfst","dürfen","dürft",
      "soll","sollst","sollen","sollt","möchte","möchtest","möchten","möchtet","weiß","weißt","wissen"]))
      return "verb";
    return "word";
  }
  function exerciseHtml(ex, idx, prefix) {
    /* Owner: no persistent "?" / ___ placeholder. Blank = clean underline,
       tap it for a hint; feedback icon appears only after answering. */
    var qText = ex.type === "order" && /^(Put|Order)\b/.test(ex.q) ? "Put the words in order."
      : ex.type === "dictation" && /^(Listen|Type)\b/.test(ex.q) ? "Type what you hear." : ex.q;
    var blankLabel = blankKind(ex);
    var q = esc(qText).replace(/___/g,
      '<button type="button" class="ex-blank" data-ex-hint aria-label="Blank: ' + blankLabel +
      ' — tap for a hint"><span class="ex-blank-label">' + blankLabel + "</span></button>");
    if (q.indexOf("ex-blank") >= 0) q = q.replace(/\?\s*$/, ".");
    var id = prefix + "-" + idx, h = '<div class="exercise" data-ex="' + idx + '"><p class="ex-q"><span class="ex-num">' + (idx + 1) + '</span><span class="ex-q-text" lang="de">' + q + "</span></p>" +
      (q.indexOf("ex-blank") >= 0 && ex.type !== "order"
        ? '<p class="ex-fill-note">' + (ex.type === "mcq"
            ? "Choose the " + blankLabel + " for the blank."
            : "Type the " + blankLabel + " for the blank.") + "</p>" : "") +
      '<p class="ex-hint" data-ex-hint-text hidden></p>';
    if (ex.type === "mcq") {
      h += '<div class="options">' + ex.options.map(function (o) {
        return '<button type="button" class="option" data-answer="' + esc(o) + '">' + esc(o) + "</button>";
      }).join("") + "</div>";
    } else if (ex.type === "order") {
      h += '<div class="options" data-order-pool>' +
        ex.options.map(function (o) { return '<button type="button" class="option" data-word="' + esc(o) + '">' + esc(o) + "</button>"; }).join("") +
        '</div><p aria-label="Your sentence">→ <b data-order-built></b></p><div class="row"><button type="button" class="btn small" data-order-undo>Undo</button><button type="button" class="btn small primary" data-check>Check</button></div>';
    } else {
      if (ex.type === "dictation") h += '<button type="button" class="btn" data-speak="' + esc(ex.answer) + '">' + ICON.speaker + ' Listen</button>';
      h += '<label>Answer<span class="input-wrap"><input type="text" id="' + id + '" autocomplete="off" autocapitalize="off" placeholder="Auf Deutsch…"><span class="input-mark" aria-hidden="true"></span></span></label>' +
        '<button type="button" class="btn small primary" data-check>Check</button>';
    }
    return h + '<div class="feedback" data-feedback aria-live="polite"></div></div>';
  }
  /* Owner v83: inline ✓/✗ inside the input (right), Check button morphs
     to the right/wrong indicator, then becomes Next. No text label. */
  function markInput(box, ok) {
    var input = $("input", box), mark = $(".input-mark", box);
    if (input) { input.classList.toggle("input-ok", ok); input.classList.toggle("input-bad", !ok);
      input.setAttribute("aria-invalid", String(!ok)); }
    if (mark) { mark.innerHTML = ok ? ICON.check : ICON.x;
      mark.className = "input-mark show " + (ok ? "ok" : "bad"); }
  }
  function clearInputMark(box) {
    var input = $("input", box), mark = $(".input-mark", box);
    if (input) { input.classList.remove("input-ok", "input-bad"); input.removeAttribute("aria-invalid"); }
    if (mark) { mark.innerHTML = ""; mark.className = "input-mark"; }
  }
  function morphCheck(btn, ok, nextFn) {
    if (!btn) return;
    btn.dataset.state = "judged";
    btn.classList.remove("primary"); btn.classList.add(ok ? "check-ok" : "check-bad");
    btn.innerHTML = ok ? ICON.check : ICON.x;
    btn.setAttribute("aria-label", ok ? "Correct" : "Wrong");
    clearTimeout(btn._morphTimer);
    if (nextFn) btn._morphTimer = setTimeout(function () {
      if (btn.dataset.state !== "judged") return;
      btn.dataset.state = "next";
      btn.classList.remove("check-ok", "check-bad"); btn.classList.add("primary");
      btn.innerHTML = "Next" + ICON.arrowR;
      btn.setAttribute("aria-label", "Next");
    }, 1100);
  }
  function resetCheck(btn) {
    if (!btn) return;
    clearTimeout(btn._morphTimer); btn.dataset.state = "";
    btn.classList.remove("check-ok", "check-bad"); btn.classList.add("primary");
    btn.textContent = "Check"; btn.removeAttribute("aria-label");
  }
  function bindExercises(root, exercises, ctx) {
    var score = { right: 0, done: 0 };
    $all(".exercise", root).forEach(function (box) {
      var ex = exercises[+box.dataset.ex], fb = $("[data-feedback]", box), answered = false;
      function judge(given) {
        var ok = normAnswer(given) === normAnswer(ex.answer);
        box.dataset.result = ok ? "ok" : "bad";
        box.dataset.given = String(given || "");
        var firstTry = !answered;
        if (!answered) {
          answered = true; score.done++; if (ok) score.right++;
          if (ctx.day) {
            S.exerciseAttempts = S.exerciseAttempts || {};
            S.exerciseAttempts[ctx.day] = { done: score.done, right: score.right, total: exercises.length, updatedAt: STORE.nowIso() };
          }
          if (!ok && ctx.day) S.mistakes.push(STORE.stamp({ day: ctx.day, q: ex.q, given: given, correct: ex.answer, date: today() }));
          logActivity("exercises", 1); comboHit(ok); save();
        }
        /* Owner: no Correct/Wrong text — green check / red cross tells it.
           Wrong still shows the answer; aria-label carries it for AT. */
        /* fill/dictation: input mark + Check button already show it —
           feedback below is answer + explanation only, no third icon */
        fb.innerHTML = ($("input", box) ? "" :
          '<span class="pop-icon ' + (ok ? "pop-icon-ok" : "pop-icon-bad") +
          '" role="img" aria-label="' + (ok ? "Correct" : "Wrong") + '">' +
          (ok ? ICON.check : ICON.x) + "</span>") +
          (ok ? "" : "<span><b>" + esc(ex.answer) + "</b></span>") +
          (ex.explain ? '<details class="why"><summary>Explanation</summary><p class="small">' + esc(ex.explain) + "</p></details>" : "");
        $all("[data-ex-hint]", box).forEach(function (b) {
          b.innerHTML = '<span class="ex-blank-answer">' + esc(ex.answer) + "</span>";
          b.classList.add("filled", ok ? "ok" : "bad");
          b.setAttribute("aria-label", "Blank answer: " + ex.answer);
        });
        fb.className = "feedback " + (ok ? "ok" : "bad"); if (firstTry) sfx(ok ? "correct" : "wrong"); /* re-taps silent */
        markInput(box, ok);
        morphCheck($("[data-check]", box), ok, function () {
          var nx = document.getElementById("ex-next");
          if (nx && !nx.hidden) nx.click();
        });
        if (ctx.onScore) ctx.onScore(score);
        if (ctx.onJudge) ctx.onJudge(ex, ok, firstTry);
        return ok;
      }
      $all("[data-ex-hint]", box).forEach(function (b) {
        b.addEventListener("click", function () {
          var hint = $("[data-ex-hint-text]", box); if (!hint) return;
          var words = String(ex.answer || "").trim().split(/\s+/).filter(Boolean);
          hint.textContent = "Hint: starts with \u201C" + (words[0] || "").charAt(0) + "\u201D" +
            (words.length > 1 ? " · " + words.length + " words" : " · " + (words[0] || "").length + " letters");
          hint.hidden = !hint.hidden;
        });
      });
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
        if (check.dataset.state === "next") {
          var nx = document.getElementById("ex-next");
          if (nx && !nx.hidden) nx.click();
          return;
        }
        if (check.dataset.state === "judged") return;
        if (ex.type === "order") judge(built.join(" "));
        else judge($("input", box).value);
      });
      var inp = $("input", box);
      if (inp) inp.addEventListener("input", function () {
        if (check && check.dataset.state) { clearInputMark(box); resetCheck(check); }
      });
    });
    return score;
  }


  /* Lesson presentation layer (learning-science anatomy, derived from
     existing lesson data — no schema change): intro can-do + warm-up,
     chunked words + pronunciation tips, grammar pattern/mistake callout,
     dialogue reveal/shadowing, one-at-a-time exercises + retry wrong,
     slow dictation replay, speaking/writing scaffolding. */
  function pronTip(de) {
    var w = de.toLowerCase();
    if (w.indexOf("sch") >= 0) return "sch = sh";
    if (w.indexOf("ch") >= 0) return "ch = soft hiss (ich) / throat sound (ach)";
    if (w.indexOf("ei") >= 0) return "ei sounds like eye";
    if (w.indexOf("ie") >= 0) return "ie = long ee";
    if (w.indexOf("äu") >= 0 || w.indexOf("eu") >= 0) return "eu/äu sounds like oy";
    if (w.indexOf("w") >= 0) return "w sounds like v";
    if (w.indexOf("z") >= 0) return "z sounds like ts";
    if (w.indexOf("v") >= 0) return "v often sounds like f";
    if (w.indexOf("ß") >= 0) return "ß = sharp ss";
    return "";
  }
  function canDo(lesson) {
    var t = (lesson.topic || lesson.title || "").replace(/[.!?]+$/, "").trim();
    if (!t) return "";
    return t.charAt(0).toLowerCase() + t.slice(1);
  }
  function enhanceLesson(el, lesson, day) {
    function prog(step, done, total, label) {
      el.dispatchEvent(new CustomEvent("dd-step-progress", { detail: { step: step, done: done, total: total, label: label || "" } }));
    }
    function doneStep(step) { el.dispatchEvent(new CustomEvent("dd-complete-step", { detail: step })); }
    S.viewPrefs = S.viewPrefs || {};
    function pref(k, dflt) { return S.viewPrefs[k] || dflt; }
    function setPref(k, v) { S.viewPrefs[k] = v; save(); }
    function cardByTitle(t) {
      return Array.prototype.filter.call(el.querySelectorAll(":scope > .card"), function (c) {
        var h = c.querySelector("h2"); return h && h.textContent.indexOf(t) === 0;
      })[0];
    }
    /* 0 Intro */
    var prev = LESSONS[day - 1];
    var warm = prev ? prev.words.slice(0, 3) : lesson.words.slice(0, 3);
    var intro = document.createElement("div");
    intro.className = "card intro-card";
    intro.innerHTML =
      '<p class="objective"><b>Goal:</b> ' + esc(canDo(lesson)) + ".</p>" +
      '<p class="lesson-stats"><span>📚 ' + lesson.words.length + ' words</span>' +
      '<span>✏️ ' + lesson.exercises.length + ' exercises</span>' +
      '<span>⏱ ~' + Math.max(15, Math.round(S.plan.minutesPerDay / 4)) + " min lesson</span></p>" +
      "<h3>Warm-up</h3>" +
      warm.map(function (w) {
        return '<div class="warm-row"><span>' + esc(w.en) + '</span>' +
          '<button type="button" class="warm-reveal" data-warm="' + esc(w.de) + '" aria-label="Reveal German word">👁 Reveal</button></div>';
      }).join("");
    var h1 = el.querySelector("h1");
    h1.parentNode.insertBefore(intro, h1.nextSibling);
    var warmDone = 0;
    $all("[data-warm]", intro).forEach(function (b) {
      b.addEventListener("click", function () {
        b.outerHTML = "<b>" + esc(b.dataset.warm) + "</b>";
        prog(0, ++warmDone, warm.length);
      });
    });
    /* 1 Words: learn batches of 5, then a quiz (v111). Same review
       system as Cards; finishing every batch quiz completes the step,
       passing every word is not required. List view shows status only. */
    var wordsCard = cardByTitle("Words");
    if (wordsCard) {
      var wordEls = $all(".word", wordsCard);
      wordEls.forEach(function (we) { we.hidden = true; });
      var wMode = pref("words", "learn");
      if (wMode !== "list") wMode = "learn";
      var wBar = document.createElement("div");
      wBar.className = "row between word-bar";
      wBar.innerHTML = '<span class="small muted" data-w-progress></span>' +
        '<span class="segmented w-seg-toggle" data-w-toggle role="group" aria-label="Words view">' +
        '<button type="button" data-w-mode="learn">Learn</button>' +
        '<button type="button" data-w-mode="list">List</button></span>';
      var wToggleBtn = wBar.querySelector("[data-w-toggle]");
      var wh = wordsCard.querySelector("h2");
      wh.parentNode.insertBefore(wBar, wh.nextSibling);
      var flowWrap = document.createElement("div");
      flowWrap.className = "srs-flow";
      wordsCard.appendChild(flowWrap);
      /* List view = clean rows, status dots only (never un-flip cards:
         v35 flip-back rotation mirrored rows, owner bug 18 Dec). */
      var wordListWrap = document.createElement("div");
      wordListWrap.className = "word-list-rows";
      wordListWrap.innerHTML = lesson.words.map(function (w, i) {
        var bare = w.de.replace(/^(der|die|das)\s+/i, "");
        var head = w.article ? '<span class="art-' + w.article + '">' + esc(w.article) + "</span> " + esc(bare) : esc(w.de);
        return '<div class="word-row word-row-lesson" data-word-row="' + i + '">' +
          '<span class="word-row-emoji" aria-hidden="true">' + esc(w.emoji || "•") + "</span>" +
          '<div class="word-row-main"><b class="word-row-head" lang="de">' + head + "</b>" +
          '<span class="word-row-meta">' + esc(w.en) +
          (w.plural ? ' <span class="muted word-row-extra">· plural ' + esc(w.plural) + "</span>" : "") + "</span>" +
          '<span data-state-dot hidden></span></div>' +
          '<div class="word-row-actions">' +
          '<button type="button" class="btn small" data-speak="' + esc(w.de) +
          '" aria-label="Listen to ' + esc(w.de) + '">' + ICON.speaker + " Listen</button>" +
          (w.example ? '<button type="button" class="btn small" data-speak="' + esc(w.example) +
            '" aria-label="Listen to example">\uD83D\uDD0A Example</button>' : "") +
          starBtn("word:" + w.de, w.de) + wordNoteHtml(w) + "</div>" +
          (w.example ? '<div class="word-row-ex"><p class="word-row-example" lang="de">' +
            tappable(w.example) + '<br><span class="muted">' + esc(w.exampleEn || "") + "</span></p></div>" : "") +
          "</div>";
      }).join("");
      wordsCard.appendChild(wordListWrap);
      var wordBatches = SRS.batches(lesson.words, SRS.BATCH);
      function drawWordStates() {
        $all("[data-word-row]", wordListWrap).forEach(function (row, i) {
          var st = wordStatus(lesson.words[i]);
          var dot = row.querySelector("[data-state-dot]");
          dot.hidden = !st;
          dot.innerHTML = st ? statusDot(st === "mastered" ? "done" : "learning",
            st === "mastered" ? "Mastered" : "Learning") : "";
          row.classList.toggle("is-know", st === "mastered");
          row.classList.toggle("is-learning", st === "learning");
        });
      }
      function wordsDoneCount(sess) {
        var batchIdx = sess ? sess.batchIndex : (srs().lessonBatch[day] || 0);
        var answered = sess ? Object.keys(sess.answered).length : 0;
        return Math.min(lesson.words.length, batchIdx * SRS.BATCH + answered);
      }
      function drawWordsProgress(sess) {
        var doneCount = wordsDoneCount(sess);
        wBar.querySelector("[data-w-progress]").textContent =
          doneCount + "/" + lesson.words.length + " words";
        prog(1, doneCount, lesson.words.length, "words");
      }
      function lessonSession(batchIdx, practice) {
        return createSession({
          kind: "learn", surface: "lesson", day: day,
          batchIndex: batchIdx, batchCount: wordBatches.length,
          words: wordBatches[batchIdx].map(function (w) { return enrichWord(w, day); }),
          xpKey: "srs:lesson:" + day + ":batch:" + batchIdx,
          practice: !!practice
        });
      }
      function mountFlow() {
        if (!window.DD_WORDBANK) {
          flowWrap.innerHTML = '<p class="muted">Loading words…</p>';
          loadWordbank().then(function () {
            migrateLegacyIfNeeded();
            if (flowWrap.isConnected && wMode === "learn") mountFlow();
          });
          return;
        }
        migrateLegacyIfNeeded();
        var sess = findSession("lesson", day);
        if (!sess) {
          var batchIdx = srs().lessonBatch[day] || 0;
          if (batchIdx >= wordBatches.length) { drawWordsDone(); return; }
          sess = lessonSession(batchIdx, false);
        }
        mountSession(flowWrap, sess, { hideHead: true,
          onProgress: function (s) { drawWordsProgress(s); drawWordStates(); },
          onFinish: function (s) { drawBatchDone(s); }
        });
      }
      function drawBatchDone(sess) {
        drawWordsProgress(null);
        drawWordStates();
        var right = Object.keys(sess.answered).filter(function (k) {
          return sess.answered[k].correct;
        }).length;
        if (sess.batchIndex + 1 < sess.batchCount) {
          /* No batch counter/screen (owner): straight into the next
             set of words; the one header progress keeps counting. */
          if (sess.practice) {
            var next = lessonSession(sess.batchIndex + 1, true);
            mountSession(flowWrap, next, { hideHead: true,
              onProgress: function (s) { drawWordsProgress(s); },
              onFinish: drawBatchDone
            });
          } else mountFlow();
        } else {
          markEvidence(day, 1);
          drawWordsDone(right, sess.keys.length);
        }
      }
      function drawWordsDone(right, total) {
        drawWordsProgress(null);
        flowWrap.innerHTML = '<div class="empty srs-done-zone"><p class="empty-line">Words done ✓</p>' +
          '<div class="done-actions">' +
          '<button type="button" class="btn primary" data-w-done>✓ Done</button>' +
          '<button type="button" class="btn" data-w-practice>Practice again</button></div></div>';
        flowWrap.querySelector("[data-w-done]").addEventListener("click", function () {
          doneStep(1);
        });
        flowWrap.querySelector("[data-w-practice]").addEventListener("click", function () {
          var sess = lessonSession(0, true);
          mountSession(flowWrap, sess, { hideHead: true,
            onProgress: function (s) { drawWordsProgress(s); },
            onFinish: drawBatchDone
          });
        });
      }
      function drawWords() {
        var learn = wMode === "learn";
        wordsCard.classList.toggle("words-list", !learn);
        flowWrap.hidden = !learn;
        wordListWrap.hidden = learn;
        $all("[data-w-mode]", wToggleBtn).forEach(function (b) {
          var on = (b.dataset.wMode === "learn") === learn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        drawWordStates();
        drawWordsProgress(findSession("lesson", day));
        if (learn) mountFlow();
      }
      wToggleBtn.addEventListener("click", function (e) {
        var b = e.target.closest("[data-w-mode]");
        if (!b || b.dataset.wMode === wMode) return;
        wMode = b.dataset.wMode;
        setPref("words", wMode);
        drawWords(); window.scrollTo(0, 0);
      });
      drawWords();
    }
    /* 2 Grammar: pattern first + common mistake + quick check */
    var gCard = cardByTitle("Grammar");
    if (gCard && lesson.grammar.examples.length) {
      var pat = document.createElement("div");
      pat.className = "pattern";
      pat.innerHTML = '<p class="eyebrow">Pattern</p><p class="pattern-de" lang="de"><b>' + esc(lesson.grammar.examples[0].de) + "</b><br>" +
        '<span class="muted">' + esc(lesson.grammar.examples[0].en) + "</span></p>" +
        '<div class="grammar-check"><p class="eyebrow">Quick check</p>' +
        '<p class="small">Which sentence uses today\'s pattern?</p><div data-gc-options></div>' +
        '<p class="feedback" data-gc-feedback aria-live="polite"></p></div>';
      var gh = gCard.querySelector("h2");
      gh.parentNode.insertBefore(pat, gh.nextSibling);
      /* v97 order: Pattern -> Explanation (visible content) -> Examples
         -> Quick check last. */
      var expl = gCard.querySelector(".grammar-explanation");
      if (expl) pat.parentNode.insertBefore(expl, pat.nextSibling);
      /* v101: Pattern already shows example 1 — don't repeat it as the
         first example card. Remaining examples get their own heading. */
      var exLines = $all(".example-line", gCard);
      if (exLines.length > 1) {
        exLines[0].hidden = true;
        var exHead = document.createElement("p");
        exHead.className = "eyebrow grammar-examples-head";
        exHead.textContent = "Examples";
        exLines[1].parentNode.insertBefore(exHead, exLines[1]);
      }
      var qc = pat.querySelector(".grammar-check");
      if (qc) gCard.insertBefore(qc, gCard.lastElementChild);
      (function grammarCheck() {
        var correct = lesson.grammar.examples[0].de;
        var distract = [];
        [day - 1, day + 1, day - 2, day + 2].forEach(function (d) {
          var l = LESSONS[d];
          if (l && l.grammar.examples[0] && l.grammar.examples[0].de !== correct &&
              distract.indexOf(l.grammar.examples[0].de) < 0) distract.push(l.grammar.examples[0].de);
        });
        var opts = [correct].concat(distract.slice(0, 2));
        /* deterministic shuffle by day so it is stable across reloads */
        opts.sort(function (a, b) {
          return ((a.length * 31 + day * 7) % 13) - ((b.length * 31 + day * 7) % 13);
        });
        var box = gCard.querySelector("[data-gc-options]"), fb = gCard.querySelector("[data-gc-feedback]");
        var already = !!stepEvidenceOf(day, 2);
        box.innerHTML = opts.map(function (o) {
          return '<button type="button" class="option" data-gc="' + esc(o) + '"' +
            (already && o === correct ? ' aria-label="Correct answer"' : "") + ">" + esc(o) + "</button>";
        }).join("");
        if (already) fb.innerHTML = '<span class="pop-icon pop-icon-ok" role="img" aria-label="Correct">' + ICON.check + "</span>";
        $all("[data-gc]", box).forEach(function (b) {
          b.addEventListener("click", function () {
            var ok = b.dataset.gc === correct;
            $all("[data-gc]", box).forEach(function (x) {
              x.classList.toggle("correct", x.dataset.gc === correct);
              x.classList.toggle("wrong", x === b && !ok);
            });
            markEvidence(day, 2);
            fb.innerHTML = '<span class="pop-icon ' + (ok ? "pop-icon-ok" : "pop-icon-bad") +
              '" role="img" aria-label="' + (ok ? "Correct" : "Wrong") + '">' +
              (ok ? ICON.check : ICON.x) + "</span>" +
              (ok ? "" : "<span>" + esc(lesson.grammar.title) + "</span>");
            fb.className = "feedback " + (ok ? "ok" : "bad");
          });
        });
      })();
      if (window.IntersectionObserver) {
        var seenEx = {}, exTotal = lesson.grammar.examples.length;
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) seenEx[en.target.dataset.exIdx || "pattern"] = 1;
          });
          prog(2, Math.min(exTotal, 1 + Object.keys(seenEx).filter(function (k) { return k !== "pattern"; }).length), exTotal);
        }, { threshold: 0.4 });
        io.observe(pat);
        $all(".example-line", gCard).forEach(function (n, i) { n.dataset.exIdx = i; io.observe(n); });
      }
    }
    /* 3 Dialogue: all lines shown, shadowing + Play. */
    var dCard = cardByTitle("Dialogue");
    if (dCard) {
      if (S.viewPrefs) delete S.viewPrefs.dialogue; /* legacy pref */
      var lines = $all(".dialogue-line", dCard);
      markEvidence(day, 3);
      prog(3, lines.length, lines.length);
      /* Play all (v76): sequential lines, highlight + reveal, pause/stop.
         Button lives in header row-2 slot (where Words List sits). */
      var playCtl = document.createElement("span");
      playCtl.className = "dlg-play-ctl"; playCtl.dataset.dlgPlayCtl = "";
      playCtl.innerHTML = '<button type="button" class="btn small primary dlg-play-btn" data-dlg-play data-no-sfx aria-label="Play dialogue">' +
        ICON.play + "Play</button>" +
        '<button type="button" class="curr-toggle dlg-stop-btn" data-dlg-stop data-no-sfx aria-label="Stop dialogue" title="Stop" hidden>' +
        ICON.stop + "</button>";
      dCard.appendChild(playCtl);
      var playBtn = playCtl.querySelector("[data-dlg-play]"), stopBtn = playCtl.querySelector("[data-dlg-stop]");
      var dlgState = "idle", dlgIdx = 0, dlgGen = 0, dlgTimer = null, dlgPending = -1;
      function dlgUi() {
        playBtn.innerHTML = (dlgState === "playing" ? ICON.pause + "Pause" :
          dlgState === "paused" ? ICON.play + "Resume" : ICON.play + "Play");
        playBtn.setAttribute("aria-label", dlgState === "playing" ? "Pause dialogue" : "Play dialogue");
        stopBtn.hidden = dlgState === "idle";
      }
      function dlgHighlight(i) {
        lines.forEach(function (l, j) { l.classList.toggle("dlg-playing", j === i); });
      }
      function dlgStop() {
        dlgGen++; dlgState = "idle"; dlgPending = -1;
        if (dlgTimer) { clearTimeout(dlgTimer); dlgTimer = null; }
        AUD.stopSpeaking(); dlgHighlight(-1); dlgUi();
      }
      window.__ddDlgStop = dlgStop;
      function dlgPlayLine(i) {
        if (i >= lines.length) {
          dlgState = "idle"; dlgHighlight(-1); dlgUi();
          markEvidence(day, 3); prog(3, lines.length, lines.length);
          return;
        }
        dlgIdx = i;
        dlgHighlight(i); ensureVisible(lines[i], 18);
        var gen = ++dlgGen;
        var ok = AUD.speak(lesson.dialogue[i].de, S.settings.voiceRate,
          { voiceURI: S.settings.voiceURI, voiceMode: S.settings.voiceMode, pitch: S.settings.voicePitch,
            gender: speakerGender(lesson.dialogue[i].speaker),
            onEnd: function () {
              if (gen !== dlgGen || dlgState !== "playing") return;
              if (i + 1 >= lines.length) { dlgPlayLine(i + 1); return; }
              /* natural pause: longer when the speaker changes */
              var same = lesson.dialogue[i + 1].speaker === lesson.dialogue[i].speaker;
              dlgPending = i + 1;
              dlgTimer = setTimeout(function () {
                dlgTimer = null; dlgPending = -1;
                if (gen === dlgGen && dlgState === "playing") dlgPlayLine(i + 1);
              }, same ? 300 : 700);
            },
            onError: function (err) {
              if (gen !== dlgGen) return;
              dlgState = "idle"; dlgHighlight(-1); dlgUi(); toast(audioHint(), 7000);
            } });
        if (!ok) { dlgState = "idle"; dlgHighlight(-1); dlgUi(); toast(audioHint(), 7000); }
      }
      playBtn.addEventListener("click", function () {
        if (S.settings.muted) { toast("Audio is muted — turn it on in Settings → Audio."); return; }
        if (dlgState === "playing") {
          dlgState = "paused";
          if (dlgTimer) { clearTimeout(dlgTimer); dlgTimer = null; } /* pause pending gap too */
          AUD.pauseSpeaking(); dlgUi(); return;
        }
        if (dlgState === "paused") {
          dlgState = "playing"; dlgUi();
          if (dlgPending >= 0) {
            var nxt = dlgPending, gen2 = dlgGen;
            dlgTimer = setTimeout(function () {
              dlgTimer = null; dlgPending = -1;
              if (gen2 === dlgGen && dlgState === "playing") dlgPlayLine(nxt);
            }, 200);
          } else AUD.resumeSpeaking();
          return;
        }
        dlgState = "playing"; dlgUi(); dlgPlayLine(0);
      });
      stopBtn.addEventListener("click", dlgStop);
      dlgUi();
    }
    /* 4 Exercises: one-by-one focus + compact List overview (v84).
       List = scan/jump only: status circle, type, preview, your answer.
       Tap a row -> that question in focus view. No full cards stacked. */
    var eCard = cardByTitle("Exercises");
    if (eCard) {
      var exs = $all(".exercise", eCard);
      S.exerciseIndex = S.exerciseIndex || {};
      var cur = Math.min(exs.length - 1, Math.max(0, S.exerciseIndex[day] || 0));
      var exFilter = "all";
      function exResult(x) {
        if (x.dataset.result) return x.dataset.result;
        var fb = x.querySelector("[data-feedback]");
        if (fb && fb.classList.contains("bad")) return "bad";
        if (fb && fb.classList.contains("ok")) return "ok";
        return "";
      }
      function exTypeLabel(t) {
        return t === "mcq" ? "Choice" : t === "order" ? "Order" :
          t === "dictation" ? "Listening" : "Fill";
      }
      var seg = document.createElement("div");
      seg.className = "ex-seg-row";
      seg.innerHTML = '<div class="segmented ex-seg" role="tablist" aria-label="Exercise view">' +
        '<button type="button" data-ex-view="focus" role="tab">One by one</button>' +
        '<button type="button" data-ex-view="list" role="tab">List</button></div>';
      eCard.insertBefore(seg, exs[0]);
      var exListWrap = document.createElement("div");
      exListWrap.className = "ex-list-wrap"; exListWrap.hidden = true;
      eCard.appendChild(exListWrap);
      var nav = document.createElement("div");
      nav.className = "ex-nav";
      nav.innerHTML = '<div class="pager"><button type="button" class="btn pager-prev" id="ex-prev" aria-label="Previous question">' + ICON.arrowL + 'Previous</button>' +
        '<button type="button" class="btn primary pager-next" id="ex-next" aria-label="Next question">Next' + ICON.arrowR + '</button></div>';
      eCard.appendChild(nav);
      function goEx(i) {
        cur = Math.max(0, Math.min(exs.length - 1, i));
        S.exerciseIndex[day] = cur; save();
        setPref("exercises", "focus");
        drawExercises();
        ensureVisible(exs[cur], 18);
      }
      nav.querySelector("#ex-prev").addEventListener("click", function () { if (cur > 0) goEx(cur - 1); });
      nav.querySelector("#ex-next").addEventListener("click", function () {
        if (cur < exs.length - 1) { goEx(cur + 1); return; }
        var answered = exs.filter(function (x) { return exResult(x); }).length;
        if (answered >= exs.length) doneStep(4);
        else toast(answered + "/" + exs.length + " answered — finish them, or Skip below");
      });
      seg.querySelectorAll("[data-ex-view]").forEach(function (b) {
        b.addEventListener("click", function () { setPref("exercises", b.dataset.exView); drawExercises(); });
      });
      function drawList() {
        var answered = exs.filter(function (x) { return exResult(x); }).length;
        var wrongIdx = exs.map(function (x, i) { return exResult(x) === "bad" ? i : -1; })
          .filter(function (i) { return i >= 0; });
        var firstOpen = exs.findIndex(function (x) { return !exResult(x); });
        var groups = {};
        lesson.exercises.forEach(function (ex, i) {
          var r = exResult(exs[i]);
          if (exFilter === "todo" && r) return;
          if (exFilter === "wrong" && r !== "bad") return;
          var label = exTypeLabel(ex.type);
          (groups[label] = groups[label] || []).push(i);
        });
        var h = '<div class="ex-filter" role="group" aria-label="Filter exercises">' +
          ["all|All", "todo|To do", "wrong|Wrong"].map(function (f) {
            var parts = f.split("|");
            return '<button type="button" class="chip' + (exFilter === parts[0] ? " active" : "") +
              '" data-ex-filter="' + parts[0] + '" aria-pressed="' + (exFilter === parts[0]) + '">' + parts[1] + "</button>";
          }).join("") + "</div>";
        var any = false;
        ["Choice", "Fill", "Order", "Listening"].forEach(function (label) {
          if (!groups[label] || !groups[label].length) return;
          any = true;
          h += '<p class="ex-group-head">' + label + '</p><div class="ex-group">';
          groups[label].forEach(function (i) {
            var ex = lesson.exercises[i], r = exResult(exs[i]);
            var preview = String(ex.q || "").replace(/___/g, "…").replace(/\s+/g, " ");
            var given = exs[i].dataset.given || "";
            h += '<button type="button" class="ex-row' + (i === cur ? " current" : "") +
              '" data-ex-jump="' + i + '" aria-label="Question ' + (i + 1) +
              (r === "ok" ? ", correct" : r === "bad" ? ", wrong" : ", to do") + '">' +
              '<span class="ex-status ' + (r || "todo") + '" aria-hidden="true">' +
              (r === "ok" ? ICON.check : r === "bad" ? ICON.x : (i + 1)) + "</span>" +
              '<span class="ex-row-main"><span class="ex-row-q">' + esc(preview) + "</span>" +
              (given ? '<span class="ex-row-given">' + esc(given) + "</span>" : "") +
              "</span></button>";
          });
          h += "</div>";
        });
        if (!any) h += '<p class="muted small ex-list-empty">Nothing here.</p>';
        h += '<div class="ex-summary"><span>' +
          (wrongIdx.length ? wrongIdx.length + " wrong" : "All correct") + "</span>" +
          '<span class="ex-summary-btns">' +
          (wrongIdx.length ? '<button type="button" class="btn small" data-ex-retry>Retry wrong</button>' : "") +
          '<button type="button" class="btn small primary" data-ex-continue>' +
          (firstOpen >= 0 ? "Continue" : "Review") + "</button></span></div>";
        exListWrap.innerHTML = h;
        exListWrap.querySelectorAll("[data-ex-filter]").forEach(function (b) {
          b.addEventListener("click", function () { exFilter = b.dataset.exFilter; drawList(); });
        });
        exListWrap.querySelectorAll("[data-ex-jump]").forEach(function (b) {
          b.addEventListener("click", function () { goEx(+b.dataset.exJump); });
        });
        var retry = exListWrap.querySelector("[data-ex-retry]");
        if (retry) retry.addEventListener("click", function () { goEx(wrongIdx[0]); });
        exListWrap.querySelector("[data-ex-continue]").addEventListener("click", function () {
          goEx(firstOpen >= 0 ? firstOpen : cur);
        });
      }
      function drawExercises() {
        var overview = pref("exercises", "focus") === "list";
        var answered = exs.filter(function (x) { return exResult(x); }).length;
        seg.querySelectorAll("[data-ex-view]").forEach(function (b) {
          var on = (b.dataset.exView === "list") === overview;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", String(on));
        });
        exs.forEach(function (x, i) { x.hidden = overview || i !== cur; });
        exListWrap.hidden = !overview;
        nav.hidden = overview;
        nav.querySelector("#ex-prev").hidden = cur === 0;
        if (overview) drawList();
        prog(4, answered, exs.length, "answered");
      }
      drawExercises();
    }
    /* 5 Listening: slow replay */
    $all("[data-dict]", el).forEach(function (box, i) {
      var slow = document.createElement("button");
      slow.type = "button"; slow.className = "btn small"; slow.textContent = "Slow";
      slow.setAttribute("aria-label", "Slow replay");
      slow.setAttribute("data-no-sfx", "");
      slow.addEventListener("click", function () {
        if (!S.settings.muted) AUD.speak(lesson.dictation[i].de, 0.55,
          { voiceURI: S.settings.voiceURI, voiceMode: S.settings.voiceMode, pitch: S.settings.voicePitch });
        else toast("Audio is muted — Settings → Audio");
      });
      box.insertBefore(slow, box.children[1] || null);
    });
    /* 6 Speaking & writing scaffolding + timers */
    var sCard = cardByTitle("Speaking");
    if (sCard) {
      var starter = lesson.speaking.model.split(/[.!?]/)[0];
      var sp = document.createElement("p");
      sp.className = "small muted";
      sp.innerHTML = "Start: <b>" + esc(starter) + "…</b>";
      sCard.insertBefore(sp, sCard.children[2] || null);
      var tBtn = document.createElement("button");
      tBtn.type = "button"; tBtn.className = "btn small"; tBtn.textContent = "60s timer";
      tBtn.setAttribute("aria-label", "60-second speaking timer");
      tBtn.addEventListener("click", function () {
        var left = 60; tBtn.disabled = true;
        var iv = setInterval(function () {
          left--; tBtn.textContent = left + "s";
          if (left <= 0) { clearInterval(iv); tBtn.disabled = false; tBtn.textContent = "60s timer"; toast("Time — how did it feel?"); }
        }, 1000);
      });
      sCard.appendChild(tBtn);
    }
    var wCard = cardByTitle("Writing");
    if (wCard) {
      var wp = document.createElement("p");
      wp.className = "small muted";
      wp.innerHTML = '<details class="why"><summary>Starters</summary><p class="small"><b>Sehr geehrte Damen und Herren, … / Liebe/r …, … / Zuerst …, dann …, deshalb …</b>' +
        " Exam style: 4 content points, ~30 min.</p></details>";
      var ta = wCard.querySelector("textarea");
      if (ta && ta.parentNode) ta.parentNode.parentNode.insertBefore(wp, ta.parentNode);
    }
  }

  /* Lesson tree page (#/lesson/:day): canonical lesson navigation.
     Tree (winding nodes) or List (rows), preference remembered. */
  function viewLessonTree(el, day) {
    var cd = curriculumDay(day), lesson = LESSONS[day];
    if (!cd) { el.innerHTML = "<h1>Lesson not found</h1><a class='btn' href='#/curriculum'>Back to curriculum</a>"; return; }
    if (!lesson) {
      var c = planCalc();
      el.innerHTML = '<div class="tree-head"><a class="step-back" href="#/curriculum" aria-label="Back to lessons">' + 'Lessons</a></div>' +
        '<p class="lesson-kicker">Day ' + day + " · " + esc(cd.phase) + "</p><h1 class=\"lesson-title\">" + esc(cd.title) + "</h1>" +
        '<p class="muted">Coming soon <span class="chip">Soon</span></p>' +
        '<details class="accordion"><summary>Details</summary><p class="small muted">Grammar: ' + esc(cd.grammar) +
        ". Projected finish " + fmtDate(c.projectedFinish) + ". New batches land weekly, ahead of pace.</p></details>" +
        '<a class="btn primary block" href="#/lesson/' + nextLessonDay() + '">Today\'s lesson · Day ' + nextLessonDay() + "</a>";
      return;
    }
    var st = lessonStepState(day);
    var mode = pref("lessonTree", "tree") === "list" ? "list" : "tree";
    el.innerHTML =
      '<div class="tree-head">' +
      '<a class="step-back" href="#/" aria-label="Back to Home">' + 'Home</a>' +
      '<div class="view-toggle" role="group" aria-label="Lesson view">' +
      '<button type="button" data-tree-view="tree" aria-pressed="' + (mode === "tree") + '">Tree</button>' +
      '<button type="button" data-tree-view="list" aria-pressed="' + (mode === "list") + '">List</button>' +
      "</div></div>" +
      '<h1 class="sr-only">Day ' + day + " · " + esc(cd.title) + "</h1>" +
      unitCardHtml(day, false) +
      (mode === "tree" ? lessonPathHtml(day) : lessonListHtml(day)) +
      (st.lessonDone
        ? '<div class="card okbox"><p><b>Lesson complete</b> <span class="chip done-chip">✓ Done</span></p>' +
          '<div class="row">' +
          (day < DATA.curriculum.length
            ? '<a class="btn primary" href="#/lesson/' + (day + 1) + '">Next lesson · Day ' + (day + 1) + "</a>" : "") +
          '<button type="button" class="btn" id="tree-redo" aria-label="Redo lesson — resets completion and steps, keeps notes">Redo</button>' +
          "</div></div>"
        : "");
    $all("[data-tree-view]", el).forEach(function (b) {
      b.addEventListener("click", function () { setPref("lessonTree", b.dataset.treeView); render(); });
    });
    var redo = $("#tree-redo", el);
    if (redo) redo.addEventListener("click", function () { redoLesson(day); render(); });
    bindCommon(el);
    var celebrated = celebrateToast(day);
    setTimeout(function () {
      var node = $(".path-node.current, .tree-row.current", el);
      if (node) ensureVisible(node, 18); /* no-op when NEXT already on screen */
    }, 60);
  }

  function viewLesson(el, day, step) {
    if (step != null && !isNaN(step)) { S.lessonStep = S.lessonStep || {}; S.lessonStep[day] = Math.min(7, Math.max(0, step)); }
    var cd = curriculumDay(day), lesson = LESSONS[day];
    if (!cd) { el.innerHTML = "<h1>Lesson not found</h1><a class='btn' href='#/curriculum'>Back to curriculum</a>"; return; }
    if (!lesson) {
      var c = planCalc();
      el.innerHTML = '<p class="lesson-kicker">Day ' + day + " · " + esc(cd.phase) + "</p><h1 class=\"lesson-title\">" + esc(cd.title) + "</h1>" +
        '<p class="muted">Coming soon <span class="chip">Soon</span></p>' +
        '<details class="accordion"><summary>Details</summary><p class="small muted">Grammar: ' + esc(cd.grammar) +
        ". Projected finish " + fmtDate(c.projectedFinish) + ". New batches land weekly, ahead of pace.</p></details>" +
        '<a class="btn primary block" href="#/lesson/' + nextLessonDay() + '">Today’s lesson · Day ' + nextLessonDay() + "</a>";
      return;
    }
    var done = S.completedDays.indexOf(day) >= 0;
    el.innerHTML =
      '<p class="lesson-kicker">Day ' + day + " · " + esc(cd.phase) +
      (done ? ' <span class="chip done-chip">Done</span>' : "") + "</p>" +
      '<h1 class="lesson-title">' + esc(lesson.title) + "</h1>" +
      '<div class="card"><h2>Words' + infoBtn("Learn 5 words, then a short quiz. Words come back for review in Cards.", "Words") + "</h2>" +
      lesson.words.map(function (w, i) {
        return '<div class="word"><div class="row between"><b>' + articleHtml(w) + "</b><span>" + esc(w.en) + "</span></div>" +
          (w.plural ? '<span class="small muted">plural: ' + esc(w.plural) + "</span>" : "") +
          "<p>" + tappable(w.example) + '<br><span class="muted">' + esc(w.exampleEn || "") + "</span></p>" +
          '<div class="row"><button class="btn small" data-speak="' + esc(w.de) + '" aria-label="Listen to ' + esc(w.de) + '">' + ICON.speaker + ' Word</button>' +
          '<button class="btn small" data-speak="' + esc(w.example) + '" aria-label="Listen to example for ' + esc(w.de) + '">' + ICON.speaker + ' Example</button>' + starBtn("word:" + w.de, w.de) + wordNoteHtml(w) + "</div></div>";
      }).join("") + "</div>" +
      '<div class="card grammar-card"><h2>Grammar · ' + esc(lesson.grammar.title) + "</h2>" +
      lesson.grammar.examples.map(function (e) { return '<p class="example-line">' + tappable(e.de) + ' <button class="btn small icon-only" data-speak="' + esc(e.de) + '" aria-label="Listen: ' + esc(e.de) + '">' + ICON.speaker + '</button><br><span class="muted">' + esc(e.en) + "</span></p>"; }).join("") +
      grammarExplanationHtml(lesson) +
      '<div class="row">' + starBtn("grammar:" + lesson.grammar.title, lesson.grammar.title) + '<a class="btn small quiet-btn" href="#/grammar/sheets">Cheat sheets</a></div></div>' +
      '<div class="card"><h2>Dialogue' + infoBtn("Play a line, repeat it out loud at the same speed (shadowing), then reveal the next. EN = translation. Tap a word for its dictionary entry.", "Dialogue") + "</h2>" +
      lesson.dialogue.map(function (l, i) {
        var me = /^imam$/i.test(l.speaker || "");
        return '<div class="dialogue-line' + (me ? " me" : "") + '">' +
          '<div class="dlg-head"><span class="dlg-speaker">' + esc(l.speaker) + "</span>" +
          '<span class="dlg-actions"><button type="button" class="dlg-btn" data-speak-gender="' + (speakerGender(l.speaker) || "") + '" data-speak="' + esc(l.de) +
          '" aria-label="Listen to this line">' + ICON.speaker + "</button>" +
          '<button type="button" class="dlg-btn dlg-en" data-trans="' + i +
          '" aria-label="Show English translation" aria-pressed="false">EN</button></span></div>' +
          '<p class="dlg-de" lang="de">' + tappable(l.de) + "</p>" +
          '<p class="dlg-en-text" data-trans-text="' + i + '" hidden>' + esc(l.en) + "</p></div>";
      }).join("") + "</div>" +
      '<div class="card"><h2>Exercises</h2>' +
      lesson.exercises.map(function (ex, i) { return exerciseHtml(ex, i, "ex"); }).join("") + "</div>" +
      '<div class="card"><h2>Listening</h2>' +
      lesson.dictation.map(function (d, i) {
        return '<div class="exercise" data-dict="' + i + '"><button class="btn" data-speak="' + esc(d.de) + '" aria-label="Listen to sentence ' + (i + 1) + '">' + ICON.speaker + " " + (i + 1) + "</button>" +
          '<label>Type it<span class="input-wrap"><input type="text" autocomplete="off" autocapitalize="off" aria-label="Type what you hear"><span class="input-mark" aria-hidden="true"></span></span></label>' +
          '<button class="btn small" data-dict-check>Check</button> <button class="btn small" data-dict-show>Show</button>' +
          '<p class="feedback" data-dict-fb></p></div>';
      }).join("") + "</div>" +
      '<div class="card"><h2>Speaking</h2><p>' + esc(lesson.speaking.prompt) + '</p>' +
      '<div class="row"><button class="btn" id="rec-start">Record</button><button class="btn" id="rec-stop" disabled>Stop</button></div>' +
      '<p id="rec-status" class="muted" aria-live="polite"></p><div id="rec-play"></div>' +
      '<button class="btn" id="speak-model-btn" aria-label="Show model answer">Model</button><div id="speak-model" hidden><p>' + tappable(lesson.speaking.model) +
      ' <button class="btn small" data-speak="' + esc(lesson.speaking.model) + '">' + ICON.speaker + '</button></p><p class="muted">' + esc(lesson.speaking.modelEn || "") + "</p></div></div>" +
      '<div class="card"><h2>Writing</h2><p>' + esc(lesson.writing.prompt) + '</p>' +
      '<label>Your text<textarea id="write-text" placeholder="Schreib hier…"></textarea></label>' +
      '<p class="small muted"><span id="write-count">0</span> words</p>' +
      '<div class="row"><button class="btn" id="write-save" aria-label="Save writing to journal">Save writing</button><button class="btn" id="write-check" aria-label="Check my text">Check</button><button class="btn" id="write-export" aria-label="Copy text for correction">Copy</button><button class="btn" id="write-model-btn" aria-label="Show model text">Model</button></div>' +
      '<p class="feedback" id="write-feedback" aria-live="polite"></p>' +
      '<div id="write-model" hidden><p>' + tappable(lesson.writing.model) + "</p><h3>Check</h3><ul>" +
      lesson.writing.checklist.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div></div>" +
      '<div class="card"><details class="accordion"><summary>Note &amp; question</summary>' +
      '<label>Note<textarea id="lesson-note" placeholder="What was hard? What clicked?">' + esc(S.notes["lesson:" + day] || "") + "</textarea></label>" +
      '<button class="btn" id="note-save">Save</button>' +
      '<label>Question<textarea id="lesson-q" placeholder="e.g. Why den, not der?"></textarea></label>' +
      '<button class="btn" id="q-save" aria-label="Add to questions list">Add question</button></details></div>' +
"";

    enhanceLesson(el, lesson, day);
    /* Guided step flow: one step visible, remembered per lesson. */
    (function setupSteps() {
      var STEP_NAMES = ["Intro", "Words", "Grammar", "Dialogue", "Test / Quiz", "Listening", "Speaking", "Writing"];
      S.lessonStep = S.lessonStep || {};
      S.lessonStepsDone = S.lessonStepsDone || {};
      var current = Math.min(7, Math.max(0, S.lessonStep[day] || 0));
      if (!sectionOn(current)) {
        var nxt = nextEnabledAfter(current);
        current = nxt >= 0 ? nxt : enabledSteps()[enabledSteps().length - 1];
      }
      var doneSteps = S.lessonStepsDone[day] || [];
      var cards = Array.prototype.slice.call(el.querySelectorAll(":scope > .card"));
      function cardBy(title) {
        return cards.filter(function (c) { var h = c.querySelector("h2"); return h && h.textContent.indexOf(title) === 0; })[0];
      }
      var noteCard = cards.filter(function (c) { return c.querySelector("#lesson-note"); })[0];
      var stepNodes = [
        [el.querySelector(".intro-card"), noteCard], [cardBy("Words")], [cardBy("Grammar")], [cardBy("Dialogue")],
        [cardBy("Exercises")], [cardBy("Listening")],
        [cardBy("Speaking")], [cardBy("Writing")]
      ];
      cards.forEach(function (c) { var h = c.querySelector("h2");
        if (h && /^(Words|Dialogue|Exercises|Listening|Speaking|Writing)\b/.test(h.textContent)) h.classList.add("dup-head"); });
      /* IA (owner): step screen = slim top bar + current part only.
         Overall progress/next/completed live on the lesson tree. */
      var kicker = el.querySelector(".lesson-kicker"), h1 = el.querySelector("h1");
      if (kicker) kicker.remove();
      var bar = document.createElement("div");
      bar.className = "lesson-steps";
      bar.innerHTML = '<div class="step-head">' +
        '<button type="button" class="step-back" data-step-back aria-label="Back to lesson tree">' + ICON.arrowL + 'Lesson</button>' +
        '<span class="step-head-label" data-step-label></span></div>' +
        '<div class="step-subbar"><span class="step-count" data-step-count></span>' +
        '<span class="step-toggle-slot" data-step-toggle-slot></span>' +
        '<div class="progress step-progress" role="progressbar" aria-label="Progress in this part" ' +
        'aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-step-progress><i style="width:0%"></i></div></div>';
      h1.parentNode.insertBefore(bar, h1);
      h1.className = "sr-only"; /* visible title lives in the step bar */
      var sections = STEP_NAMES.map(function (n, i) {
        var sec = document.createElement("section");
        sec.className = "lesson-step";
        sec.dataset.step = i;
        sec.setAttribute("aria-label", n);
        stepNodes[i].filter(Boolean).forEach(function (node) { sec.appendChild(node); });
        var doneBar = document.createElement("div");
        doneBar.className = "step-done-bar";
        doneBar.innerHTML =
          '<div class="step-done-row">' +
          (i > 0
            ? '<button type="button" class="btn step-skip" data-step-skip="' + i +
              '" aria-label="Skip ' + esc(n) + ' — stays incomplete">Skip</button>' : "") +
          '<button type="button" class="btn primary step-done" data-step-done="' + i +
          '" aria-label="Mark ' + esc(n) + ' done">' +
          "✓ Done</button></div>";
        sec.appendChild(doneBar);
        bar.parentNode.insertBefore(sec, bar.nextSibling);
        return sec;
      });
      sections.forEach(function (sec) { bar.parentNode.appendChild(sec); });
      var partProg = {};
      function setProgress(i, done, total, label) {
        partProg[i] = [done, total, label || ""];
        if (i !== current) return;
        bar.querySelector("[data-step-count]").textContent =
          total > 1 ? done + "/" + total + (label ? " " + label : "") : "";
        var pct = total ? Math.round(done / total * 100) : 0;
        var pb = bar.querySelector("[data-step-progress]");
        pb.setAttribute("aria-valuenow", pct);
        pb.firstChild.style.width = pct + "%";
      }
      function initialProgress(i) {
        var sec = sections[i];
        if (i === 0) return [0, Math.min(3, lesson.words.length)];
        if (i === 1) {
          var t = (sec.querySelector("[data-w-progress]") || {}).textContent || "";
          var m = t.match(/(\d+)\/(\d+)/);
          return m ? [+m[1], +m[2], "words"] : [0, lesson.words.length, "words"];
        }
        if (i === 2) return [1, lesson.grammar.examples.length];
        if (i === 3) return [$all(".dialogue-line", sec).filter(function (n) { return !n.hidden; }).length,
          lesson.dialogue.length];
        if (i === 4) {
          var answered = $all(".exercise [data-feedback]", sec).filter(function (n) { return n.textContent; }).length;
          return [answered, lesson.exercises.length, "answered"];
        }
        if (i === 5) return [$all("[data-dict-fb]", sec).filter(function (n) { return n.textContent; }).length,
          lesson.dictation.length];
        return [0, 1];
      }
      /* Evidence gate (debate P0): Done unlocks only with real work.
         Intro exempt; already-done steps can re-advance. */
      function evidence(i) {
        if (i === 0) return true;
        if (doneSteps.indexOf(i) >= 0) return true;
        var ev = stepEvidenceOf(day, i);
        if (i === 1) return !!(srs().lessonWordsDone[day] || ev);
        if (i === 2) return !!ev;
        if (i === 3) return !!ev ||
          $all(".dialogue-line", sections[3]).every(function (n) { return !n.hidden; });
        if (i === 4) {
          var att = S.exerciseAttempts && S.exerciseAttempts[day];
          if (att && att.done >= lesson.exercises.length) return true;
          return $all(".exercise [data-feedback]", sections[4])
            .filter(function (n) { return n.textContent; }).length >= lesson.exercises.length;
        }
        if (i === 5) return !!ev ||
          $all("[data-dict]", sections[5]).filter(function (b) { return b.dataset.counted; })
            .length >= lesson.dictation.length;
        if (i === 6) return !!(ev && ev.speak);
        if (i === 7) return !!((ev && ev.write) ||
          (S.journal || []).some(function (j) { return j.day === day; }));
        return true;
      }
      var GATE_HINTS = ["", "",
        "Answer the quick check to finish — or Skip.",
        "Reveal every line to finish — or Skip.",
        "Answer every exercise to finish — or Skip.",
        "Attempt every dictation to finish — or Skip.",
        "Record speaking to finish — or Skip.",
        "Save writing to finish — or Skip."];
      function refreshGates() {
        for (var i = 0; i < 8; i++) {
          var btn = el.querySelector('[data-step-done="' + i + '"]');
          var skip = el.querySelector('[data-step-skip="' + i + '"]');
          if (!btn) continue;
          var ok = evidence(i), already = doneSteps.indexOf(i) >= 0;
          /* Done appears only once the part is complete. */
          btn.hidden = i === 1 ? true : !ok; /* Words: Next is the one primary; flow Done appears at completion */
          btn.disabled = !ok;
          if (skip) skip.hidden = already || ok;
        }
      }
      function completeStep(i) {
        if (!evidence(i)) { toast(GATE_HINTS[i] || "Finish this part first — or Skip."); refreshGates(); return; }
        var wasDone = doneSteps.indexOf(i) >= 0;
        if (!wasDone) sfx("complete"); /* gate-fail + revisits silent */
        if (!wasDone) {
          doneSteps.push(i);
          checkAchievements();
        }
        S.lessonStepsDone[day] = doneSteps;
        save();
        /* v185: last enabled section done auto-completes the lesson. */
        var wordsAdded = 0, lessonComplete = false;
        if (S.completedDays.indexOf(day) < 0 &&
            enabledSteps().every(function (x) { return doneSteps.indexOf(x) >= 0; })) {
          wordsAdded = completeLesson(day, { quiet: true });
          lessonComplete = true;
        }
        /* Owner 22 Dec final: Intro Done goes straight to Words; every
           other part Done returns to the lesson tree to pick next. */
        var nextIdx = nextEnabledAfter(i);
        window.__ddCelebrate = lessonComplete
          ? { day: day, lessonComplete: true, wordsAdded: wordsAdded,
              undoStep: wasDone ? null : i, step: STEP_NAMES[i] }
          : { day: day, step: STEP_NAMES[i],
              next: nextIdx >= 0 ? STEP_NAMES[nextIdx] : null,
              undoStep: wasDone ? null : i };
        location.hash = i === 0 ? "#/lesson/" + day + "/step/" + nextEnabledAfter(0) : "#/lesson/" + day;
      }
      function skipStep(i) {
        /* Skip: advance, no complete mark — it stays NEXT. */
        toast("Skipped " + STEP_NAMES[i] + " — still to do");
        var nxt = nextEnabledAfter(i);
        location.hash = nxt >= 0 ? "#/lesson/" + day + "/step/" + nxt : "#/lesson/" + day;
      }
      function show(i, focus) {
        current = Math.min(7, Math.max(0, i));
        if (!sectionOn(current)) {
          var nxt = nextEnabledAfter(current);
          current = nxt >= 0 ? nxt : enabledSteps()[enabledSteps().length - 1];
        }
        S.lessonStep[day] = current; save();
        sections.forEach(function (sec, j) { sec.hidden = j !== current; sec.inert = j !== current; });
        bar.querySelector("[data-step-label]").textContent = STEP_NAMES[current];
        var slot = bar.querySelector("[data-step-toggle-slot]");
        var tog = el.querySelector("[data-w-toggle]");
        var playCtl = el.querySelector("[data-dlg-play-ctl]");
        if (current !== 3 && window.__ddDlgStop) window.__ddDlgStop();
        if (slot && tog && current === 1) slot.appendChild(tog);
        else if (tog) { var wb = el.querySelector(".word-bar"); if (wb) wb.appendChild(tog); }
        if (slot && playCtl && current === 3) slot.appendChild(playCtl);
        var ip = partProg[current] || initialProgress(current);
        setProgress(current, ip[0], ip[1], ip[2]);
        if (focus) window.scrollTo(0, 0);
      }
      bar.querySelector("[data-step-back]").addEventListener("click", function () {
        location.hash = "#/lesson/" + day;
      });
      $all("[data-step-done]", el).forEach(function (b) {
        b.addEventListener("click", function () { completeStep(+b.dataset.stepDone); });
      });
      $all("[data-step-skip]", el).forEach(function (b) {
        b.addEventListener("click", function () { skipStep(+b.dataset.stepSkip); });
      });
      /* Any interaction may create evidence — re-check gates after it. */
      el.addEventListener("click", function () { setTimeout(refreshGates, 60); });
      el.addEventListener("input", function () { setTimeout(refreshGates, 60); });
      refreshGates();
      el.addEventListener("dd-complete-step", function (e) { completeStep(+e.detail || 0); });
      el.addEventListener("dd-step-progress", function (e) {
        if (e.detail) setProgress(e.detail.step, e.detail.done, e.detail.total, e.detail.label);
      });
      el.addEventListener("dd-goto-step", function (e) { show(+e.detail || 0, true); });
      show(current, true);
    })();
    bindCommon(el);
    celebrateToast(day);
    $all("[data-trans]", el).forEach(function (b) {
      b.addEventListener("click", function () { var t = $('[data-trans-text="' + b.dataset.trans + '"]', el);
        t.hidden = !t.hidden; b.setAttribute("aria-pressed", String(!t.hidden));
        b.setAttribute("aria-label", t.hidden ? "Show English translation" : "Hide English translation"); });
    });
    bindExercises(el, lesson.exercises, { day: day, onScore: function (s) {
      el.dispatchEvent(new CustomEvent("dd-step-progress",
        { detail: { step: 4, done: s.done, total: lesson.exercises.length, label: "answered" } }));
    } });
    $all("[data-dict]", el).forEach(function (box) {
      var d = lesson.dictation[+box.dataset.dict], fb = $("[data-dict-fb]", box);
      var dictCheck = $("[data-dict-check]", box);
      dictCheck.addEventListener("click", function () {
        if (dictCheck.dataset.state === "next") {
          var boxes = $all("[data-dict]", el), nxt = boxes[boxes.indexOf(box) + 1];
          if (nxt) { ensureVisible(nxt, 18); var ni = $("input", nxt); if (ni) focusNoJump(ni); }
          return;
        }
        if (dictCheck.dataset.state === "judged") return;
        var ok = normAnswer($("input", box).value) === normAnswer(d.de);
        if (!box.dataset.counted) { box.dataset.counted = "1"; logActivity("exercises", 1); comboHit(ok); save(); }
        markInput(box, ok);
        morphCheck(dictCheck, ok, function () {});
        var attempted = $all("[data-dict]", el).filter(function (b2) { return b2.dataset.counted; }).length;
        el.dispatchEvent(new CustomEvent("dd-step-progress",
          { detail: { step: 5, done: attempted, total: lesson.dictation.length } }));
        if (attempted >= lesson.dictation.length) markEvidence(day, 5);
        if (attempted >= lesson.dictation.length)
          setTimeout(function () {
            el.dispatchEvent(new CustomEvent("dd-complete-step", { detail: 5 }));
          }, 1600);
        if (ok) fb.textContent = "";
        else {
          var want = d.de.replace(/[.!?,]/g, "").split(/\s+/), got = $("input", box).value.replace(/[.!?,]/g, "").split(/\s+/);
          fb.innerHTML = want.map(function (w, wi) {
            return normAnswer(got[wi] || "") === normAnswer(w) ? esc(w) : "<b>" + esc(w) + "</b>";
          }).join(" ") + ' <span class="muted small">(bold = missed)</span>';
        }
        fb.className = "feedback " + (ok ? "ok" : "bad");
        if (!ok) { S.mistakes.push(STORE.stamp({ day: day, q: "Dictation", given: $("input", box).value, correct: d.de, date: today() })); save(); }
      });
      $("[data-dict-show]", box).addEventListener("click", function () { fb.textContent = d.de + " — " + d.en; fb.className = "feedback"; });
      var dictInp = $("input", box);
      if (dictInp) dictInp.addEventListener("input", function () {
        if (dictCheck.dataset.state) { clearInputMark(box); resetCheck(dictCheck); }
      });
    });
    var recorder = null;
    function speakWriteProg(step) {
      el.dispatchEvent(new CustomEvent("dd-step-progress", { detail: { step: step, done: 1, total: 1 } }));
      setTimeout(function () {
        el.dispatchEvent(new CustomEvent("dd-complete-step", { detail: step }));
      }, 900);
    }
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
        markEvidence(day, 6, "speak"); speakWriteProg(6);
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
    $("#write-check", el).addEventListener("click", function () {
      var text = $("#write-text", el).value.trim(), fb = $("#write-feedback", el);
      if (!text) { fb.textContent = "Write something first."; return; }
      var words = text.split(/\s+/), lower = " " + text.toLowerCase() + " ";
      var connectors = ["weil", "dass", "aber", "und", "denn", "deshalb", "trotzdem", "außerdem", "zuerst", "dann", "danach", "zum beispiel", "wenn", "obwohl"]
        .filter(function (c) { return lower.indexOf(" " + c + " ") >= 0 || lower.indexOf(" " + c + ",") >= 0; });
      var checks = [
        [words.length >= 40, words.length + " words (aim 40+)"],
        [/^(sehr geehrte|liebe|lieber|hallo|guten tag)/i.test(text), "greeting"],
        [/(mit freundlichen grüßen|viele grüße|liebe grüße|bis bald|ihr|dein)/i.test(text), "sign-off"],
        [connectors.length >= 2, connectors.length + " connectors (" + (connectors.join(", ") || "none") + ")"],
        [/[.!?]$/.test(text), "ends with punctuation"]
      ];
      fb.innerHTML = checks.map(function (c) { return (c[0] ? "✓ " : "✗ ") + esc(c[1]); }).join(" · ") +
        ". Tick the 4 content points in the model checklist yourself.";
      fb.className = "feedback";
    });
    $("#write-export", el).addEventListener("click", function () {
      var text = $("#write-text", el).value.trim();
      if (!text) { toast("Write something first"); return; }
      var payload = "Please correct my German (B1 exam style, explain the 3 most important fixes):\nTask: " +
        lesson.writing.prompt + "\n\n" + text;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(payload).then(function () { toast("Copied — paste it to Muse for correction"); },
          function () { toast("Copy failed — select the text manually"); });
      } else toast("Clipboard unavailable in this browser");
    });
    $("#write-save", el).addEventListener("click", function () {
      var text = $("#write-text", el).value.trim();
      if (!text) { toast("Write something first"); return; }
      S.journal.push(STORE.stamp({ day: day, prompt: lesson.writing.prompt, text: text, words: text.split(/\s+/).length, date: today() }));
      save(); toast("Saved to journal ✓");
      markEvidence(day, 7, "write"); speakWriteProg(7);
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
      $("#lesson-q", el).value = ""; save(); toast("Question added See Profile → Questions");
    });
  }

  /* ---------- Cards: review + learn, one system with lesson Words ---------- */
  function viewFlashcards(el) {
    el.innerHTML = "<h1>Cards</h1><p class='muted'>Loading…</p>";
    loadWordbank().then(function () {
      migrateLegacyIfNeeded();
      if (!el.isConnected) return;
      if (pendingStudy) {
        var ps = pendingStudy; pendingStudy = null;
        mountCardsSession(createSession({ kind: "learn", surface: "cards",
          words: ps.words, label: ps.label, back: ps.back, day: ps.day }));
        return;
      }
      drawCardsHome();
    });
    function wordForRecord(key) {
      var rec = srs().records[key];
      var hit = poolWords().filter(function (w) { return SRS.keyFor(w) === key; })[0];
      if (hit) return hit;
      var all = allWords()[String(rec.de).toLowerCase()];
      if (all) return enrichWord(all, all.day || null);
      return enrichWord({ de: rec.de, type: rec.pos, en: "" });
    }
    function cardsStatsHtml() {
      var recs = Object.keys(srs().records).map(function (k) { return srs().records[k]; });
      var mastered = recs.filter(function (r) { return r.state === "mastered"; }).length;
      /* Emoji + text always (owner): 🌱 learning, ⭐ mastered, ✨ new. */
      var stats = [["🔁", dueKeysToday().length, "Due"],
        ["🌱", recs.length - mastered, "Learning"],
        ["⭐", mastered, "Mastered"],
        ["✨", Math.max(0, newCardsLeftToday()), "New left"]];
      /* Home pattern: divided stat strip, emoji + text in every cell. */
      return '<div class="home-stats cards-stats" role="group" aria-label="Cards stats">' +
        stats.map(function (x) {
          return '<span class="home-stat"><span class="cards-stat-emoji" aria-hidden="true">' + x[0] +
            "</span><b>" + x[1] + "</b><small>" + x[2] + "</small></span>";
        }).join("") + "</div>";
    }
    function cardsDeckHtml() {
      var n = Object.keys(srs().records).length;
      /* Folded by default (owner); tap Deck to expand. Stats stay visible above. */
      return '<details class="accordion cards-deck"><summary>Deck' +
        (n ? ' <span class="chip">' + n + "</span>" : "") + "</summary>" + deckHtml() + "</details>";
    }
    function drawCardsHome() {
      /* Cards home (owner v189): two buttons only — Study (new words)
         and Review (due, else learning practice). A paused session
         resumes from its own button ("N left"); no Resume
         button, no "No reviews due" / "New words paused" text.
         Tapping the Cards tab never jumps straight into a session. */
      function pausedSession(kind) {
        var found = null;
        Object.keys(srs().sessions).forEach(function (id) {
          var sess = srs().sessions[id];
          if (sess && !sess.done && sess.surface === "cards" && sess.kind === kind)
            found = sess;
        });
        return found;
      }
      function pausedLeft(sess) {
        var n = sess.phase === "learn"
          ? (sess.keys || []).length - (sess.learnIdx || 0)
          : (sess.queue || []).length;
        return Math.max(1, n);
      }
      var studyPaused = pausedSession("learn"), reviewPaused = pausedSession("review");
      var due = dueKeysToday(), left = newCardsLeftToday();
      var pool = newWordsPool();
      var fresh = left > 0 ? pool : [];
      var canMore = left <= 0 && pool.length > 0;
      var recs = Object.keys(srs().records).map(function (k) { return srs().records[k]; });
      var mastered = recs.filter(function (r) { return r.state === "mastered"; }).length;
      var learningCount = recs.length - mastered;
      var suggest = due.length > 100 && srs().dismissedReviewOn !== today();
      var studyN = Math.min(SRS.CARDS_BATCH, fresh.length, left);
      var studySub = studyPaused ? pausedLeft(studyPaused) + " left"
        : fresh.length ? studyN + (studyN === 1 ? " new word" : " new words")
        : canMore ? "More new words" : "No new words";
      var studyOff = !studyPaused && !fresh.length && !canMore;
      var reviewSub = reviewPaused ? pausedLeft(reviewPaused) + " left"
        : due.length ? due.length + " due"
        : learningCount ? learningCount + " learning" : "Nothing yet";
      var reviewOff = !reviewPaused && !due.length && !learningCount;
      /* One primary: Review when reviews are due/paused, else Study. */
      var reviewPrimary = !reviewOff && (!!reviewPaused || due.length > 0 || studyOff);
      el.innerHTML = "<h1>Cards</h1>" + cardsStatsHtml() +
        (suggest
          ? '<div class="srs-suggest" role="note"><p>Many reviews due. Do one chunk of 20, then your lesson.</p>' +
            '<button type="button" class="btn small quiet-btn" id="srs-suggest-x" aria-label="Dismiss for today">Dismiss</button></div>'
          : "") +
        '<section class="card cards-primary" aria-label="Cards actions"><div class="srs-home-actions">' +
        '<div class="cards-two-actions">' +
        '<button type="button" class="btn cards-action' + (!reviewPrimary && !studyOff ? " primary" : "") +
          '" id="srs-study"' + (studyOff ? " disabled" : "") +
          ' aria-label="Study new words"><span class="cards-action-name">✨ Study</span>' +
          '<small class="cards-action-sub">' + studySub + "</small></button>" +
        '<button type="button" class="btn cards-action' + (reviewPrimary ? " primary" : "") +
          '" id="srs-review"' + (reviewOff ? " disabled" : "") +
          ' aria-label="Review due and learning words"><span class="cards-action-name">🔁 Review</span>' +
          '<small class="cards-action-sub">' + reviewSub + "</small></button>" +
        "</div>" +
        (!due.length && !reviewPaused && learningCount > 0
          ? '<p class="small muted cards-practice-note">Review practices learning words — your schedule stays the same.</p>'
          : "") +
        "</div></section>" +
        cardsDeckHtml() +
        '<details class="accordion"><summary>Add word</summary>' +
        '<label>German<input type="text" id="custom-de" placeholder="der Bahnhof" aria-label="German, with article if noun"></label>' +
        '<label>Plural<input type="text" id="custom-plural" placeholder="die Bahnhöfe" aria-label="Plural (optional)"></label>' +
        '<label>English<input type="text" id="custom-en" placeholder="train station"></label>' +
        '<label>Example<input type="text" id="custom-example" placeholder="Der Bahnhof ist groß." aria-label="Example sentence"></label>' +
        '<label>Emoji<input type="text" id="custom-emoji" placeholder="🚉" maxlength="8" aria-label="Emoji (optional, memory aid)"></label>' +
        '<button class="btn block" id="custom-add">Add word</button></details>';
      bindCommon(el);
      var x = $("#srs-suggest-x", el);
      if (x) x.addEventListener("click", function () {
        srs().dismissedReviewOn = today(); touchSrs(); save(); drawCardsHome();
      });
      var sb = $("#srs-study", el);
      if (sb) sb.addEventListener("click", function () {
        if (studyPaused) mountCardsSession(studyPaused);
        else startLearn(!fresh.length && canMore);
      });
      var rb = $("#srs-review", el);
      if (rb) rb.addEventListener("click", function () {
        if (reviewPaused) mountCardsSession(reviewPaused);
        else if (due.length) startReview();
        else startLearningReview();
      });
      $("#custom-add", el).addEventListener("click", function () {
        var de = $("#custom-de", el).value.trim(), en = $("#custom-en", el).value.trim();
        if (!de || !en) { toast("German + English needed"); return; }
        var m = de.match(/^(der|die|das)\s+/i);
        var w = { de: de, article: m ? m[1].toLowerCase() : null,
          plural: $("#custom-plural", el).value.trim() || null, en: en,
          emoji: $("#custom-emoji", el).value.trim(),
          example: $("#custom-example", el).value.trim(), exampleEn: "",
          type: m ? "noun" : "other", custom: true };
        S.customCards.push(STORE.stamp(w));
        poolCache = null;
        save(); toast("Added — study it here in Cards"); drawCardsHome();
      });
    }
    function deckHtml() {
      var keys = Object.keys(srs().records).sort(function (a, b) {
        var ra = srs().records[a], rb = srs().records[b];
        if ((ra.state === "mastered") !== (rb.state === "mastered"))
          return ra.state === "mastered" ? 1 : -1;
        return String(ra.due || "9999") < String(rb.due || "9999") ? -1 : 1;
      });
      if (!keys.length) return '<p class="small muted">No words yet. Study new words above.</p>';
      return keys.slice(0, 40).map(function (k) {
        var r = srs().records[k];
        return '<div class="srs-deck-row"><span>' + esc(r.de) + "</span>" +
          (r.state === "mastered"
            ? '<span class="chip done-chip">Mastered</span>'
            : '<span class="chip">' + (SRS.isDue(r, today()) ? "due" : "due " + fmtDate(r.due)) + "</span>") +
          "</div>";
      }).join("") + (keys.length > 40
        ? '<p class="small muted">and ' + (keys.length - 40) + " more in Words</p>" : "");
    }
    function startReview() {
      var keys = dueKeysToday().slice(0, SRS.CHUNK);
      if (!keys.length) { drawCardsHome(); return; }
      var sess = createSession({
        kind: "review", surface: "cards",
        words: keys.map(wordForRecord)
      });
      mountCardsSession(sess);
    }
    function startLearningReview() {
      /* Practice current Learning words now. SRS.score already keeps
         one advancement per word per day: due words score normally,
         early / already-scored words are practice only, schedule kept. */
      var keys = Object.keys(srs().records).filter(function (k) {
        return srs().records[k].state !== "mastered";
      }).sort(function (a, b) {
        return String(srs().records[a].due || "9999") < String(srs().records[b].due || "9999") ? -1 : 1;
      }).slice(0, SRS.CHUNK);
      if (!keys.length) { drawCardsHome(); return; }
      var sess = createSession({
        kind: "review", surface: "cards", practice: true,
        words: keys.map(wordForRecord)
      });
      mountCardsSession(sess);
    }
    function startLearn(extra) {
      var left = newCardsLeftToday();
      /* Learn more is the owner's explicit choice past the daily cap:
         one more batch, enrolled and scheduled like any new word. */
      var words = newWordsPool().slice(0, extra ? SRS.CARDS_BATCH : Math.min(SRS.CARDS_BATCH, left));
      if (!words.length) { drawCardsHome(); return; }
      var s = srs();
      if (s.newDay.date !== today()) s.newDay = { date: today(), keys: [] };
      words.forEach(function (w) {
        var k = SRS.keyFor(w);
        if (s.newDay.keys.indexOf(k) < 0) s.newDay.keys.push(k);
      });
      var sess = createSession({ kind: "learn", surface: "cards", words: words });
      mountCardsSession(sess);
    }
    function mountCardsSession(sess) {
      /* v196 owner: no header while studying Cards (no title, no
         Study label) — Cards button left + progress. Cards -> home. */
      el.innerHTML = "<div class='srs-flow' id='cards-flow'></div>";
      var flow = $("#cards-flow", el);
      mountSession(flow, sess, {
        noHeadLabel: true,
        onPause: function () {
          /* Cards button: session saved, back to Cards home;
             Study/Review resumes it ("N left"). */
          saveSession(sess);
          drawCardsHome();
        },
        onFinish: function (s) { drawCardsDone(s); }
      });
    }
    function drawCardsDone(sess) {
      var right = Object.keys(sess.answered).filter(function (k) {
        return sess.answered[k].correct;
      }).length;
      var due = dueKeysToday().length;
      var poolLeft = newWordsPool().length > 0;
      var canLearn = newCardsLeftToday() > 0 && poolLeft;
      var canMore = !canLearn && poolLeft;
      el.innerHTML = "<h1>Cards</h1>" + cardsStatsHtml() +
        '<div class="empty srs-done-zone"><p class="empty-line">' +
        (sess.label ? "Study done ✓" : sess.practice ? "Learning review done ✓" : sess.kind === "review" ? "Review done ✓" : "New words done ✓") +
        " · " + right + "/" + sess.keys.length + " right</p>" +
        '<div class="done-actions">' +
        (sess.back ? '<a class="btn primary block" href="' + esc(sess.back) + '">Back to ' +
          (sess.back === "#/verbs" ? "Verbs" : sess.day ? "Lesson" : "Words") + "</a>" : "") +
        (!sess.back && due > 0 ? '<button type="button" class="btn primary block" id="srs-next-review">Review ' +
          Math.min(SRS.CHUNK, due) + (Math.min(SRS.CHUNK, due) === 1 ? " more word</button>" : " more</button>") : "") +
        (!sess.back && canLearn ? '<button type="button" class="btn block' + (due > 0 ? "" : " primary") +
          '" id="srs-next-learn">Study new words</button>' : "") +
        (!sess.back && canMore ? '<button type="button" class="btn srs-learn-more' + (due > 0 ? "" : " primary") +
          '" id="srs-next-more">Study more</button>' : "") +
        '<a class="btn block" href="#/">Home</a></div></div>' +
        cardsDeckHtml();
      var nr = $("#srs-next-review", el);
      if (nr) nr.addEventListener("click", startReview);
      var nl = $("#srs-next-learn", el);
      if (nl) nl.addEventListener("click", function () { startLearn(false); });
      var nm = $("#srs-next-more", el);
      if (nm) nm.addEventListener("click", function () { startLearn(true); });
    }
  }

  /* ---------- Notes / Questions / Bookmarks ---------- */
  function viewNotes(el) {
    var keys = Object.keys(S.notes).sort(function (a, b) {
      return String((S.notesMeta || {})[b] || "") < String((S.notesMeta || {})[a] || "") ? -1 : 1;
    });
    function noteLabel(k) {
      if (k.indexOf("lesson:") === 0) return "Day " + k.slice(7);
      if (k.indexOf("word:") === 0) return k.slice(5);
      return "Note";
    }
    el.innerHTML = "<h1>Notes</h1>" +
      '<div class="done-actions notes-new"><button type="button" class="btn primary" id="note-new">+ New note</button></div>' +
      '<div class="card note-editor" id="note-editor" hidden>' +
      '<label>New note<textarea id="note-new-text" rows="4" placeholder="Write your note…" aria-label="New note"></textarea></label>' +
      '<div class="note-edit-actions"><button type="button" class="btn quiet-btn" id="note-new-cancel">Cancel</button>' +
      '<button type="button" class="btn primary" id="note-new-save">Save</button></div></div>' +
      (keys.length ? '<label>Search<input type="search" id="note-search" placeholder="Search…" aria-label="Search notes"></label>' : "") +
      '<div id="note-list"></div>' +
      (keys.length ? '<div class="done-actions"><button class="btn quiet-btn" id="note-export" aria-label="Export notes as Markdown">Export</button></div>' : "");
    function draw(q) {
      var list = keys.filter(function (k) { return !q || (noteLabel(k) + " " + S.notes[k]).toLowerCase().indexOf(q.toLowerCase()) >= 0; });
      $("#note-list", el).innerHTML = list.length ? list.map(function (k) {
        return '<div class="card note-card" data-note-card="' + esc(k) + '"><b>' + esc(noteLabel(k)) + '</b>' +
          '<p class="note-text">' + esc(S.notes[k]) + '</p>' +
          '<div class="note-actions"><button type="button" class="btn quiet-btn" data-note-edit="' + esc(k) + '" aria-label="Edit note: ' + esc(noteLabel(k)) + '">Edit</button>' +
          '<button type="button" class="btn quiet-btn danger-text" data-note-del="' + esc(k) + '" aria-label="Delete note: ' + esc(noteLabel(k)) + '">Delete</button></div></div>';
      }).join("") : '<p class="empty-line notes-empty">' + (q ? "No matches" : "No notes yet") + "</p>";
      $all("[data-note-edit]", el).forEach(function (b) { b.addEventListener("click", function () {
        var k = b.dataset.noteEdit, card = b.closest("[data-note-card]");
        card.innerHTML = "<b>" + esc(noteLabel(k)) + "</b>" +
          '<textarea data-note="' + esc(k) + '" rows="4" aria-label="Edit note">' + esc(S.notes[k]) + "</textarea>" +
          '<div class="note-edit-actions"><button type="button" class="btn quiet-btn" data-note-cancel>Cancel</button>' +
          '<button type="button" class="btn primary" data-note-save="' + esc(k) + '">Save</button></div>';
        var ta = card.querySelector("textarea"); ta.focus();
        card.querySelector("[data-note-save]").addEventListener("click", function () {
          if (!ta.value.trim()) { toast("Note is empty — use Delete to remove it"); ta.focus(); return; }
          setNote(k, ta.value.trim()); save(); toast("Saved"); render();
        });
        card.querySelector("[data-note-cancel]").addEventListener("click", function () { draw(q); });
      }); });
      $all("[data-note-del]", el).forEach(function (b) { b.addEventListener("click", function () {
        var k = b.dataset.noteDel, preview = String(S.notes[k] || "");
        if (preview.length > 90) preview = preview.slice(0, 90) + "…";
        modal("<h2>Delete this note?</h2><p class=\"muted\">" + esc(preview) + "</p>" +
          '<div class="note-edit-actions"><button type="button" class="btn quiet-btn" id="note-del-cancel">Cancel</button>' +
          '<button type="button" class="btn danger" id="note-del-yes">Delete</button></div>', "confirm");
        $("#note-del-cancel").addEventListener("click", closeModal);
        $("#note-del-yes").addEventListener("click", function () {
          setNote(k, ""); save(); closeModal(); toast("Deleted"); render();
        });
      }); });
    }
    draw("");
    var editor = $("#note-editor", el), newText = $("#note-new-text", el);
    $("#note-new").addEventListener("click", function () {
      editor.hidden = false; $("#note-new").closest(".notes-new").hidden = true; newText.focus();
      editor.scrollIntoView({ block: "nearest" });
    });
    $("#note-new-cancel").addEventListener("click", function () {
      editor.hidden = true; newText.value = "";
      $("#note-new").closest(".notes-new").hidden = false; $("#note-new").focus();
    });
    $("#note-new-save").addEventListener("click", function () {
      var v = newText.value.trim();
      if (!v) { toast("Write something first"); newText.focus(); return; }
      setNote("note:" + Date.now(), v); save(); toast("Saved"); render();
    });
    var search = $("#note-search", el);
    if (search) search.addEventListener("input", function () { draw(this.value); });
    var ne = $("#note-export", el); if (ne) ne.addEventListener("click", function () {
      download("deutsch-daily-notes.md", "# Deutsch Daily notes\n\n" + keys.map(function (k) { return "## " + noteLabel(k) + "\n" + S.notes[k] + "\n"; }).join("\n"), "text/markdown");
    });
  }
  function viewQuestions(el) {
    el.innerHTML = "<h1>Questions</h1>" +
      (S.questions.length ? S.questions.map(function (q, i) {
        return '<div class="card"><p>' + (q.context ? '<b>' + esc(q.context) + '</b> ' : '') + '<span class="muted small">' + fmtDate(q.askedAt || q.date) + "</span></p><p>" + esc(q.text) + "</p>" +
          '<label class="check"><input type="checkbox" data-q-done="' + i + '"' + (q.answered ? " checked" : "") + "><span>Answered</span></label>" +
          '<button class="btn small quiet-btn danger-text" data-q-del="' + i + '">Delete</button></div>';
      }).join("") : emptyState("No questions yet", "Open a lesson, then Intro → Note & question to add one.", "#/lesson/" + nextLessonDay(), "Today's lesson")) +
      (S.questions.length ? '<div class="row"><button class="btn primary" id="q-copy" aria-label="Copy all questions for chat">Copy</button><button class="btn" id="q-export" aria-label="Export questions as Markdown">Export</button></div>' : '');
    $all("[data-q-done]", el).forEach(function (cb) { cb.addEventListener("change", function () { var q = S.questions[+cb.dataset.qDone]; q.answered = cb.checked; q.updatedAt = STORE.nowIso(); save(); }); });
    $all("[data-q-del]", el).forEach(function (b) { b.addEventListener("click", function () { S.questions.splice(+b.dataset.qDel, 1); save(); render(); }); });
    function qText() { return S.questions.filter(function (q) { return !q.answered; }).map(function (q) { return "- [" + q.context + "] " + q.text; }).join("\n") || "No open questions."; }
    var qc=$("#q-copy", el); if (qc) qc.addEventListener("click", function () {
      var t = "My German questions:\n" + qText();
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast("Copied Paste into chat"); });
      else modal('<h2>Copy this</h2><textarea readonly>' + esc(t) + "</textarea>", "confirm");
    });
    var qe=$("#q-export", el); if (qe) qe.addEventListener("click", function () { download("deutsch-daily-questions.md", "# Questions\n" + qText(), "text/markdown"); });
  }
  function viewBookmarks(el) {
    var words = allWords();
    el.innerHTML = "<h1>Saved</h1>" + (S.bookmarks.length ? S.bookmarks.map(function (k) {
      k = String((k && k.key) || k || "");
      var label = k.replace(/^(word|grammar|lesson):/, "");
      var w = k.indexOf("word:") === 0 ? words[label.toLowerCase()] : null;
      if (w) return wordRowHtml(w);
      return '<div class="card"><div class="row between"><b>' + esc(label) + "</b>" + starBtn(k, label) + "</div></div>";
    }).join("") : emptyState("Nothing saved", "Tap the star on words and grammar to save them here.", "#/curriculum", "Lessons"));
    bindCommon(el);
  }

  /* ---------- Search / Grammar / Verbs ---------- */

  /* ---------- Vocabulary (canonical word bank) ---------- */

  /* Main categories only (owner): each word in exactly one, emoji label.
     Presentation layer — canonical wordbank/derwortschatz data untouched,
     SRS keys unchanged. Einbürgerungstest section excluded from Words. */
  var WORD_CATS = [
    ["👋 Greetings", /Begrüßung/], ["👨‍👩‍👧 Family & people", /Familie|Personen/],
    ["🍽️ Food & drink", /Essen|Obst|Gemüse/], ["🏠 Home", /Wohnen/],
    ["🛒 Shopping & money", /Einkaufen/], ["🚌 Transport", /Transport|Richtungen/],
    ["🏙️ City & places", /Stadt/], ["💼 Work", /Berufe|Werkzeug/],
    ["🎓 School & learning", /Schule/], ["❤️ Health & body", /Gesundheit|Körper/],
    ["😊 Feelings", /Gefühle/], ["🌳 Nature & weather", /Natur/],
    ["🐶 Animals", /Tiere/], ["👕 Clothes", /Kleidung/],
    ["⚽ Free time", /Freizeit/], ["🗣️ Communication", /Kommunikation|Sprache/],
    ["🔢 Numbers & time", /Zahlen|Uhrzeit|Zeit|Wochentage|Monate/],
    ["🎨 Colours", /Farben/], ["🌍 Countries", /Länder/],
    ["📚 Grammar words", /Artikel|Pronomen|Präpositionen|Konjunktionen|Adverbien|Fragewörter|Kasus|Grammatik/],
    ["🏃 Verbs", /verben|Verben/i], ["✨ Everyday", /Alltag|Eigenschaften|Ausdrücke|App-Wörter/]
  ];
  function wordCategory(w) {
    var tags = (w.tags || []).join(" ");
    for (var i = 0; i < WORD_CATS.length; i++) if (WORD_CATS[i][1].test(tags)) return WORD_CATS[i][0];
    if (w.type === "verb") return "🏃 Verbs";
    if (w.type === "phrase") return "🗣️ Communication";
    if (/adj|adv/.test(w.type || "")) return "✨ Everyday";
    if (/prep|conj/.test(w.type || "")) return "📚 Grammar words";
    return "📖 Lessons";
  }
  var wordsSelLevels = [], wordsSelCats = [];
  function viewWords(el) {
    el.innerHTML = "<h1>Words</h1><p class='muted'>Loading…</p>";
    loadWordbank().then(function (wb) {
      var pool = wb.words.filter(function (w) { return w.section !== 'Leben in Deutschland 🇩🇪'; });
      var groups = WORD_CATS.map(function (c) { return c[0]; }).concat(['📖 Lessons']);
      /* Multi-select filter like Verbs (owner v185): hidden until
         Filter is tapped, level + category chips toggle, none = all.
         Study opens this selection in Cards with SRS. */
      el.innerHTML = "<h1>Words</h1><p class='quiet-line'>" + pool.length + " words" +
        infoBtn("One canonical set shared with derwortschatz.com — same words and examples in lessons, cards and dictionary.", "Words") + "</p>" +
        "<label>Search<input type='search' id='words-q' enterkeyhint='search' placeholder='Hund, dog, Bahnhof…'></label>" +
        '<div class="row verb-filter-row"><button type="button" class="btn" id="words-filter-btn" aria-expanded="false" aria-controls="words-filters">Filter</button>' +
        '<button type="button" class="btn primary" id="words-study">Study</button></div>' +
        '<div id="words-filters" hidden>' +
        '<p class="filter-label">Level</p><div class="chip-row" id="words-levels" role="group" aria-label="Levels"></div>' +
        '<p class="filter-label">Category</p><div class="chip-row" id="words-cats" role="group" aria-label="Categories"></div></div>' +
        "<div id='words-results'></div>";
      var wordsLimit = 30, currentHits = [];
      function chipRow(id, values, sel, counts) {
        var host = $(id, el); if (!host) return;
        host.innerHTML = values.map(function (v) {
          var on = sel.indexOf(v) >= 0;
          return '<button type="button" class="chip filter-chip' + (on ? " active" : "") + '" data-v="' + esc(v) +
            '" aria-pressed="' + on + '">' + esc(v) + " (" + counts(v) + ")</button>";
        }).join("");
        host.querySelectorAll("button").forEach(function (b) {
          b.addEventListener("click", function () {
            var v = b.getAttribute("data-v"), i = sel.indexOf(v);
            if (i >= 0) sel.splice(i, 1); else sel.push(v);
            wordsLimit = 30; draw();
          });
        });
      }
      function draw() {
        var q = $("#words-q", el).value.trim().toLowerCase();
        var lvlRank = { A1: 0, A2: 1, B1: 2 };
        var hits = pool.slice().sort(function (a, b) {
          return ((lvlRank[a.level] != null ? lvlRank[a.level] : 9) - (lvlRank[b.level] != null ? lvlRank[b.level] : 9)) ||
            String(a.d).localeCompare(String(b.d), "de");
        }).filter(function (w) {
          return (!wordsSelCats.length || wordsSelCats.indexOf(wordCategory(w)) >= 0) &&
            (!wordsSelLevels.length || wordsSelLevels.indexOf(w.level) >= 0) &&
            (!q || (w.d + " " + w.e).toLowerCase().indexOf(q) >= 0) &&
            (q || wordsSelCats.length || String(w.d).length > 1);
        });
        currentHits = hits;
        var fb = $("#words-filter-btn", el), n = wordsSelLevels.length + wordsSelCats.length;
        if (fb) fb.textContent = n ? "Filter \u00b7 " + n : "Filter";
        var batch = studyBatch(hits.map(canonicalWord));
        var sb = $("#words-study", el);
        if (sb) { sb.textContent = batch.length ? "Study \u00b7 " + batch.length : "Study"; sb.disabled = !batch.length; }
        chipRow("#words-levels", ["A1", "A2", "B1"], wordsSelLevels, function (L) {
          return pool.filter(function (w) { return w.level === L; }).length; });
        chipRow("#words-cats", groups, wordsSelCats, function (g) {
          return pool.filter(function (w) { return wordCategory(w) === g; }).length; });
        $("#words-results", el).innerHTML = "<p class='muted small'>" + hits.length + " words" + (hits.length > wordsLimit ? " (showing first " + wordsLimit + ")" : "") + "</p>" +
          '<div class="word-grid">' + hits.slice(0, wordsLimit).map(function (raw) {
            return wordRowHtml(canonicalWord(raw));
          }).join("") + "</div>" +
          (hits.length > wordsLimit ? '<button type="button" class="btn block" id="words-more">Show more</button>' : "");
        bindCommon($("#words-results", el));
        var wm = $("#words-more", el); if (wm) wm.addEventListener("click", function () { wordsLimit += 60; draw(); });
      }
      $("#words-filter-btn", el).addEventListener("click", function () {
        var box = $("#words-filters", el), open = box.hidden;
        box.hidden = !open; this.setAttribute("aria-expanded", String(open));
      });
      $("#words-study", el).addEventListener("click", function () {
        var label = ["Study"].concat(wordsSelLevels, wordsSelCats).join(" \u00b7 ");
        startStudySelection(currentHits.map(canonicalWord), label, "#/words");
      });
      $("#words-q", el).addEventListener("input", function () { wordsLimit = 30; draw(); });
      draw();
    });
  }
  function viewSearch(el) {
    el.innerHTML = "<h1>Search</h1><label>Search<input type='search' id='search-q' enterkeyhint='search' placeholder='Bahnhof, station, Perfekt…' aria-label='Word, lesson or grammar, German or English'></label>" +
      '<div class="chip-row" aria-label="Suggestions">' + ["Bahnhof", "Wohnung", "Perfekt", "Arzt", "Wetter"].map(function (t) {
        return '<button type="button" class="filter-chip" data-search-suggest="' + t + '">' + t + "</button>"; }).join("") + "</div><div id='search-results'></div>";
    var words = allWords();
    loadWordbank().then(function () { words = allWords(); var i = $("#search-q", el); if (i && i.value.trim().length >= 2) i.dispatchEvent(new Event("input")); });
    $all("[data-search-suggest]", el).forEach(function (b) { b.addEventListener("click", function () {
      var i = $("#search-q", el); i.value = b.dataset.searchSuggest; i.dispatchEvent(new Event("input")); }); });
    $("#search-q", el).addEventListener("input", function () {
      var q = this.value.trim().toLowerCase(), out = $("#search-results", el);
      if (q.length < 2) { out.innerHTML = ""; return; }
      var lemmaHit = null;
      try { var lk = lookupWord(q); if (lk && lk.word) lemmaHit = lk.word.de; } catch (e) {}
      var seenDe = {}, wh = Object.keys(words).filter(function (k) { var w = words[k];
        if ((w.de + " " + w.en).toLowerCase().indexOf(q) < 0 && w.de !== lemmaHit || seenDe[w.de]) return false;
        seenDe[w.de] = 1; return true; })
        .sort(function (ka, kb) {
          function rank(k) { var w = words[k], bare = bareWord(w.de).toLowerCase();
            if (w.de === lemmaHit) return 0;
            if (bare === q) return 1;
            if (bare.indexOf(q) === 0) return 2;
            if (w.de.toLowerCase().indexOf(q) === 0) return 3;
            return 4; }
          return rank(ka) - rank(kb);
        }).slice(0, 30)
        .map(function (k) { var w = words[k];
          return wordRowHtml(w, w.day ? ' <a class="small" href="#/lesson/' + w.day + '">Day ' + w.day + "</a>" : ' <span class="small muted">(custom)</span>');
        }).join("");
      if (wh) wh = '<div class="word-grid">' + wh + "</div>";
      var lh = DATA.curriculum.filter(function (d) { return (d.title + " " + d.grammar).toLowerCase().indexOf(q) >= 0; }).slice(0, 20)
        .map(function (d) { return '<a class="lesson-row" href="#/lesson/' + d.day + '"><span><b>Day ' + d.day + "</b> " + esc(d.title) + '<br><span class="small muted">' + esc(d.grammar) + "</span></span><span>' + '</span></a>"; }).join("");
      var gh = DATA.grammarSheets.filter(function (g) { return g.title.toLowerCase().indexOf(q) >= 0; })
        .map(function (g) { return '<div class="card"><a href="#/grammar">' + esc(g.title) + "</a> <span class='chip'>" + g.level + "</span></div>"; }).join("");
      out.innerHTML = (wh + lh + gh) || emptyState("No matches", "Try German or English, or add your own card.", "#/flashcards", "Add card");
      bindCommon(out);
    });
  }

  var grammarTabs = null;
  function viewGrammar(el) {
    /* Grammar by week (owner): 6 lessons = 1 week, 26 weeks.
       Level tabs A1/A2/B1/Exam filter the weeks. Item title =
       grammar topic, subheading = Day N · lesson. */
    var ranges = [["A1", 1, 42], ["A2", 43, 84], ["B1", 85, 132], ["Exam", 133, 156]];
    if (!grammarTabs) {
      var next = 156;
      for (var d0 = 1; d0 <= 156; d0++) if (S.completedDays.indexOf(d0) < 0) { next = d0; break; }
      grammarTabs = [ranges.filter(function (r) { return next >= r[1] && next <= r[2]; })[0][0]];
    }
    var weeks = [];
    ranges.forEach(function (range) {
      if (grammarTabs.indexOf(range[0]) < 0) return;
      for (var w = Math.floor((range[1] - 1) / 6); w * 6 < range[2]; w++) {
        var days = [];
        for (var d = Math.max(range[1], w * 6 + 1); d <= Math.min(range[2], w * 6 + 6); d++) {
          var c = curriculumDay(d); if (c) days.push(c);
        }
        if (days.length) weeks.push({ n: w + 1, level: range[0], days: days });
      }
    });
    el.innerHTML = "<h1>Grammar</h1>" +
      '<div class="level-tabs" role="tablist" aria-label="Level">' + ranges.map(function (r) {
        var on = grammarTabs.indexOf(r[0]) >= 0;
        return '<button type="button" class="level-tab' + (on ? " active" : "") +
          '" data-grammar-tab="' + r[0] + '" aria-pressed="' + on + '">' + r[0] + "</button>";
      }).join("") + "</div>" +
      '<div class="row"><a class="btn primary" href="#/grammar/sheets">Cheat sheets</a></div>' +
      weeks.map(function (wk) {
        var first = wk.days[0].day, last = wk.days[wk.days.length - 1].day;
        return '<div class="grammar-week-head"><h2 class="section-title">Week ' + wk.n + '</h2>' +
          '<span class="small muted">' + wk.level + " · Days " + first + "–" + last + "</span></div>" +
          '<div class="menu-list">' + wk.days.map(function (c) {
            var done = S.completedDays.indexOf(c.day) >= 0;
            return '<a href="#/lesson/' + c.day + '/step/2"><span class="today-check" aria-hidden="true">' + (done ? ICON.check : "") + "</span>" +
              "<span><b>" + esc(c.grammar || c.title) + '</b><br><span class="small muted">Day ' + c.day + " · " + esc(c.title) + "</span></span></a>";
          }).join("") + "</div>";
      }).join("");
    el.querySelectorAll("[data-grammar-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-grammar-tab"), i = grammarTabs.indexOf(t);
        if (i >= 0) { if (grammarTabs.length > 1) grammarTabs.splice(i, 1); } else grammarTabs.push(t);
        viewGrammar(el);
      });
    });
    bindCommon(el);
  }
  function viewGrammarSheets(el) {
    /* Cheat sheets (v90): fixed-layout tables that fit 360px; only the
       7-column modal table scrolls (sticky first column + hint).
       Article columns keep der/die/das colours. */
    var genderClass = { masculine: "art-der", feminine: "art-die", neuter: "art-das", plural: "plural" };
    /* v101: parenthetical notes become a muted sub-line so the form
       itself stays one unbroken word; form lists bold, articles coloured. */
    function sheetRich(t, block, colClass) {
      var h = esc(t).replace(/\(([^)]{2,60})\)/g,
        block ? '<span class="sheet-sub">$1</span>' : '<span class="grammar-gloss">($1)</span>');
      h = h.replace(/\b[\wÄÖÜäöüß]+(?:\/[\wÄÖÜäöüß]+){1,}\b/g, '<b class="grammar-form">$&</b>');
      /* In a gender column the cell colour carries the gender (dative
         der under die stays rose, dem under das stays teal). */
      return h.replace(/\b(der|die|das|den|dem|des)\b/g, function (m) {
        if (colClass) return "<b>" + m + "</b>";
        var base = m === "die" ? "die" : m === "das" ? "das" : "der";
        return '<b class="art-' + base + '">' + m + "</b>";
      });
    }
    var prev = navStack.length > 1 ? navStack[navStack.length - 2] : "";
    var backLabel = /^#\/lesson\//.test(prev) ? "Back to lesson" :
      prev === "#/search" ? "Back to search" : prev === "#/profile" ? "Back to profile" : prev === "#/grammar" ? "Back to Grammar" : "Back";
    el.innerHTML = (prev && prev !== "#/grammar/sheets"
        ? '<p class="grammar-back"><a class="step-back" href="' + esc(prev) + '" aria-label="' + backLabel + '">' + ICON.arrowL + backLabel + "</a></p>" : "") +
      "<h1>Cheat sheets</h1>" + ["A1","A2","B1"].map(function (lv) { var sheets = DATA.grammarSheets.filter(function (g) { return g.level === lv; }); if (!sheets.length) return ""; return '<h2 class="section-title">' + lv + "</h2>" + sheets.map(function (g) {
      var cols = g.table.head.length, scroll = cols >= 6;
      var sheetTip = window.DD_GRAMMAR_TIPS && window.DD_GRAMMAR_TIPS.sheetTip(g.title);
      return '<details class="accordion sheet"><summary>' + esc(g.title) + ' <span class="chip">' + g.level + "</span></summary><p class=\"sheet-intro\">" + sheetRich(g.intro) + "</p>" +
        (sheetTip ? '<div class="grammar-tips sheet-tip" role="note"><span class="grammar-tips-label">Memory hook</span><p>' +
          sheetRich(sheetTip) + "</p></div>" : "") +
        (scroll ? '<p class="sheet-scroll-hint">Scroll for all verbs ' + ICON.arrowR + "</p>" : "") +
        '<div class="sheet-wrap' + (scroll ? " sheet-scroll" : "") + '" tabindex="0" aria-label="' + esc(g.title) + ' table">' +
        '<table class="sheet-table cols-' + cols + '"><thead><tr>' +
        g.table.head.map(function (h) {
          return '<th scope="col"' + (genderClass[h] && genderClass[h] !== "plural" ? ' class="' + genderClass[h] + '"' : "") + ">" +
            sheetRich({ masculine: "Masc.", feminine: "Fem.", neuter: "Neut.", plural: "Pl." }[h] || h, true) + "</th>";
        }).join("") + "</tr></thead><tbody>" +
        g.table.rows.map(function (r) {
          return "<tr>" + r.map(function (c, i) {
            var gc = genderClass[g.table.head[i]];
            return i === 0 ? '<th scope="row">' + sheetRich(c, true) + "</th>"
              : "<td" + (gc && gc !== "plural" ? ' class="' + gc + '"' : "") + ">" + sheetRich(c, true, gc) + "</td>";
          }).join("") + "</tr>";
        }).join("") +
        '</tbody></table></div><ul class="sheet-notes">' + g.notes.map(function (n) { return "<li>" + sheetRich(n) + "</li>"; }).join("") + "</ul>" +
        starBtn("grammar:" + g.title, g.title) + "</details>";
      }).join(""); }).join("");
    bindCommon(el);
  }
  function allVerbs() {
    /* All verbs from the wordlist (type "verb"), merged with the
       curated 60 for Perfekt/aux. Einbuergerungstest section excluded
       (owner: test words out). Sorted A-Z. */
    var curated = {};
    DATA.verbs.forEach(function (v) { curated[v.inf.toLowerCase()] = v; });
    var seen = {}, out = [];
    if (window.DD_WORDBANK) window.DD_WORDBANK.words.forEach(function (w) {
      if (w.type !== "verb" || /Leben in Deutschland/.test(w.section || "")) return;
      var k = w.d.toLowerCase(); if (seen[k]) return; seen[k] = 1;
      var c = curated[k] || {};
      var perf = c.perfekt || derivePerfekt(w.d);
      out.push({ inf: w.d, en: w.e, emoji: w.m || "", level: w.level || "",
        present: c.present || w.v || derivePresent(w.d), perfekt: perf, aux: c.aux || perf.split(" ")[0] || "",
        example: w.xd || "", exampleEn: w.xe || "",
        note: w.note || verbNoteFallback(w.d, perf) });
    });
    if (!out.length) out = DATA.verbs.slice();
    return out.sort(function (a, b) { return a.inf.localeCompare(b.inf, "de"); });
  }
  function verbCategory(v) {
    if (["können","müssen","wollen","dürfen","sollen","mögen","möchten"].indexOf(v.inf) >= 0) return "Modal";
    if (/^(auf|an|aus|ein|mit|nach|vor|zu|ab|bei|fest|fern|los|teil|um|unter|über|wieder|zurück|zusammen)/.test(v.inf) &&
        v.present && v.present.ich.indexOf(" ") > 0) return "Separable";
    if (v.aux === "sein") return "Sein verbs";
    if (/en$/.test((v.perfekt || "").split(" ").slice(1).join(" "))) return "Strong";
    return "Regular";
  }
  var verbSelLevels = [], verbSelCats = [];
  function viewVerbs(el) {
    var verbs = DATA.verbs;
    el.innerHTML = '<div class="row between"><h1>Verbs</h1><span class="chip" id="verb-count">… verbs</span></div>' +
      '<label>Search<input type="search" id="verb-search" placeholder="machen, go…" aria-label="Search verbs"></label>' +
      '<div class="row verb-filter-row"><button type="button" class="btn" id="verb-filter-btn" aria-expanded="false" aria-controls="verb-filters">Filter</button>' +
      '<button type="button" class="btn primary" id="verb-study">Study</button>' +
      '<a class="btn" id="verb-quiz-link" href="#/verbs/quiz">Quiz</a></div>' +
      '<div id="verb-filters" hidden>' +
      '<p class="filter-label">Level</p><div class="chip-row" id="verb-levels" role="group" aria-label="Levels"></div>' +
      '<p class="filter-label">Category</p><div class="chip-row" id="verb-cats" role="group" aria-label="Categories"></div></div>' + '<p class="small muted" id="verb-showing" aria-live="polite"></p><div id="verb-table"></div>';
    var verbLimit = 15, selLevels = verbSelLevels, selCats = verbSelCats, currentList = [];
    function chipRow(id, values, sel, counts) {
      var host = $(id, el); if (!host) return;
      host.innerHTML = values.map(function (v) {
        var on = sel.indexOf(v) >= 0;
        return '<button type="button" class="chip filter-chip' + (on ? " active" : "") + '" data-v="' + esc(v) +
          '" aria-pressed="' + on + '">' + esc(v) + (counts ? " (" + counts(v) + ")" : "") + "</button>";
      }).join("");
      host.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.getAttribute("data-v"), i = sel.indexOf(v);
          if (i >= 0) sel.splice(i, 1); else sel.push(v);
          verbLimit = 15; drawTable($("#verb-search", el).value);
        });
      });
    }
    function drawTable(q) {
      var fb = $("#verb-filter-btn", el);
      if (fb) { var n = selLevels.length + selCats.length;
        fb.textContent = n ? "Filter \u00b7 " + n : "Filter"; }
      var ql = $("#verb-quiz-link", el);
      if (ql) ql.href = "#/verbs/quiz?level=" + encodeURIComponent(selLevels.join(",")) + "&cat=" + encodeURIComponent(selCats.join(","));
      chipRow("#verb-levels", ["A1", "A2", "B1"], selLevels, function (L) {
        return verbs.filter(function (v) { return v.level === L; }).length; });
      chipRow("#verb-cats", ["Regular", "Strong", "Separable", "Modal", "Sein verbs"], selCats, function (C) {
        return verbs.filter(function (v) { return verbCategory(v) === C; }).length; });
      var list = verbs.filter(function (v) {
        return (!q || (v.inf + " " + v.en).toLowerCase().indexOf(q.toLowerCase()) >= 0) &&
          (!selCats.length || selCats.indexOf(verbCategory(v)) >= 0) &&
          (!selLevels.length || selLevels.indexOf(v.level) >= 0);
      });
      currentList = list;
      var sb = $("#verb-study", el);
      if (sb) { var bn = studyBatch(list.map(verbStudyWord)).length;
        sb.textContent = bn ? "Study \u00b7 " + bn : "Study"; sb.disabled = !bn; }
      var pron = [["ich","ich"],["du","du"],["er/sie/es","er"],["wir","wir"],["ihr","ihr"],["sie/Sie","sie"]];
      var pronCls = ["pron-ich","pron-du","pron-er","pron-wir","pron-ihr","pron-sie"];
      var cnt = $("#verb-count", el); if (cnt) cnt.textContent = verbs.length + " verbs";
      var sh = $("#verb-showing", el);
      if (sh) sh.textContent = "Showing " + Math.min(verbLimit, list.length) + " of " + list.length + " verbs";
      $("#verb-table", el).innerHTML = list.slice(0, verbLimit).map(function (v) {
        var aux = (v.perfekt || "").split(" ")[0], part = (v.perfekt || "").split(" ").slice(1).join(" ");
        var cat = verbCategory(v);
        return '<div class="word-row verb-row list-card"><span class="word-row-emoji" aria-hidden="true">' + esc(v.emoji || "\u2022") + "</span>" +
          '<div class="word-row-main"><b class="word-row-head" lang="de">' + esc(v.inf) + '</b>' +
          '<span class="word-row-meta"><span class="word-row-en">' + esc(v.en) + "</span></span></div>" +
          '<div class="word-row-ex list-detail">' +
          listBadgesHtml([["VERB", "list-badge-type"], [cat.toUpperCase(), "list-badge-cat"]], null) +
          (v.present ? verbGridHtml(v.present) : "") +
          (v.perfekt ? listMetaHtml("Perfekt", '<b lang="de">' + esc(aux) + " " + esc(part) + "</b>" +
            (aux ? ' <span class="chip">' + esc(aux) + "</span>" : "")) : "") +
          listExampleHtml(v.example, v.exampleEn) +
          "</div>" +
          listAudioHtml(v.inf, v.example, starBtn("word:" + v.inf, v.inf),
            verbSpeakText(v.inf, v.present, v.perfekt)) +
          "</div>";
      }).join("") + (list.length > verbLimit ? '<button type="button" class="btn block" id="verb-more">Show more verbs (' + (list.length-verbLimit) + ')</button>' : "");
      bindCommon($("#verb-table", el));
      var vm = $("#verb-more", el); if (vm) vm.addEventListener("click", function(){ verbLimit += 30; drawTable($("#verb-search", el).value); });
    }
    function verbStudyWord(v) {
      return { de: v.inf, en: v.en, emoji: v.emoji || "", example: v.example || "",
        exampleEn: v.exampleEn || "", note: v.note || "", type: "verb",
        level: v.level || null, verbForms: v.present || null };
    }
    $("#verb-study", el).addEventListener("click", function () {
      var label = ["Study", "Verbs"].concat(selLevels, selCats).join(" \u00b7 ");
      startStudySelection(currentList.map(verbStudyWord), label, "#/verbs");
    });
    $("#verb-filter-btn", el).addEventListener("click", function () {
      var box = $("#verb-filters", el), open = box.hidden;
      box.hidden = !open; this.setAttribute("aria-expanded", String(open));
    });
    loadWordbank().then(function () { verbs = allVerbs(); drawTable($("#verb-search", el).value); });
    drawTable("");
    $("#verb-search", el).addEventListener("input", function () { verbLimit = 15; drawTable(this.value); });
  }


  function viewVerbQuiz(el, params) {
    var lv = params.level || "", cat = params.cat || "";
    el.innerHTML = "<h1>Verb quiz</h1><p class='muted'>Loading…</p>";
    loadWordbank().then(function () {
      var lvs = lv ? lv.split(",") : [], cats = cat ? cat.split(",") : [];
      var pool = allVerbs().filter(function (v) { return v.present; }).filter(function (v) {
        return (!cats.length || cats.indexOf(verbCategory(v)) >= 0) &&
          (!lvs.length || lvs.indexOf(v.level) >= 0);
      });
      if (!pool.length) pool = DATA.verbs.slice();
      var pron = ["ich","du","er","wir","ihr","sie"], pronLabel = { ich:"ich", du:"du", er:"er/sie/es", wir:"wir", ihr:"ihr", sie:"sie/Sie" };
      var total = 10, n = 0, right = 0, cur = null;
      function next() {
        if (n >= total) {
          el.innerHTML = "<h1>Verb quiz</h1><div class='card srs-done-zone'><p class='empty-line'>Done ✓ " + right + "/" + total + "</p>" +
            "<div class='done-actions'><a class='btn primary' href='#/verbs'>Back to verbs</a>" +
            "<button type='button' class='btn' id='vq-again'>Quiz again</button></div></div>";
          $("#vq-again", el).addEventListener("click", function () { n = 0; right = 0; next(); });
          return;
        }
        var v = pool[Math.floor(Math.random() * pool.length)], pr = pron[Math.floor(Math.random() * pron.length)];
        cur = { v: v, pr: pr }; n++;
        el.innerHTML = "<h1>Verb quiz</h1><p class='muted'>" + n + "/" + total +
          (lv ? " · " + esc(lv) : "") + (cat ? " · " + esc(cat) : "") + "</p>" +
          "<div class='card'><p class='objective'><b>" + pronLabel[pr] + " ___</b> · " + esc(v.inf) + " (" + esc(v.en) + ")</p>" +
          "<label>Your form<input type='text' id='vq-input' autocomplete='off' autocapitalize='off'></label>" +
          "<div class='row'><button type='button' class='btn primary' id='vq-check'>Check</button>" +
          "<a class='btn' href='#/verbs'>Verbs</a></div><p class='feedback' id='vq-fb' aria-live='polite'></p></div>";
        var inp = $("#vq-input", el); inp.focus({ preventScroll: true });
        function check() {
          var want = cur.v.present[cur.pr], ok = normAnswer(inp.value) === normAnswer(want);
          if (ok) right++;
          var fb = $("#vq-fb", el);
          fb.textContent = ok ? "✓ " + pronLabel[cur.pr] + " " + want : "✗ " + pronLabel[cur.pr] + " " + want;
          fb.className = "feedback " + (ok ? "ok" : "bad"); sfx(ok ? "correct" : "wrong");
          var btn = $("#vq-check", el); btn.textContent = n >= total ? "Finish" : "Next";
          btn.onclick = next;
        }
        $("#vq-check", el).addEventListener("click", check);
        inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
      }
      next();
    });
  }
  /* ---------- Stats / Journal ---------- */
  /* Retry mistakes (v89): retry your own wrong answers, oldest first.
     Original exercise reconstructed from the lesson (options/explanation
     intact); dictation/unknown fall back to stored question+answer.
     First-try correct clears the mistake; wrong keeps it for another
     day (spacing beats same-session guessing). */
  function revengeQueue() {
    var seen = {}, out = [];
    (S.mistakes || []).forEach(function (m) {
      var k = m.day + "|" + m.q + "|" + m.correct;
      if (seen[k]) return; seen[k] = 1; out.push(m);
    });
    return out.slice(0, 10);
  }
  function revengeExercise(m) {
    var lesson = LESSONS[m.day];
    if (lesson) {
      var hit = (lesson.exercises || []).filter(function (ex) {
        return ex.q === m.q && normAnswer(ex.answer) === normAnswer(m.correct);
      })[0];
      if (hit) return hit;
    }
    if (m.q === "Dictation") return { type: "dictation", q: "Listen and type what you hear.", answer: m.correct };
    return { type: "fill", q: m.q, answer: m.correct };
  }
  function viewRevenge(el) {
    var queue = revengeQueue();
    if (!queue.length) {
      el.innerHTML = "<h1>Retry mistakes</h1>" +
        emptyState("No mistakes waiting", "Wrong answers from lessons collect here for a retry.", "#/lesson/" + nextLessonDay(), "Today's lesson");
      return;
    }
    var qs = queue.map(revengeExercise), cleared = 0;
    el.innerHTML = "<h1>Retry mistakes</h1>" +
      '<p class="quiet-line"><span class="chip">' + qs.length + ' to retry</span>' +
      '<span class="chip" id="rev-pos"></span></p>' +
      '<p class="small muted">Get it right first try and it leaves the list. Wrong again? It stays for another day.</p>' +
      '<div class="progress" role="progressbar" aria-label="Retry progress" aria-valuemin="0" aria-valuemax="' + qs.length + '" aria-valuenow="1"><i id="rev-bar"></i></div>' +
      '<div class="card" id="rev-card">' + qs.map(function (ex, i) {
        return '<p class="small muted rev-day" data-rev-day="' + i + '">Day ' + queue[i].day + "</p>" + exerciseHtml(ex, i, "rev");
      }).join("") +
      '<div class="pager test-nav"><button type="button" class="btn pager-prev" id="rev-prev" aria-label="Previous question">' + ICON.arrowL + 'Previous</button>' +
      '<button type="button" class="btn primary pager-next" id="rev-next" aria-label="Next question">Next' + ICON.arrowR + "</button></div>" +
      '<button class="btn primary block" id="rev-finish" hidden>Finish</button><p class="feedback" id="rev-result"></p></div>';
    bindCommon(el);
    var score = bindExercises(el, qs, { onJudge: function (ex, ok, firstTry) {
      if (!firstTry) return;
      var i = qs.indexOf(ex), m = queue[i];
      if (ok && m) {
        cleared++;
        S.mistakes = S.mistakes.filter(function (x) {
          return !(x.day === m.day && x.q === m.q && normAnswer(x.correct) === normAnswer(m.correct));
        });
        var g = game(); g.revengeCleared = (g.revengeCleared || 0) + 1;
        logActivity("revenge", 1); save(); checkAchievements();
      }
    } }), idx = 0;
    function showQ() {
      $all("#rev-card .exercise", el).forEach(function (b, i) { b.hidden = i !== idx; });
      $all("[data-rev-day]", el).forEach(function (b, i) { b.hidden = i !== idx; });
      $("#rev-pos", el).textContent = (idx + 1) + " / " + qs.length;
      $("#rev-bar", el).style.width = ((idx + 1) / qs.length * 100) + "%";
      $("#rev-prev", el).disabled = idx === 0;
      $("#rev-next", el).hidden = idx === qs.length - 1;
      $("#rev-finish", el).hidden = idx !== qs.length - 1;
    }
    $("#rev-prev", el).addEventListener("click", function () { if (idx > 0) { idx--; showQ(); } });
    $("#rev-next", el).addEventListener("click", function () { if (idx < qs.length - 1) { idx++; showQ(); } });
    showQ();
    $("#rev-finish", el).addEventListener("click", function () {
      if (score.done < qs.length) { toast("Answer every question first"); return; }
      touchStreak(); save();
      $("#rev-result", el).textContent = cleared + " cleared · " + (qs.length - cleared) + " stay for another day" +
        (S.mistakes.length ? " · " + S.mistakes.length + " mistakes left" : " · list empty");
      $("#rev-result", el).className = "feedback " + (cleared ? "ok" : "bad");
      this.disabled = true;
    });
  }

  function viewJournal(el) {
    el.innerHTML = "<h1>Journal</h1><h2>Writing</h2>" + (S.journal.length
      ? S.journal.slice().reverse().map(function (j, ri) {
          var i = S.journal.length - 1 - ri;
          var wc = j.words || String(j.text || "").split(/\s+/).filter(Boolean).length;
          return '<div class="card"><p class="muted small">' + (j.day ? "Day " + j.day + " · " : "") + fmtDate(j.date) + " · " + wc + " words</p><p><b>" + esc(j.prompt) + "</b></p><p>" + esc(j.text) + '</p><button class="btn small quiet-btn danger-text" data-j-del="' + i + '">Delete</button></div>';
        }).join("")
      : emptyState("No writing yet", "Lesson writing tasks save here.", "#/lesson/" + nextLessonDay(), "Continue")) +
      '<h2 class="section-title">Speaking</h2><div id="rec-list"><p class="muted">Loading…</p></div>' +
      '<button class="btn small quiet-btn" id="journal-export" aria-label="Export journal as Markdown">Export</button>';
    $all("[data-j-del]", el).forEach(function (b) { b.addEventListener("click", function () { S.journal.splice(+b.dataset.jDel, 1); save(); render(); }); });
    $("#journal-export", el).addEventListener("click", function () {
      download("deutsch-daily-journal.md", "# Writing journal\n\n" + S.journal.map(function (j) { return "## Day " + j.day + " (" + j.date + ")\n**" + j.prompt + "**\n\n" + j.text + "\n"; }).join("\n"), "text/markdown");
    });
    AUD.listRecordings().then(function (recs) {
      var box = $("#rec-list", el); if (!box) return;
      if (!recs.length) { box.innerHTML = '<p class="muted">No recordings yet.</p>'; return; }
      box.innerHTML = recs.slice().reverse().map(function (r) {
        return '<div class="card"><p class="muted small">Day ' + (r.day || "?") + " · " + esc(String(r.date).slice(0, 10)) + "</p><p>" + esc(r.prompt || "") + '</p>' +
          '<audio controls src="' + URL.createObjectURL(r.blob) + '" style="width:100%"></audio>' +
          '<button class="btn small danger" data-rec-del="' + r.id + '" aria-label="Delete recording">Delete</button></div>';
      }).join("");
      $all("[data-rec-del]", box).forEach(function (b) { b.addEventListener("click", function () {
        AUD.deleteRecording(+b.dataset.recDel).then(render);
      }); });
    });
  }

  /* ---------- Exam simulator (telc B1 + DTZ, data: js/data/exam.js) ---------- */
  var examTimer = null, examDataPromise = null;
  function stopExamTimer() { if (examTimer) { clearInterval(examTimer); examTimer = null; } }
  function loadExamData() {
    if (window.DD_EXAM) return Promise.resolve(window.DD_EXAM);
    if (!examDataPromise) examDataPromise = new Promise(function (resolve) {
      var sc = document.createElement("script");
      sc.src = "js/data/exam.js?v=" + APP_VERSION.slice(1);
      sc.onload = function () { resolve(window.DD_EXAM || null); };
      sc.onerror = function () { examDataPromise = null; resolve(null); };
      document.head.appendChild(sc);
    });
    return examDataPromise;
  }
  function examSkillChip(id) {
    var skill = { reading: "reading", listening: "listening", language: "reading",
      writing: "writing", speaking: "speaking" }[id] || "reading";
    return '<span class="chip skill-chip skill-' + skill + '">' + esc(id) + "</span>";
  }
  function viewExam(el) {
    stopExamTimer();
    el.innerHTML = "<h1>Exam</h1><p class=\"muted\">Loading…</p>";
    loadExamData().then(function (X) {
      if (!X) { el.innerHTML = "<h1>Exam</h1>" + emptyState("Could not load", "Check connection, then retry.", "#/exam", "Retry"); return; }
      if ((location.hash || "") !== "#/exam") return;
      examPicker(el, X);
    });
  }
  /* Current study level (v159): where the learner actually is —
     highest lesson reached / next lesson / plan start — never target. */
  function studyLevel() {
    var planFloor = { basic: 1, A1: 43, A2: 85, B1: 133 }[S.plan.currentLevel] || 1;
    var reached = S.completedDays.length ? Math.max.apply(null, S.completedDays) + 1 : 1;
    var day = Math.max(planFloor, reached, nextLessonDay());
    return day <= 42 ? "A1" : day <= 84 ? "A2" : "B1";
  }
  function examModeShort(k, X) { return X.modes[k].short || (k === "dtz" ? "DTZ" : "telc B1"); }
  function examPicker(el, X) {
    stopExamTimer(); document.body.classList.remove("focus-mode");
    var modeId = { A1: "telcA1", A2: "telcA2", B1: "telc" }[studyLevel()] || "telc";
    var last = (S.examResults || []).slice(-1)[0];
    function draw() {
      var m = X.modes[modeId], mins = m.sections.reduce(function (a, s) { return a + s.practiceMinutes; }, 0);
      el.innerHTML = "<h1>Exam</h1>" +
        '<div class="filter-row" role="group" aria-label="Exam type">' +
        Object.keys(X.modes).map(function (k) {
          return '<button type="button" class="filter-chip' + (k === modeId ? " active" : "") +
            '" data-exam-mode="' + k + '" aria-pressed="' + (k === modeId) +
            '" aria-label="' + esc(X.modes[k].label) + '">' + esc(examModeShort(k, X)) + "</button>";
        }).join("") + "</div>" +
        '<p class="chip-row">' + m.sections.map(function (s) { return examSkillChip(s.id); }).join("") +
        '<span class="chip">' + ICON.clock + " ~" + mins + " min</span>" +
        infoBtn(m.passSummary + " Listening is device text-to-speech; writing and speaking are self-scored, so the result is an estimate, not a guarantee.", m.label) + "</p>" +
        (last ? '<p class="quiet-line">Last: <b>' + esc(last.label) + " · " + esc(last.prediction) +
          "</b> <span class=\"muted small\">" + fmtDate(last.date) + "</span></p>" : "") +
        '<button type="button" class="btn primary block" id="exam-start">Start ' + esc(m.label) + "</button>" +
        '<p class="quiet-line"><a class="btn small quiet-btn" href="#/profile/details">Past results</a></p>' +
        '<h2 class="section-title">Mock tests</h2><div class="menu-list">' +
        (function () {
          /* Current study level first (v159): from where the learner
             actually is — highest lesson reached / next lesson / plan
             start — never the target level. Others below in order. */
          var curLevel = studyLevel();
          var mocks = [
            { level: "A1", day: 42, range: "Days 1–42" },
            { level: "A2", day: 84, range: "Days 43–84" },
            { level: "B1", day: 132, range: "Days 85–132" }
          ];
          mocks.sort(function (a, b) {
            return (b.level === curLevel) - (a.level === curLevel);
          });
          return mocks.map(function (mk) {
            var full = mk.level === "A1" ? "telcA1" : mk.level === "A2" ? "telcA2" : null;
            var sub = full ? "Full telc mock · Hören Lesen Schreiben Sprechen · 60 points"
              : mk.range + " · 30 questions";
            var inner = "<span><b>" + mk.level + " mock</b>" +
              (mk.level === curLevel ? ' <span class="chip">Your level</span>' : "") +
              '<br><span class="small muted">' + sub + "</span></span>";
            return full ? '<a href="#/exam" data-exam-full="' + full + '">' + inner + "</a>"
              : '<a href="#/mock/' + mk.day + '">' + inner + "</a>";
          }).join("");
        })() + "</div>";
      bindCommon(el);
      $all("[data-exam-mode]", el).forEach(function (b) {
        b.addEventListener("click", function () { modeId = b.dataset.examMode; draw(); });
      });
      $("#exam-start", el).addEventListener("click", function () { examSession(el, X, modeId); });
      $all("[data-exam-full]", el).forEach(function (a) {
        a.addEventListener("click", function (e) { e.preventDefault(); examSession(el, X, a.dataset.examFull); });
      });
    }
    draw();
  }
  function examSession(el, X, modeId) {
    var mode = X.modes[modeId];
    var SESS = { idx: 0, answers: {}, replays: 0, startedAt: Date.now(),
      writingText: "", writingChecked: {}, ratings: {}, speakPart: 0, saved: false };
    function itemHtml(it) {
      var picked = SESS.answers[it.id];
      return '<div class="exercise"><p><b>' + esc(it.q) + '</b></p><div class="options" role="group" aria-label="' + esc(it.q) + '">' +
        it.options.map(function (o) {
          return '<button type="button" class="option' + (picked === o ? " selected" : "") +
            '" data-exam-answer="' + esc(it.id) + '" data-value="' + esc(o) + '" aria-pressed="' + (picked === o) + '">' + esc(o) + "</button>";
        }).join("") + "</div></div>";
    }
    function captureWriting() {
      var ta = $("#exam-writing", el);
      if (ta) SESS.writingText = ta.value;
      $all("[data-exam-check]", el).forEach(function (c) { SESS.writingChecked[c.dataset.examCheck] = c.checked; });
    }
    function startSectionTimer(sec, onExpire) {
      stopExamTimer();
      var left = sec.practiceMinutes * 60, node = $("#exam-clock", el);
      function show() {
        if (node) node.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
        if (node) node.classList.toggle("warn-chip", left <= 60);
      }
      show();
      examTimer = setInterval(function () {
        left--; show();
        if (left <= 0) { stopExamTimer(); toast("Time up — next section"); onExpire(); }
      }, 1000);
    }
    function sectionBody(sec) {
      var h = "";
      if (sec.id === "reading") sec.texts.forEach(function (t) {
        h += '<article class="card exam-card" data-skill="reading"><h3>' + esc(t.title) + "</h3>" +
          t.body.split("\n\n").map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</article>" +
          t.items.map(itemHtml).join("");
      });
      else if (sec.id === "listening") sec.clips.forEach(function (c, ci) {
        h += '<div class="card exam-card" data-skill="listening"><h3>' + esc(c.title) + '</h3><div class="row">' +
          '<button type="button" class="btn" data-exam-play="' + ci + '">' + ICON.speaker + " Play</button>" +
          '<span class="chip" data-exam-replays>Replays: ' + SESS.replays + "</span></div></div>" +
          c.items.map(itemHtml).join("");
      });
      else if (sec.id === "language") {
        h += '<article class="card exam-card" data-skill="reading"><h3>' + esc(sec.cloze.title) + "</h3>" +
          sec.cloze.passage.split("\n\n").map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</article>" +
          sec.cloze.items.map(itemHtml).join("");
      } else if (sec.id === "writing") {
        var t = sec.task, words = SESS.writingText.trim() ? SESS.writingText.trim().split(/\s+/).length : 0;
        h += '<div class="card exam-card" data-skill="writing"><h3>' + esc(t.title) + "</h3>" +
          t.situation.split("\n\n").map(function (para) { return "<p>" + esc(para) + "</p>"; }).join("") +
          (t.form ? "<h3>Formular</h3>" + t.form.map(itemHtml).join("") : "") +
          "<p><b>" + esc(t.prompt) + "</b></p><ul>" +
          t.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div>" +
          '<label>Your text <span class="chip" id="exam-wordcount">' + words + " / " + t.targetWords.min + "–" + t.targetWords.max + " words</span>" +
          '<textarea id="exam-writing" rows="9" aria-label="Your exam writing">' + esc(SESS.writingText) + "</textarea></label>" +
          '<h3>Self-check</h3>' + t.checklist.map(function (c) {
            return '<label class="check-row"><input type="checkbox" data-exam-check="' + esc(c.id) + '"' +
              (SESS.writingChecked[c.id] ? " checked" : "") + "> " + esc(c.label) + "</label>";
          }).join("");
      } else if (sec.id === "speaking") {
        if (SESS.speakPart < sec.parts.length) {
          var p = sec.parts[SESS.speakPart];
          h += '<p class="chip-row"><span class="chip">Teil ' + p.teil + " · " + (SESS.speakPart + 1) + "/" + sec.parts.length + "</span>" +
            '<span class="chip">Prep ' + Math.round(p.prepSeconds / 60 * 10) / 10 + " min</span>" +
            '<span class="chip">Speak ' + Math.round(p.speakSeconds / 60 * 10) / 10 + " min</span></p>" +
            '<div class="card exam-card" data-skill="speaking"><h3>' + esc(p.title) + "</h3><p>" + esc(p.task) + "</p>" +
            (p.pictureDescription ? "<p>" + esc(p.pictureDescription) + "</p>" : "") +
            (p.points && p.points.length ? "<ul>" + p.points.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
            (p.partnerNote ? '<p class="small muted">' + esc(p.partnerNote) + "</p>" : "") + "</div>" +
            '<div class="timer" id="exam-speak-clock" aria-label="Speaking timer">0:00</div>' +
            '<div class="row"><button type="button" class="btn" id="exam-prep">Prep timer</button>' +
            '<button type="button" class="btn" id="exam-rec" aria-pressed="false">Record</button></div>' +
            '<p class="small muted" id="exam-rec-status" role="status"></p><div id="exam-rec-play"></div>';
        } else {
          h += "<h3>Rate yourself</h3>" + X.rubric.map(function (r) {
            return '<div class="exercise"><p><b>' + esc(r.label) + '</b> <span class="muted small">' + esc(r.labelDe) + "</span>" +
              infoBtn("1: " + r.anchors[1] + " 3: " + r.anchors[3] + " 5: " + r.anchors[5], r.label) +
              '</p><div class="filter-row" role="group" aria-label="' + esc(r.label) + ' rating">' +
              [1, 2, 3, 4, 5].map(function (n) {
                return '<button type="button" class="filter-chip' + (SESS.ratings[r.id] === n ? " active" : "") +
                  '" data-exam-rate="' + r.id + '" data-value="' + n + '" aria-pressed="' + (SESS.ratings[r.id] === n) + '">' + n + "</button>";
              }).join("") + "</div></div>";
          }).join("");
        }
      }
      return h;
    }
    function draw() {
      var sec = mode.sections[SESS.idx], lastSec = SESS.idx === mode.sections.length - 1;
      var speakingParts = sec.id === "speaking" && SESS.speakPart < sec.parts.length;
      document.body.classList.add("focus-mode");
      el.innerHTML =
        '<div class="row between exam-head">' +
        ((SESS.idx > 0 || (sec.id === "speaking" && SESS.speakPart > 0))
          ? '<button type="button" class="step-back" id="exam-back" aria-label="Previous section">' + 'Back</button>' : "<span></span>") +
        '<h1>' + esc(sec.title) + "</h1>" +
        '<span class="chip" id="exam-clock" aria-label="Time left in section"></span></div>' +
        '<p class="chip-row">' + examSkillChip(sec.id) +
        '<span class="chip">Section ' + (SESS.idx + 1) + "/" + mode.sections.length + "</span>" +
        infoBtn(sec.instructions + " Real exam: " + sec.realExam.label + ". " + sec.realExam.note +
          (sec.advice ? " Tip: " + sec.advice : ""), sec.title) + "</p>" +
        stepSegmentsHtml(mode.sections.map(function (x) { return x.title; }), SESS.idx, null, "data-exam-seg") +
        swipeHintHtml() +
        sectionBody(sec) +
        '<div class="step-inline-next"><button type="button" id="exam-next" data-step-inline-next>' +
        (speakingParts ? "Next part" : lastSec ? "Finish ✓" :
          "Next: " + esc(mode.sections[SESS.idx + 1].title)) + "</button></div>";
      bindCommon(el); bindSection(sec); bindSwipeHint(el);
      $all("[data-exam-seg]", el).forEach(function (seg) {
        seg.addEventListener("click", function () {
          captureWriting(); SESS.idx = +seg.dataset.examSeg;
          if (mode.sections[SESS.idx].id === "speaking") SESS.speakPart = 0;
          draw();
        });
      });
      bindStepKeys(function () { advance(); },
        function () { var b = $("#exam-back", el); if (b) b.click(); });
      focusSwipe(el, function () { advance(); },
        function () { var b = $("#exam-back", el); if (b) b.click(); },
        function (dir) { return sec.id !== "writing"; });
      startSectionTimer(sec, function () { advance(); });
      window.scrollTo(0, 0);
    }
    function bindSection(sec) {
      $all("[data-exam-answer]", el).forEach(function (b) {
        b.addEventListener("click", function () {
          SESS.answers[b.dataset.examAnswer] = b.dataset.value;
          $all("[data-exam-answer]", el).forEach(function (x) {
            if (x.dataset.examAnswer === b.dataset.examAnswer) {
              var on = x === b; x.classList.toggle("selected", on); x.setAttribute("aria-pressed", on);
            }
          });
        });
      });
      $all("[data-exam-play]", el).forEach(function (b) {
        b.addEventListener("click", function () {
          var clip = sec.clips[+b.dataset.examPlay];
          SESS.replays++;
          $all("[data-exam-replays]", el).forEach(function (n) { n.textContent = "Replays: " + SESS.replays; });
          speak(clip.script.replace(/^[A-ZÄÖÜ][\wÄÖÜäöüß ]{0,20}:\s*/gm, ""), b);
        });
      });
      var ta = $("#exam-writing", el);
      if (ta) ta.addEventListener("input", function () {
        SESS.writingText = ta.value;
        var n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
        $("#exam-wordcount", el).textContent = n + " / " + sec.task.targetWords.min + "–" + sec.task.targetWords.max + " words";
      });
      $all("[data-exam-check]", el).forEach(function (c) {
        c.addEventListener("change", function () { SESS.writingChecked[c.dataset.examCheck] = c.checked; });
      });
      $all("[data-exam-rate]", el).forEach(function (b) {
        b.addEventListener("click", function () { SESS.ratings[b.dataset.examRate] = +b.dataset.value; drawKeepTimer(sec); });
      });
      var prep = $("#exam-prep", el), speakClock = $("#exam-speak-clock", el), partTimer = null;
      function countdown(seconds, doneMsg) {
        if (partTimer) clearInterval(partTimer);
        var left = seconds;
        function show() { if (speakClock) speakClock.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); }
        show();
        partTimer = setInterval(function () {
          left--; show();
          if (left <= 0) { clearInterval(partTimer); partTimer = null; toast(doneMsg);
            try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} }
        }, 1000);
      }
      if (prep) prep.addEventListener("click", function () {
        countdown(sec.parts[SESS.speakPart].prepSeconds, "Prep done — speak now");
      });
      var recBtn = $("#exam-rec", el), recorder = null;
      if (recBtn) recBtn.addEventListener("click", function () {
        var status = $("#exam-rec-status", el);
        if (!recorder) {
          status.textContent = "Starting microphone…";
          AUD.startRecorder().then(function (r) {
            recorder = r; recBtn.textContent = "Stop"; recBtn.setAttribute("aria-pressed", "true");
            status.textContent = "Recording — speak now.";
            countdown(sec.parts[SESS.speakPart].speakSeconds, "Speaking time done");
          }).catch(function (e) { status.textContent = e.message; });
        } else {
          recorder.stop().then(function (blob) {
            recorder = null; recBtn.textContent = "Record again"; recBtn.setAttribute("aria-pressed", "false");
            $("#exam-rec-play", el).innerHTML = '<audio controls src="' + URL.createObjectURL(blob) + '" style="width:100%"></audio>';
            status.textContent = "Saved to your speaking log ✓";
            AUD.saveRecording(blob, { day: 0, prompt: mode.label + " Teil " + sec.parts[SESS.speakPart].teil }).catch(function () {
              status.textContent = "Playback ready (storage unavailable in this browser).";
            });
          });
        }
      });
      var back = $("#exam-back", el);
      if (back) back.addEventListener("click", function () {
        captureWriting();
        if (sec.id === "speaking" && SESS.speakPart > 0) SESS.speakPart--;
        else SESS.idx--;
        draw();
      });
      $("#exam-next", el).addEventListener("click", advance);
    }
    /* Re-draw (rubric tap) without resetting the section clock. */
    function drawKeepTimer(sec) {
      var clock = $("#exam-clock", el), left = clock ? clock.textContent : "";
      draw();
      var node = $("#exam-clock", el);
      if (node && left) { /* restart from displayed mm:ss */
        var p = left.split(":").map(Number);
        stopExamTimer();
        var secs = p[0] * 60 + p[1];
        examTimer = setInterval(function () {
          secs--;
          if (node) node.textContent = Math.floor(Math.max(0, secs) / 60) + ":" + String(Math.max(0, secs) % 60).padStart(2, "0");
          if (secs <= 0) { stopExamTimer(); toast("Time up — next section"); advance(); }
        }, 1000);
      }
    }
    function advance() {
      var sec = mode.sections[SESS.idx];
      captureWriting();
      if (sec.id === "speaking" && SESS.speakPart < sec.parts.length) { SESS.speakPart++; draw(); return; }
      if (SESS.idx < mode.sections.length - 1) { SESS.idx++; draw(); return; }
      stopExamTimer(); examResults(el, X, mode, SESS);
    }
    draw();
  }
  function examScore(X, mode, SESS) {
    var pct = {};
    mode.sections.forEach(function (sec) {
      if (sec.id === "writing") {
        var t = sec.task, words = SESS.writingText.trim() ? SESS.writingText.trim().split(/\s+/).length : 0;
        var checked = t.checklist.filter(function (c) { return SESS.writingChecked[c.id]; }).length;
        var wordShare = words >= t.targetWords.min && words <= t.targetWords.max ? 1
          : words < t.targetWords.min ? words / t.targetWords.min
          : Math.max(0.6, 1 - (words - t.targetWords.max) / t.targetWords.max);
        var msgPct = 100 * (X.writingScoring.checklistWeight * checked / t.checklist.length +
          X.writingScoring.wordCountWeight * wordShare);
        if (t.form && t.form.length) {
          var formRight = t.form.filter(function (i) { return SESS.answers[i.id] === i.answer; }).length;
          pct.writing = Math.round((formRight / t.form.length * 5 + msgPct / 100 * 10) / 15 * 100);
        } else pct.writing = Math.round(msgPct);
      } else if (sec.id === "speaking") {
        var sum = X.rubric.reduce(function (a, r) { return a + (SESS.ratings[r.id] || 0); }, 0);
        pct.speaking = Math.round(sum / (X.rubric.length * 5) * 100);
      } else {
        var items = [];
        (sec.texts || sec.clips || []).forEach(function (t) { items = items.concat(t.items); });
        if (sec.cloze) items = items.concat(sec.cloze.items);
        var right = items.filter(function (i) { return SESS.answers[i.id] === i.answer; }).length;
        pct[sec.id] = items.length ? Math.round(right / items.length * 100) : 0;
      }
    });
    var writtenPct, oralPct, detail = "";
    if (mode.scoring.type === "points") {
      var pts = 0;
      Object.keys(mode.scoring.written.sectionPoints).forEach(function (k) {
        pts += pct[k] / 100 * mode.scoring.written.sectionPoints[k];
      });
      var oralPts = pct.speaking / 100 * mode.scoring.oral.max;
      writtenPct = Math.round(pts / mode.scoring.written.max * 100);
      oralPct = pct.speaking;
      detail = "Written " + Math.round(pts) + "/" + mode.scoring.written.max + " (pass " +
        mode.scoring.written.pass + ") · Oral " + Math.round(oralPts) + "/" + mode.scoring.oral.max +
        " (pass " + mode.scoring.oral.pass + ")";
    } else if (mode.scoring.type !== "total") {
      writtenPct = Math.round(mode.scoring.written.sections.reduce(function (a, k) { return a + pct[k]; }, 0) /
        mode.scoring.written.sections.length);
      oralPct = pct.speaking;
      detail = "Written " + writtenPct + "% · Speaking " + oralPct + "% (B1 line " +
        mode.scoring.speaking.passPct + "% each; speaking is a gate)";
    }
    if (mode.scoring.type === "total") {
      var totalPts = 0;
      Object.keys(mode.scoring.sectionPoints).forEach(function (k) {
        totalPts += pct[k] / 100 * mode.scoring.sectionPoints[k];
      });
      writtenPct = Math.round((pct.listening + pct.reading + pct.writing) / 3);
      oralPct = pct.speaking;
      detail = "Total " + Math.round(totalPts) + "/" + mode.scoring.max +
        " (pass " + mode.scoring.pass + ") · Hören " + Math.round(pct.listening / 100 * 15) +
        " · Lesen " + Math.round(pct.reading / 100 * 15) +
        " · Schreiben " + Math.round(pct.writing / 100 * 15) +
        " · Sprechen " + Math.round(pct.speaking / 100 * 15) + " of 15 each";
      var totalPct = Math.round(totalPts / mode.scoring.max * 100);
      return { pct: pct, writtenPct: writtenPct, oralPct: oralPct, weaker: totalPct,
        prediction: totalPts >= mode.scoring.pass
          ? (totalPct >= X.prediction.likelyMinPct ? "Likely pass" : "Borderline")
          : (totalPct >= X.prediction.borderlineMinPct ? "Borderline" : "Not yet"),
        detail: detail };
    }
    var weaker = Math.min(writtenPct, oralPct);
    var prediction = weaker >= X.prediction.likelyMinPct ? "Likely pass"
      : weaker >= X.prediction.borderlineMinPct ? "Borderline" : "Not yet";
    return { pct: pct, writtenPct: writtenPct, oralPct: oralPct, weaker: weaker,
      prediction: prediction, detail: detail };
  }
  function examResults(el, X, mode, SESS) {
    document.body.classList.remove("focus-mode");
    var r = examScore(X, mode, SESS);
    if (!SESS.saved) {
      SESS.saved = true;
      S.examResults = S.examResults || [];
      S.examResults.push(STORE.stamp({ label: mode.label, mode: mode.id, date: today(),
        sections: r.pct, writtenPct: r.writtenPct, oralPct: r.oralPct,
        prediction: r.prediction, replays: SESS.replays }));
      S.testScores.push(STORE.stamp({ label: mode.label + " exam", score: r.weaker, date: today() }));
      logMinutes(Math.max(1, Math.round((Date.now() - SESS.startedAt) / 60000)));
      logActivity("exercises", 1); touchStreak(); checkAchievements(); save();
    }
    var chipCls = r.prediction === "Likely pass" ? "done-chip" : r.prediction === "Borderline" ? "warn-chip" : "";
    var review = mode.sections.filter(function (s) { return s.texts || s.clips || s.cloze || (s.task && s.task.form); }).map(function (sec) {
      var items = [];
      (sec.texts || sec.clips || []).forEach(function (t) { items = items.concat(t.items); });
      if (sec.cloze) items = items.concat(sec.cloze.items);
      if (sec.task && sec.task.form) items = items.concat(sec.task.form);
      return "<h3>" + esc(sec.title) + "</h3>" + items.map(function (i) {
        var ok = SESS.answers[i.id] === i.answer;
        return "<p>" + (ok ? "✓" : "✗") + " <b>" + esc(i.q) + "</b><br>" +
          (ok ? "" : '<span class="muted">You: ' + esc(SESS.answers[i.id] || "—") + "</span><br>") +
          "Answer: " + esc(i.answer) + (i.explain ? '<br><span class="muted small">' + esc(i.explain) + "</span>" : "") + "</p>";
      }).join("");
    }).join("");
    var writingSec = mode.sections.filter(function (s) { return s.id === "writing"; })[0];
    el.innerHTML = "<h1>Result</h1>" +
      '<p class="chip-row"><span class="chip ' + chipCls + '">' + esc(r.prediction) + "</span>" +
      '<span class="chip">' + esc(mode.label) + "</span>" +
      infoBtn("Estimate only: listening was device text-to-speech (replays: " + SESS.replays +
        "), writing/speaking self-scored. " + mode.passSummary, "Result") + "</p>" +
      "<p><b>" + esc(r.detail) + "</b></p>" +
      mode.sections.map(function (sec) {
        return '<div class="exam-score-row">' + examSkillChip(sec.id) +
          '<div class="progress" role="progressbar" aria-label="' + esc(sec.title) + ' score" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
          r.pct[sec.id] + '"><i style="width:' + r.pct[sec.id] + '%"></i></div><b>' + r.pct[sec.id] + "%</b></div>";
      }).join("") +
      '<details class="accordion"><summary>Review answers</summary>' + review +
      (writingSec && writingSec.task.usefulPhrases
        ? "<h3>Useful phrases</h3><ul>" + writingSec.task.usefulPhrases.map(function (p) {
            return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" : "") + "</details>" +
      '<a class="btn primary block" href="#/profile/details">Profile</a>' +
      '<button type="button" class="btn block" id="exam-again">Retake</button>';
    bindCommon(el);
    $("#exam-again", el).addEventListener("click", function () { examPicker(el, X); });
    window.scrollTo(0, 0);
  }

  /* ---------- Speaking loop (#/speaking) ----------
     Timed telc/DTZ Teil 1–3 tasks (data: js/data/exam.js) + dialogue
     shadowing, recorder saved to the speaking log (IndexedDB), Web Speech
     recognition check (de-DE) where supported, rubric self-score 1–5,
     history in state.speakingSessions (Profile details). */
  var speakTimer = null, speakRecog = null, speakRecorder = null;
  function stopSpeakingLoop() {
    if (speakTimer) { clearInterval(speakTimer); speakTimer = null; }
    if (speakRecog) { try { speakRecog.abort(); } catch (e) {} speakRecog = null; }
    speakRecorder = null;
  }
  function recogCtor() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
  function recogFallback() {
    var ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return "Speech check is not available in this iOS browser. Record and compare by ear, or try Safari with dictation enabled (Settings → General → Keyboard → Enable Dictation, German).";
    if (/Android/i.test(ua)) return "Speech check is not available here. On Xiaomi/HyperOS use Chrome with the Google app + German voice typing installed, microphone permission allowed, then reload. Recording still works.";
    return "Speech check is not supported in this browser. Try Chrome or Edge; recording still works everywhere.";
  }
  function normWords(s) {
    return String(s || "").toLowerCase()
      .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
      .replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  }
  /* Word match: longest common subsequence of words / target words. */
  function wordMatchPct(target, heard) {
    var a = normWords(target), b = normWords(heard);
    if (!a.length || !b.length) return 0;
    var dp = [], i, j;
    for (i = 0; i <= a.length; i++) dp.push(new Array(b.length + 1).fill(0));
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    return Math.round(dp[a.length][b.length] / a.length * 100);
  }
  var SPEAK_STARTERS = {
    planning: ["Was hältst du von …?", "Ich schlage vor, dass …", "Einverstanden. Und wer …?", "Dann machen wir es so: …"],
    present: ["Zuerst möchte ich über … sprechen.", "Ein Vorteil ist …, ein Nachteil dagegen …", "In meinem Heimatland …", "Zum Schluss möchte ich sagen, dass …"],
    discuss: ["Meiner Meinung nach …", "Dafür spricht, dass …", "Man könnte aber auch sagen, dass …", "Ein Beispiel dafür ist …"],
    intro: ["Ich heiße … und komme aus …", "Ich spreche …", "Von Beruf bin ich …", "In meiner Freizeit …", "Ich lerne Deutsch, weil …"],
    picture: ["Auf dem Bild sehe ich …", "Im Vordergrund … / Im Hintergrund …", "Bei mir ist das so: …", "Mir ist … wichtig, weil …"]
  };
  function startersFor(modeId, teil) {
    if (modeId === "dtz" || modeId === "telcA1" || modeId === "telcA2")
      return SPEAK_STARTERS[teil === 1 ? "intro" : teil === 2 ? "picture" : "planning"];
    return SPEAK_STARTERS[teil === 1 ? "planning" : teil === 2 ? "present" : "discuss"];
  }
  function viewSpeaking(el) {
    stopSpeakingLoop();
    el.innerHTML = "<h1>Speaking</h1><p class=\"muted\">Loading…</p>";
    loadExamData().then(function (X) {
      if ((location.hash || "") !== "#/speaking") return;
      if (!X) { el.innerHTML = "<h1>Speaking</h1>" + emptyState("Could not load", "Check connection, then retry.", "#/speaking", "Retry"); return; }
      speakingPicker(el, X);
    });
  }
  function speakingPicker(el, X) {
    stopSpeakingLoop(); document.body.classList.remove("focus-mode");
    var curLevel = studyLevel();
    /* Below B1, current-level shadowing first; B1 exam tasks are the goal, below. */
    var tab = curLevel === "B1" ? "exam" : "shadow", modeId = "telc";
    var sessions = S.speakingSessions || [];
    var last = sessions.slice(-1)[0];
    function draw() {
      var mode = X.modes[modeId];
      var sec = mode.sections.filter(function (s) { return s.id === "speaking"; })[0];
      var body = "";
      if (tab === "exam") {
        body = '<div class="filter-row" role="group" aria-label="Exam type">' +
          Object.keys(X.modes).map(function (k) {
            return '<button type="button" class="filter-chip' + (k === modeId ? " active" : "") +
              '" data-sp-mode="' + k + '" aria-pressed="' + (k === modeId) + '" aria-label="' + esc(X.modes[k].label) + '">' + esc(examModeShort(k, X)) + "</button>";
          }).join("") + "</div>" +
          sec.parts.map(function (p, i) {
            return '<div class="card teil-card"><h3>' + esc(p.title) + "</h3>" +
              '<div class="row between teil-row"><p class="chip-row"><span class="chip">' + ICON.clock + " Prep " + Math.round(p.prepSeconds / 60 * 10) / 10 +
              " min</span><span class=\"chip\">Speak " + Math.round(p.speakSeconds / 60 * 10) / 10 + ' min</span></p>' +
              '<button type="button" class="btn' + (i === 0 ? " primary" : "") + '" data-sp-start="' + i + '" aria-label="Start ' + esc(p.title) + '">Start</button></div></div>';
          }).join("");
      } else {
        var day = Math.min(nextLessonDay(), 156), lesson = LESSONS[day];
        body = '<div class="card teil-card"><h3>Shadow a dialogue</h3>' +
          '<p class="chip-row"><span class="chip">Day ' + day + "</span>" +
          (lesson ? '<span class="chip">' + lesson.dialogue.length + " lines</span>" : "") + "</p>" +
          '<p class="small muted">Listen → record → compare. ' + (lesson ? esc(lesson.title) : "") + "</p>" +
          '<div class="row"><label class="sp-day-label">Day<input type="number" inputmode="numeric" id="sp-shadow-day" min="1" max="156" value="' + day + '" aria-label="Lesson day for shadowing"></label>' +
          '<button type="button" class="btn primary" id="sp-shadow-start">Start shadowing</button></div></div>';
      }
      el.innerHTML = "<h1>Speaking</h1>" +
        '<p class="chip-row"><span class="chip skill-chip skill-speaking">speaking</span>' +
        '<span class="chip">' + sessions.length + (sessions.length === 1 ? " session" : " sessions") + "</span>" +
        (recogCtor() ? '<span class="chip done-chip">Speech check ready</span>' : '<span class="chip warn-chip">No speech check</span>') +
        infoBtn("Timed telc/DTZ Teil 1–3 with prep + speaking timers, sentence starters, recording saved to your speaking log, optional German speech-recognition check, and a 1–5 rubric. Shadowing: repeat dialogue lines and compare. " +
          (recogCtor() ? "" : recogFallback()), "Speaking") + "</p>" +
        '<div class="filter-row" role="group" aria-label="Speaking mode">' +
        (curLevel === "B1"
          ? '<button type="button" class="filter-chip' + (tab === "exam" ? " active" : "") + '" data-sp-tab="exam" aria-pressed="' + (tab === "exam") + '">Exam tasks · Your level</button>' +
            '<button type="button" class="filter-chip' + (tab === "shadow" ? " active" : "") + '" data-sp-tab="shadow" aria-pressed="' + (tab === "shadow") + '">Shadowing</button>'
          : '<button type="button" class="filter-chip' + (tab === "shadow" ? " active" : "") + '" data-sp-tab="shadow" aria-pressed="' + (tab === "shadow") + '">Shadowing · ' + curLevel + ' · Your level</button>' +
            '<button type="button" class="filter-chip' + (tab === "exam" ? " active" : "") + '" data-sp-tab="exam" aria-pressed="' + (tab === "exam") + '">Exam tasks · B1 goal</button>') +
        "</div>" +
        body +
        (last ? '<p class="quiet-line">Last: <b>' + esc(last.title) + "</b>" +
          (last.scorePct != null ? " · " + last.scorePct + "%" : "") +
          ' <span class="muted small">' + fmtDate(last.date) + '</span> <a class="btn small quiet-btn" href="#/profile/details">History</a></p>' : "");
      bindCommon(el);
      $all("[data-sp-tab]", el).forEach(function (b) {
        b.addEventListener("click", function () { tab = b.dataset.spTab; draw(); });
      });
      $all("[data-sp-mode]", el).forEach(function (b) {
        b.addEventListener("click", function () { modeId = b.dataset.spMode; draw(); });
      });
      $all("[data-sp-start]", el).forEach(function (b) {
        b.addEventListener("click", function () { speakingSession(el, X, modeId, +b.dataset.spStart); });
      });
      var sh = $("#sp-shadow-start", el);
      if (sh) sh.addEventListener("click", function () {
        var d = Math.max(1, Math.min(156, +$("#sp-shadow-day", el).value || nextLessonDay()));
        if (!LESSONS[d] || !LESSONS[d].dialogue) { toast("No dialogue for day " + d); return; }
        shadowingSession(el, X, d);
      });
    }
    draw();
  }
  /* Shared recorder + recognition + rubric wiring for both modes.
     opts: {targetText():string|null, promptLabel, onSave(record)} */
  function bindSpeakTools(el, X, sess, opts) {
    var clock = $("#sp-clock", el), status = $("#sp-status", el);
    function countdown(seconds, doneMsg) {
      if (speakTimer) clearInterval(speakTimer);
      var left = seconds;
      function show() { if (clock) clock.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); }
      show();
      speakTimer = setInterval(function () {
        left--; show();
        if (left <= 0) {
          clearInterval(speakTimer); speakTimer = null; toast(doneMsg);
          try { navigator.vibrate && navigator.vibrate(200); } catch (e) {}
        }
      }, 1000);
    }
    sess.countdown = countdown;
    var prep = $("#sp-prep", el);
    if (prep) prep.addEventListener("click", function () {
      status.textContent = "Prep — notes only, no speaking.";
      countdown(opts.prepSeconds, "Prep done — speak now");
    });
    var recBtn = $("#sp-rec", el);
    if (recBtn) recBtn.addEventListener("click", function () {
      if (!speakRecorder) {
        status.textContent = "Starting microphone…";
        AUD.startRecorder().then(function (r) {
          speakRecorder = r; sess.recStartedAt = Date.now();
          recBtn.innerHTML = '<span class="rec-dot" aria-hidden="true"></span>Stop';
          recBtn.setAttribute("aria-pressed", "true");
          status.textContent = "Recording — speak now.";
          if (opts.speakSeconds) countdown(opts.speakSeconds, "Speaking time done — finish your sentence");
        }).catch(function (e) { status.textContent = e.message; });
      } else {
        speakRecorder.stop().then(function (blob) {
          speakRecorder = null;
          sess.durationSec = Math.max(1, Math.round((Date.now() - (sess.recStartedAt || Date.now())) / 1000));
          recBtn.textContent = "Record again"; recBtn.setAttribute("aria-pressed", "false");
          $("#sp-play", el).innerHTML = '<audio controls src="' + URL.createObjectURL(blob) + '" aria-label="Your recording"></audio>';
          status.textContent = "Saved to your speaking log ✓ " + sess.durationSec + "s";
          AUD.saveRecording(blob, { day: sess.lessonDay || 0, prompt: opts.promptLabel }).catch(function () {
            status.textContent = "Playback ready (storage unavailable in this browser).";
          });
        });
      }
    });
    var recogBtn = $("#sp-recog", el);
    if (recogBtn) recogBtn.addEventListener("click", function () {
      var out = $("#sp-transcript", el);
      if (speakRecog) { try { speakRecog.stop(); } catch (e) {} return; }
      var Ctor = recogCtor();
      if (!Ctor) { out.innerHTML = '<p class="small muted">' + esc(recogFallback()) + "</p>"; return; }
      var rec = new Ctor();
      rec.lang = "de-DE"; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
      var finalText = "";
      speakRecog = rec;
      recogBtn.textContent = "Stop check"; recogBtn.setAttribute("aria-pressed", "true");
      status.textContent = "Listening (German) — speak now.";
      rec.onresult = function (ev) {
        var interim = "";
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript + " ";
          else interim += ev.results[i][0].transcript;
        }
        var heard = (finalText + interim).trim();
        sess.transcript = heard;
        var target = opts.targetText ? opts.targetText() : null;
        sess.matchPct = target ? wordMatchPct(target, heard) : null;
        out.innerHTML = '<p class="transcript" lang="de">' + esc(heard || "…") + "</p>" +
          '<p class="chip-row">' + (target
            ? '<span class="chip ' + (sess.matchPct >= 80 ? "done-chip" : sess.matchPct >= 50 ? "" : "warn-chip") + '">Word match ' + sess.matchPct + "%</span>"
            : '<span class="chip">' + normWords(heard).length + " words spoken</span>") + "</p>";
      };
      rec.onerror = function (ev) {
        var msg = {
          "not-allowed": "Microphone permission denied — allow it in browser settings, then retry.",
          "service-not-allowed": "Speech service blocked. " + recogFallback(),
          "language-not-supported": "German speech recognition is not installed on this device. " + recogFallback(),
          "no-speech": "No speech heard — tap Check and speak closer to the microphone.",
          "network": "Speech check needs a network connection on this device. Recording still works.",
          "aborted": ""
        }[ev.error] || ("Speech check error: " + ev.error);
        if (msg) status.textContent = msg;
      };
      rec.onend = function () {
        speakRecog = null;
        recogBtn.textContent = "Speech check"; recogBtn.setAttribute("aria-pressed", "false");
        if (sess.transcript) status.textContent = "Speech check done ✓";
      };
      try { rec.start(); } catch (e) { speakRecog = null; status.textContent = recogFallback(); }
    });
    $all("[data-sp-rate]", el).forEach(function (b) {
      b.addEventListener("click", function () {
        sess.ratings[b.dataset.spRate] = +b.dataset.value;
        $all("[data-sp-rate]", el).forEach(function (x) {
          if (x.dataset.spRate === b.dataset.spRate) {
            var on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on);
          }
        });
        var avg = rubricAvg(X, sess.ratings);
        var node = $("#sp-rubric-avg", el);
        if (node) { node.textContent = avg == null ? "" : "Rubric " + avg + "%"; node.hidden = avg == null; }
      });
    });
  }
  function rubricAvg(X, ratings) {
    var vals = X.rubric.map(function (r) { return ratings[r.id]; }).filter(Boolean);
    if (!vals.length) return null;
    return Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / (vals.length * 5) * 100);
  }
  function rubricHtml(X, sess) {
    return '<details class="accordion sp-rubric" open><summary>Rate yourself <span class="chip" id="sp-rubric-avg"' +
      (rubricAvg(X, sess.ratings) == null ? " hidden" : "") + ">" +
      (rubricAvg(X, sess.ratings) == null ? "" : "Rubric " + rubricAvg(X, sess.ratings) + "%") + "</span></summary>" +
      X.rubric.map(function (r) {
        return '<div class="exercise"><p><b>' + esc(r.label) + '</b> <span class="muted small">' + esc(r.labelDe) + "</span>" +
          infoBtn("1: " + r.anchors[1] + " 3: " + r.anchors[3] + " 5: " + r.anchors[5], r.label) +
          '</p><div class="filter-row" role="group" aria-label="' + esc(r.label) + ' rating">' +
          [1, 2, 3, 4, 5].map(function (n) {
            return '<button type="button" class="filter-chip' + (sess.ratings[r.id] === n ? " active" : "") +
              '" data-sp-rate="' + r.id + '" data-value="' + n + '" aria-pressed="' + (sess.ratings[r.id] === n) +
              '" aria-label="' + esc(r.label) + " " + n + ' of 5">' + n + "</button>";
          }).join("") + "</div></div>";
      }).join("") + "</details>";
  }
  function saveSpeakingSession(X, sess, record) {
    record.scorePct = rubricAvg(X, sess.ratings);
    record.rubric = sess.ratings;
    record.durationSec = sess.durationSec || 0;
    record.transcript = sess.transcript || "";
    record.matchPct = sess.matchPct != null ? sess.matchPct : null;
    record.date = today();
    S.speakingSessions = S.speakingSessions || [];
    S.speakingSessions.push(STORE.stamp(record));
    if (record.durationSec >= 30) logMinutes(Math.max(1, Math.round(record.durationSec / 60)));
    logActivity("exercises", 1); touchStreak(); checkAchievements(); save();
    return record;
  }
  function speakingSession(el, X, modeId, partIdx) {
    stopSpeakingLoop();
    var mode = X.modes[modeId];
    var sec = mode.sections.filter(function (s) { return s.id === "speaking"; })[0];
    var p = sec.parts[partIdx];
    var sess = { ratings: {}, transcript: "", matchPct: null, durationSec: 0, saved: false };
    document.body.classList.add("focus-mode");
    el.innerHTML =
      '<div class="row between exam-head">' +
      '<button type="button" class="step-back" id="sp-back" aria-label="Back to speaking tasks">' + 'Back</button>' +
      "<h1>Teil " + p.teil + "</h1>" +
      '<span class="chip skill-chip skill-speaking">' + esc(mode.label) + "</span></div>" +
      stepSegmentsHtml(sec.parts.map(function (x) { return "Teil " + x.teil; }), partIdx, null, "data-sp-seg") +
      swipeHintHtml() +
      '<div class="card exam-card" data-skill="speaking"><h3>' + esc(p.title) + "</h3><p lang=\"de\">" + esc(p.task) + "</p>" +
      (p.pictureDescription ? '<p lang="de">' + esc(p.pictureDescription) + "</p>" : "") +
      (p.points && p.points.length ? '<ul lang="de">' + p.points.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
      (p.partnerNote ? '<p class="small muted">' + esc(p.partnerNote) + "</p>" : "") + "</div>" +
      '<details class="accordion"><summary>Sentence starters</summary><p class="chip-row" lang="de">' +
      startersFor(modeId, p.teil).map(function (s) { return '<span class="chip starter-chip">' + esc(s) + "</span>"; }).join("") +
      "</p></details>" +
      '<p class="chip-row"><span class="chip">' + ICON.clock + " Prep " + Math.round(p.prepSeconds / 60 * 10) / 10 +
      ' min</span><span class="chip">Speak ' + Math.round(p.speakSeconds / 60 * 10) / 10 + " min</span></p>" +
      '<div class="timer sp-timer" id="sp-clock" aria-label="Timer">0:00</div>' +
      '<div class="row sp-actions"><button type="button" class="btn" id="sp-prep">Prep timer</button>' +
      '<button type="button" class="btn primary" id="sp-rec" aria-pressed="false">' + ICON.mic + "Record</button>" +
      '<button type="button" class="btn" id="sp-recog" aria-pressed="false">Speech check</button></div>' +
      '<p class="small muted" id="sp-status" role="status"></p><div id="sp-play"></div><div id="sp-transcript"></div>' +
      rubricHtml(X, sess) +
      '<div class="step-inline-next"><button type="button" id="sp-save" data-step-inline-next>Save session ✓</button></div>';
    bindCommon(el);
    bindSpeakTools(el, X, sess, { prepSeconds: p.prepSeconds, speakSeconds: p.speakSeconds,
      promptLabel: mode.label + " " + p.title, targetText: null });
    bindSwipeHint(el);
    $all("[data-sp-seg]", el).forEach(function (seg) {
      seg.addEventListener("click", function () { speakingSession(el, X, modeId, +seg.dataset.spSeg); });
    });
    bindStepKeys(function () { $("#sp-save", el).click(); },
      function () { speakingPicker(el, X); });
    focusSwipe(el, function () { $("#sp-save", el).click(); },
      function () { speakingPicker(el, X); }, function () { return !speakRecorder; });
    $("#sp-back", el).addEventListener("click", function () { speakingPicker(el, X); });
    $("#sp-save", el).addEventListener("click", function () {
      if (sess.saved) return;
      sess.saved = true; stopSpeakingLoop();
      var rec = saveSpeakingSession(X, sess, { mode: modeId, teil: p.teil, title: mode.label + " · " + p.title });
      document.body.classList.remove("focus-mode");
      el.innerHTML = "<h1>Saved ✓</h1>" +
        '<p class="chip-row"><span class="chip skill-chip skill-speaking">speaking</span>' +
        (rec.scorePct != null ? '<span class="chip">Rubric ' + rec.scorePct + "%</span>" : "") +
        (rec.durationSec ? '<span class="chip">' + rec.durationSec + "s recorded</span>" : "") + "</p>" +
        "<p><b>" + esc(rec.title) + "</b></p>" +
        (partIdx < sec.parts.length - 1
          ? '<button type="button" class="btn primary block" id="sp-next">Next: Teil ' + (p.teil + 1) + "</button>" : "") +
        '<a class="btn block" href="#/profile/details">Profile</a>' +
        '<button type="button" class="btn block" id="sp-again">Speaking tasks</button>';
      bindCommon(el);
      var nx = $("#sp-next", el);
      if (nx) nx.addEventListener("click", function () { speakingSession(el, X, modeId, partIdx + 1); });
      $("#sp-again", el).addEventListener("click", function () { speakingPicker(el, X); });
      window.scrollTo(0, 0);
    });
    window.scrollTo(0, 0);
  }
  function shadowingSession(el, X, day) {
    stopSpeakingLoop();
    var lesson = LESSONS[day], lines = lesson.dialogue || [];
    var sess = { ratings: {}, transcript: "", matchPct: null, durationSec: 0, saved: false, lessonDay: day };
    var idx = 0, matches = [], showEn = false;
    document.body.classList.add("focus-mode");
    function draw() {
      var line = lines[idx];
      el.innerHTML =
        '<div class="row between exam-head">' +
        '<button type="button" class="step-back" id="sp-back" aria-label="Back to speaking tasks">' + 'Back</button>' +
        "<h1>Shadowing</h1>" +
        '<span class="chip skill-chip skill-speaking">Day ' + day + "</span></div>" +
        stepSegmentsHtml(lines.map(function (x, i) { return "Line " + (i + 1); }), idx, null, "data-shadow-seg") +
        swipeHintHtml() +
        '<p class="chip-row"><span class="chip">Line ' + (idx + 1) + "/" + lines.length + "</span>" +
        (matches.length ? '<span class="chip">Match avg ' + Math.round(matches.reduce(function (a, b) { return a + b; }, 0) / matches.length) + "%</span>" : "") + "</p>" +
        '<div class="card shadow-card"><p class="small muted">' + esc(line.speaker) + '</p>' +
        '<p class="shadow-line" lang="de">' + esc(line.de) + "</p>" +
        (showEn ? '<p class="muted">' + esc(line.en) + "</p>" : "") +
        '<div class="row"><button type="button" class="btn" data-speak="' + esc(line.de) + '" aria-label="Listen to line">' + ICON.speaker + "Listen</button>" +
        '<button type="button" class="btn quiet-btn" id="sp-en" aria-pressed="' + showEn + '">' + (showEn ? "Hide" : "English") + "</button></div></div>" +
        '<div class="timer" id="sp-clock" aria-label="Timer" hidden>0:00</div>' +
        '<div class="row sp-actions"><button type="button" class="btn primary" id="sp-rec" aria-pressed="false">' + ICON.mic + "Record</button>" +
        '<button type="button" class="btn" id="sp-recog" aria-pressed="false">Speech check</button></div>' +
        '<p class="small muted" id="sp-status" role="status"></p><div id="sp-play"></div><div id="sp-transcript"></div>' +
        (idx === lines.length - 1 ? rubricHtml(X, sess) : "") +
        '<div class="step-inline-next"><button type="button" id="sp-next" data-step-inline-next>' +
        (idx < lines.length - 1 ? "Next line" : "Save session ✓") + "</button></div>";
      bindCommon(el);
      bindSpeakTools(el, X, sess, { prepSeconds: 0, speakSeconds: 0,
        promptLabel: "Shadowing Day " + day + " line " + (idx + 1),
        targetText: function () { return lines[idx].de; } });
      bindSwipeHint(el);
      $all("[data-shadow-seg]", el).forEach(function (seg) {
        seg.addEventListener("click", function () { stopSpeakingLoop(); idx = +seg.dataset.shadowSeg; draw(); });
      });
      bindStepKeys(function () { $("#sp-next", el).click(); },
        function () { if (idx > 0) { stopSpeakingLoop(); idx--; draw(); } });
      focusSwipe(el, function () { $("#sp-next", el).click(); },
        function () { if (idx > 0) { stopSpeakingLoop(); idx--; draw(); } },
        function () { return !speakRecorder; });
      $("#sp-back", el).addEventListener("click", function () { speakingPicker(el, X); });
      $("#sp-en", el).addEventListener("click", function () { showEn = !showEn; draw(); });
      $("#sp-next", el).addEventListener("click", function () {
        if (sess.matchPct != null) { matches.push(sess.matchPct); sess.matchPct = null; sess.transcript = ""; }
        stopSpeakingLoop();
        if (idx < lines.length - 1) { idx++; draw(); ensureVisible($(".shadow-line", el) || el.querySelector(".card")); return; }
        if (sess.saved) return;
        sess.saved = true;
        var avgMatch = matches.length ? Math.round(matches.reduce(function (a, b) { return a + b; }, 0) / matches.length) : null;
        var rec = saveSpeakingSession(X, sess, { mode: "shadow", teil: 0, lessonDay: day,
          title: "Shadowing · Day " + day + " " + lesson.title });
        rec.matchPct = avgMatch; save();
        document.body.classList.remove("focus-mode");
        el.innerHTML = "<h1>Saved ✓</h1>" +
          '<p class="chip-row"><span class="chip skill-chip skill-speaking">shadowing</span>' +
          (avgMatch != null ? '<span class="chip">Word match ' + avgMatch + "%</span>" : "") +
          (rec.scorePct != null ? '<span class="chip">Rubric ' + rec.scorePct + "%</span>" : "") + "</p>" +
          "<p><b>" + esc(rec.title) + "</b></p>" +
          '<a class="btn primary block" href="#/profile/details">Profile</a>' +
          '<button type="button" class="btn block" id="sp-again">Speaking tasks</button>';
        bindCommon(el);
        $("#sp-again", el).addEventListener("click", function () { speakingPicker(el, X); });
        window.scrollTo(0, 0);
      });
    }
    draw();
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
      el.innerHTML = "<h1>" + esc(label) + "</h1>" +
        emptyState("Not unlocked yet", "Days " + fromDay + "–" + toDay + " unlock as content lands.", "#/lesson/" + nextLessonDay(), "Today's lesson · Day " + nextLessonDay());
      return;
    }
    var qs = buildTest(fromDay, toDay, count, fromDay * 31 + count);
    el.innerHTML = "<h1>" + esc(label) + '</h1><p class="quiet-line"><span class="chip">' + qs.length + ' questions</span>' +
      '<span class="chip">Days ' + written[0] + "–" + written[written.length - 1] + '</span><span class="chip" id="test-pos"></span></p>' +
      '<div class="progress" role="progressbar" aria-label="Test progress" aria-valuemin="0" aria-valuemax="' + qs.length + '" aria-valuenow="1"><i id="test-bar"></i></div>' +
      '<div class="card" id="test-card">' + qs.map(function (ex, i) { return exerciseHtml(ex, i, "t"); }).join("") +
      '<div class="pager test-nav"><button type="button" class="btn pager-prev" id="test-prev" aria-label="Previous question">' + ICON.arrowL + 'Previous</button>' +
      '<button type="button" class="btn primary pager-next" id="test-next" aria-label="Next question">Next' + ICON.arrowR + '</button></div>' +
      '<button class="btn primary block" id="test-finish" aria-label="Finish and save score" hidden>Finish</button><p class="feedback" id="test-result"></p></div>';
    bindCommon(el);
    var score = bindExercises(el, qs, {}), tIdx = 0;
    function showQ() {
      $all("#test-card .exercise", el).forEach(function (b, i) { b.hidden = i !== tIdx; });
      $("#test-pos", el).textContent = (tIdx + 1) + " / " + qs.length;
      $("#test-bar", el).style.width = ((tIdx + 1) / qs.length * 100) + "%";
      $("#test-prev", el).disabled = tIdx === 0;
      $("#test-next", el).hidden = tIdx === qs.length - 1;
      $("#test-finish", el).hidden = tIdx !== qs.length - 1;
    }
    $("#test-prev", el).addEventListener("click", function () { if (tIdx > 0) { tIdx--; showQ(); } });
    $("#test-next", el).addEventListener("click", function () { if (tIdx < qs.length - 1) { tIdx++; showQ(); } });
    showQ();
    $("#test-finish", el).addEventListener("click", function () {
      var pct = qs.length ? Math.round(score.right / qs.length * 100) : 0;
      S.testScores.push(STORE.stamp({ label: label, score: pct, date: today() }));
      touchStreak(); checkAchievements(); save();
      $("#test-result", el).textContent = score.right + "/" + qs.length + " = " + pct + "%" + (pct >= 60 ? " ✓ Pass" : " — review mistakes above");
      $("#test-result", el).className = "feedback " + (pct >= 60 ? "ok" : "bad");
      toast("Score saved");
    });
  }


  /* ---------- Welcome / first run (v110 redesign) ----------
     Plain value first, then the profile lessons actually use (v106
     fields), pace with an honest finish date, one clear Start.
     Fresh users start blank with Light 30 min/day preselected;
     returning signed-out users get one Continue tap and the update
     form folded away — never blocked, saved plan untouched unless
     they explicitly save changes. No email/guest clutter here:
     account + cloud live in Settings. */
  var PACE_PRESETS = [["light", "Light", 30], ["steady", "Steady", 60], ["intensive", "Intensive", 120]];
  function paceMinutes(preset) {
    for (var i = 0; i < PACE_PRESETS.length; i++) if (PACE_PRESETS[i][0] === preset) return PACE_PRESETS[i][2];
    return 30;
  }
  function viewWelcome(el) {
    var u = S.user || {}, returning = !!(u.id && u.name);
    var profileKnown = returning && !u.guest; /* guest never filled the v106 profile */
    var preset = returning && PACE_PRESETS.some(function (x) { return x[0] === S.plan.preset; })
      ? S.plan.preset : "light"; /* fresh/reset: Light default (owner) */
    var curLevel = returning ? S.plan.currentLevel : "basic";
    var tarLevel = returning ? S.plan.targetLevel : "B1";
    function levelOpts(list, cur) {
      return list.map(function (l) {
        return '<option value="' + l + '"' + (cur === l ? " selected" : "") + ">" + levelLabel(l) + "</option>";
      }).join("");
    }
    function field(id, label, control, err) {
      return '<div class="w-field" data-field="' + id + '"><label for="' + id + '">' + label + "</label>" +
        control + '<p class="w-error" id="' + id + '-error" role="alert" hidden>' + err + "</p></div>";
    }
    /* Add to Home Screen (owner): platform detected, manual switch,
       plain numbered steps. Already installed = say so, no steps. */
    var homeBrand = detectDevice().brand;
    var homePlatform = homeBrand === "iphone" ? "iphone" : homeBrand === "other" ? "other" : "android";
    var alreadyHome = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) ||
      navigator.standalone === true;
    function homeStepsHtml(platform) {
      if (platform === "iphone") return "<li>Tap <b>Share</b> — the square with an arrow, at the bottom of Safari.</li>" +
        "<li>Scroll down. Tap <b>Add to Home Screen</b>.</li>" +
        "<li>Tap <b>Add</b>. Deutsch Daily is now on your Home Screen.</li>";
      if (platform === "android") return "<li>Tap the <b>⋮ menu</b> at the top of Chrome.</li>" +
        "<li>Tap <b>Install app</b> — or <b>Add to Home screen</b>.</li>" +
        "<li>Tap <b>Install</b> / <b>Add</b>. Deutsch Daily is now on your Home Screen.</li>";
      return "<li>Open your browser <b>menu</b>.</li>" +
        "<li>Tap <b>Install app</b> or <b>Add to Home Screen</b>.</li>" +
        "<li>Confirm with <b>Install</b> / <b>Add</b>.</li>";
    }
    var homeStep =
      '<h2 class="w-section">Add to Home Screen</h2>' +
      (alreadyHome
        ? '<div class="w-group"><p class="w-home-done">✓ Already on your Home Screen. Open it from there any time.</p></div>'
        : '<p class="w-lede w-home-lede">One tap to open, like a normal app. Takes 10 seconds.</p>' +
          '<div class="segmented w-segmented w-home-seg" role="group" aria-label="Your phone">' +
          [["iphone", "iPhone"], ["android", "Android"], ["other", "Other"]].map(function (x) {
            return '<button type="button" class="w-seg' + (homePlatform === x[0] ? " active" : "") +
              '" data-home-platform="' + x[0] + '" aria-pressed="' + (homePlatform === x[0]) + '">' + x[1] + "</button>";
          }).join("") + "</div>" +
          '<div class="w-group"><ol class="w-home-steps" id="welcome-home-steps">' +
          homeStepsHtml(homePlatform) + "</ol>" +
          '<button type="button" class="btn block w-install" id="welcome-install"' +
          (deferredInstallPrompt && homePlatform !== "iphone" ? "" : " hidden") + ">Install app</button></div>" +
          '<p class="w-note">Skip it and it still works in the browser. You can add it later.</p>');
    var valueStep =
      '<h1 class="w-title">Learn German,<br>a little every day.</h1>' +
      '<p class="w-lede">156 short lessons from A1 to B1 — words, grammar, listening and speaking, with exam practice at the end.</p>' +
      '<ul class="w-value">' +
      "<li>" + ICON.clock + "<span><b>30 minutes a day</b> is enough to start</span></li>" +
      "<li>" + ICON.repeat + "<span>New words <b>come back as flashcards</b> until they stick</span></li>" +
      "<li>" + ICON.speaker + "<span>Every word and dialogue <b>spoken aloud</b></span></li></ul>";
    var steps = [];
    if (!returning) steps.push(valueStep);
    steps.push(
      '<h2 class="w-section">About you</h2>' +
      '<div class="w-group">' +
      field("welcome-name", "Name",
        '<input type="text" id="welcome-name" autocomplete="given-name" autocapitalize="words" placeholder="Your first name" required value="' +
        esc(returning && !u.guest ? (S.settings.name || u.name.split(" ")[0]) : "") + '">',
        "Enter your name.") +
      '<div class="w-field" data-field="welcome-gender"><span class="w-label" id="welcome-gender-label">Gender</span>' +
      '<div class="segmented w-segmented" role="radiogroup" aria-labelledby="welcome-gender-label">' +
      [["female", "Female"], ["male", "Male"]].map(function (g) {
        var on = profileKnown && S.settings.gender === g[0];
        return '<label class="w-seg' + (on ? " active" : "") + '"><input type="radio" name="welcome-gender" value="' + g[0] + '"' +
          (on ? " checked" : "") + ">" + g[1] + "</label>";
      }).join("") + "</div>" +
      '<p class="w-error" id="welcome-gender-error" role="alert" hidden>Choose female or male — lessons use it for grammar and voice.</p></div>' +
      field("welcome-country", "Nationality",
        '<select id="welcome-country" required aria-label="Nationality">' +
        '<option value=""' + (profileKnown ? "" : " selected") + ">Select country</option>" +
        COUNTRIES.map(function (c) {
          return '<option value="' + c[0] + '"' + (profileKnown && learnerCountry()[0] === c[0] ? " selected" : "") + ">" +
            esc(c[1]) + " · " + esc(c[3]) + "</option>";
        }).join("") + "</select>",
        "Select your country.") +
      field("welcome-city", "City",
        '<input type="text" id="welcome-city" autocomplete="address-level2" autocapitalize="words" placeholder="Where you live" required value="' +
        esc(profileKnown ? (S.settings.city || "") : "") + '">',
        "Enter your city.") +
      field("welcome-age", 'Age <span class="w-optional">optional</span>',
        '<input type="number" inputmode="numeric" id="welcome-age" min="5" max="110" placeholder="—" value="' +
        esc(profileKnown ? (S.settings.age || "") : "") + '">',
        "Age 5–110, or leave it blank.") +
      "</div>" +
      '<p class="w-preview" id="welcome-preview" aria-live="polite"></p>');
    steps.push(
      '<h2 class="w-section">Your level</h2>' +
      '<div class="w-group">' +
      '<div class="w-two">' +
      field("welcome-current", "Now",
        '<select id="welcome-current" aria-label="Current level">' + levelOpts(LEVEL_ORDER.slice(0, 6), curLevel) + "</select>", "") +
      field("welcome-target", "Target",
        '<select id="welcome-target" aria-label="Target level">' + levelOpts(LEVEL_ORDER.slice(1), tarLevel) + "</select>", "") +
      "</div></div>" +
      '<p class="w-note">Not sure? Start at Basic — lessons build up step by step.</p>');
    steps.push(
      '<h2 class="w-section">Your pace</h2>' +
      '<div class="w-group">' +
      '<div class="w-field"><span class="w-label" id="welcome-pace-label">Pace · 6 days a week</span>' +
      '<div class="segmented w-segmented w-pace" role="radiogroup" aria-labelledby="welcome-pace-label">' +
      PACE_PRESETS.map(function (x) {
        var on = preset === x[0];
        return '<label class="w-seg' + (on ? " active" : "") + '"><input type="radio" name="welcome-preset" value="' + x[0] + '"' +
          (on ? " checked" : "") + "><span>" + x[1] + "<small>" + x[2] + " min/day</small></span></label>";
      }).join("") + "</div></div>" +
      '<p class="w-projection" id="welcome-projection" aria-live="polite"></p>' +
      "</div>" +
      '<p class="w-note">Saved on this device only. Change anything later in Settings.</p>');
    steps.push(homeStep);
    var form =
      '<form id="welcome-form" novalidate>' +
      (returning ? "" :
        '<div class="w-wizard-head"><span class="w-step-label" id="welcome-step-label" aria-live="polite"></span>' +
        '<div class="segmented w-segmented w-view-seg" role="group" aria-label="Welcome view">' +
        '<button type="button" class="w-seg active" id="welcome-view-one" aria-pressed="true">One by one</button>' +
        '<button type="button" class="w-seg" id="welcome-view-list" aria-pressed="false">List</button>' +
        "</div></div>" +
        '<div class="progress w-progress" role="progressbar" aria-label="Welcome progress" aria-valuemin="1" aria-valuemax="' +
        steps.length + '" aria-valuenow="1" id="welcome-progress"><i id="welcome-bar"></i></div>') +
      steps.map(function (html, i) {
        return '<div class="w-step" data-wstep="' + i + '" tabindex="-1">' + html + "</div>";
      }).join("") +
      '<div class="w-nav" id="welcome-nav">' +
      '<button type="button" class="btn w-back" id="welcome-prev">Back</button>' +
      '<button type="button" class="btn primary w-next" id="welcome-next">Next</button>' +
      '<button type="submit" class="btn primary w-next" id="welcome-save">' +
      (returning ? "Save and continue" : "Start learning") + "</button></div>" +
      (returning ? "" : '<button type="submit" class="w-skip" id="welcome-skip">Skip for now</button>') +
      "</form>";
    el.innerHTML = '<section class="welcome">' +
      (returning
        ? '<h1 class="w-title">Welcome back, ' + esc(u.name.split(" ")[0]) + "</h1>" +
          '<p class="w-lede">Your plan and progress are as you left them.</p>' +
          '<button type="button" class="btn primary block w-start" id="welcome-back">Continue as ' + esc(u.name) + "</button>" +
          '<details class="accordion w-update"><summary>Update profile or plan</summary>' + form + "</details>"
        : form) +
      "</section>";

    function val(id) { var n = $("#" + id, el); return n ? n.value.trim() : ""; }
    function radio(name) {
      var n = el.querySelector('input[name="' + name + '"]:checked');
      return n ? n.value : "";
    }
    function setError(id, on) {
      var wrap = el.querySelector('[data-field="' + id + '"]'), err = $("#" + id + "-error", el);
      if (wrap) wrap.classList.toggle("w-invalid", !!on);
      if (err) err.hidden = !on;
      var input = $("#" + id, el);
      if (input) input.setAttribute("aria-invalid", on ? "true" : "false");
    }
    function preview() {
      var name = val("welcome-name").split(/\s+/)[0], gender = radio("welcome-gender");
      var code = val("welcome-country"), city = val("welcome-city");
      var c = COUNTRIES.filter(function (x) { return x[0] === code; })[0];
      var age = parseInt(val("welcome-age"), 10), parts = [];
      if (name) parts.push("Ich heiße " + name + ".");
      if (c) parts.push("Ich komme aus " + c[2] + ".");
      if (c && gender) parts.push("Ich bin " + (gender === "female" ? c[5] : c[4]) + ".");
      if (city) parts.push("Ich wohne in " + city + ".");
      if (age >= 5 && age <= 110) parts.push("Ich bin " + age + " Jahre alt.");
      $("#welcome-preview", el).textContent = parts.length
        ? "Lessons will say: “" + parts.join(" ") + "”" : "Lessons use your name, country and city.";
    }
    function projection() {
      var cur = val("welcome-current"), tar = val("welcome-target"), pr = radio("welcome-preset") || "light";
      var mins = paceMinutes(pr), weeks = 0;
      var c = planCalc({ preset: pr, currentLevel: cur, targetLevel: tar, durationWeeks: weeks,
        minutesPerDay: mins, daysPerWeek: 6 });
      weeks = c.weeks;
      var when = new Date(c.projectedFinish + "T12:00:00")
        .toLocaleDateString("en-GB", { month: "long", year: "numeric" });
      $("#welcome-projection", el).innerHTML = ICON.calendar +
        "<span><b>" + esc(levelLabel(cur)) + " → " + esc(levelLabel(tar)) + "</b> at " + mins +
        " min/day: finish around <b>" + esc(when) + "</b> · about " + weeks + " weeks (" +
        c.hoursNeeded + " guided hours). No rush — change pace any time.</span>";
    }
    function syncSeg(name) {
      $all('input[name="' + name + '"]', el).forEach(function (r) {
        r.closest(".w-seg").classList.toggle("active", r.checked);
      });
    }
    $all('input[name="welcome-gender"]', el).forEach(function (r) {
      r.addEventListener("change", function () { syncSeg("welcome-gender"); setError("welcome-gender", false); preview(); });
    });
    $all('input[name="welcome-preset"]', el).forEach(function (r) {
      r.addEventListener("change", function () { syncSeg("welcome-preset"); projection(); });
    });
    ["welcome-name", "welcome-country", "welcome-city", "welcome-age"].forEach(function (id) {
      var n = $("#" + id, el);
      n.addEventListener("input", function () { setError(id, false); preview(); });
      n.addEventListener("change", function () { setError(id, false); preview(); });
    });
    $("#welcome-current", el).addEventListener("change", function () {
      var cur = val("welcome-current"), tar = $("#welcome-target", el);
      if (LEVEL_ORDER.indexOf(tar.value) <= LEVEL_ORDER.indexOf(cur))
        tar.value = LEVEL_ORDER[LEVEL_ORDER.indexOf(cur) + 1];
      projection();
    });
    $("#welcome-target", el).addEventListener("change", function () {
      var tar = val("welcome-target"), cur = $("#welcome-current", el);
      if (LEVEL_ORDER.indexOf(tar) <= LEVEL_ORDER.indexOf(cur.value))
        cur.value = LEVEL_ORDER[LEVEL_ORDER.indexOf(tar) - 1];
      projection();
    });
    preview(); projection();

    function validateProfile() {
      var name = val("welcome-name"), gender = radio("welcome-gender"),
        country = val("welcome-country"), city = val("welcome-city"), ageRaw = val("welcome-age");
      var age = parseInt(ageRaw, 10);
      var checks = [["welcome-name", !name], ["welcome-gender", !gender],
        ["welcome-country", !country], ["welcome-city", !city],
        ["welcome-age", !!ageRaw && !(age >= 5 && age <= 110)]];
      var firstBad = null;
      checks.forEach(function (x) { setError(x[0], x[1]); if (x[1] && !firstBad) firstBad = x[0]; });
      if (firstBad) {
        var target = firstBad === "welcome-gender"
          ? el.querySelector('input[name="welcome-gender"]') : $("#" + firstBad, el);
        if (target) { ensureVisible(target.closest(".w-field") || target, 18); target.focus({ preventScroll: true }); }
        return false;
      }
      return true;
    }
    function persistWelcome() {
      var name = val("welcome-name"), gender = radio("welcome-gender"),
        country = val("welcome-country"), city = val("welcome-city"), ageRaw = val("welcome-age");
      var age = parseInt(ageRaw, 10);
      var pr = radio("welcome-preset") || "light", mins = paceMinutes(pr);
      var cur = val("welcome-current"), tar = val("welcome-target");
      var planChanged = !returning || pr !== S.plan.preset || cur !== S.plan.currentLevel ||
        tar !== S.plan.targetLevel || mins !== S.plan.minutesPerDay;
      S.settings.name = name.split(/\s+/)[0];
      S.settings.gender = gender;
      S.settings.country = country;
      S.settings.city = city;
      S.settings.age = ageRaw ? String(age) : "";
      if (planChanged) {
        S.plan.preset = pr; S.plan.minutesPerDay = mins; S.plan.daysPerWeek = 6;
        S.plan.currentLevel = cur; S.plan.targetLevel = tar;
        S.plan.durationWeeks = planCalc(S.plan).weeks;
        delete S.plan.useEndDate; delete S.plan.endDate; delete S.plan.startDate;
      }
      S.user = { id: (S.user && S.user.id) ? S.user.id : STORE.uid(), name: name,
        email: (S.user && S.user.email) || null, guest: false,
        signedIn: true, createdAt: (S.user && S.user.createdAt) || STORE.nowIso(), updatedAt: STORE.nowIso() };
      save();
    }
    /* Wizard: one thing per screen, List shows all (owner pattern).
       Profile is saved before the Add to Home Screen step, so the
       installed app opens signed in; personalisation reload happens
       on Start. Returning users get the plain form, never blocked. */
    var wStep = 0, wList = returning, wTotal = steps.length;
    var profileStep = returning ? 0 : 1, homeStepIdx = wTotal - 1;
    function showStep(focus) {
      $all(".w-step", el).forEach(function (n, i) { n.hidden = !wList && i !== wStep; });
      var label = $("#welcome-step-label", el);
      if (label) label.textContent = wList ? "All steps" : "Step " + (wStep + 1) + " of " + wTotal;
      var bar = $("#welcome-bar", el), prog = $("#welcome-progress", el);
      if (bar) bar.style.width = (wList ? 100 : (wStep + 1) / wTotal * 100) + "%";
      if (prog) prog.setAttribute("aria-valuenow", wList ? wTotal : wStep + 1);
      $("#welcome-prev", el).hidden = wList || wStep === 0;
      $("#welcome-next", el).hidden = wList || wStep === wTotal - 1;
      $("#welcome-save", el).hidden = !wList && wStep !== wTotal - 1;
      var skip = $("#welcome-skip", el);
      if (skip) skip.hidden = wList || wStep !== wTotal - 1;
      if (focus && !wList) {
        window.scrollTo(0, 0);
        var cur = el.querySelector('[data-wstep="' + wStep + '"]');
        if (cur) cur.focus({ preventScroll: true });
      }
    }
    function goNext() {
      if (wStep === profileStep && !validateProfile()) return;
      if (wStep === homeStepIdx - 1) persistWelcome(); /* before Add to Home Screen */
      if (wStep < wTotal - 1) { wStep++; showStep(true); }
    }
    $("#welcome-next", el).addEventListener("click", goNext);
    $("#welcome-prev", el).addEventListener("click", function () {
      if (wStep > 0) { wStep--; showStep(true); }
    });
    function setView(list) {
      wList = list;
      [["welcome-view-one", !list], ["welcome-view-list", list]].forEach(function (x) {
        var b = $("#" + x[0], el);
        if (b) { b.classList.toggle("active", x[1]); b.setAttribute("aria-pressed", x[1]); }
      });
      showStep(false);
    }
    var viewOne = $("#welcome-view-one", el), viewList = $("#welcome-view-list", el);
    if (viewOne) viewOne.addEventListener("click", function () { setView(false); });
    if (viewList) viewList.addEventListener("click", function () { setView(true); });
    $all("[data-home-platform]", el).forEach(function (b) {
      b.addEventListener("click", function () {
        homePlatform = b.getAttribute("data-home-platform");
        $all("[data-home-platform]", el).forEach(function (x) {
          var on = x === b;
          x.classList.toggle("active", on); x.setAttribute("aria-pressed", on);
        });
        $("#welcome-home-steps", el).innerHTML = homeStepsHtml(homePlatform);
        var ib = $("#welcome-install", el);
        if (ib) ib.hidden = !deferredInstallPrompt || homePlatform === "iphone";
      });
    });
    var installBtn = $("#welcome-install", el);
    if (installBtn) installBtn.addEventListener("click", function () {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function () { deferredInstallPrompt = null; installBtn.hidden = true; });
    });
    showStep(false);

    $("#welcome-form", el).addEventListener("submit", function (e) {
      e.preventDefault();
      if (!wList && wStep < wTotal - 1) { goNext(); return; } /* Enter = Next */
      if (!validateProfile()) {
        if (!wList) { wStep = profileStep; showStep(false); validateProfile(); }
        return;
      }
      persistWelcome();
      /* Personalisation is applied at load, so a changed name/country
         needs one reload to reach lesson text (same as Settings). */
      location.hash = "#/";
      location.reload();
    });
    var back = $("#welcome-back", el);
    if (back) back.addEventListener("click", function () {
      S.user.signedIn = true; S.user.updatedAt = STORE.nowIso();
      save(); location.hash = "#/"; render();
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
    var monthRow = "", cols = "", lastMonth = -1, lastLabelCol = -9, totalActive = 0;
    for (var wI = 0; wI < weeks; wI++) {
      var monday = addDaysStr(start, wI * 7);
      var m = +monday.split("-")[1] - 1;
      var showMonth = m !== lastMonth && wI - lastLabelCol >= 3;
      if (showMonth) lastLabelCol = wI;
      monthRow += '<span class="heat-month">' + (showMonth ? months[m] : "") + "</span>";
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
    return '<p><b>' + totalActive + " active days</b> <span class=\"muted small\">/ " + weeks + " weeks · streak " +
      S.streak.count + " · " + S.streak.freezes + " freezes</span>" +
      infoBtn("Each square is a day: lessons, minutes, cards and exercises combined. Long-press for details.", "Activity") + "</p>" +
      '<div class="heat-scroll"><div class="heat-months">' + monthRow + "</div>" +
      '<div class="heat-body"><div class="heat-days"><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span></span></div>' +
      '<div class="heat-grid">' + cols + "</div></div></div>" +
      '<div class="heat-legend"><span>Less</span>' +
      [0, 1, 2, 3, 4].map(function (l) { return '<span class="heat-cell l' + l + '"></span>'; }).join("") +
      "<span>More</span></div>";
  }
  function levelProgressRows() {
    var c = planCalc();
    return c.levelsInRange.map(function (lv) {
      var total = levelLessons(lv), startAt = 0;
      LEVEL_ORDER.slice(1, LEVEL_ORDER.indexOf(lv)).forEach(function (x) { startAt += levelLessons(x); });
      var doneIn = Math.max(0, Math.min(total, S.completedDays.filter(function (x) { return x > startAt && x <= startAt + total; }).length));
      var lp = total ? Math.round(doneIn / total * 100) : 0;
      return '<div class="row between"><span><b>' + (lv === "B1" ? "B1 + exam" : lv) + '</b> <span class="muted small">' + doneIn + " / " + total + ' lessons</span></span><span class="muted small">' + lp + '%</span></div>' +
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
    if (!items.length) return '<p class="small muted">No activity yet — complete a lesson and it shows up here.</p>';
    return items.slice(0, limit || 10).map(function (i) {
      return "<p>" + esc(i.text) + ' <span class="muted small">' + fmtDate(i.date) + "</span></p>";
    }).join("");
  }

  /* ---------- Settings ---------- */

  function cloudStatusText() {
    var c = window.DD_CLOUD;
    if (!c || !c.status.configured) return "On-device only — cloud not set up.";
    if (c.status.error) return c.status.error;
    if (c.status.user) return "Signed in as " + (c.status.user.email || c.status.user.name || "cloud account") +
      (c.status.syncing ? " · syncing…" : c.status.lastSyncedAt ? " · last synced " + c.status.lastSyncedAt.slice(0, 16).replace("T", " ") : "");
    return "Sign in to sync progress across devices.";
  }
  /* v179 (owner): Account + Your profile were two sections with the
     same Name field (S.user.name vs S.settings.name) and Email twice
     (profile + cloud). One Profile section now: one Name, one Email,
     gender/nationality/city/age, one Save. Save writes both stores
     (full name -> user, first name -> settings for lessons). Cloud
     sign-in reuses the Email field above, password only. */
  function accountHtml(open) {
    var u = S.user || {}, c = window.DD_CLOUD, configured = !!(c && c.status.configured);
    var cloudUser = c && c.status.user;
    var h = '<details class="accordion" id="account-section"' + (open ? " open" : "") + '><summary>Profile</summary>';
    if (!(u.signedIn && u.name)) h += '<a class="btn primary" href="#/welcome">Set up profile</a>';
    h += '<p class="small muted">Lessons use your name, country and city: female replaces Anna, male replaces Imam.</p>' +
       '<label>Name<input type="text" id="set-name" autocomplete="given-name" placeholder="Your first name" required value="' +
        esc(S.settings.name || u.name || "Imam") + '"></label>' +
      '<label>Email (optional)<input type="email" inputmode="email" autocomplete="email" id="profile-email" value="' + esc(u.email || "") + '"></label>' +
      '<label>Gender<select id="set-gender" aria-label="Gender" required>' +
      '<option value="female"' + (S.settings.gender === "female" ? " selected" : "") + '>Female</option>' +
      '<option value="male"' + (S.settings.gender !== "female" ? " selected" : "") + '>Male</option></select></label>' +
      '<label>Nationality<select id="set-country" aria-label="Nationality" required>' +
      COUNTRIES.map(function (cc) {
        return '<option value="' + cc[0] + '"' + (learnerCountry()[0] === cc[0] ? " selected" : "") + ">" + esc(cc[1]) + "</option>";
      }).join("") + "</select></label>" +
      '<label>City<input type="text" id="set-city" autocomplete="address-level2" required value="' + esc(S.settings.city || "Berlin") + '"></label>' +
      '<label>Age (optional)<input type="number" inputmode="numeric" id="set-age" min="5" max="110" value="' + esc(S.settings.age || "") + '"></label>' +
      '<p class="small muted" id="profile-preview"></p>' +
      '<div class="row"><button class="btn primary" id="set-name-save">Save profile</button>' +
      (u.signedIn && u.name
        ? '<button class="btn" id="profile-signout" aria-label="Sign out — progress stays on this device">Sign out</button>'
        : "") + "</div>";
    h += '<h3>Cloud</h3><p class="muted small" id="cloud-status">' + esc(cloudStatusText()) + "</p>";
    if (configured && !cloudUser) {
      h += '<button class="btn primary block" id="cloud-google">Sign in with Google</button>' +
        '<p class="small muted">Or use the email above with a password:</p>' +
        '<label>Password<input type="password" id="cloud-password" autocomplete="current-password"></label>' +
        '<div class="row"><button class="btn" id="cloud-signin">Sign in</button>' +
        '<button class="btn" id="cloud-signup">Create account</button></div>';
    } else if (configured && cloudUser) {
      h += '<div class="row"><button class="btn primary" id="cloud-sync">Sync now</button>' +
        '<button class="btn" id="cloud-signout">Sign out of cloud</button></div>';
    } else {
      h += '<p class="small"><a href="https://github.com/imamrb/deutsch-daily#firebase-setup-optional-sign-in--sync" target="_blank" rel="noopener">Firebase setup guide</a></p>';
    }
    return h + "</details>";
  }
  function bindAccount(el) {
    var saveBtn = $("#set-name-save", el);
    if (saveBtn) saveBtn.addEventListener("click", function () {
      var full = $("#set-name", el).value.trim(), first = full.split(/\s+/)[0] || "";
      var city = $("#set-city", el).value.trim();
      if (!/^[\p{L}][\p{L}'-]*$/u.test(first)) { toast("Name is required (letters only)."); return; }
      if (!city) { toast("City is required."); return; }
      S.settings.name = first;
      S.settings.gender = $("#set-gender", el).value === "female" ? "female" : "male";
      S.settings.country = $("#set-country", el).value;
      S.settings.city = city;
      var age = parseInt($("#set-age", el).value, 10);
      S.settings.age = age >= 5 && age <= 110 ? String(age) : "";
      if (S.user && S.user.signedIn) {
        S.user.name = full;
        S.user.email = $("#profile-email", el).value.trim() || null;
        S.user.guest = false; S.user.updatedAt = STORE.nowIso();
      }
      save(); toast("Profile saved"); location.reload();
    });
    var out = $("#profile-signout", el);
    if (out) out.addEventListener("click", function () {
      S.user.signedIn = false; S.user.updatedAt = STORE.nowIso();
      save(); location.hash = "#/welcome"; render();
    });
    function cloudEmail() {
      var e = $("#profile-email", el).value.trim();
      if (!e) toast("Add your email above first");
      return e;
    }
    function cloudErr(e) { toast(e && e.message ? e.message : "Cloud sign-in failed"); }
    var g = $("#cloud-google", el);
    if (g) g.addEventListener("click", function () { window.DD_CLOUD.signInGoogle().then(function () { render(); }).catch(cloudErr); });
    var si = $("#cloud-signin", el);
    if (si) si.addEventListener("click", function () {
      var e = cloudEmail(); if (!e) return;
      window.DD_CLOUD.signInEmail(e, $("#cloud-password", el).value)
        .then(function () { render(); }).catch(cloudErr);
    });
    var su = $("#cloud-signup", el);
    if (su) su.addEventListener("click", function () {
      var e = cloudEmail(); if (!e) return;
      window.DD_CLOUD.signUpEmail(e, $("#cloud-password", el).value)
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
  /* ---------- Test Audio surface (v110) ----------
     One plain panel in Settings -> Audio and at #/audio-test (linked
     from Profile): tap Test (the tap unlocks speech) -> result rows
     (German voices, selected voice, engine, last error); tap a voice
     to preview + save it (used everywhere, dialogue gender kept
     sensible in js/audio.js); "Fix audio" -> choose device (detected
     brand preselected, manual override) -> numbered steps to download
     + enable a German voice -> Back. Device voice only, no mp3. */
  var audioTestState = { result: "idle", error: "" };
  var GUIDE_BRANDS = [["iphone", "iPhone / iPad"], ["samsung", "Android · Samsung"],
    ["xiaomi", "Android · Xiaomi / Redmi / POCO"], ["pixel", "Android · Pixel / other Android"],
    ["other", "Other device"]];
  /* Best-effort device detection: userAgentData high-entropy model/
     platform where the browser offers it, UA fallback otherwise.
     iOS is iPhone/iPad only (no Mac-touch guessing). */
  var detectedDevice = null, guideBrand = null, guideManual = false;
  function brandFromText(text) {
    var t = String(text || "");
    if (/iPhone|iPad/i.test(t)) return "iphone";
    if (/Samsung|Galaxy|\bSM-[A-Z0-9]/i.test(t)) return "samsung";
    if (/Xiaomi|Redmi|POCO|\bMi\s?\d|M2\d{3}/i.test(t)) return "xiaomi";
    if (/Pixel/i.test(t)) return "pixel";
    if (/Android/i.test(t)) return "pixel"; /* generic Android steps */
    return "other";
  }
  function detectDevice() {
    if (detectedDevice) return detectedDevice;
    var ua = navigator.userAgent || "";
    detectedDevice = { brand: brandFromText(ua), label: "", model: "" };
    detectedDevice.label = { iphone: /iPad/i.test(ua) ? "iPad" : "iPhone", samsung: "Samsung Android",
      xiaomi: "Xiaomi / Redmi / POCO Android", pixel: /Pixel/i.test(ua) ? "Google Pixel" : "Android",
      other: "This device" }[detectedDevice.brand];
    if (!guideManual) guideBrand = detectedDevice.brand;
    var uad = navigator.userAgentData;
    if (uad && uad.getHighEntropyValues) {
      uad.getHighEntropyValues(["model", "platform"]).then(function (v) {
        var model = (v && v.model) || "", platform = (v && v.platform) || "";
        if (model) {
          var b = brandFromText(model + " " + platform);
          detectedDevice = { brand: b, model: model,
            label: { iphone: "iPhone / iPad", samsung: "Samsung", xiaomi: "Xiaomi / Redmi / POCO",
              pixel: /Pixel/i.test(model) ? "Google Pixel" : "Android", other: platform || "This device" }[b] +
              " (" + model + ")" };
          if (!guideManual) guideBrand = b;
        } else if (platform && detectedDevice.brand === "other") {
          detectedDevice.label = platform;
        }
        refreshAudioTest();
      }).catch(function () {});
    }
    return detectedDevice;
  }
  function iosMajor() {
    var m = /\bOS (\d+)[_.]/.exec(navigator.userAgent || "");
    return m ? parseInt(m[1], 10) : 0;
  }
  function guideSteps(brand) {
    /* Simple steps (owner): one short step per screen, few words. Search-first: type this word, tap this result. */
    var steps, extra = "";
    function typeThis(term) {
      var plain = term.replace(/&amp;/g, "&");
      return '<span class="at-search-term">🔍 Type: <b>' + term + "</b>" +
        '<button type="button" class="btn small at-copy-btn" data-copy-term="' + esc(plain) +
        '" aria-label="Copy search word ' + esc(plain) + '">Copy</button></span>';
    }
    function step(html) { return "<p>" + html + "</p>"; }
    var playBtns = '<div class="row"><a class="btn small" href="https://play.google.com/store/apps/details?id=com.google.android.tts" target="_blank" rel="noopener">Get Google speech app</a></div>';
    function androidSteps(resultName, resultUnder, fallbackPath, brandExtra, langLabel, preDownloadStep, avoidText) {
      var list = [
        step("Play Store → <b>Speech Recognition &amp; Synthesis</b> → <b>Install</b> or <b>Update</b>.<br>Old name: Speech services by Google. Already done? Tap Next.")
      ];
      if (preDownloadStep) list.push(preDownloadStep);
      list.push(
        step("Open <b>Settings</b>. Tap <b>search</b> at the top." + typeThis(resultName) +
          '<span class="at-fallback-note">No search? ' + fallbackPath + ".</span>"),
        step("Tap <b>" + resultName + "</b>" +
          (resultUnder ? " — says <b>" + resultUnder + "</b> under it" : "") +
          ".<br>✕ Not TalkBack."),
        step("Choose who speaks.<br>Tap <b>Google</b> to select it." + (avoidText ? "<br>" + avoidText : "")),
        step("Stay on this screen.<br>Find the words <b>Preferred engine</b>.<br>Tap the small <b>⚙️ Settings icon</b> beside them.<br>Then tap <b>Install voice data</b>.")
      );
      list.push(step("Find <b>" + (langLabel || "Deutsch (Deutschland)") + "</b> in the list.<br>Tap it, then tap <b>⬇️ Download</b>.<br>Wait until the download finishes. This saves the German voice on your phone."));
      list.push(brandExtra || step("Come back to this app.<br>Turn the volume up 🔊.<br>Tap <b>Test sound</b>."));
      return list;
    }
    if (brand === "iphone") {
      var ios = iosMajor();
      var term = (ios && ios < 26) ? "Spoken Content" : "Read &amp; Speak";
      /* Step 1 names the detected iOS version + its exact search word
         (owner): iOS 26+ = Read & Speak, older = Spoken Content.
         Version unreadable (e.g. iPad desktop browser): show both,
         labelled by version, each with its own Copy button. */
      var firstStep = ios
        ? step("Your iPhone uses <b>iOS " + ios + "</b>.<br>Open <b>Settings</b>. Pull down, tap <b>search</b> at the top." + typeThis(term) +
          '<span class="at-fallback-note">No search? Settings → Accessibility → ' + term + " → Voices.</span>")
        : step("Open <b>Settings</b>. Pull down, tap <b>search</b> at the top.<br>" +
          "Type the word for your iOS version:" +
          "<br><b>iOS 26 or newer:</b>" + typeThis("Read &amp; Speak") +
          "<b>iOS 18 or older:</b>" + typeThis("Spoken Content") +
          '<span class="at-fallback-note">No search? Settings → Accessibility → that word → Voices.</span>');
      steps = [
        firstStep,
        step(ios
          ? "Tap <b>" + term + "</b> — says <b>Accessibility</b> under it.<br>✕ Not Siri."
          : "Tap the word you typed — says <b>Accessibility</b> under it.<br>✕ Not Siri."),
        step("Tap <b>Voices</b> → <b>German</b>."),
        step("Tap a <b>German</b> voice. Pick <b>Anna</b> if you see it.<br>Tap <b>⬇️ Download</b>.<br>Enhanced or Premium sounds better. Use Wi-Fi."),
        step("Wait until the download finishes.<br>Tap the voice so it gets a tick <b>✓</b>.<br>Turn the silent switch off. Turn the volume up 🔊.<br>Come back here and tap <b>Test sound</b>.")
      ];
    } else if (brand === "samsung") {
      steps = androidSteps("Text-to-speech", "Accessibility",
        "Settings → Accessibility → Text-to-speech",
        step("Come back to this app.<br>Turn the volume up 🔊.<br>Tap <b>Test sound</b>."), "Germany", step("Add German to your phone:<br>Settings → <b>General management</b> → <b>Language</b>.<br>Tap <b>Add language</b> → <b>Deutsch (Deutschland)</b>.<br>Not listed? Tap <b>⋮</b> → <b>All languages</b>.<br>Tap <b>Keep current</b> — your phone language does not change."), "Do not tap <b>Samsung text-to-speech</b>.");
      extra = { 0: playBtns };
    } else if (brand === "xiaomi") {
      steps = androidSteps("Text-to-speech output", "Accessibility",
        "Settings → Accessibility → Vision → Text-to-speech output (older phones: Additional settings → Accessibility → Vision)",
        step("Come back to this app.<br>Turn the volume up 🔊.<br>Tap <b>Test sound</b>.<br>Sound stops later? In Settings, search <b>Chrome</b> → <b>Battery</b> → <b>No restrictions</b>."), "Deutsch (Deutschland)</b> — may show <b>German (Germany)");
      extra = { 0: playBtns };
    } else if (brand === "pixel") {
      steps = androidSteps("Text-to-speech output", "Accessibility",
        "Settings → Accessibility → Text-to-speech output", "", "Deutsch (Deutschland)</b> — may show <b>German (Germany)");
      extra = { 0: playBtns };
    } else {
      steps = [
        step("Open <b>Settings</b>. Use <b>search</b>." + typeThis("Speech")),
        step("<b>Mac:</b> Accessibility → <b>Read &amp; Speak</b> (older: Spoken Content) → System voice info icon → <b>German</b> → download."),
        step("<b>Windows:</b> Time &amp; language → Speech → Manage voices → Add voices → <b>German</b> → Add."),
        step("Wait till done. Back here. Tap <b>Test sound</b>.")
      ];
    }
    return { steps: steps, extra: extra };
  }
  function guideStepsHtml(brand) { /* one step only (wizard) */
    var g = guideSteps(brand);
    var i = Math.max(0, Math.min(guideStepIndex, g.steps.length - 1));
    return g.steps[i] + ((g.extra && g.extra[i]) || "");
  }
  var guideStepIndex = 0, guideStepBrand = "", guideListView = false;
  function guideChooserHtml() {
    var det = detectDevice();
    return '<p class="small muted">We think this is: <b>' + esc(det.label) + "</b>. Pick another if that is wrong.</p>" +
      '<div class="at-devices" role="list">' + GUIDE_BRANDS.map(function (x) {
        return '<a class="at-device' + (det.brand === x[0] ? " selected" : "") +
          '" href="#/audio-fix/' + x[0] + '"><span>' + x[1] + "</span>" +
          (det.brand === x[0] ? '<span class="chip">Detected</span>' : "") +
          '<span class="menu-chev" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></span></a>';
      }).join("") + "</div>";
  }
  function audioTestHtml() {
    detectDevice();
    return '<div class="audio-test" data-audio-test>' +
      '<button type="button" class="btn primary block at-test" data-at-test aria-label="Test sound — play a German sentence">' +
      ICON.speaker + " Test sound</button>" +
      '<p class="at-say">You should hear: <b>“Guten Tag! Ich lerne Deutsch in Berlin.”</b></p>' +
      '<div class="at-result" data-at-result aria-live="polite"></div>' +
      '<a class="btn block at-fix" href="#/audio-fix">I heard nothing — fix it</a>' +
      '<h3 class="at-h">Choose a voice</h3>' +
      '<p class="small muted at-say">Tap a voice to hear it. “Auto” is fine for most people.</p>' +
      '<div class="at-voices" data-at-voices role="radiogroup" aria-label="German voice"></div>' +
      '<details class="accordion at-details"><summary>Details</summary>' +
      '<dl class="at-rows">' +
      '<div><dt>German voices</dt><dd data-at="voices">Checking…</dd></div>' +
      '<div><dt>Selected voice</dt><dd data-at="selected">Checking…</dd></div>' +
      '<div><dt>Engine</dt><dd data-at="engine">Checking…</dd></div>' +
      '<div><dt>Device</dt><dd data-at="device">Checking…</dd></div>' +
      '<div data-at-error-row hidden><dt>Last error</dt><dd data-at="error"></dd></div>' +
      "</dl></details>" +
      "</div>";
  }
  function voiceRowHtml(v, selected, label, sub) {
    return '<button type="button" class="at-voice' + (selected ? " selected" : "") + '" role="radio" aria-checked="' + selected +
      '" data-at-voice="' + esc(v ? v.voiceURI : "") + '"><span class="at-voice-main"><b>' + esc(label) + "</b>" +
      '<small>' + esc(sub) + '</small></span><span class="at-voice-check" aria-hidden="true">' +
      (selected ? "✓" : "") + "</span>" + ICON.speaker + "</button>";
  }
  function refreshAudioTest() {
    var panel = document.querySelector("[data-audio-test]");
    if (!panel || !AUD.status) return;
    var st = AUD.status(S.settings.voiceURI, S.settings.voiceMode);
    var german = (AUD.voices ? AUD.voices() : []).filter(function (v) { return v.german; });
    function set(key, text) { var n = panel.querySelector('[data-at="' + key + '"]'); if (n) n.textContent = text; }
    var r = audioTestState;
    var resultBox = panel.querySelector("[data-at-result]");
    if (resultBox) {
      if (r.result === "playing")
        resultBox.innerHTML = '<p class="at-result-line">Playing… listen.</p>';
      else if (r.result === "ask")
        resultBox.innerHTML = '<p class="at-result-line"><b>Did you hear German?</b></p>' +
          '<div class="at-heard-row">' +
          '<button type="button" class="btn primary" data-at-heard>I heard it</button>' +
          '<button type="button" class="btn" data-at-notheard>I heard nothing</button></div>';
      else if (r.result === "ok")
        resultBox.innerHTML = '<p class="at-result-line ok">✓ Audio works. You are done.</p>';
      else if (r.result === "notheard" || r.result === "error")
        resultBox.innerHTML = '<p class="at-result-line bad">No sound yet. Try this:</p>' +
          '<ol class="at-next-steps"><li>Turn the volume up.</li>' +
          '<li>On iPhone, turn the silent switch off.</li>' +
          '<li>Still nothing? <a href="#/audio-fix">Open the step-by-step fix</a>.</li></ol>';
      else
        resultBox.innerHTML = '<p class="at-result-line">' +
          (S.settings.muted ? "Sound is muted. Tap Test sound to turn it on."
            : "Tap Test sound.") + "</p>";
    }
    set("voices", !st.supported ? "Speech is not supported in this browser."
      : german.length ? german.length + " available on this device"
      : st.voicesLoaded ? "None found — tap “Fix audio” to install one."
      : "Not loaded yet — voices often load on the first tap. Tap Test audio.");
    var mode = S.settings.voiceMode === "specific" ? "your chosen voice" : "Auto (best German)";
    set("selected", st.germanVoice
      ? st.germanVoice.name + " (" + st.germanVoice.lang + (st.germanVoice.localService ? ", on device" : ", online") + ") · " + mode +
        (S.settings.voiceMode === "specific" && S.settings.voiceURI && !st.savedVoiceFound
          ? " · saved voice missing here, using best German voice" : "")
      : "No German voice yet — the system default will be tried. · " + mode);
    set("engine", !st.supported ? "Not supported in this browser"
      : st.speaking ? "Speaking now"
      : st.paused ? "Paused — tap Test audio to resume"
      : st.pending ? "Starting…"
      : (st.unlocked ? "Ready · unlocked" : "Ready · tap Test audio to unlock") +
        " · " + st.voicesLoaded + " voices on this device");
    set("device", detectDevice().label);
    var errRow = panel.querySelector("[data-at-error-row]");
    if (errRow) { errRow.hidden = !st.lastError; set("error", st.lastError || ""); }
    var list = panel.querySelector("[data-at-voices]");
    if (list) {
      var autoSel = S.settings.voiceMode !== "specific";
      list.innerHTML = voiceRowHtml(null, autoSel, "Auto", "Recommended for most people") +
        german.map(function (v) {
          var g = AUD.genderOfVoice ? AUD.genderOfVoice(v) : null;
          return voiceRowHtml(v, !autoSel && S.settings.voiceURI === v.voiceURI, v.name,
            "German voice" + (g ? " · " + (g === "female" ? "female" : "male") : ""));
        }).join("") +
        (german.length ? "" : '<p class="small muted at-say">No German voice on this device yet. Tap “I heard nothing — fix it” above.</p>');
    }
  }
  function bindAudioTest(root) {
    var panel = $("[data-audio-test]", root);
    if (!panel || panel.dataset.atBound) { refreshAudioTest(); return; }
    panel.dataset.atBound = "1";
    function playTest() {
      /* Synchronous inside the tap: unmute, unlock, speak. Any async
         delay here loses the browser gesture and Android stays silent. */
      if (S.settings.muted) {
        S.settings.muted = false; save();
        var muteBox = $("#set-muted", root);
        if (muteBox) muteBox.checked = false;
      }
      if (AUD.unlock) AUD.unlock();
      audioTestState = { result: "playing", error: "" };
      refreshAudioTest();
      var ok = AUD.speak("Guten Tag! Ich lerne Deutsch in Berlin.", S.settings.voiceRate, {
        voiceURI: S.settings.voiceURI, voiceMode: S.settings.voiceMode, pitch: S.settings.voicePitch,
        onStart: function () { audioTestState = { result: "playing", error: "" }; refreshAudioTest(); },
        onEnd: function () { audioTestState = { result: "ask", error: "" }; refreshAudioTest(); },
        onError: function (err) { audioTestState = { result: "error", error: err || "error" }; refreshAudioTest(); }
      });
      if (!ok) { audioTestState = { result: "error", error: "unsupported" }; refreshAudioTest(); }
    }
    panel.addEventListener("click", function (e) {
      var t = e.target;
      if (t.closest("[data-at-test]")) { playTest(); return; }
      if (t.closest("[data-at-heard]")) {
        audioTestState = { result: "ok", error: "" }; refreshAudioTest(); return;
      }
      if (t.closest("[data-at-notheard]")) {
        audioTestState = { result: "notheard", error: "" };
        location.hash = "#/audio-fix"; /* new page, not same-page clutter */
        return;
      }
      var voiceBtn = t.closest("[data-at-voice]");
      if (voiceBtn) {
        var uri = voiceBtn.dataset.atVoice;
        if (uri) { S.settings.voiceMode = "specific"; S.settings.voiceURI = uri; }
        else { S.settings.voiceMode = "auto"; S.settings.voiceURI = ""; }
        save(); playTest(); /* tap = preview + save, synchronously */
        return;
      }
    });
    if (AUD.onVoicesChanged) AUD.onVoicesChanged(refreshAudioTest);
    refreshAudioTest();
  }
  function viewAudioFix(el, brand) {
    detectDevice();
    var valid = GUIDE_BRANDS.some(function (x) { return x[0] === brand; });
    if (valid) {
      guideBrand = brand; guideManual = true;
      if (guideStepBrand !== brand) { guideStepBrand = brand; guideStepIndex = 0; }
      var name = GUIDE_BRANDS.filter(function (x) { return x[0] === brand; })[0][1];
      var g = guideSteps(brand), total = g.steps.length;
      guideStepIndex = Math.max(0, Math.min(guideStepIndex, total - 1));
      var last = guideStepIndex === total - 1;
      var toggle = '<div class="at-view-toggle" role="group" aria-label="Steps view">' +
        '<button type="button" data-guide-view="one" aria-pressed="' + !guideListView + '"' +
        (!guideListView ? ' class="selected"' : "") + ">One by one</button>" +
        '<button type="button" data-guide-view="list" aria-pressed="' + guideListView + '"' +
        (guideListView ? ' class="selected"' : "") + ">List</button></div>";
      var body = guideListView
        ? '<ol class="at-steps-list">' + g.steps.map(function (st, i) {
            return '<li><span class="at-step-num">' + (i + 1) + '</span><div class="at-wizard-step">' +
              st + ((g.extra && g.extra[i]) || "") + "</div></li>";
          }).join("") + "</ol>" +
          '<a class="btn primary block at-wizard-next" href="#/audio-test">Done — back to Test sound</a>'
        : '<p class="at-wizard-count" aria-live="polite">Step ' + (guideStepIndex + 1) + " of " + total + "</p>" +
          '<div class="at-wizard-bar" role="progressbar" aria-valuemin="1" aria-valuemax="' + total +
          '" aria-valuenow="' + (guideStepIndex + 1) + '" aria-label="Step ' + (guideStepIndex + 1) + " of " + total + '">' +
          '<span style="width:' + Math.round(((guideStepIndex + 1) / total) * 100) + '%"></span></div>' +
          '<div class="card at-wizard"><div class="at-wizard-step">' + guideStepsHtml(brand) + "</div></div>" +
          '<div class="at-wizard-nav">' +
          '<button type="button" class="btn at-wizard-back" data-guide-back>Back</button>' +
          (last
            ? '<a class="btn primary at-wizard-next" href="#/audio-test">Done — back to Test sound</a>'
            : '<button type="button" class="btn primary at-wizard-next" data-guide-next>Next</button>') +
          "</div>";
      el.innerHTML = '<a class="btn small quiet-btn at-back" href="#/audio-fix">' + ICON.arrowL + "All devices</a>" +
        "<h1>" + esc(name) + "</h1>" + toggle + body;
      Array.from(el.querySelectorAll("[data-guide-view]")).forEach(function (b) {
        b.addEventListener("click", function () {
          guideListView = b.getAttribute("data-guide-view") === "list";
          viewAudioFix(el, brand); window.scrollTo(0, 0);
        });
      });
      var backBtn = $("[data-guide-back]", el), nextBtn = $("[data-guide-next]", el);
      if (backBtn) backBtn.addEventListener("click", function () {
        if (guideStepIndex > 0) { guideStepIndex--; viewAudioFix(el, brand); window.scrollTo(0, 0); }
        else location.hash = "#/audio-fix";
      });
      Array.from(el.querySelectorAll("[data-copy-term]")).forEach(function (copyBtn) {
        copyBtn.addEventListener("click", function () {
          var term = copyBtn.getAttribute("data-copy-term");
          function done(ok) {
            copyBtn.textContent = ok ? "Copied ✓" : "Copy";
            copyBtn.classList.toggle("copied", ok);
            toast(ok ? "Copied: " + term : "Type: " + term);
            if (ok) setTimeout(function () {
              copyBtn.textContent = "Copy"; copyBtn.classList.remove("copied");
            }, 2000);
          }
          function fallbackCopy() {
            var ta = document.createElement("textarea");
            ta.value = term; ta.style.position = "fixed"; ta.style.opacity = "0";
            document.body.appendChild(ta); ta.select();
            var ok = false;
            try { ok = document.execCommand("copy"); } catch (e) {}
            ta.remove(); done(ok);
          }
          if (navigator.clipboard && navigator.clipboard.writeText)
            navigator.clipboard.writeText(term).then(function () { done(true); }, fallbackCopy);
          else fallbackCopy();
        });
      });
      if (nextBtn) nextBtn.addEventListener("click", function () {
        guideStepIndex++; viewAudioFix(el, brand); window.scrollTo(0, 0);
      });
      return;
    }
    el.innerHTML = '<a class="btn small quiet-btn at-back" href="#/audio-test">' + ICON.arrowL + "Back to Test</a>" +
      "<h1>No audio? Fix it</h1>" +
      '<p class="muted">First, two quick checks:</p>' +
      '<div class="card"><ol class="at-next-steps">' +
      "<li>Turn the volume up.</li>" +
      "<li>On iPhone, turn the silent switch off (the small switch on the side).</li></ol>" +
      '<p class="small muted">Then tap Test again. Still nothing? Your phone may need a German voice — pick your device:</p>' +
      guideChooserHtml() + "</div>";
  }
  function viewAudioTest(el) {
    el.innerHTML = "<h1>Test audio</h1>" +
      '<p class="muted">Tap the big button. You should hear a German sentence.</p>' +
      '<div class="card">' + audioTestHtml() + "</div>" +
      '<p class="small muted">Speed and mute are in <a href="#/settings">Settings</a>.</p>';
    bindAudioTest(el);
  }
  function viewSettings(el, section) {
    el.innerHTML = "<h1>Settings</h1>" +
      '<div class="row">' + forceReloadHtml() + "</div>" +
      accountHtml(section === "account") +
      '<details class="accordion" id="lesson-sections"><summary>Lesson sections</summary>' +
      '<p class="small muted">Turn parts on or off. Writing, Test / Quiz and Cards start off. The lesson tree and completion follow this. Intro always stays.</p>' +
      LESSON_SECTIONS.map(function (sec) {
        return '<label class="check"><input type="checkbox" data-lesson-section="' + sec[1] + '"' +
          (sectionOn(sec[0]) ? " checked" : "") + '><span>' + sec[2] + "</span></label>";
      }).join("") + "</details>" +
      '<details class="accordion"><summary>Audio</summary>' + audioTestHtml() +
      '<p class="small muted speed-label">Speed</p><div class="speed-grid" role="group" aria-label="Speed presets">' +
      [[0.5, "0.5\u00d7"], [0.85, "0.85\u00d7"], [1, "1.0\u00d7"], [1.25, "1.25\u00d7"]].map(function (pr) {
        var sel = Math.abs(Number(S.settings.voiceRate) - pr[0]) < 0.001;
        return '<button type="button" class="btn small' + (sel ? " selected" : "") + '" data-rate-preset="' + pr[0] + '" aria-pressed="' + sel + '" aria-label="Speed ' + pr[1] + '">' + pr[1] + "</button>";
      }).join("") + "</div>" +
      '<label>Flashcard audio<select id="set-fc-audio" aria-label="Flashcard audio">' +
      '<option value="word-example"' + (S.settings.flashcardAudio === "word-example" ? " selected" : "") + ">Word + example</option>" +
      '<option value="word"' + (S.settings.flashcardAudio === "word" ? " selected" : "") + ">Word only</option></select></label>" +
      '<div class="audio-toggles">' +
      '<label class="check"><input type="checkbox" id="set-soundfx"' + (S.settings.soundFx !== false ? " checked" : "") + '><span>Sound effects</span></label>' +
      '<label class="check"><input type="checkbox" id="set-muted"' + (S.settings.muted ? " checked" : "") + "><span>Mute audio</span></label></div>" +
      '<label>Sound effects volume<input type="range" id="set-soundfx-vol" min="0" max="1" step="0.1" value="' + (S.settings.soundFxVolume != null ? S.settings.soundFxVolume : 0.6) + '" aria-label="Sound effects volume"></label>' +
      '</details>' +
      '<details class="accordion"><summary>Appearance</summary>' +
      '<div class="theme-grid" role="radiogroup" aria-label="Theme">' +
      THEMES.map(function (t) {
        var sel = themePref() === t[0];
        return '<label class="theme-card' + (sel ? " selected" : "") + '">' +
          '<input type="radio" name="theme" value="' + t[0] + '"' + (sel ? " checked" : "") + ' aria-label="' + t[1] + '">' +
          '<span class="theme-check" aria-hidden="true">✓</span>' +
          '<span class="theme-preview" data-t="' + t[0] + '" aria-hidden="true">' +
          '<span class="p-accent"></span> Aa <span class="p-der">der</span> <span class="p-die">die</span> <span class="p-das">das</span></span>' +
          t[1] + "</label>";
      }).join("") + "</div>" +
      '<h3>Font</h3><div class="font-grid" role="radiogroup" aria-label="Font">' +
      FONTS.map(function (f) {
        var sel = fontPref() === f[0];
        return '<label class="font-card' + (sel ? " selected" : "") + '">' +
          '<input type="radio" name="font" value="' + f[0] + '"' + (sel ? " checked" : "") + ' aria-label="' + f[1] + '">' +
          '<span class="theme-check" aria-hidden="true">✓</span>' +
          '<span class="font-preview" data-f="' + f[0] + '" aria-hidden="true">Aa Äöüß</span>' +
          '<span class="font-sample" data-f="' + f[0] + '" aria-hidden="true">Guten Morgen!</span>' +
          f[1] + "</label>";
      }).join("") + "</div>" +
      '<label>Font size<input type="number" inputmode="numeric" id="set-font" min="14" max="22" value="' + S.settings.fontSize + '"></label>' +
      '<button class="btn primary" id="set-save">Save</button></details>' +
      '<details class="accordion"><summary>Backup</summary>' +
      '<p class="small muted">Word reviews are saved on this device only until cloud sync is set up.</p>' +
      '<div class="row backup-row"><button class="btn" id="backup-export" aria-label="Export backup as JSON">Export</button>' +
      '<label class="btn">Import<input type="file" id="backup-import" accept="application/json" hidden aria-label="Import backup JSON"></label>' +
      '<button class="btn" id="ics" aria-label="Download daily reminder calendar file">Reminder</button></div>' +
      '<h3>Words' + infoBtn("One canonical word set shared with derwortschatz.com. Export/import in derwortschatz JSON format.", "Words backup") + "</h3>" +
      '<div class="row backup-row"><button class="btn" id="anki-export" aria-label="Export flashcards for Anki">Anki export</button>' +
      '<button class="btn" id="vocab-export" aria-label="Export vocabulary as derwortschatz JSON">Export words</button>' +
      '<label class="btn">Import words<input type="file" id="vocab-import" accept="application/json" hidden aria-label="Import derwortschatz JSON"></label></div></details>' +
      '<details class="accordion"><summary>Danger</summary>' +
      '<p class="small muted">Deletes progress, notes, cards and journal here.</p>' +
      '<button class="btn danger" id="reset">Reset everything</button></details>' +
      aboutHtml();
    bindCommon(el); bindAccount(el); bindForceReload(el); bindAudioTest(el);
    $all("[data-lesson-section]", el).forEach(function (cb) {
      cb.addEventListener("change", function () {
        S.settings.lessonSections = S.settings.lessonSections || {};
        if (!cb.checked && LESSON_SECTIONS.filter(function (x) {
          return x[1] !== cb.dataset.lessonSection && sectionOn(x[0]);
        }).length === 0) {
          cb.checked = true; toast("Keep at least one section on"); return;
        }
        S.settings.lessonSections[cb.dataset.lessonSection] = cb.checked;
        save(); toast(cb.checked ? "Section on" : "Section off");
      });
    });
    if (section === "account") {
      var acc = $("#account-section", el), nameInput = $("#set-name", el);
      if (acc) acc.scrollIntoView({ block: "start" });
      if (nameInput) setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 60);
    }
    function profilePreview() {
      var c = COUNTRIES.filter(function (x) { return x[0] === $("#set-country", el).value; })[0] || COUNTRIES[0];
      var female = $("#set-gender", el).value === "female";
      var age = parseInt($("#set-age", el).value, 10);
      $("#profile-preview", el).textContent =
        "Ich heiße " + ($("#set-name", el).value.trim().split(/\s+/)[0] || "…") +
        ". Ich komme aus " + c[2] + ". Ich bin " + (female ? c[5] : c[4]) +
        ". Ich wohne in " + ($("#set-city", el).value.trim() || "…") + "." +
        (age >= 5 && age <= 110 ? " Ich bin " + age + " Jahre alt." : "");
    }
    ["#set-name", "#set-gender", "#set-country", "#set-city", "#set-age"].forEach(function (sel) {
      $(sel, el).addEventListener("input", profilePreview);
      $(sel, el).addEventListener("change", profilePreview);
    });
    profilePreview();
    if (AUD.onVoicesChanged) AUD.onVoicesChanged(refreshAudioTest);
    function saveAudioSettings() {
      /* voice choice lives in the Test Audio panel selector (v110) */
      S.settings.flashcardAudio = $("#set-fc-audio", el).value;
      S.settings.muted = $("#set-muted", el).checked;
      S.settings.soundFx = $("#set-soundfx", el).checked;
      S.settings.soundFxVolume = Math.min(1, Math.max(0, +$("#set-soundfx-vol", el).value));
      S.settings.voicePitch = 1; /* v87: pitch slider removed */
      save();
      refreshAudioTest();
    }
    $all("[data-rate-preset]", el).forEach(function (b) {
      b.addEventListener("click", function () { S.settings.voiceRate = +b.dataset.ratePreset; saveAudioSettings();
        $all("[data-rate-preset]", el).forEach(function (x) { var on = x === b; x.classList.toggle("selected", on); x.setAttribute("aria-pressed", on); }); });
    });
    ["#set-fc-audio", "#set-muted", "#set-soundfx", "#set-soundfx-vol"].forEach(function (sel) {
      var n = $(sel, el); if (n) { n.addEventListener("input", saveAudioSettings); n.addEventListener("change", saveAudioSettings); }
    });
    var volSlider = $("#set-soundfx-vol", el);
    if (volSlider) volSlider.addEventListener("change", function () { sfx("know", true); });
    $all('input[name="theme"]', el).forEach(function (r) {
      r.addEventListener("change", function () {
        setTheme(r.value);
        $all(".theme-card", el).forEach(function (c) {
          c.classList.toggle("selected", c.querySelector("input").checked);
        });
      });
    });
    $all('input[name="font"]', el).forEach(function (r) {
      r.addEventListener("change", function () {
        setFont(r.value);
        $all(".font-card", el).forEach(function (c) {
          c.classList.toggle("selected", c.querySelector("input").checked);
        });
      });
    });
    $("#set-save", el).addEventListener("click", function () {
      S.settings.fontSize = Math.min(22, Math.max(14, +$("#set-font", el).value || 17));
      saveAudioSettings();
      save(); applySettings(); toast("Settings saved");
    });
    $("#backup-export", el).addEventListener("click", function () {
      download("deutsch-daily-backup-" + today() + ".json", STORE.exportState(S), "application/json");
    });
    $("#backup-import", el).addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        S = STORE.importState(t); STORE.clear(); save(); applySettings();
        migrateLegacyIfNeeded(); toast("Backup imported"); render();
      }).catch(function () { toast("That file is not a valid backup"); });
    });
    $("#ics", el).addEventListener("click", function () {
      var d = today().replace(/-/g, "");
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
        $("#anki-export", el).addEventListener("click", function () {
      var keys = Object.keys(srs().records || {});
      if (!keys.length) { toast("No words yet"); return; }
      var words = allWords();
      function clean(t) { return String(t || "").replace(/[\t\r\n]+/g, " ").trim(); }
      var lines = ["#separator:tab", "#html:false", "#columns:Front\tBack\tTags"];
      keys.sort().forEach(function (k) {
        var rec = srs().records[k];
        var w = words[String(rec.de).toLowerCase()] || { de: rec.de };
        var back = [w.en, w.plural ? "plural " + w.plural : "", w.example || ""].filter(Boolean).join(" · ");
        lines.push([clean(w.de || k), clean(back), "deutsch-daily" + (w.day ? " day" + w.day : "")].join("\t"));
      });
      download("deutsch-daily-anki-" + today() + ".tsv", lines.join("\n"), "text/tab-separated-values");
      toast(keys.length + " cards exported for Anki");
    });
$("#vocab-export", el).addEventListener("click", function () {
      loadWordbank().then(function (wb) {
        var byGroup = {};
        (wb.words || []).forEach(function (w) {
          var g = (w.tags || [])[0] || "Vocabulary";
          (byGroup[g] = byGroup[g] || { group: g, section: w.section || "", words: [] }).words.push(
            { d: w.d, e: w.e, type: w.type, a: w.a, p: w.p, m: w.m, xd: w.xd, xe: w.xe, note: w.note, v: w.v, f: w.f, level: w.level });
        });
        download("deutsch-daily-vocabulary-derwortschatz.json", JSON.stringify(Object.values(byGroup), null, 1), "application/json");
        toast("Vocabulary exported (" + (wb.words || []).length + " words)");
      });
    });
    $("#vocab-import", el).addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        var data = JSON.parse(t), entries = [];
        (function collect(x) {
          if (Array.isArray(x)) x.forEach(collect);
          else if (x && typeof x === "object") { if (x.d && x.e) entries.push(x); else Object.values(x).forEach(collect); }
        })(data);
        var have = {}; S.customCards.forEach(function (c) { have[c.de.toLowerCase()] = true; });
        var added = 0;
        entries.forEach(function (w) {
          var de = (w.a ? w.a + " " : "") + w.d;
          if (have[de.toLowerCase()]) return;
          have[de.toLowerCase()] = true;
          S.customCards.push(STORE.stamp({ de: de, article: w.a || null, plural: w.p ? "die " + String(w.p).replace(/^(der|die|das)\s+/i, "") : null,
            en: w.e, emoji: w.m || "", example: w.xd || "", exampleEn: w.xe || "", note: w.note || "", verbForms: w.v || null }));
          added++;
        });
        poolCache = null; save();
        toast(added + " words imported — learn them in Cards");
      }).catch(function () { toast("That file is not valid derwortschatz JSON"); });
    });
    $("#reset", el).addEventListener("click", function () {
      modal("<h2>Reset everything?</h2><p>This deletes all progress in this browser. Export a backup first if unsure.</p>" +
        '<button class="btn danger block" id="reset-yes">Delete everything</button>', "confirm");
      $("#reset-yes").addEventListener("click", function () {
        S = defaults(); STORE.clear(); save(); applySettings(); closeModal(); location.hash = "#/"; render(); toast("Reset done");
      });
    });
  }

  /* ---------- Router ---------- */
  var lastHash = null, scrollPos = {}, navStack = [], currentRoute = "";
  /* v86: Profile tab replaces More. On mobile, routes reached from the
     Profile tab highlight Profile; on desktop the sidebar item itself
     highlights (Speaking/Exam/Settings are sidebar-only). */
  /* Large titles (v87, Apple Settings pattern, modified): main tab
     pages only; h1 grows, header centre title fades in once the large
     title scrolls under the 60px header. Desktop: static large title,
     no header title (sidebar shows location). */
  var largeTitleEl = null;
  function setupLargeTitle(el, route) {
    var main = ["", "curriculum", "flashcards", "notes", "profile"].indexOf(route) >= 0 &&
      !el.querySelector(".welcome"); /* signed-out home renders welcome, not a tab title */
    var h1 = main ? el.querySelector("h1") : null;
    largeTitleEl = h1;
    var ht = document.getElementById("header-page-title");
    if (h1) { h1.classList.add("large-title"); if (ht) ht.textContent = h1.textContent; }
    else if (ht) ht.textContent = "";
    updateTitleCollapse();
  }
  function updateTitleCollapse() {
    var collapsed = false;
    if (largeTitleEl && largeTitleEl.isConnected) {
      var tb = document.querySelector(".topbar");
      var top = tb ? tb.getBoundingClientRect().bottom : 60;
      collapsed = largeTitleEl.getBoundingClientRect().bottom <= top + 4;
    }
    document.body.classList.toggle("title-collapsed", collapsed);
  }
  var titleRaf = 0;
  window.addEventListener("scroll", function () {
    if (titleRaf) return;
    titleRaf = requestAnimationFrame(function () { titleRaf = 0; updateTitleCollapse(); });
  }, { passive: true });
  function applyNav(route) {
    var navMap = { "": "home", curriculum: "curriculum", lesson: "curriculum", flashcards: "flashcards",
      notes: "notes", speaking: "speaking", exam: "exam", settings: "settings",
      profile: "profile", more: "profile" };
    var desktop = window.matchMedia("(min-width:1024px)").matches;
    var active = navMap[route] || "";
    if (!desktop && ["speaking", "exam", "settings"].indexOf(route) >= 0) active = "";
    $all(".bottom-nav a").forEach(function (a) {
      var on = a.dataset.nav === active;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  window.addEventListener("resize", function () { applyNav(currentRoute); });
  function render() {
    var hash = location.hash || "#/", parts = hash.replace(/^#\//, "").split("/");
    var routeChanged = hash !== lastHash;
    if (routeChanged && lastHash) scrollPos[lastHash] = window.scrollY;
    var isBack = routeChanged && navStack.length > 1 && navStack[navStack.length - 2] === hash;
    if (routeChanged) { if (isBack) navStack.pop(); else navStack.push(hash); }
    lastHash = hash;
    var el = $("#app"), route = parts[0] || "";
    if (route !== "exam" && route !== "speaking") document.body.classList.toggle("focus-mode", route === "lesson" && parts[2] === "step");
    document.body.classList.toggle("welcome-mode", route === "welcome" || !S.user || !S.user.signedIn);
    if (routeChanged && route !== "exam") stopExamTimer();
    if (routeChanged && route !== "speaking") stopSpeakingLoop();
    closeModal();
    try {
      if ((!S.user || !S.user.signedIn) && route !== "welcome") viewWelcome(el);
      else if (route === "welcome") viewWelcome(el);
      else if (route === "") viewHome(el);
      else if (route === "plan") viewPlan(el);
      else if (route === "lesson" && parts[2] === "step") viewLesson(el, Math.max(1, +parts[1] || 1), +parts[3]);
      else if (route === "lesson") viewLessonTree(el, Math.max(1, +parts[1] || 1));
      else if (route === "flashcards") viewFlashcards(el);
      else if (route === "curriculum") viewCurriculum(el);
      else if (route === "notes") viewNotes(el);
      else if (route === "questions") viewQuestions(el);
      else if (route === "bookmarks") viewBookmarks(el);
      else if (route === "search") viewSearch(el);
      else if (route === "words") viewWords(el);
      else if (route === "grammar" && parts[1] === "sheets") viewGrammarSheets(el);
      else if (route === "grammar") viewGrammar(el);
      else if (route === "verbs" && parts[1] && parts[1].indexOf("quiz") === 0) {
        var qp = {}; (parts[1].split("?")[1] || "").split("&").forEach(function (kv) { var a = kv.split("="); qp[a[0]] = decodeURIComponent(a[1] || ""); });
        viewVerbQuiz(el, qp);
      }
      else if (route === "verbs") viewVerbs(el);
      else if (route === "stats" || route === "progress") viewProfileDetails(el); /* legacy -> Profile details v179 */
      else if (route === "revenge") viewRevenge(el);
      else if (route === "profile" && (parts[1] === "details" || parts[1] === "detail")) viewProfileDetails(el);
      else if (route === "profile") viewProfileTab(el);
      else if (route === "journal") viewJournal(el);
      else if (route === "settings") viewSettings(el, parts[1]);
      else if (route === "audio-test") viewAudioTest(el);
      else if (route === "audio-fix") viewAudioFix(el, parts[1]);
      else if (route === "more") viewProfileTab(el); /* legacy #/more */
      else if (route === "help") viewHelp(el);
      else if (route === "exam") viewExam(el);
      else if (route === "speaking") viewSpeaking(el);
      else if (route === "test") { var w = Math.max(1, +parts[1] || 1); viewTest(el, "Weekly test " + w, (w - 1) * 6 + 1, w * 6, 18); }
      else if (route === "mock") { var m = +parts[1] || 42; viewTest(el, (m === 42 ? "A1" : m === 84 ? "A2" : "B1") + " mock exam", Math.max(1, m - 41), m, 30); }
      else if (route === "") viewHome(el);
      else el.innerHTML = "<h1>Page not found</h1><p class='muted'>That link does not exist.</p>" +
        '<div class="row"><a class="btn primary" href="#/">Home</a>' +
        '<a class="btn" href="#/curriculum">Lessons</a></div>';
    } catch (err) {
      el.innerHTML = "<h1>Something went wrong</h1><p class='muted'>" + esc(err.message) + "</p><a class='btn primary' href='#/'>Back home</a>";
    }
    el.dataset.route = route || "home";
    currentRoute = route;
    applyNav(route);
    setupLargeTitle(el, route);
    if (routeChanged) { /* v87 spring page transition, subtle */
      el.classList.remove("page-in"); void el.offsetWidth; el.classList.add("page-in");
    }
    
    if (routeChanged) window.scrollTo(0, isBack && scrollPos[hash] ? scrollPos[hash] : 0);
  }
  window.addEventListener("hashchange", render);
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    if (/^[1-4]$/.test(e.key)) {
      var quizOpts = Array.prototype.filter.call(
        document.querySelectorAll("[data-srs-option]"),
        function (b) { return !b.disabled && b.offsetParent !== null; });
      if (quizOpts.length) { quizOpts[+e.key - 1] && quizOpts[+e.key - 1].click(); return; }
      var opts = Array.prototype.filter.call(document.querySelectorAll(".option[data-answer]"), function (b) { return !b.disabled && b.offsetParent !== null; });
      if (opts[+e.key - 1]) opts[+e.key - 1].click();
    }
  });
  window.addEventListener("offline", function () { toast("You are offline — lessons and progress still work on this device.", 5000); });
  window.addEventListener("online", function () { toast("Back online"); });
  applySettings(); save(); render();
  /* v111: migrate Know/Learning marks once, as soon as the word bank
     (part of speech) is available; otherwise load it lazily as before. */
  if (!srs().migrated) migrateLegacyIfNeeded();
  else setTimeout(function () { loadWordbank(); }, 2500);
  /* Two tabs: take in the other tab's answers, never overwrite them. */
  window.addEventListener("storage", function (e) {
    if (e.key !== KEY || !e.newValue) return;
    try {
      var other = JSON.parse(e.newValue);
      if (other && other.srs) {
        S.srs = SRS.mergeSrs(srs(), other.srs);
        if (currentRoute === "") render();
      }
    } catch (err) {}
  });
  if (window.DD_CLOUD) window.DD_CLOUD.init({
    getState: function () { return S; },
    setState: function (merged) { S = STORE.migrate(merged); STORE.save(S); applySettings(); migrateLegacyIfNeeded(); render(); },
    onStatus: function () {
      var n = document.getElementById("cloud-status");
      if (n) n.textContent = cloudStatusText();
      if (location.hash === "#/settings") render();
    }
  });
  /* PWA updates (v88): iOS home-screen app resumes from memory without
     reload and has its own cache — check on resume/focus/hourly, plus
     version.json (no-store) so stale subresources can't hide a release.
     Auto-reload only when idle on Home/Profile; else Reload toast. */
  var swReg = null, versionToastShown = "";
  function checkForUpdate() {
    if (swReg) swReg.update().catch(function () {});
    if (!window.fetch) return;
    fetch("version.json", { cache: "no-store" }).then(function (r) { return r.json(); })
      .then(function (v) {
        var latest = parseInt(String(v.version || "").replace(/\D/g, ""), 10);
        var mine = parseInt(APP_VERSION.replace(/\D/g, ""), 10);
        if (!latest || latest <= mine) return;
        var idle = currentRoute === "" || currentRoute === "profile";
        var guard = "";
        try { guard = sessionStorage.getItem("dd-reloaded-for") || ""; } catch (e) {}
        if (idle && guard !== v.version) {
          try { sessionStorage.setItem("dd-reloaded-for", v.version); } catch (e) {}
          location.reload();
        } else if (versionToastShown !== v.version) {
          versionToastShown = v.version;
          toastAction("New version ready", "Reload", function () { location.reload(); }, "info");
        }
      }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") checkForUpdate();
  });
  window.addEventListener("focus", checkForUpdate);
  setInterval(checkForUpdate, 60 * 60 * 1000);
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
        swReg = reg;
        checkForUpdate();
        reg.addEventListener("updatefound", function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", function () {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              toastAction("New version ready", "Reload", function () { location.reload(); }, "info");
            }
          });
        });
      }).catch(function () {});
      var refreshed = false, hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (refreshed || !hadController) return;
        /* new SW took over (skipWaiting+claim): offer, don't yank mid-lesson */
        if (!document.getElementById("toast-action"))
          toastAction("Updated", "Reload", function () { refreshed = true; location.reload(); }, "ok");
      });
    });
  }
})();
