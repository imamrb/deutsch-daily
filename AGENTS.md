# AGENTS.md — Deutsch Daily

Instructions for any AI agent (or human) working on this repository.
Owner: Md Imam Hossain (GitHub: imamrb). Read `README.md` first — it holds the 3-step plan.

## Golden rules

1. **Review gates:** never start the next implementation step (or a large sub-step) until the owner
   has reviewed and confirmed the previous one. Small fixes inside the current step are fine.
2. **Mobile-first:** design and test at 375px width first; tap targets ≥44px; it must be pleasant
   to study on a phone on the train. Desktop is a bonus, never the priority.
3. **All levels, not just B1:** architecture must stay level-agnostic (A1–C2 content packs).
   B1 is only the owner's current goal preset. Never hard-code "B1" into app logic.
4. **Customizable plan:** current level, target level, duration/end date, minutes/day, days/week
   and start date are user settings. The schedule is generated from them and re-plannable any time
   without losing progress. Always show an honest realism check (hours needed vs. hours planned).
5. **No personal data or secrets** in the repo. User data lives in the browser
   (localStorage/IndexedDB) with export/import backup; optional cloud sync is Firebase
   (rule 8). Repo is public only because GitHub Pages is free that way.
6. **Plain HTML/CSS/JS, no build step, no frameworks.** Lessons are data files.
   Sole CDN exception: Firebase modular SDK from gstatic, dynamically imported by
   `js/cloud.js` only when configured; app must work fully without it (guest mode).

7. **Professional design, no AI vibe** (owner rule, 18 Dec 2026): SVG icons only — never emoji
   as UI icons (vocabulary `emoji` field is a learning visual, required on every word), no flag
   emoji, no gradients or glow. Plain professional copy. Think Goethe-Institut / DW, not an AI app.

9. **Declutter + reading palette** (owner rules, 18 Dec 2026): max 1 primary + 2 secondary
   actions per screen; icon + 1–3 word labels (aria-labels stay full); badges/numbers over
   sentences; explanations behind (i) popovers / `<details>` / ••• bottom sheet, never inline
   paragraphs on main screens; dashboard ≤40 visible words, lesson step ≤80. Science-based
   colour coding replaces the gold accent: der=blue, die=rose, das=teal, primary=deep blue,
   success=green+✓, warning=amber+!, error=red+✕, grammar=yellow tint, vocab=blue tint,
   example=cream tint, skill hues (listening violet/speaking rose/writing teal/reading blue);
   never colour alone. Themes: System (default new users) / Light cream / Dark soft / Sepia /
   High contrast, swatch picker in Settings → Appearance + header toggle, persisted in
   `state.settings.theme`. Body contrast ≥7:1, UI/pills ≥4.5:1 in every theme — run
   `node tests/contrast-check.js` before pushing; colours only via CSS variables.
   Typography: 2 weights, H2 small-caps accent, text-wrap balance/pretty, spacing tokens
   4/8/12/16/24/32/48, tap targets ≥44px, safe-area insets, long German words wrap at 375px.
   Flashcards + lesson Words are large 3D flip cards (reduced-motion = instant swap).

8. **Firebase is the chosen backend** for sign-in/progress sync (owner decision, 18 Dec 2026):
   Auth (Google + email/password) + Firestore `users/{uid}`, owner-only rules (README).
   `js/firebase-config.js` is the only owner edit needed to enable it; its values are public
   identifiers. All persistence goes through `js/store.js`; never call localStorage directly
   from app logic. Local profile = guest mode, no fake password auth.

## Roles

- **Owner (Imam):** confirms each step, studies daily, reports errors/confusions, Sunday score review.
- **Builder agent (Muse):** implements the current step, writes lesson content, QA, deploys, verifies live.
- **Reviewer (owner + Muse):** at each gate, check the acceptance list below before proceeding.

## Content rules (German quality)

- Write all dialogues/examples fresh. Never copy textbook/website text. Vocabulary follows
  Goethe wordlist themes for the level.
- Every noun: article + plural. Every verb: correct conjugation; irregular forms noted.
- Dialogue uses only grammar taught so far (+ max 3 glossed new words).
- Exercise answer keys must be verified; exactly one correct answer for MCQ.
- Recurring characters and Berlin settings (Marzahn, S-Bahn, mensa, VHS, Bürgeramt) so words recycle.
- English translations natural, not word-for-word. Note false friends where relevant.
- QA pass per batch: articles/plurals, verb forms, cases after prepositions, word order, answer keys.

## Code conventions

- Files: `index.html`, `css/styles.css`, `js/app.js`, `js/srs.js`, `js/audio.js`,
  `js/data/curriculum.js`, `js/data/level-a1.js` … `level-c2.js`, `sw.js`, `manifest.webmanifest`.
- Hash routing (`#/`, `#/lesson/:id`, `#/flashcards`, `#/curriculum`, `#/notes`, `#/stats`, `#/settings`).
- State: via `js/store.js` adapter, localStorage key `deutschdaily.v1`, schema v2 sync-ready
  (`user`, `updatedAt`, per-record `id`+`updatedAt`); schema v3 adds `activity`,
  `lessonHistory`, `exerciseAttempts`; migrate, never wipe.
  Recordings in IndexedDB. Backup export includes notes/questions/journal/custom cards.
- SRS: SM-2, caps 15 new + 120 reviews per day.
- Audio: `speechSynthesis` de-DE, iOS + Android (voiceschanged queue, localService-first
  auto voice / random / specific, resume keep-alive, utterance refs held, tap-again stops,
  mute + speed/pitch/flashcard word+example in Settings → Audio); recorder via MediaRecorder.
- Canonical vocabulary: `js/data/wordbank.js` is the single word/example source shared with
  derwortschatz.com (schema `{d,e,type,a,p,m,xd,xe,note,v,f}` + level/tags/section, lazy-loaded).
  Add new words once there (emoji + example + note); lesson/flashcard/dictionary/search must
  use the canonical example. derwortschatz is the private GitHub repo
  `imamrb/derwortschatz`: sync new canonical words repo-to-repo into its
  Deutsch Daily lektionen group
  (`public/words/lektionen/deutsch-daily/deutsch-daily.json`), bump its
  index-lektionen count, run its check-counts.py. Its live site deploys via
  GitLab CI, not GitHub. Export/import JSON in Settings → Backup is fallback.
- Bump service-worker cache version on every content push, or users won't see new lessons.
- Accessibility: contrast ≥4.5:1, focus states, labels on icon buttons, font-size setting respected.
- Commit messages: `step2: lesson engine`, `content: A1 days 15-26`, `fix: srs due dates`.

## Acceptance checklist (every step)

Quality bar set by owner: **interactive, responsive, bug-free, usable, easily extendable.**
No step passes its
review gate with known bugs, dead buttons, placeholder screens or broken layouts.

- [ ] Interactive: every control exercised end-to-end (lessons, flashcards, notes, questions,
      bookmarks, timer, recorder, settings, backup) — instant feedback, state saved
- [ ] Responsive: 375px phone, tablet, desktop; portrait + landscape; no horizontal scroll,
      no overlap, tap targets ≥44px
- [ ] Bug-free: all routes clicked through, console clean, edge cases checked
      (empty states, denied mic, no German TTS voice, cleared storage, offline)
- [ ] Usable: today's lesson reachable in one tap, clear progress/streak, readable type,
      dark/light + font-size settings work
- [ ] Easily extendable: new level/lesson/exercise type added by data file + curriculum entry
      only; no app-logic rewrite; saved-state schema versioned with migrations; modules stay
      small and single-purpose; schema documented in README/AGENTS
- [ ] Works at 375px and desktop; no console errors
- [ ] Progress persists across reload; backup export → clear → import restores
- [ ] Offline reload opens app + today's lesson (from Step 2)
- [ ] Audio plays German voice; recorder records/plays or fails gracefully
- [ ] Visual/experiential review (owner rule, 18 Dec 2026 — functional tests alone missed
      audio, one-page lesson and note-field clutter): walk every screen as a first-time phone
      user and critique what looks wrong/cluttered/confusing — screen density, repeated
      controls/fields, scroll length, hierarchy, first-time-user clarity (one obvious next
      action), thumb-zone primary actions; iOS Safari specifics (TTS actually speaks,
      tap targets, viewport/safe-area, input zoom); empty/loading/error/offline states
- [ ] Tested in a local browser before pushing: served locally, key routes clicked through
      (dashboard, lesson, exercise, flashcard, plan/settings), console clean, 375px layout checked;
      bugs fixed and re-tested before push (owner rule, 18 Dec 2026)
- [ ] GitHub Actions deploy green; live URL verified after push
- [ ] README status/checkboxes updated to match reality

## Current status

Live 18 Dec 2026: app + **A1 + A2 complete + B1 lessons 85–126 (126 lessons, 1,861 words,
1,247 exercises; canonical wordbank 3,224 words incl. B1 115–126, synced to derwortschatz group (553); exam simulator v1 live at #/exam, speaking loop live at #/speaking)**, professional
redesign, vocabulary emojis, local profile, progress page, store adapter + Firebase-ready sync
(config pending owner setup). Step 3: content batches +12 lessons/week (A2, B1, exam),
bump sw.js CACHE each push. Mark-complete/redo + activity heatmap + profile live 18 Dec 2026.

## Ongoing product review process

Every content/feature batch includes, before pushing:
1. **Experiential UX walkthrough** — use the app as the learner (dashboard →
   lesson steps → flashcards → test/mock) at mobile width; fix friction found.
2. **Metrics check** — activation/retention proxies from local state design:
   active days/week, lessons/week vs plan, SRS retention (Good+Easy share),
   mock scores by section vs pass thresholds. North Star: exam-ready study
   days per week.
3. **Competitor / learning-science scan** — anything new from Duolingo,
   Babbel, Busuu, DW, Anki/FSRS, telc/DTZ format changes that should change
   the backlog?
4. **Backlog grooming** — re-rank P0/P1/P2 by expected effect on B1 pass
   probability; queue in README roadmap Now/Next/Later.
5. **Audio check iOS + Android** — synchronous speak in tap handler,
   silent-switch hint, voice picker fallback.
6. **Canonical word sync check** — deutsch-daily wordbank vs derwortschatz
   Deutsch Daily group identical (words + examples); sync any drift.
Monthly: deep review (full research refresh, mock calibration vs official
telc/DTZ formats, experiment results). Decisions are logged in the README
roadmap with dates.

## Visual QA screenshots (owner rule, 18 Dec 2026)

Every UI batch: mobile screenshots (390×844) of every route/step/theme,
reviewed as images (clutter, cut-off pills/tables, overlap, tap targets),
fixed and re-screenshotted before push. Lesson/exam focus mode: no tab nav,
NO Continue pill and NO floating chevron — swipe + single-row scrollable step pills (current centred, ✓ only when done; step icons never checkmarks) + inline Next link, one ‹ Back (step 0 → lessons), Contents inside ••• sheet, sticky compact step header (title scrolls away); swipe guarded (exercises/writing/card drag). Card system v2: radius 16/12, one soft shadow, accent sparingly (article edge on flip cards only), hover/press states, no nested cards, chat dialogue bubbles (others left, Imam right, audio/EN top-right of bubble). SW updates must prompt Reload (no stale UI).

## Palette

Reading palette + themes per rule 9 (README has rationale + contrast ratios). The
derwortschatz gold accent is retired as primary; canonical words are still shared.

- Gamification + swipe cards (owner, 18 Dec 2026): XP/quests/badges stay in chips/rings/toasts/profile — never clutter lesson content; `state.gamification` migrate + cloud merge (max XP, union unlocks/perfect); swipe right=Know/Good, left=Again, up=Easy, down=Hard, tap=flip, snap-back, reduced-motion safe, pan-y scroll-safe.
- Lesson tree (owner screenshot, 18 Dec 2026): winding 8-node step path INSIDE the lesson (`#/lesson/:day`) as main navigation, NEXT = first incomplete step, node tap deep-links `#/lesson/:day/step/:i`; Tree/List toggle remembered (`viewPrefs.lessonTree`). Home = today overview only (unit card + dots). No Continue pill anywhere.

## Owner IA (2026-12-18, v34)
Lesson tree (`#/lesson/:day`) is the single source for overall progress/next/completed: unit header + winding nodes ✓/NEXT/upcoming, Tree/List toggle. Step screen = slim bar (‹ Lesson · part name · within-part count/progress) + current part content + in-flow ✓ Done/auto-complete → back to tree with XP toast, NEXT advanced+highlighted+scrolled; Finish → lesson-complete celebration on Home, next lesson ready. No other lesson navigation (Home unit card/dots link to tree; curriculum/search/quests open tree). No step map, Contents, title block, Next button/link, or swipe-to-next-step inside steps (exam/speaking keep internal flow). Words and flashcards default to list view; Swipe is opt-in and remembered only after explicit switch. Resting cards: transform:none, no peek pseudo-element, no accent-edge asymmetry. App version shown in Settings (v34) for cache verification.

- v35 swipe visibility: never put transform:none on .flip-face (kills .flip-back rotateY(180deg), flipped card invisible); QA flip back + drag indicators desktop 1440 + mobile, dark/light/sepia/contrast.

## Word list rows (v36, owner urgent bug 18 Dec)
- Root cause of mirrored words list: v35 `.flip-scene .flip-back{rotateY(180deg)}` outranked list-mode un-flip. **Never render list view by un-flipping swipe cards.** Lesson Words list, flashcards list, Vocabulary and Search use dedicated `.word-row` markup: emoji anchor, article-colour word + plural, English muted, example collapsed, 44px icon actions right, Know/Learning state, lesson search/filter, desktop 2-column grid.
- `S.knownWords` (array of `de`) backs Know state; Learning = queued in `S.cards`.

## Navigation/desktop (v37, 18 Dec)
- Done/auto-complete **auto-advances to next step** (owner correction; supersedes return-to-tree). Finish → Home. Tree = lesson-open navigation + ‹ Lesson back. All 8 paths tested headless.
- Desktop ≥1024px: left sidebar nav (incl. Speaking/Exam/Progress/Settings, `.side-only` hidden <1024), content 1120px, lesson measure 860px, 2–3 col grids (curriculum/settings/help/grammar/words/cards/home units), hover + visible focus. `#app[data-route]` hooks layout.
- Nav audit baseline: 5,215 controls inventoried (984 unique route-controls), 0 console errors; tap targets ≥44px (header, toggles, icon actions, tap-word hit area), one primary per screen, unknown route = Page not found.

## Debate P0 + buttons + Deutschland theme (v38, 18 Dec)
- Completion integrity: Done auto-next stays, but evidence-gated (words all marked, grammar real MCQ attempted, dialogue all revealed, exercises all answered, dictation all attempted, speaking recorded + writing saved; Intro/Finish exempt). Skip = advance, no XP, no complete mark (stays NEXT). Undo toast unmarks + refunds XP + drops XP events. Evidence persisted `state.stepEvidence`.
- Home: one Resume card opening the lesson tree with NEXT highlighted/fully visible (owner 18 Dec; not directly into the step), Today checklist directly under it (Lesson first), neighbours collapsed in "Other lessons", one progress bar, no duplicate NEXT.
- Cards list: grades hidden until Reveal; 4 grades + interval labels; article colour edge + audio.
- Safety net: `node tests/smoke.js` (schema guard + cloud merge + SRS) + contrast check incl. deutschland. Store defaults/migrate + cloud merge/ensureShape cover lessonStepsDone/lessonStep/stepEvidence/viewPrefs/lightDays/knownWords/exerciseIndex/selfRating.
- Button system: primary filled pill, secondary outlined pill, tertiary `.quiet-btn` subtle filled (never bare text), icon buttons circular filled, nav icon+label active pill, toggles segmented, arrows only inside proper buttons. `--accent-tint` was undefined — use `--vocab-tint`.
- Deutschland theme: cream/black ink/deep-red primary/gold accents, flag-stripe preview swatch, article colours unchanged family, WCAG pass in contrast script.
- Deutschland Nacht theme (v39): near-black base, cream ink, red primary (#EA5257, dark text on it for contrast), gold headings/heat, flag-stripe preview, in contrast script.
- v40: Force reload in Settings only (near version; owner correction — NOT Profile): unregisters SW + clears Cache Storage, cache-bust reload; localStorage/IndexedDB untouched; confirm modal says progress kept. Buttons/nav polish: quiet-btn visible border, calmer primary shadow + press scale, bottom-nav padding/active bold+icon scale/blur, sidebar active inset bar, segmented track border, sticky Done/Skip bar in steps.
- v42 Deutschland gold + typography/fonts (owner): flag gold #FFCC00 fill/black text + dark-gold #8A5F00 text on cream (bright gold text on Nacht) for headings/eyebrows, progress/rings, NEXT/today chips, active nav, badges/XP/quests, links/mark/selection, completed path line, focus rings; red stays primary. Contrast script checks gold pairs. Font selection Settings → Appearance: System/Humanist (Atkinson-first)/Serif reading/Rounded, system stacks only (no downloads), `settings.fontFamily` persisted, `html[data-font]` + `--font-family`, preview cards Aa Äöüß; typography pass buttons 700/1rem, nav .8rem/650→800 active, h1/h2/h3 hierarchy, inputs 1rem.
- v43: Force reload moved (owner correction) — bottom of Settings, About/Advanced under app version, small secondary button; version also at Settings top; function/data-safety unchanged.
- v44 pager (owner): paired Previous (outlined) / Next (filled primary) equal 52px pills in Words swipe, Dialogue (prev hides line), Exercises (prev added), Flashcards (next = skip ungraded), tests; exam/shadowing inline-next is a primary pill, never bare text. Disabled Previous on first.

- v70 sound map (owner: not every touch needs sound): sound = meaningful outcome only.
  Keep: Know/Learning (mark + grade, button/swipe/keyboard), correct/wrong (first answer
  only), complete (new step/lesson/level only — gate-fail/revisit silent), flip (actual
  flip/reveal; drag-start + hide silent), toggle ON only (checkbox/radio/bookmark add;
  OFF, already-checked, Mute-on silent), undo. Silent: nav, generic buttons, list rows,
  scroll, view toggles, summaries, pager, search, audio/TTS. Sounds fire from action
  handlers, not pointerdown (except toggle-on/undo); same-sound 350ms + any-sound 90ms
  throttle (rapid marking, complete+confetti); master gain subtle (vol x 0.6).
  Smoke test guards against generic tap/nav sounds returning.

- v82 universal popup system (owner): toast/action-toast (Undo, update Reload),
  info popover, dictionary + confirm/copy sheets and note editor share `--pop-*`
  tokens (translucent material + blur/saturate, 26px radius, one shadow/ease),
  icon+short-text toasts (kind = xp/ok/warn/info tint only, no emoji clutter),
  floating bottom sheet with grabber + circular close (Esc/backdrop/X, focus
  restored), safe-area aware, reduced-motion safe, contrast theme opaque.
  Queued-in-flashcards toast stays removed (v80); other popups stay, redesigned.

- v84 owner rules: header bigger + title plain text, NO tab/background/pill
  behind title (header = page bg, flat icon+title, fixed height). Apple-review
  polish: material tab bar accent-only active, softer borderless surfaces.
  Exercise List = compact grouped overview rows (status circle/type/preview/
  your answer, tap jumps to focus, filters, summary+Retry/Continue) — never
  stacked full cards. Dialogue Play: pause 700ms on speaker change, 300ms
  same speaker; Pause/Stop cancel pending gap. Dialogue voices by character
  gender (female/male German voice heuristics, pitch-shift fallback if only
  one voice); per-line buttons too; Settings voice still rules non-dialogue.

- v85 zero layout shift (owner): Example toggle sits BELOW Know/Learning in
  lesson Words list rows (last in Vocabulary/Search rows) — expanding grows
  downward only; word text + buttons measure 0px shift open/close. Never put
  an expanding element above action buttons in a row.

- v86 Profile tab (owner): bottom-nav More replaced by Profile (person icon);
  header = app icon + title + search only, NO profile icon in header.
  `#/profile` = basic profile header card (avatar/name/level/%/streak/XP)
  + former More menu grouped below (Learn/Track/Plan, nothing lost);
  tapping header opens full detailed profile at `#/profile/detail`
  (unchanged). Legacy `#/more` renders Profile tab. Mobile: Profile-tab
  routes highlight Profile; desktop sidebar highlights its own item.

- Owner rule (19 Dec 2026): don't implement just because owner asks —
  research/evaluate first (Apple HIG, current state), decide keep/modify/
  drop with rationale, implement only what improves it, report skipped.
  Screenshots only when owner asks or visual judgement truly needed;
  otherwise DOM measurements/tests (token saving).
- v87 decisions: motion keep-modified (subtle spring page transition,
  press states, reduced-motion instant); large titles keep-modified
  (main tabs only, header centre title fades in on scroll, desktop
  static); Day/Night toggle in Profile keep (family-preserving:
  Deutschland<->Nacht, Light<->Dark, others->Deutschland/Nacht, Settings
  picker in sync via setTheme); Home pills keep (single equal-width row
  each, no wrap 360/390); Pitch + Speed sliders DROP (niche/duplicates
  presets; rate snaps to preset, pitch fixed 1); Sound volume KEEP
  renamed "Sound effects volume" + preview sfx on change; Sound
  effects + Mute toggles side by side, slider full width below.

- v88: Profile overview Apple-ID style (no ring/emoji chips/duplicate %;
  level pill, thin progress bar + % once, quiet XP/streak text).
  wordRowHtml (Search/Vocabulary/Saved): actions above Note/Example,
  details full-width last — expanding never moves buttons.
  PWA update fix: version.json (no-store) checked on load/resume/focus/
  hourly + reg.update() same triggers; auto-reload only idle Home/
  Profile (session guard), else Reload toast. RELEASE CHECKLIST: bump
  APP_VERSION + sw CACHE + version.json + ?v=NN on every asset in
  index.html and sw.js ASSETS, together, every release.

- v89: Home stat pills replaced by divided stat strip (icon/value/label,
  4×minmax(0,1fr)) + quest grid min-width:0/short labels — owner
  screenshot overlap/clipping root cause was equal grid + nowrap
  overflow. Home/Today/quest UI emojis → SVG icons (flame/target added;
  word-memory + badge emojis stay). Mistake revenge drill `#/revenge`
  (reconstruct original exercise by day+q, dictation fallback,
  first-try correct clears mistake, +15 XP quest bonus, activity
  `revenge`); Anki TSV export in Settings → Backup. Backlog decisions:
  production recall / real-audio / writing depth / B2 deferred (bigger
  or external-link risk), README stale guided-flow text cleaned.

- v90: grammar cheat sheets fixed-layout fit 360px (header text colour,
  zebra, article colours in Articles sheet); only 7-col Modal verbs
  scrolls (sticky first column, hint, fade). Dialogue line-by-line by
  default every visit (Show all per-visit, legacy pref cleared, x/y
  count, auto-scroll newest); completed-step revisit all shown
  (review mode). v89 shipped Home stat strip + revenge + Anki.

- v91: tap-a-word lemmatisation (exact -> stored verbForms/plurals ->
  irregular map -> validated candidates incl. umlaut/adjective/noun
  endings -> closest matches, no dead end); popup shows
  "komme → kommen". Separable-verb stems low priority (komme=kommen,
  not ankommen).

- v92: Words list compact grid (emoji|main, Example + horizontal icon
  row footer, auto-height ~171px closed at 390, no dead space);
  lesson word search removed (empty strip under progress); Words step
  outer card flattened. Root cause: column icon stack + flex-wrap.

- v93: Know/Learning on Vocabulary/Search/Saved (were missing; lesson
  + flashcards already had them), shared knownWords/SRS state syncing
  both ways, compact lesson card layout, redundant + button removed.

- v94: Words/Cards List<->Swipe toggle resets transient state
  (position/flip/reveal/expanded/undo/scroll); saved marks persist,
  graded cards stay graded.

- v95 CSS consolidation: 2532->2041 lines, 157511->133911 bytes
  (-15%), rules 1624->1418, duplicate selectors 280->230, 726
  overridden declarations + dead rules removed, --pill token.
  Computed-style snapshot (6 themes x 390/1280 x 6 routes) identical.

- v97: Know/Learning "removed" root cause was `var listWrap` declared
  twice in enhanceLesson scope (Words + Exercises) — marking updated the
  exercise container, buttons looked dead, progress stuck 0. Renamed
  wordListWrap/exListWrap + smoke guard. Buttons 44px tinted, order
  Learning | Know everywhere (lesson list+swipe, Vocabulary/Search/
  Saved; Cards grades Again/Hard/Good/Easy already learning->know).
  Grammar explanation visible content (short paragraphs, article
  colours, Pattern -> Explanation -> Examples -> Quick check); generic
  identical Common-mistake callout removed from all 156 lessons,
  replaced by lesson-specific Watch out sentence lifted from that
  lesson's explanation where one exists, else none.

- v98/v99: Dialogue ALL lines by default every visit (owner final
  correction); Line-by-line reveal is a per-visit toggle option,
  Play unchanged, evidence intact.
- v99: button order — list surfaces Know | Learning, swipe view only
  Learning | Know (owner correction of v97).
- v100: Know/Learning buttons REMOVED from all list views (lesson
  Words, Vocabulary, Search, Saved); only Swipe has them
  (Learning | Know). Status dots remain in lists; state syncs.
- v101 grammar readability (owner): explanation lead sentence = rule,
  further sentences chunked rule rows, English glosses muted, form
  lists (mich/dich/ihn) bold, colon lead-ins labelled; Watch out only
  on strong caution words. Pattern example not repeated in Examples
  (heading added, progress total = examples count). Grammar examples:
  no dotted tap underline, German semibold. Cheat tables: parenthetical
  = muted sub-line, no hyphen/anywhere word-breaking (details.accordion
  override), wider first column, row headers sentence case.

- v102 grammar tips & tricks (owner): every lesson Grammar step gets a
  topic-matched Tips & tricks box (js/grammar-tips.js, rule-matched by
  grammar title, specific->general, review lessons inherit reviewed
  topic): formula + memory hook + right-vs-wrong contrast (133/156) +
  formatted colour-coded table where forms were listed in prose
  (60/156 lessons; conjugation, article/case, word-order tables,
  der blue/die rose/das teal, fit 393px). Cheat sheets get a Memory
  hook line each. Smoke guard: 156/156 coverage, >=60 distinct tips,
  no tip repeated >8 times (no generic filler).
- v103 fix pass (owner): Done returns to the lesson tree for every
  step incl. Finish (supersedes auto-advance); Done shows only when
  evidence complete or Finish, no gate-hint sentence. Dialogue
  line-by-line removed entirely, all lines shown (supersedes v98/v99).
  Words swipe order Know | Learning (supersedes v100 order); lists
  still have no buttons. Flipped card backs (swipe + flashcards):
  emoji, word + article colour, meaning, plural, example box.
  Cheat sheets opened from a lesson/search/profile get a Back link
  to that exact place. Home quest pills are status only, not links.
  Exercises one counter (x/y answered), Previous hidden on Q1.
  "Mistake revenge" renamed "Retry mistakes" (route unchanged).
  Wordbank deduped 3,404 -> 3,396 (8 exact duplicates merged,
  November article fixed to der); derwortschatz sync still owed.
- v104 (owner): Intro Done goes straight to Words; every other part
  Done returns to the lesson tree. Fill-blank exercises: dashed blank
  labelled with what fits (article/preposition/pronoun/ending/verb/
  missing word, derived from options), "Choose/Type the X for the
  blank" line, correct answer fills the blank after answering.
- v105 name personalization (owner): Settings > Your name + gender
  (default Imam/male). Female name replaces Anna, male name replaces
  Imam, in titles/dialogues/examples/prompts/wordbank; Ben stays the
  friend. Applied at load, save reloads; voice gender follows.
- v106 profile (owner): Settings > Your profile — name, gender,
  nationality (German country dropdown, correct "Ich komme aus ..."
  incl. article countries, demonym m/f), city required; age optional.
  Defaults Imam/male/Bangladesch/Berlin until filled, app never blocks.
  Country/city/age substitute in origin/residence/age sentences.
- v107: collapsed header page title replaces brand text (no overlap); topbar z-index raised.
- v108 (owner): Light 30 min/day is the default pace for new/reset users only (85wk honest Basic→B1, start=today); saved plans untouched by migrate; projected finish = later of lesson schedule and guided-hours maths; preset tap re-plans duration honestly. Welcome redesigned: plain value, required name/gender/nationality/city + optional age (v106 fields, fresh blank, guest profile blank), current/target, pace segmented Light default, live honest finish, one sticky Start, inline errors, German preview sentence; returning signed-out = Continue + folded update form; signed-in never blocked; email/guest dropped from welcome. Test Audio panel (Settings→Audio + #/audio-test from Profile): tap unlocks+plays, German voices/selected/engine/last error rows, Android (Languages/Speech services by Google install Deutsch + TTS settings intent + Play Store link) and iOS (Accessibility→Spoken Content→Voices→German, no web deep link possible) guidance; device voice only, no mp3 hosting. Fix-audio flow: Test tap→result rows; No sound? Fix audio→device chooser (iPhone/iPad, Samsung, Xiaomi/Redmi/POCO, Pixel/other Android, Other; detected via userAgentData model/platform + UA fallback, iOS=iPhone/iPad only, preselected+shown, manual override)→numbered download+enable steps→Back. Voice selector in panel: German voices list, tap=preview+save (Auto default), used everywhere; dialogue: selected voice speaks its gender's lines (unknown gender=all), other gender best match/pitch; Settings duplicate voice select removed. Flipped card back: no German repeat, emoji inline with meaning, meaning/plural/example full width, example one line via shrink-to-15px-floor then wrap, no overflow (short/medium/long verified 393px).
- v109 tips table columns (owner): word/label column tinted (vocab-tint) + 800 + divider, form/meaning columns plain surface + semibold, article columns der/die/das colours on matching tints incl. header (thead override fixed), plural neutral, zebra removed in tips tables; contrast pairs added; verified 393px light + Deutschland Nacht (article + comparative tables).
- v110 correction (owner): tips table column tint fills removed — both sides share one row background (surface/even surface2 whole row); distinction by weight/colour/divider only, article colours as text only. v109 tint version superseded same day.
- v111 (owner): Memrise-style cards — ONE SRS shared by lesson Words + Cards + Review (owner confirmed both places); key German+POS (no stable IDs); learn batches of 5 (flip card, Next primary, "I already know this" skips card never quiz, skipped+correct starts step 2); quiz German→4 meanings, same-POS distractors, Don't know=fail, wrong re-queued max 2, only first attempt scores, one advancement/word/day, article bonus ~1/4 nouns (fails counted, never moves schedule); ladder 1→3→7→16→35→90 then mastered; mature fail (step≥3) drops two steps; Cards order overdue→due→new (current lesson/level, max 10 new/day, custom words first), review chunks of 20, Home "Review due: N"; variants step≥2 max 1/3 reverse XOR listening; sessions persisted (reload resumes, idempotent events, two-tab merge, storage-full warning); migration once-only with backup (Know step 2 staggered 7d, Learning step 0 spread 3d). No Know/Learning/grade buttons anywhere — status display only. Test Audio plain flow: one big Test sound, heard/not-heard, Details folded, grouped inset voice list; audio guide corrected: iOS 26 Settings→Accessibility→Read & Speak→Voices, iOS ≤18 Spoken Content (UA-detected order, both shown), Samsung General management→Text-to-speech, Xiaomi Additional settings→Accessibility→Vision (or Languages & input)→Text-to-speech output, Pixel Accessibility→Text-to-speech output; Google engine now "Speech Recognition & Synthesis" (was Speech services by Google). iOS polish: segmented Learn/List, grouped lists, 44px targets.
- v112 (owner): "I heard nothing — fix it" opens its own page (#/audio-fix: quick checks + device chooser → #/audio-fix/<brand> steps → Back to Test sound), no same-page guide clutter.
- v115 (owner): Fix Audio guides are a wizard — one step per screen, big plain text, Step x of y + progress bar, Back/Next, last step Done returns to Test sound. Search-first terms kept; fallback path is a small note on step 1; Android speech-settings/Play Store buttons on the engine step.
- v116 (owner): Test Audio result colours — sentence bold in full text colour, result on tinted panel, "I heard it" filled accent primary vs "I heard nothing" outlined secondary (v111 segmented wash removed).
- v122 (owner): Welcome is a step-by-step wizard for fresh users — value → About you (required name/gender/nationality/city, age optional) → level → pace (Light 30 default) → Add to Home Screen (platform detected iPhone/Android/Other, manual switch; iOS Share → Add to Home Screen, Android menu → Install/Add, real install prompt button on Android only, Skip option). One by one | List toggle, Step x of 5 + progress, one primary. Profile saved before the install step so the installed app opens signed in; Start reloads for personalisation. Returning users: Continue + folded update form (all steps listed), never blocked.
- v123 (owner): word card front = word + emoji + Listen only; example sentence, translation and Example audio moved to the flipped side with the meaning.
- v123 also (owner): no batch counters/labels in Words/Cards — session labels plain (New words/Quiz/Review), no batch-done screen (flows straight on), one simple progress only.
- v124 (owner): Fix Audio guides — Open Settings button removed; search term has an explicit Copy button with Copied ✓ feedback (+ toast, clipboard fallback).
- v125 (owner): Samsung Fix Audio guide corrected — Text-to-speech is under Accessibility (search result says Accessibility; fallback Settings → Accessibility → Text-to-speech), then pick Google engine + download Deutsch.
- v126 guide verification (owner): iPhone iOS 26+ Read & Speak / older Spoken Content verified, German voice Anna-if-shown; Xiaomi fallback Additional settings → Accessibility → Vision → Text-to-speech output verified, result under Accessibility; Pixel Accessibility → Text-to-speech output verified; Android install app renamed Speech Recognition & Synthesis (old Speech services by Google); Mac Read & Speak (older Spoken Content), Windows Time & language → Speech → Manage voices → Add voices.
- v127 (owner): Samsung language list shows Germany (not Deutschland) — Samsung guide says tap Germany; Xiaomi/Pixel Deutsch (Deutschland), may show German (Germany).
- v128 (owner): guide end steps collapsed (Samsung 7-9 into one pick-Google/back/Test sound; same iPhone/Xiaomi/Pixel); gear wording = ⚙️ Settings icon; emoji always with plain text label, never alone.
- v129 (owner): Samsung German system language is NOT required first — Google engine + Germany voice data essential; only if Germany missing in voice list: General management → Language → Add language → Deutsch → Keep current (display language unchanged), then back to voice download.
- v130 (owner): Samsung add-language step in normal flow before voice download (General management → Language → Add language → Deutsch (Deutschland) → Keep current), after checking Germany/German in voice list; not conditional wording.
- v131 guide review vs official sources (Apple/Google/Samsung/Xiaomi): guides correct; fixes — gear icon is by Preferred engine (not "next to Google"), Xiaomi fallback Settings → Accessibility → Vision (older: Additional settings → Accessibility → Vision), Samsung add-language ⋮ → All languages if Deutsch not listed.
- v132 (owner): Samsung audio steps 5/6/7 rewritten plain non-tech, one action per line (tap Google not Samsung; ⚙️ Settings icon beside Preferred engine → Install voice data; add Deutsch → Keep current; find Germany → Download; back, volume up, Test sound). Same plain treatment iPhone/Xiaomi/Pixel end steps.
- v133 (owner): Samsung order fixed — add Deutsch language (Keep current) BEFORE search/Text-to-speech/Install voice data, no going back: install app → add language → search pick Google → ⚙️ Install voice data download Germany → test.
- v134 (owner): iPhone Fix Audio step 1 names detected iOS version + exact search word (iOS 26+ Read & Speak, older Spoken Content) with Copy; version unreadable shows both labelled by version. Confusing other-term step removed.
- v136 (owner): quiz "Don't know" stays BEFORE answering only; after answering actions row hides and feedback card takes its place in flow below options, scrolled into view — never overlaps controls.
- v137 (owner): Undo action removed from all popup/toasts (plain toast only; exercise word-order Undo button unchanged).
- v138 (owner): Cards new-word batch = 10 (learn + quiz, incl. Learn more extra); lesson Words batch stays 5. Learn more = centered prominent primary in thumb zone on done/no-words screens.
- v139 (owner): Cards stats + deck restored visible — compact stat strip (due/learning/mastered/new left) + open Deck list (not collapsed accordion) on Cards home, paused and done screens; done-zone 18vh push removed (it hid stats/deck below fold); one primary per Cards screen.
- v140 (owner): Cards stats above the primary action as emoji+text line (🔁 Due · 🌱 Learning · ⭐ Mastered · ✨ New left today), deck directly below primary, Add word last; same order paused/done.
- v141 (owner): Deck folded by default (tap Deck + count to expand); stats line stays visible above primary.
- v142 (owner): Cards back to Home layout pattern — divided stats strip (emoji+text) → primary card (Review/Learn/Learn more, one primary) → folded Deck → Add word. New 🌱 Review learning words (practice now, chunk 20, schedule unchanged; due words score normally, early/already-scored practice only — one SRS advancement/day preserved; practice never defers or records article fails).
- v143 (owner): Words done ✓ Done (primary) / Practice again (secondary) centered 340px action column in thumb zone; same centered done-actions on Cards done/paused and generic empty states; done titles truly centered (flex justify). Quiz correct: Don't know stays visible disabled (no layout shift during highlight); wrong: feedback still replaces actions.
- v144 (owner): Cards Pause saves session and goes to Cards stats screen (not app Home); resume via Home Today "Resume cards" (paused) item or Cards tab.
- v145 (owner): Cards tab shows Cards home, never jumps into session; home = paused screen unified (stats strip, 🔁 N due today / No reviews due today line, Resume primary when paused with other actions hidden, deck folded, Add word).
- v146 (owner): Pause → Cards stats/paused screen, not app Home. Notes tab: prominent centered + New note (editor Save/Cancel), plain Edit/Delete on each note, newest first, free notes keyed note:<ts>.
- v147 (owner): Notes actions refined — editor (new/edit) one primary Save + quiet Cancel in one 48px row, + New note hidden while editing (one primary); note footer Edit/Delete 96x44 separated by divider, Delete red; delete asks plain confirm sheet (preview, Cancel focused, Delete danger); empty edit save no longer deletes silently.
- v148 (owner): exercise blank inline flow — .ex-q grid (number | sentence), sentence wraps naturally, blank inline-flex 44px hit area with 32px dashed pill label single line ("word" not "missing word"), filled answer same pill; fixes flex-column split/stacked label.
- v149 (owner): visual QA iPhone 15 Pro 393x852 all routes + 8 lesson steps screenshot-read; quest chips "Lesson · +30 XP" one line (done=check), profile chips same; active study minutes tracked (visible+interacted<90s, partial seconds persist, background/idle excluded), Home "0 of 30 min today"; Home progress = next level (A1 → A2 %), not final target; Cards Home check only when cards done today; fixes: quest truncation, dialogue tap-word spacing/font, dictation button spacing, Verbs one primary.
- v150 (owner): word cards keep size/readability; footer Example/Note = quiet pills (not yellow rows), icon buttons grouped in one pill, status text chip Learning/Mastered.
- v151 (owner): Verbs list like Words — collapsed emoji+verb+meaning+level, tap expand one: 2x3 conjugation grid pronoun-coloured, Perfekt aux+participle, canonical example, listen/save.
- v152 (owner): expanded word/verb Listen + Example audio labeled pill buttons.
- v153 (owner correction): level chip expanded view only, not collapsed word/verb row.
- v154 (owner): Words main categories only (emoji, one category per word, presentation layer — canonical wordbank/derwortschatz untouched, SRS preserved; Einbürgerungstest 'Leben in Deutschland' 509 words excluded from Words browsing, pool 2,887). Verbs filter Level/Category (Regular/Strong/Separable/Modal/Sein), Study quiz own page #/verbs/quiz on filtered set (10 questions).
- v155 (owner): Grammar tab = all grammar lessons by level (A1/A2/B1/Exam, link to lesson Grammar step); cheat sheets own page #/grammar/sheets by level, back nav preserved.
- v156 (owner): Exam tab mock tests A1/A2/B1 (reuse test simulator); Home XP quest cards removed, Today title left + XP today right, task XP subtitles, goal = minutes/progress.
- v157 (owner QA): Verbs drill off list page (quiz own page, no Perfekt spoiler), one primary Study quiz, "60 verbs" pill, compact filters, subpages no wrong Profile tab highlight.
- v158 (owner): browser auto-translate off (meta google notranslate, html translate=no); German content lang=de (word heads, examples, exercise sentences, grammar pattern, dialogue already).
- v159 (owner): Exam mock tests ordered by current study level first (from highest lesson reached/next lesson/plan start, never target level), labelled "Your level"; other levels below in order.
- v159 Speaking: below B1, Shadowing (current study level) first/default, B1 Exam tasks second as goal; at B1 Exam tasks first.
- v160 (owner): XP quest lines removed from Profile detail too (Home already v156).
- v161 (owner): Weekly test is a Today task only when its 6-lesson block is complete and test not taken (dueWeeklyTest, earliest due); otherwise Today shows Next lesson · Day N, no test row (More/Progress links gated too).
- v162 (owner): Profile review — % lessons label, unique menu icons, Questions in Track, Plan group renamed More, detail back link, labelled streak/freeze/level chips (plain case), capitalised tiles, heatmap fits 393px (10px cells, month labels never collide, current week visible), badges tap to see name, Details duplicate buttons/giant Continue removed, Settings loose sentence into Backup, Account Save primary, System theme preview dots no longer overlap Aa, backup buttons equal grid, profile name text colour in Nacht. Lesson marked complete adds its words to Learning in Cards (enrolledBy lesson, step 0, due tomorrow, no duplicates, quiz-scored words keep state; same-day first quiz still scores). Today tasks audit: lesson done today checks off (planned count by pace), light-day badge, Cards paused/due/done/nothing-due states, weekly test due only block complete + taken-today done state, misleading +20 XP labels removed (cards/test XP varies), all-complete resume goes to Exam, active-days uses local dates.
- v163 Grammar/Verbs (owner): Grammar by weeks (Week N = 6 days, item subheading Day N · lesson) with multi-select level tabs A1/A2/B1/Exam (default current study level); Verbs = all wordlist verbs (453, Einbürgerungstest section excluded) with per-level/category counts + multi-select filters, Show more paging.
- v164 (owner): Today tasks = Lesson · Day N, Cards, Test · Weekly test N only when weekly test due; clear Done badge + check. Cards done today hides Resume/paused and due rows (Done wins). Card/verb-study redesign still mock-only, not shipped.
- v165 (owner): Today Lesson done shows last completed lesson today (lessonHistory, redone excluded) and opens its lesson tree, not next lesson; planned lesson count from study-plan pace (lessonsPerDay rounded, not days.length near course end), remaining shown as "N left" when >1; Home progress label "Progress A1" (current level, no arrow); XP today as subheading below Today tasks.

- v166 (owner): Profile tab adds Time spent · 14 days bars + total + Target min/day; Home More section removed entirely (also-today/pace/neighbours/timer/tests-mocks) and Light day feature/label removed (legacy lightDays data kept in store for compat, no UI). Time tracked from active lesson study only (lesson route, visible, interacted <90s).
- v167 (owner): XP tracking removed everywhere (streak + time spent only); declutter 1-6 (Resume duplicate, XP/Day counters, Profile detail page, Minutes copies, Stats merged into Progress, badges/heatmap once).
- v168 (owner): Today lesson task shows no "(done today)" text — Lesson · Day N + Done badge only (smoke guard).
- v169 (owner): Watch out box only for strong traps (careful/watch out/do-not-confuse-or-use/never use/trap/"not X!") — 16/156 lessons; ordinary always/only/must/note/remember/irregular sentences stay in explanation.
- v170 (owner): derwortschatz list design in Profile Words + Verbs lists only (.list-card: collapsed emoji+word+meaning, expanded type/category/article badges + level, label/value meta rows Plural/Perfekt/Example+translation/💡 Note, Listen/Example audio pill, no italic); Cards flip + lesson Words unchanged. Verbs level/category selectors hidden behind Filter button (count badge). Conjugation cells one line smaller. Perfekt + 💡 note derived for every verb (strong-participle map + rules, sein/haben) so expanded verb never missing them.
- v171-v173 (owner): Force reload hard 2.5s deadline (never hangs on iOS SW/cache); Today always shows Lesson/Cards/Test (Test gated, "After Day N" when not due) and SW exact-match versioned assets + network-first navigation (ignoreSearch served stale Home); Home stats = "1 day streak" · "0/30 min learned today" · "0/10 words today" (words = distinct words scored today, lesson Words + Cards, capped at 10).
- v174 (owner): Profile card tap opens details (#/profile/details: streak, lessons done, words learned learning/mastered, time spent total + 14 days, activity heatmap, recent, Continue; motivating plain line, no gimmicks); name/avatar tap opens account edit (#/settings/account, Account open, name focused).
- v175 (owner): Home Resume today's lesson card restored after Progress, before Today tasks (supersedes v167 declutter removal; Today Lesson row stays).
- v176 (owner): Time spent only in Profile card details (#/profile/details), removed from Profile tab main; details has NO back button, designed like Profile page (Profile title + header card, Profile tab active; navMap profile fix); Activity folded (tap to expand heatmap + Recent).
- v177 (owner): Account + Your profile duplicate fields merged into one Settings Profile section — one Name (Save writes full name to user + first name to settings), one Email (cloud sign-in reuses it, password only), gender/nationality/city/age/preview, one Save profile + Sign out. No separate Account/Your profile accordions.
- v178 (owner): Settings -> Lesson sections toggles (Words/Grammar/Dialogue/Exercises/Listening/Speaking & Writing; Intro+Finish always on, at least one learning section on). Tree/list/counts/NEXT/Resume/Today use enabled steps only; Intro Done and Skip jump to next enabled; opening a disabled step redirects to next enabled; Finish completes enabled steps only, disabled never block lesson completion. settings.lessonSections, migrate-merged. Plan lives in Profile tab (More -> Study plan), not Settings (plan summary/button removed from Settings).

- v179 (owner): Progress page removed; Levels/Scores/Mistakes folded into Profile card details, legacy #/progress + #/stats redirect there, badges dropped. Profile tab menu emoji+text labels.

- v182 (owner): Continue \u00b7 Day N primary on Profile tab main (below profile card), not only in Profile details; Edit account stays name/avatar tap.

- v183 (owner): Finish card/step removed entirely (tree/list/counts = Intro + enabled learning sections only; Blocks checkboxes, confidence rating, manual Mark complete gone; Note & question moved to Intro). Lesson auto-completes when every enabled section is done — in completeStep for the last section, and lessonStepState auto-completes legacy all-done-but-Finish / sections-turned-off state; words join Cards as before. Skip on last section returns to tree; legacy step/7 clamps to last section. Tap to flip/back hint text removed from Cards (aria-label kept).

- v184 (owner): Continue \u00b7 Day N removed from Profile details / list view; kept on Profile tab main only (below profile card). Edit account stays at details bottom.
- v189 (owner): Cards home = two buttons Study (new words) / Review (due, else learning practice), counts as sublabels; paused session resumes from its own button ("Paused · N left"); Resume button and "No reviews due today"/"New words paused" texts removed.
- v190 (owner): Cards Study/Review paused sublabel is just "N left" (no Paused word).

- v191 (owner): English-first learn card in Cards + lesson Words (shared drawLearn): front emoji centered + English only; flipped emoji centered, German hero, type top-left / level top-right corners (flipped only), verb conjugation columns no boxes, muted Plural/Perfekt, centered example + translation (no italic/yellow line), \U0001F4A1 note, \U0001F50A Listen | \U0001F50A Example one shared background; verb Listen speaks all forms.
- v191 listings: Words/Verbs expanded meaning bigger, no level badge in listings (level only on flipped card corner), 🔊 Listen/Example, bookmark icon after audio. Cards section removed from lessons (Cards tab + Words SRS stay). Audit fixed stale dynamic asset stamps (wordbank/exam follow APP_VERSION) + syntax-error guard in smoke.
- v193 (owner): Cards Study "10 new words" = random draw from the full word list filtered to the current study level (Words-browsing pool; Einbürgerungstest section stays out) — NOT current lesson and no bookmark/custom-first selection (supersedes v111 Cards new-word order). Enrolled/in-session words skipped; daily cap 10 + Study more random batch unchanged; lesson Words unchanged. Cards compact: card height min(400px, 100dvh-384px) so Next + I already know this stay visible above tab bar.
- v194 (owner): Words listing audio footer same as Verbs — 🔊 Listen | 🔊 Example | bookmark only (note button removed from listing footer; note data/editor elsewhere kept).
- v195 (owner): Cards studying header removed (no Cards title / Study label in session; progress + Pause only). Pause returns to Cards home (Study/Review), session saved/resumable.

- v196 (owner): Cards studying — Pause button removed, left **Cards** button
  (saves session, back to Cards home, Study/Review resumes "N left"); no
  Paused toast. Quiz progress bar drops on a wrong answer: progress =
  cleared / (words + wrong answers still to re-clear), wrongByKey persisted
  in session, bar repaints immediately on answer, finished quiz = 100%.
  Next (learn + feedback) stops audio.
- v197 (owner): "I already know this" button removed from learn cards (Cards + lesson Words); Next only.
- v198 (owner): search removed from Lessons tab (level tabs + status filter stay).
