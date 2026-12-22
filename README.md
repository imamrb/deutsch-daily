# Deutsch Daily

A personal, mobile-first German study website for **all CEFR levels (A1 → C2)** — not just one exam.
Default for new users: **basic → B1, Light** (30 min/day, 6 days/week, about 85 weeks — the honest guided-hours maths). Faster presets (Steady 1 h/day, Intensive 2 h/day) are one tap away in the plan; existing saved plans are never changed by a new default.
Future levels (B2, C1, C2) plug in as content packs without changing the app.

Live site: https://imamrb.github.io/deutsch-daily/

## Customizable study plan

The plan is generated from your settings, and can be changed any time:

| Setting | Example (current preset) |
|---|---|
| Current level | Basic / A1 start |
| Target level | B1 |
| Duration | 85 weeks at Light pace (or pick an end date) |
| Minutes per day | 30 (Light default) |
| Study days per week | 6 |
| Start date | today |

The app computes: lessons per day, daily blocks, projected finish date, and whether the pace is realistic
(hours needed per level vs. hours planned — it warns honestly if the maths doesn't reach the target).
Changing duration or minutes/day re-plans the remaining lessons; completed progress is never lost.
Presets: **Light** (30 min/day, default for new/reset users), **Steady** (1 h/day), **Intensive** (2 h/day), plus fully custom. Choosing a preset sets an honest duration (Basic→B1: Light ≈85 weeks, Steady ≈49, Intensive ≈27) and the projected finish never promises faster than the guided hours allow.

## How a study day works (intensive preset = 4 × 30 min blocks)

1. **Core lesson** — 12–15 new words with audio, 1 grammar point, dialogue
2. **Cards** — learn 5 words, then a short quiz; right answers return after 1, 3, 7, 16, 35, 90 days, wrong tomorrow; review chunks of 20, max 10 new/day in Cards. Lesson Words and Cards share one schedule, one scored try per word per day
3. **Listening & reading** — dictation, comprehension
4. **Speaking & writing** — record yourself, short writing with model answer

Sunday: weekly test + mistake review. Blocks can split morning/evening.

## Features

- Dashboard: today overview — unit card (Day/level/title/goal, x/8 done) + step dots + NEXT label, tap opens the lesson tree; neighbouring lessons as unit cards below (previous ✓, tomorrow, next); Today checklist (cards/test), quests/XP compact below; streak, progress A1→target
- Lesson tree (`#/lesson/:day`): canonical lesson navigation — unit header + winding 8-node path (Intro/Words/Grammar/Dialogue/Exercises/Listening/Speaking/Finish, ✓ done, pulsing NEXT, tap node → step) with Tree/List toggle (list = icon/label/detail/status rows), preference remembered; step screen = slim bar (‹ Lesson · part · within-part progress) + content + ✓ Done → back to tree, NEXT advanced; Finish → celebration on Home with next lesson ready
- **Notes** on every lesson/word · **"Ask about this"** questions list for tutor/Muse sessions
- Bookmarks, custom flashcards (your own words), tap-a-word dictionary, search
- Grammar cheat sheets, verb conjugation trainer (~120 core verbs)
- Audio for every word/sentence (German TTS, iOS + Android), Settings → Audio: voice
  Auto (best German, on-device first) / Random per word / specific voice (lang + on-device
  marker), speed presets 0.5/0.85/1.0/1.25×, mute, sound-effects toggle + volume, flashcard word+example
  option, tap-again-to-stop, test audio + voice status; speaking recorder + log, writing journal
- **Vocabulary** (`#/words`): canonical word bank shared with derwortschatz.com — searchable,
  group/level filters, bookmark, add to flashcards, notes + verb forms
- **Gamification** — XP/levels/titles (A1 Starter → B1 Champion), daily + weekly quests, streak flame/freezes, 18 badges, combo + perfect-lesson bonus, mistake-revenge quest + drill (`#/revenge`: retry own wrong answers, first-try correct clears), avatar frames, level-up confetti; Memrise-style learn batches of 5 + 4-choice quiz (no Know/Learning buttons; quiz sets the schedule)
- Weekly tests, phase mocks, **exam simulator** (`#/exam`, telc + DTZ: timed sections, scoring, pass prediction), **speaking loop** (`#/speaking`: timed Teil 1–3, shadowing, speech-recognition check, rubric history), mistake notebook, stats & pace check
- **Mark complete / Redo** any lesson (inside the lesson, with undo; redo keeps notes/bookmarks)
- **Guided lesson flow** — 8 steps (Intro → Words → Grammar → Dialogue → Exercises → Listening → Speaking & Writing → Finish); lesson tree (Tree/List toggle) is the navigation, one step at a time inside, Done at content end returns to the lesson tree to pick the next part (evidence-gated, Skip = no XP/no complete), no floating Continue; word notes via compact note icon (dot when a note exists)
- **How it works** (`#/help`) — daily routine, blocks, words & cards schedule, notes/questions, audio help, backup/sync, offline
- **Profile page** (`#/profile`) + GitHub-style **activity calendar** (26-week heatmap of lessons/minutes/cards/exercises) on Profile & Progress
- Study timer, achievements, settings (voice speed, font size, theme, calendar reminder)
- Installable PWA, works offline, progress stored only in your browser, export/import backup
- First-run welcome: plain value, required profile (name, gender, nationality, city; age optional — lessons use them), current/target level, pace with honest finish date, one Start. Returning users are never blocked (one Continue tap). Optional Firebase sign-in/sync in Settings; works fully offline.
- **Test audio** (Profile → Test audio, or Settings → Audio): tap to unlock and hear the device German voice; shows German voices available, selected voice, engine state and last error, “Fix audio” detects your device (Samsung/Xiaomi/Pixel/iPhone, manual override) and walks through downloading + enabling a German voice step by step. Tap any German voice in the list to hear and save it — used for words, dialogues and tests. Device voice only, no hosted audio. Repo is public for free GitHub Pages; it contains no personal data or secrets.

## Tech

Plain HTML/CSS/JavaScript, **no build step** — fewer deploy failures, instant loading, lessons are data files.
Content is organised as level packs: `js/data/level-a1.js`, `level-a2.js`, `level-b1.js`, later `level-b2.js` …
Deployed to GitHub Pages from the `main` branch (root folder) on every push.

---

## Account, progress & sync architecture

- **Local profile:** first-run setup (name, optional email, target level, pace). Stored on the
  device only — honestly labelled "profile on this device", no password. Sign out keeps progress.
- **Progress page** (`#/progress`): level progress, lessons, words, SRS retention, streak calendar,
  minutes chart, test/mock scores, projected finish, milestones.
- **Storage adapter:** all persistence goes through `js/store.js`
  (`load / save / exportState / importState / migrate`). State schema v2 is sync-ready:
  `state.version`, `state.user`, `state.updatedAt`, and per-record `id` + `updatedAt`
  (notes via `notesMeta`, questions, journal, custom cards, test scores, mistakes).
  Old `deutschdaily.v1` data migrates without loss. Schema v3 adds `activity`
  (per-day minutes/lessons/cards/exercises, backfilled from the study log), `lessonHistory`
  (completed/redone events) and `exerciseAttempts` — all included in backup export and
  Firebase merge (activity by daily max, history by id, latest action wins for redo).
- **Cloud sync (optional):** Firebase Auth + Firestore via `js/cloud.js`. On sign-in, remote
  progress merges with local (completed days union, cards by reps/due, records by id+updatedAt,
  plan/settings newest), then pushes; changes auto-push (debounced) while signed in.
  Without configuration the app is fully local/guest.

## Firebase setup (optional sign-in + sync)

One-time setup by the owner (~10 minutes); afterwards sign-in just works:

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → **Add project**
   (name e.g. `deutsch-daily`; Google Analytics can stay off).
2. In the project, click the **Web** icon (`</>`) → register app (nickname `deutsch-daily`,
   no Firebase Hosting needed) → copy the `firebaseConfig` object shown.
3. Paste it into `js/firebase-config.js`, replacing `null`:
   `export const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", ... };`
   These values are public identifiers, safe to commit — security comes from the rules below.
4. **Authentication** → Get started → enable **Google** and **Email/Password** providers.
5. Authentication → Settings → **Authorized domains** → add `imamrb.github.io`
   (`localhost` is already allowed for local testing).
6. **Firestore Database** → Create database → production mode → pick a region (e.g. `eur3`).
7. Firestore → **Rules** → replace with exactly this, then Publish:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

8. Push the config change. Open the site → Settings → Account → sign in with Google or
   email/password. Progress syncs to Firestore document `users/{your-uid}` and merges
   with whatever is on the device.


## Implementation plan — 3 steps, each reviewed before the next

> Rule: **no step starts until the previous step is reviewed and confirmed by the owner.**
> Smaller sub-steps inside each step are also reviewable on request.

### Step 1 — Foundation & plan (this README)
- [x] Name, scope (all levels), customizable-plan design
- [x] This README with the 3-step plan
- [x] `AGENTS.md` — instructions/roles for any agent working on this repo
- [x] Create GitHub repo `deutsch-daily` and push Step 1 files
- **Review gate 1:** owner reads README + AGENTS.md, confirms name/scope/plan → proceed to Step 2

### Step 2 — Core app MVP + first content + deploy
- [x] 2.1 App shell: mobile-first layout, routing, dashboard, settings
- [x] 2.2 Plan engine: level/duration/minutes settings → generated daily schedule + realism check
- [x] 2.3 Lesson engine: words, grammar, dialogue, exercises, audio, recorder
- [x] 2.4 Flashcards (SRS), notes, questions, bookmarks, custom cards, search, dictionary popup
- [x] 2.5 Progress/streak/timer/stats, backup export/import, PWA offline
- [x] 2.6 Content: full curriculum map (A1→B1) + first 14 lessons fully written
- [x] 2.7 Deploy to GitHub Pages, verify on iPhone (install, offline, audio, recorder)
- **Review gate 2:** owner studies real lessons on the live site for a few days, confirms → proceed to Step 3

### Step 3 — Content completion, exams & polish
- 3.1 Weekly content batches (+12 lessons/week, always ≥1 week ahead of pace): A1 rest → A2 → B1
- 3.2 Weekly tests, phase mocks (A1/A2/B1), telc/DTZ exam-format prep, mistake notebook — engine built in Step 2, content grows with batches
- 3.3 Writing journal, speaking log, shadowing, dictation scoring, Anki export, weekly report
- 3.4 Sunday loop: score review, plan adjustment, speaking/writing correction session
- 3.5 Book real exam (~day 120 of the intensive preset); final mock week
- 3.6 Later: B2/C1/C2 content packs using the same engine
- **Review gate 3:** each content batch and mock is reviewed as it lands; exam result closes the B1 goal

## Design

Decluttered, reading-first (owner rules, 18 Dec 2026):

- **One primary + max two secondary actions per screen.** Icon + 1–3 word labels
  (full `aria-label`s), badges/chips for status instead of sentences, numbers over prose.
  Dashboard ≤40 visible words; a lesson step ≤80 including learning content.
- **Explanations are hidden, not deleted:** (i) popovers (tap on mobile, Esc/outside
  dismisses), `<details>` accordions (grammar Why?, settings, help), ••• bottom sheet
  for secondary lesson actions. No card-in-card; whitespace over borders; spacing
  tokens 4/8/12/16/24/32/48; tap targets ≥44px; safe-area insets respected.
- **Flashcards + lesson Words:** one large 3D flip card (Der Wortschatz spirit) —
  front emoji + article-coloured word + audio, back meaning/plural/example/note;
  tap/space/swipe to flip, 1–4 to grade, `prefers-reduced-motion` = instant swap.
- **Typography:** two weights (400/700), H1 ink large, H2 small-caps accent,
  subheadings muted, space above headings / tight below, `text-wrap: balance/pretty`,
  German word bold + article colour, English muted, long compounds wrap at 375px.

## Reading palette & themes

Science-based colour coding replaces the gold accent as primary (warm paper feel kept).
Warm cream background, near-black ink, body ≥16px, line-height 1.6, 45–75ch measure,
left-aligned humanist sans. Colour is never the only signal (icon/label always paired,
colourblind-safe): **der = blue, die = rose, das = teal** everywhere; primary = deep
blue; success = green + ✓, warning = amber + !, error = red + ✕; grammar pattern =
soft yellow tint, new vocab = soft blue tint, example = cream tint; skills: listening
violet, speaking rose, writing teal, reading blue (chips/dots). No saturated
backgrounds or gradients. All colours are CSS variables per theme — no hard-coded
colours in pill/chip CSS.

Themes (Settings → Appearance swatch picker, or header toggle; persisted in
`state.settings.theme`, `theme-color` meta follows): **System** (prefers-color-scheme,
default for new users), **Light cream**, **Dark soft** (not pure black), **Sepia
reading**, **High contrast**. Existing light/dark choices migrate unchanged.

Contrast (WCAG, computed from the CSS variables by `node tests/contrast-check.js`,
which checks every pill/chip/badge/grade/skill pairing in all four themes):
body text 16.1:1 (light), 14.6:1 (dark), 11.0:1 (sepia), 21:1 (contrast) — all ≥7:1;
every UI/pill pairing ≥4.5:1. Run the check before pushing palette changes.

## Quality bar: interactive, responsive, bug-free, usable, easily extendable

- **Interactive:** every button, card, exercise, flashcard, timer, recorder and setting actually works —
  no dead UI, no placeholder screens. Instant feedback on answers; state always saved.
- **Responsive:** mobile-first (375px), tablet and desktop layouts; no horizontal scrolling,
  no overlapping text, tap targets ≥44px, works in portrait and landscape.
- **Bug-free:** each step passes the acceptance checklist in `AGENTS.md` before the review gate —
  all routes clicked through, console clean, progress persistence, offline reload, backup restore,
  audio/recorder tested, live deploy verified. Bugs found in review are fixed before the next step.
- **Usable:** one-thumb navigation, today's lesson in one tap, clear progress, readable type,
  dark/light themes, font-size setting, honest empty states and error messages.
- **Easily extendable:** new levels (B2/C1/C2), lessons, exercise types and features plug in as
  data files/modules without rewriting the app — level packs, a documented lesson schema,
  small single-purpose JS modules, versioned saved state with migrations. Adding a level =
  adding one data file + one curriculum entry.

## Canonical vocabulary (shared with derwortschatz.com)

One word set is the source of truth for both sites: `js/data/wordbank.js`
(lazy-loaded, service-worker cached), schema compatible with derwortschatz word JSON
`{d, e, type, a, p, m, xd, xe, note, v, f}` plus `level`, `tags`, `section`.
Lesson words and derwortschatz words are merged/deduped into it; the same example
sentence (`xd`/`xe`) is used in lessons, flashcards, dictionary, search and the word
bank (lesson words are enriched from the canonical entry at runtime).
Vocabulary enriched from derwortschatz.com (owner's site).

Sync workflow: **direct repo-to-repo** — derwortschatz is on GitHub as the
private repo `imamrb/derwortschatz`. Canonical words that originated in
Deutsch Daily live there as the **Deutsch Daily** lektionen group
(`public/words/lektionen/deutsch-daily/deutsch-daily.json`, 249 words synced
18 Dec 2026 + 123 B1 (lessons 91–102) + 106 B1 (lessons 103–114) + 75 B1 (lessons 115–126) + 15 B1 (lessons 127–132) + 69 exam-prep (lessons 133–144) + 96 exam-prep (lessons 145–156) words = 733 in the group; both sites
now hold the identical 3,396-word canonical set —
derwortschatz's other groups already matched it word-for-word, examples
included). Future word additions: add once to `js/data/wordbank.js` here,
then sync the new entries into that group file in imamrb/derwortschatz,
bump its index count and run its `scripts/check-counts.py`. (derwortschatz.com
deploys via GitLab CI, so a GitHub push alone does not deploy it.)
Settings → Backup export/import of derwortschatz JSON remains as a fallback.

## Content & quality rules

- All dialogues/examples written fresh; vocabulary follows Goethe wordlist themes per level.
- Every noun with article + plural; answer keys verified; recurring Berlin characters/settings.
- German QA pass on every batch before push (see `AGENTS.md`).

## Status

Step 2 live (18 Dec 2026): full app. **A1 + A2 + B1 + exam prep complete (full 156-day course):
156 lessons, 2,311 words, 1,547 exercises** (batches added 18 Dec 2026: Perfekt,
housing, jobs/applications, media/phone/internet, holidays/nature/environment,
services/bank/post/authorities, A2 consolidation + mock, B1 opinions/society/news
with Konjunktiv II). Canonical word bank: 3,396 words. Step 3 in progress: weekly content batches A2 → B1 → exam,
tests/mocks engine already built. Mark-complete/redo, activity calendar and profile page
added 18 Dec 2026. Owner: Md Imam Hossain. Agent instructions: see `AGENTS.md`.

## Lesson anatomy (8 guided steps)

Intro (can-do objective, time estimate, warm-up recall from the previous
lesson) → Words (learn batches + quiz, or list; emoji + article colours,
pronunciation tips) → Grammar (pattern first, worked examples, common-mistake
callout, quick check) → Dialogue (all lines + shadowing) →
Exercises (one at a time, instant feedback with explanation, retry wrong
ones) → Listening (dictation, slow replay, word-level diff, transcript
reveal) → Speaking & Writing (sentence starters, 60-second speaking timer,
writing self-check + correction export, model comparison) → Finish
(summary, can-do self-rating, next-lesson preview).
Focus mode: lesson/exam hide the tab nav; tree/List navigation inside lessons, Done returns to the tree (no floating Continue). Card system: one radius/border/shadow token set, accent edge = article/skill/level/status, chat-style dialogue bubbles.
Service worker updates prompt Reload instead of serving stale UI silently.
Presentation is derived from existing lesson data — no schema change;
hand-written per-lesson objectives/explanations are a future enrichment.

## Roadmap (product research, 18 Dec 2026)

Full review: `your_files/deutsch-daily-product-research.md` (owner workspace).
North Star: exam-ready study days per week.

**Now** — retention + exam readiness: low-bar streak (any meaningful action
counts), light-day mode, tomorrow's-reviews forecast, pace early-warning,
exam-booking reminder (~day 100), dictation word-level diff, writing
self-check + one-tap correction export, keyboard shortcuts, print stylesheet
*(shipped 18 Dec 2026)*. Exam simulator v1 shipped 18 Dec 2026 (`#/exam`: telc + DTZ modes, section
timers, TTS listening with replay count, writing timer + self-check, speaking
Teil timers + recorder + rubric, real scoring/pass prediction, results in
Progress). Speaking loop shipped 18 Dec 2026 (`#/speaking`: timed telc/DTZ
Teil 1–3 tasks with prep/speak timers + sentence starters, recorder saved to
the speaking log, dialogue shadowing, German speech-recognition
check with word-match % where supported + graceful iOS/Android/HyperOS
fallback, 1–5 rubric self-score, session history in Progress).

Mistake-revenge drill (`#/revenge`, v89: own wrong answers reconstructed
from lessons, first-try correct clears, quest + Profile/Stats entry) and
Anki TSV export (Settings → Backup, v89) shipped.

**Next (P1)** — real-audio listening page (DW Top-Thema / slow news / Nicos
Weg deep links + minutes log), FSRS-lite scheduler tuning, production
flashcards (EN→DE typing), progress insights v2 (per-section mock trend,
forecast finish, weak topics), weekly review ritual page.

**Later (P2)** — graded reading with known-word highlighting, Firebase
go-live (config pending owner), formalised weekly Muse correction loop,
B2 content pack after the B1 exam, public-launch decision after the exam.
Explicitly not now: AI chat tutor, social/leagues, native app, gamification
beyond streak/achievements.

## Palette note

Deutsch Daily no longer uses the derwortschatz gold accent as primary (owner decision,
18 Dec 2026 — see Reading palette above); the warm paper feel and article-colour idea
carry over. The canonical word set is still shared with derwortschatz.com.

- v33: Home-path parts flow (✓ Done → Home), slim lesson bar, Words/flashcards list-default with Swipe toggle, straight resting cards, version in Settings.
- v34: lesson tree inside lessons as main navigation (Tree/List toggle), Home = today overview, ✓ Done → tree, Finish → Home celebration.
- v70: sound map — meaningful outcomes only (Know/Learning, correct/wrong first try, new completion, actual flip/reveal, toggle-on, undo); nav/buttons/rows/scroll/audio silent; throttled, subtle volume. See AGENTS.md.
