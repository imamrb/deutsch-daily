/* Deutsch Daily — Exam Simulator v1 data (original tasks, written fresh;
   format modelled on telc Deutsch B1 and DTZ, not copied from either).
   Loaded as window.DD_EXAM; also require()-able in Node for validation.

   Schema (per mode): { id, label, level, description, passSummary,
     scoring, sections: [ reading, listening, language, writing, speaking ] }
   Section: { id, title, titleDe, practiceMinutes, realExam:{label,note},
     instructions, advice, ...payload }
   Payloads:
     reading:   texts[]  { id, title, body ("\n\n" = paragraph break),
                  items[] { id, type:"mcq"|"true-false", q, options[], answer, explain } }
     listening: clips[]  { id, title, script (TTS text, "Name:" = speaker),
                  items[] (same item shape) }
     language:  cloze    { title, passage (gaps written "(1) ___"),
                  items[] { id, gap, q, options[], answer, explain } }
     writing:   task     { title, situation, prompt, points[],
                  targetWords:{min,max}, checklist[] {id,label},
                  usefulPhrases[] (show only after finishing) }
     speaking:  parts[]  { id, teil, title, task, points[],
                  pictureDescription? (DTZ Teil 2), prepSeconds, speakSeconds,
                  partnerNote }
   Shared: DD_EXAM.rubric (speaking self-rating, scale 1-5 per criterion),
   DD_EXAM.writingScoring (checklist vs word-count weights).
   Honesty notes for the UI: listening is device TTS (not recorded exam
   audio, replay allowed but counted); writing/speaking scores are
   self-assessments, so predictions are estimates, never guarantees. */
(function (global) {
  "use strict";

  var RUBRIC = [
    { id: "fluency", label: "Fluency", labelDe: "Flüssigkeit",
      anchors: { 1: "Long pauses, sentences often unfinished", 3: "Speaks in connected sentences with some pauses", 5: "Flows naturally, pauses only to think of ideas" } },
    { id: "vocabulary", label: "Vocabulary", labelDe: "Wortschatz",
      anchors: { 1: "Only very basic words, often stuck", 3: "Enough words for everyday topics, some repetition", 5: "Varied words, can paraphrase when a word is missing" } },
    { id: "grammar", label: "Grammar", labelDe: "Grammatik",
      anchors: { 1: "Errors often block understanding", 3: "Simple sentences mostly correct, errors in complex ones", 5: "Mostly correct, including subordinate clauses" } },
    { id: "pronunciation", label: "Pronunciation", labelDe: "Aussprache",
      anchors: { 1: "Hard to understand even for patient listeners", 3: "Understandable, clear accent is fine", 5: "Clear and easy to follow throughout" } },
    { id: "task", label: "Task completion", labelDe: "Aufgabe erfüllt",
      anchors: { 1: "Most points missing or off topic", 3: "All points covered, some briefly", 5: "All points covered with reasons and examples" } }
  ];

  var EXAM = {
    version: 1,
    rubric: RUBRIC,
    /* Writing % = checklist share * 0.7 + word-count share * 0.3.
       Word-count share: 1.0 inside targetWords, proportional below min,
       gently reduced above max (never below 0.6 for length alone). */
    writingScoring: { checklistWeight: 0.7, wordCountWeight: 0.3 },
    /* Speaking % = sum of rubric values / (5 * criteria) * 100,
       so an average of 3 ("B1-ish" anchor) = 60%, the pass line. */
    prediction: { likelyMinPct: 67, borderlineMinPct: 52,
      note: "Applied to the weaker of written/oral (telc) or written/speaking (DTZ): >=67 likely, 52-66 borderline, <52 not yet." },

    modes: {
      telc: {
        id: "telc", label: "telc Deutsch B1", level: "B1",
        description: "Scaled practice version of the telc B1 exam: same five parts and scoring, fewer tasks and shorter timers than the real exam.",
        passSummary: "Written part max 225 points, pass from 135. Oral part max 75 points, pass from 45. Both parts must be passed.",
        scoring: {
          type: "points",
          written: { max: 225, pass: 135,
            sectionPoints: { reading: 75, listening: 75, language: 30, writing: 45 } },
          oral: { max: 75, pass: 45, sections: ["speaking"] },
          note: "Each section % is mapped onto its real telc point value (e.g. 80% reading = 60 of 75 points)."
        },
        sections: [
          {
            id: "reading", title: "Reading", titleDe: "Leseverstehen",
            practiceMinutes: 12,
            realExam: { label: "90 minutes together with Sprachbausteine",
              note: "In the real exam, reading and language elements share one 90-minute block." },
            instructions: "Read both texts and answer the questions. There is one correct answer per question.",
            advice: "Read the questions first, then scan the text for names, dates and numbers. Practise with notices and formal letters — telc loves both.",
            texts: [
              {
                id: "telc-read-1", title: "Reparieren statt wegwerfen: Reparaturtreff in der Stadtteilbibliothek",
                body: "Jeden zweiten Samstag im Monat verwandelt sich die Stadtteilbibliothek am Ostkreuz in eine kleine Werkstatt. Von 10 bis 13 Uhr helfen ehrenamtliche Reparatur-Expertinnen und -Experten den Besucherinnen und Besuchern, kaputte Dinge wieder in Ordnung zu bringen: Fahrräder, Lampen, kleine Küchengeräte und Kleidung mit Löchern oder kaputten Reißverschlüssen.\n\nDie Teilnahme ist kostenlos, eine Spende für Kaffee und Material ist aber willkommen. Wer kommen möchte, sollte sich vorher online oder direkt in der Bibliothek anmelden, weil die Plätze begrenzt sind. Ersatzteile wie Fahrradschläuche oder Knöpfe müssen die Besucher selbst mitbringen; einfache Schrauben und Kleber gibt es vor Ort.\n\nNicht repariert werden große Elektrogeräte wie Waschmaschinen und Handys mit kaputtem Display — dafür fehlt dem Team die Technik. „Unser Ziel ist, dass die Leute lernen, ihre Sachen selbst zu reparieren“, sagt Organisatorin Petra Lindner. „Beim nächsten Mal können sie es dann allein.“",
                items: [
                  { id: "telc-r1-1", type: "mcq", q: "Wann findet der Reparaturtreff statt?",
                    options: ["Jeden Samstag von 10 bis 13 Uhr", "Jeden zweiten Samstag im Monat, 10 bis 13 Uhr", "Jeden zweiten Sonntag im Monat, 10 bis 13 Uhr"],
                    answer: "Jeden zweiten Samstag im Monat, 10 bis 13 Uhr",
                    explain: "„Jeden zweiten Samstag im Monat … Von 10 bis 13 Uhr“." },
                  { id: "telc-r1-2", type: "mcq", q: "Was müssen die Besucher selbst mitbringen?",
                    options: ["Kaffee und Material", "Einfache Schrauben und Kleber", "Ersatzteile wie Fahrradschläuche oder Knöpfe"],
                    answer: "Ersatzteile wie Fahrradschläuche oder Knöpfe",
                    explain: "Ersatzteile müssen Besucher selbst mitbringen; Schrauben und Kleber gibt es vor Ort." },
                  { id: "telc-r1-3", type: "true-false", q: "Die Teilnahme am Reparaturtreff kostet fünf Euro.",
                    options: ["Richtig", "Falsch"], answer: "Falsch",
                    explain: "Die Teilnahme ist kostenlos; eine Spende ist nur willkommen." },
                  { id: "telc-r1-4", type: "mcq", q: "Warum sollte man sich vorher anmelden?",
                    options: ["Weil die Plätze begrenzt sind", "Weil man sonst Eintritt zahlen muss", "Weil die Bibliothek samstags geschlossen ist"],
                    answer: "Weil die Plätze begrenzt sind",
                    explain: "„…sollte sich vorher … anmelden, weil die Plätze begrenzt sind.“" }
                ]
              },
              {
                id: "telc-read-2", title: "Mitteilung der Hausverwaltung",
                body: "Sehr geehrte Mieterinnen und Mieter,\n\nab Montag, dem 4. Mai, wird unser Innenhof neu gestaltet. Die Arbeiten dauern voraussichtlich drei Wochen. In dieser Zeit kann es werktags zwischen 8 und 16 Uhr laut werden. Wir bitten um Ihr Verständnis.\n\nWichtig: Bitte entfernen Sie Ihre Fahrräder bis Sonntag, den 3. Mai, aus dem Hof. Fahrräder, die danach noch dort stehen, werden in den Keller gebracht. Die Mülltonnen stehen während der Bauzeit vor dem Haus in der Lindenstraße, nicht wie sonst im Hof.\n\nNach den Arbeiten gibt es im Hof neue Sitzbänke und einen kleinen Spielplatz. Wenn Sie Fragen haben, erreichen Sie Frau Demir von der Hausverwaltung montags und donnerstags von 9 bis 12 Uhr unter der Nummer 030 / 44 55 66.\n\nMit freundlichen Grüßen\nIhre Hausverwaltung",
                items: [
                  { id: "telc-r2-1", type: "mcq", q: "Bis wann müssen die Fahrräder aus dem Hof entfernt werden?",
                    options: ["Bis Montag, den 4. Mai", "Bis Sonntag, den 3. Mai", "Innerhalb von drei Wochen"],
                    answer: "Bis Sonntag, den 3. Mai",
                    explain: "„Bitte entfernen Sie Ihre Fahrräder bis Sonntag, den 3. Mai, aus dem Hof.“" },
                  { id: "telc-r2-2", type: "true-false", q: "Während der Bauzeit stehen die Mülltonnen im Hof.",
                    options: ["Richtig", "Falsch"], answer: "Falsch",
                    explain: "Die Mülltonnen stehen während der Bauzeit vor dem Haus in der Lindenstraße." },
                  { id: "telc-r2-3", type: "mcq", q: "Was passiert mit Fahrrädern, die nach dem 3. Mai noch im Hof stehen?",
                    options: ["Sie werden weggeworfen", "Sie werden in den Keller gebracht", "Sie werden verkauft"],
                    answer: "Sie werden in den Keller gebracht",
                    explain: "„Fahrräder, die danach noch dort stehen, werden in den Keller gebracht.“" },
                  { id: "telc-r2-4", type: "mcq", q: "Wann kann man Frau Demir telefonisch erreichen?",
                    options: ["Jeden Werktag von 8 bis 16 Uhr", "Montags und donnerstags von 9 bis 12 Uhr", "Nur am Wochenende"],
                    answer: "Montags und donnerstags von 9 bis 12 Uhr",
                    explain: "Frau Demir ist montags und donnerstags von 9 bis 12 Uhr erreichbar." }
                ]
              }
            ]
          },
          {
            id: "listening", title: "Listening", titleDe: "Hörverstehen",
            practiceMinutes: 10,
            realExam: { label: "about 30 minutes",
              note: "In the real exam you hear recordings, usually once or twice depending on the task. Here your device reads the text aloud; replays are allowed but counted." },
            instructions: "Listen to each dialogue and answer the questions. Try to answer after one play, like in the real exam.",
            advice: "Before you press play, read the questions and guess what information you need: a time, a place, a reason. Numbers and changes (\"nicht X, sondern Y\") are classic telc traps.",
            clips: [
              {
                id: "telc-listen-1", title: "Am Bahnhof",
                script: "Lena: Entschuldigung, ich suche den Zug nach Hamburg. Auf meiner Fahrkarte steht Gleis sieben, Abfahrt zehn Uhr dreißig. Aber auf der Anzeigetafel steht der Zug nicht.\nMitarbeiter: Einen Moment, bitte. Ja, der Zug nach Hamburg hat heute leider Verspätung, ungefähr zwanzig Minuten. Und er fährt nicht von Gleis sieben, sondern von Gleis zwölf ab.\nLena: Oh je. Ich muss in Hamburg umsteigen, mein Anschlusszug fährt um vierzehn Uhr fünfzehn. Schaffe ich das noch?\nMitarbeiter: Normalerweise schon. Die Fahrt dauert knapp zwei Stunden. Sie kommen also gegen dreizehn Uhr in Hamburg an. Das reicht.\nLena: Gut, danke. Und wo ist Gleis zwölf?\nMitarbeiter: Gehen Sie hier die Treppe hoch und dann nach rechts. Gleis zwölf ist ganz hinten.",
                items: [
                  { id: "telc-l1-1", type: "mcq", q: "Warum steht Lenas Zug nicht auf der Anzeigetafel?",
                    options: ["Er ist schon abgefahren", "Er hat Verspätung und fährt von einem anderen Gleis", "Er fährt heute gar nicht"],
                    answer: "Er hat Verspätung und fährt von einem anderen Gleis",
                    explain: "Der Zug hat ca. 20 Minuten Verspätung und fährt von Gleis 12 statt Gleis 7." },
                  { id: "telc-l1-2", type: "mcq", q: "Von welchem Gleis fährt der Zug nach Hamburg ab?",
                    options: ["Gleis sieben", "Gleis zwölf", "Gleis zwei"],
                    answer: "Gleis zwölf",
                    explain: "„…er fährt nicht von Gleis sieben, sondern von Gleis zwölf ab.“" },
                  { id: "telc-l1-3", type: "true-false", q: "Lena wird ihren Anschlusszug in Hamburg wahrscheinlich verpassen.",
                    options: ["Richtig", "Falsch"], answer: "Falsch",
                    explain: "Sie kommt gegen 13 Uhr an, der Anschluss fährt um 14:15 Uhr — das reicht." },
                  { id: "telc-l1-4", type: "mcq", q: "Wie kommt Lena zu Gleis zwölf?",
                    options: ["Treppe hoch und dann nach rechts", "Treppe runter und dann nach links", "Geradeaus durch die Halle"],
                    answer: "Treppe hoch und dann nach rechts",
                    explain: "„Gehen Sie hier die Treppe hoch und dann nach rechts.“" }
                ]
              },
              {
                id: "telc-listen-2", title: "Termin beim Zahnarzt",
                script: "Praxis: Zahnarztpraxis Dr. Sommer, guten Tag. Was kann ich für Sie tun?\nHerr Yilmaz: Guten Tag, mein Name ist Yilmaz. Ich habe am Donnerstag um neun Uhr einen Termin bei Frau Dr. Sommer. Leider kann ich da nicht kommen, weil ich beruflich nach München fahren muss. Kann ich den Termin verschieben?\nPraxis: Natürlich. Wie wäre es am Freitag um elf Uhr dreißig?\nHerr Yilmaz: Am Freitag arbeite ich bis zwölf. Geht es vielleicht am Nachmittag?\nPraxis: Am Freitagnachmittag ist leider alles voll. Aber am Montag um acht Uhr fünfzehn wäre noch etwas frei.\nHerr Yilmaz: Montag acht Uhr fünfzehn passt mir gut. Vielen Dank!\nPraxis: Gern geschehen. Bitte bringen Sie Ihre Versichertenkarte mit. Auf Wiederhören, Herr Yilmaz.",
                items: [
                  { id: "telc-l2-1", type: "mcq", q: "Warum kann Herr Yilmaz am Donnerstag nicht kommen?",
                    options: ["Er ist krank", "Er muss beruflich nach München fahren", "Er hat den Termin vergessen"],
                    answer: "Er muss beruflich nach München fahren",
                    explain: "„…weil ich beruflich nach München fahren muss.“" },
                  { id: "telc-l2-2", type: "mcq", q: "Warum passt der Freitag um 11:30 Uhr nicht?",
                    options: ["Herr Yilmaz arbeitet bis zwölf Uhr", "Die Praxis ist freitags geschlossen", "Herr Yilmaz ist dann in München"],
                    answer: "Herr Yilmaz arbeitet bis zwölf Uhr",
                    explain: "„Am Freitag arbeite ich bis zwölf.“" },
                  { id: "telc-l2-3", type: "mcq", q: "Wann ist der neue Termin?",
                    options: ["Freitag um 11:30 Uhr", "Montag um 8:15 Uhr", "Donnerstag um 9:00 Uhr"],
                    answer: "Montag um 8:15 Uhr",
                    explain: "„Am Montag um acht Uhr fünfzehn wäre noch etwas frei.“ — „passt mir gut.“" },
                  { id: "telc-l2-4", type: "true-false", q: "Herr Yilmaz soll seine Versichertenkarte mitbringen.",
                    options: ["Richtig", "Falsch"], answer: "Richtig",
                    explain: "„Bitte bringen Sie Ihre Versichertenkarte mit.“" }
                ]
              }
            ]
          },
          {
            id: "language", title: "Language elements", titleDe: "Sprachbausteine",
            practiceMinutes: 8,
            realExam: { label: "90 minutes together with reading",
              note: "In the real exam, Sprachbausteine (two cloze texts, 10 gaps each) shares the 90-minute block with reading. This practice version has one text with 10 gaps." },
            instructions: "Choose the correct word for each gap in the e-mail. Only one answer fits grammatically and logically.",
            advice: "Check the verb position: after weil/obwohl/dass goes the verb to the end; after deshalb/trotzdem the verb comes second. That one rule solves half the gaps.",
            cloze: {
              title: "E-Mail an eine Sprachschule",
              passage: "Sehr geehrte Frau Berger,\n\nich schreibe Ihnen, (1) ___ ich mich für den Abendkurs „Deutsch im Beruf“ interessiere. Der Kurs findet zweimal pro Woche statt, (2) ___ montags und mittwochs. Ich arbeite bis 17 Uhr, (3) ___ kann ich erst um 18 Uhr in der Schule sein. Ist das ein Problem?\n\nKönnten Sie mir sagen, (4) ___ der nächste Kurs beginnt? Und ich möchte gern wissen, (5) ___ noch Plätze frei sind. Die Kursgebühr kann ich (6) ___ Überweisung bezahlen.\n\nFalls der Kurs schon voll ist: (7) ___ Sie mich bitte auf die Warteliste setzen? Ich habe schon einen A2-Kurs gemacht, (8) ___ ich noch einige Probleme mit der Grammatik habe. Das Zertifikat brauche ich, (9) ___ mich bei einer neuen Firma zu bewerben.\n\nIch freue mich (10) ___ Ihre Antwort.\n\nMit freundlichen Grüßen\nDeniz Kaya",
              items: [
                { id: "telc-g-1", gap: 1, q: "Lücke 1: ich schreibe Ihnen, ___ ich mich … interessiere.",
                  options: ["weil", "denn", "obwohl"], answer: "weil",
                  explain: "Verb am Ende (interessiere) → weil." },
                { id: "telc-g-2", gap: 2, q: "Lücke 2: zweimal pro Woche, ___ montags und mittwochs.",
                  options: ["nämlich", "trotzdem", "deshalb"], answer: "nämlich",
                  explain: "Nämlich erklärt/genauer: montags und mittwochs." },
                { id: "telc-g-3", gap: 3, q: "Lücke 3: Ich arbeite bis 17 Uhr, ___ kann ich erst um 18 Uhr da sein.",
                  options: ["deshalb", "aber", "weil"], answer: "deshalb",
                  explain: "Folge + Verb an Position 2 (kann ich) → deshalb." },
                { id: "telc-g-4", gap: 4, q: "Lücke 4: Könnten Sie mir sagen, ___ der nächste Kurs beginnt?",
                  options: ["wann", "ob", "dass"], answer: "wann",
                  explain: "Frage nach der Zeit → wann." },
                { id: "telc-g-5", gap: 5, q: "Lücke 5: Ich möchte wissen, ___ noch Plätze frei sind.",
                  options: ["ob", "wenn", "als"], answer: "ob",
                  explain: "Ja/Nein-Frage als Nebensatz → ob." },
                { id: "telc-g-6", gap: 6, q: "Lücke 6: Die Gebühr kann ich ___ Überweisung bezahlen.",
                  options: ["per", "auf", "zu"], answer: "per",
                  explain: "Feste Verbindung: per Überweisung." },
                { id: "telc-g-7", gap: 7, q: "Lücke 7: ___ Sie mich bitte auf die Warteliste setzen?",
                  options: ["Könnten", "Wären", "Hätten"], answer: "Könnten",
                  explain: "Höfliche Bitte: Könnten Sie … setzen?" },
                { id: "telc-g-8", gap: 8, q: "Lücke 8: Ich habe einen A2-Kurs gemacht, ___ ich noch Probleme mit der Grammatik habe.",
                  options: ["obwohl", "weil", "denn"], answer: "obwohl",
                  explain: "Gegensatz + Verb am Ende → obwohl." },
                { id: "telc-g-9", gap: 9, q: "Lücke 9: Das Zertifikat brauche ich, ___ mich zu bewerben.",
                  options: ["um", "ohne", "statt"], answer: "um",
                  explain: "Ziel/Absicht: um … zu + Infinitiv." },
                { id: "telc-g-10", gap: 10, q: "Lücke 10: Ich freue mich ___ Ihre Antwort.",
                  options: ["auf", "über", "für"], answer: "auf",
                  explain: "Sich freuen auf = Zukunft; sich freuen über = schon passiert." }
              ]
            }
          },
          {
            id: "writing", title: "Writing", titleDe: "Schriftlicher Ausdruck",
            practiceMinutes: 15,
            realExam: { label: "30 minutes",
              note: "In the real exam you write one formal e-mail/letter covering four content points." },
            instructions: "Write a formal e-mail. Cover all four points. The score is an honest self-check: checklist plus word count — nobody corrects your grammar here.",
            advice: "Use the four points as four short paragraphs. Formal greeting, one clear request, formal closing — that structure alone earns points in the real exam.",
            task: {
              title: "Kurswechsel in der Sprachschule",
              situation: "Sie besuchen einen Deutschkurs am Abend (montags und mittwochs, 18–20 Uhr). Ihre Arbeitszeiten haben sich geändert: Sie arbeiten jetzt bis 19 Uhr und können nicht mehr kommen. In der Schule gibt es auch einen Kurs am Samstagvormittag.",
              prompt: "Schreiben Sie eine E-Mail an die Sprachschule (Frau Berger).",
              points: [
                "Erklären Sie, warum Sie den Abendkurs nicht mehr besuchen können.",
                "Fragen Sie, ob Sie in den Samstagskurs wechseln können.",
                "Fragen Sie, ob der Samstagskurs mehr kostet.",
                "Bitten Sie um eine schriftliche Bestätigung."
              ],
              targetWords: { min: 70, max: 130 },
              checklist: [
                { id: "telc-w-points", label: "All four content points are covered" },
                { id: "telc-w-formal", label: "Formal greeting (Sehr geehrte Frau Berger,) and closing (Mit freundlichen Grüßen)" },
                { id: "telc-w-connectors", label: "At least three connectors used (weil, deshalb, aber, außerdem …)" },
                { id: "telc-w-verbs", label: "Verb position checked: verb second in main clauses, verb at the end after weil/dass" },
                { id: "telc-w-polite", label: "Polite request forms used (Könnten Sie …? / Ich würde gern …)" }
              ],
              usefulPhrases: [
                "Sehr geehrte Frau Berger,",
                "Leider haben sich meine Arbeitszeiten geändert, sodass ich …",
                "Wäre es möglich, in den Samstagskurs zu wechseln?",
                "Könnten Sie mir bitte schriftlich bestätigen, dass …?",
                "Mit freundlichen Grüßen"
              ]
            }
          },
          {
            id: "speaking", title: "Speaking", titleDe: "Mündliche Prüfung",
            practiceMinutes: 12,
            realExam: { label: "about 15 minutes, plus 20 minutes preparation",
              note: "In the real exam you speak with a partner and two examiners. Here you record yourself solo — imagine your partner's answers and keep talking." },
            instructions: "Three parts: plan together, present a topic, discuss a statement. Use the prep timer, then speak for the full speaking time. Afterwards, rate yourself honestly with the rubric.",
            advice: "Examiners reward talking, not perfection. If a word is missing, describe it (\"das Ding, mit dem man …\") instead of stopping.",
            parts: [
              {
                id: "telc-s-1", teil: 1, title: "Teil 1 — Etwas gemeinsam planen",
                task: "Ihre Kollegin Marta verlässt die Firma. Planen Sie mit Ihrem Partner / Ihrer Partnerin eine kleine Abschiedsfeier im Büro.",
                points: ["Wann soll die Feier sein?", "Wo findet sie statt?", "Was gibt es zu essen und zu trinken?", "Welches Geschenk kaufen Sie gemeinsam?", "Wer lädt die anderen Kollegen ein?"],
                prepSeconds: 60, speakSeconds: 180,
                partnerNote: "Solo practice: make a suggestion, react to an imagined answer (\"Gute Idee, aber …\"), and agree on each point out loud."
              },
              {
                id: "telc-s-2", teil: 2, title: "Teil 2 — Thema präsentieren: Online einkaufen",
                task: "Präsentieren Sie das Thema „Online einkaufen“. Sprechen Sie über alle vier Punkte.",
                points: ["Ihre eigenen Erfahrungen mit Online-Shopping", "Vorteile und Nachteile", "Wie ist die Situation in Ihrem Heimatland?", "Ihre Meinung: Wird es in Zukunft noch Geschäfte in der Stadt geben?"],
                prepSeconds: 120, speakSeconds: 180,
                partnerNote: "Structure helps: „Zuerst möchte ich über … sprechen. Ein Vorteil ist …, ein Nachteil dagegen … Zum Schluss …“"
              },
              {
                id: "telc-s-3", teil: 3, title: "Teil 3 — Diskussion",
                task: "Diskutieren Sie mit Ihrem Partner / Ihrer Partnerin über diese Aussage: „Kinder sollten erst ab 14 Jahren ein eigenes Smartphone bekommen.“",
                points: ["Sind Sie dafür oder dagegen? Warum?", "Welche Vorteile und Nachteile sehen Sie?", "Geben Sie ein Beispiel aus Ihrem Leben oder Ihrem Heimatland."],
                prepSeconds: 60, speakSeconds: 180,
                partnerNote: "Solo practice: state your opinion, then argue the other side for 30 seconds (\"Man könnte aber auch sagen, dass …\") before your conclusion."
              }
            ]
          }
        ]
      },

      dtz: {
        id: "dtz", label: "DTZ (Deutsch-Test für Zuwanderer)", level: "B1",
        description: "Scaled practice version of the DTZ: same parts as the real test, fewer tasks and shorter timers. The DTZ result is graded A2 or B1 per part.",
        passSummary: "You need B1 in the speaking part and B1 overall: strong writing cannot compensate for a weak speaking result, and vice versa. Here, 60% stands for the B1 line in each part.",
        scoring: {
          type: "gate",
          written: { sections: ["reading", "listening", "language", "writing"],
            sectionWeights: { reading: 25, listening: 25, language: 25, writing: 25 }, passPct: 60 },
          speaking: { passPct: 60, gate: true },
          note: "Written % is the average of the four written sections. Speaking is a gate: below 60% there, the prediction cannot be 'likely' however good the written part is."
        },
        sections: [
          {
            id: "reading", title: "Reading", titleDe: "Lesen",
            practiceMinutes: 12,
            realExam: { label: "45 minutes together with Sprachbausteine",
              note: "In the real DTZ, reading and language elements share one 45-minute block." },
            instructions: "Read both texts and answer the questions. There is one correct answer per question.",
            advice: "DTZ texts are everyday life: notices, letters from offices and schools. Underline who, when, where and what you must do — that is usually the question.",
            texts: [
              {
                id: "dtz-read-1", title: "Kostenloser Computerkurs im Nachbarschaftshaus",
                body: "Sie möchten lernen, wie man eine E-Mail schreibt, ein Formular im Internet ausfüllt oder ein Dokument ausdruckt? Dann kommen Sie zu unserem Computerkurs für Anfängerinnen und Anfänger!\n\nDer Kurs findet jeden Dienstag und Donnerstag von 14 bis 16 Uhr im Nachbarschaftshaus in der Sonnenallee 112 statt. Er beginnt am 7. April und dauert sechs Wochen. Die Teilnahme ist kostenlos, aber Sie müssen sich anmelden, weil es nur zwölf Plätze gibt. Eigene Computer müssen Sie nicht mitbringen — wir haben genug Geräte im Kursraum.\n\nAnmeldung im Büro des Nachbarschaftshauses (Montag bis Freitag, 9–13 Uhr) oder telefonisch unter 030 / 98 76 54. Fragen beantwortet Ihnen gern Frau Öztürk.",
                items: [
                  { id: "dtz-r1-1", type: "mcq", q: "Wann findet der Computerkurs statt?",
                    options: ["Montags und freitags, 9 bis 13 Uhr", "Dienstags und donnerstags, 14 bis 16 Uhr", "Jeden Tag von 14 bis 16 Uhr"],
                    answer: "Dienstags und donnerstags, 14 bis 16 Uhr",
                    explain: "„…jeden Dienstag und Donnerstag von 14 bis 16 Uhr…“ Die 9–13 Uhr sind die Bürozeiten." },
                  { id: "dtz-r1-2", type: "mcq", q: "Was muss man zum Kurs mitbringen?",
                    options: ["Einen eigenen Computer", "12 Euro Teilnahmegebühr", "Nichts — Geräte gibt es im Kursraum"],
                    answer: "Nichts — Geräte gibt es im Kursraum",
                    explain: "„Eigene Computer müssen Sie nicht mitbringen.“" },
                  { id: "dtz-r1-3", type: "true-false", q: "Man kann ohne Anmeldung zum Kurs kommen.",
                    options: ["Richtig", "Falsch"], answer: "Falsch",
                    explain: "Man muss sich anmelden, weil es nur zwölf Plätze gibt." },
                  { id: "dtz-r1-4", type: "mcq", q: "Wie lange dauert der Kurs?",
                    options: ["Sechs Wochen", "Sechs Monate", "Bis zum 7. April"],
                    answer: "Sechs Wochen",
                    explain: "„Er beginnt am 7. April und dauert sechs Wochen.“" }
                ]
              },
              {
                id: "dtz-read-2", title: "Brief von der Kita „Sonnenblume“",
                body: "Liebe Eltern,\n\nam Freitag, dem 19. Juni, machen wir mit den Kindern einen Ausflug in den Tierpark. Wir treffen uns um 8:30 Uhr in der Kita und sind gegen 15 Uhr zurück. Bitte geben Sie Ihrem Kind an diesem Tag ein Frühstück und eine Flasche Wasser mit. Die Kita-Küche bleibt an diesem Tag geschlossen, es gibt also kein Mittagessen in der Kita.\n\nDer Eintritt kostet 4 Euro pro Kind. Bitte geben Sie das Geld bis Mittwoch, den 17. Juni, bei den Erzieherinnen ab. Kinder, die nicht mitfahren, können an diesem Tag leider nicht in die Kita kommen, weil alle Erzieherinnen beim Ausflug sind.\n\nBei Fragen sprechen Sie uns gern an.\n\nIhr Kita-Team",
                items: [
                  { id: "dtz-r2-1", type: "mcq", q: "Was sollen die Kinder am 19. Juni mitbringen?",
                    options: ["Ein Frühstück und eine Flasche Wasser", "Ein Mittagessen aus der Kita-Küche", "Ein Spielzeug für den Tierpark"],
                    answer: "Ein Frühstück und eine Flasche Wasser",
                    explain: "„Bitte geben Sie Ihrem Kind … ein Frühstück und eine Flasche Wasser mit.“" },
                  { id: "dtz-r2-2", type: "true-false", q: "Am Ausflugstag gibt es Mittagessen in der Kita.",
                    options: ["Richtig", "Falsch"], answer: "Falsch",
                    explain: "Die Kita-Küche bleibt geschlossen; es gibt kein Mittagessen in der Kita." },
                  { id: "dtz-r2-3", type: "mcq", q: "Bis wann muss man die 4 Euro bezahlen?",
                    options: ["Bis Freitag, den 19. Juni", "Bis Mittwoch, den 17. Juni", "Am Morgen des Ausflugs um 8:30 Uhr"],
                    answer: "Bis Mittwoch, den 17. Juni",
                    explain: "„Bitte geben Sie das Geld bis Mittwoch, den 17. Juni, … ab.“" },
                  { id: "dtz-r2-4", type: "mcq", q: "Warum können Kinder, die nicht mitfahren, an diesem Tag nicht in die Kita kommen?",
                    options: ["Die Kita wird renoviert", "Alle Erzieherinnen sind beim Ausflug", "Die Küche ist geschlossen"],
                    answer: "Alle Erzieherinnen sind beim Ausflug",
                    explain: "„…weil alle Erzieherinnen beim Ausflug sind.“" }
                ]
              }
            ]
          },
          {
            id: "listening", title: "Listening", titleDe: "Hören",
            practiceMinutes: 10,
            realExam: { label: "about 25 minutes",
              note: "In the real DTZ you hear announcements, messages and dialogues, some once and some twice. Here your device reads the text aloud; replays are allowed but counted." },
            instructions: "Listen to each text and answer the questions. Try to answer after one play, like in the real exam.",
            advice: "DTZ listening is everyday life: announcements, appointments, prices. Listen for numbers, times and the words \"aber\", \"leider\" and \"statt\" — the answer often changes there.",
            clips: [
              {
                id: "dtz-listen-1", title: "Durchsage im Bürgeramt",
                script: "Achtung, eine Durchsage für alle Besucherinnen und Besucher des Bürgeramts. Wegen eines Computerproblems können wir heute leider keine neuen Personalausweise ausstellen. Alle anderen Termine finden normal statt.\nWer einen Termin für einen Personalausweis hat, bekommt von uns einen neuen Termin per Post. Sie müssen nichts tun.\nAußerdem: Der Warteraum im zweiten Stock ist heute geschlossen. Bitte warten Sie im Erdgeschoss, bis Ihre Nummer aufgerufen wird.\nVielen Dank für Ihr Verständnis.",
                items: [
                  { id: "dtz-l1-1", type: "mcq", q: "Was geht heute im Bürgeramt nicht?",
                    options: ["Neue Personalausweise ausstellen", "Alle Termine wahrnehmen", "Im Erdgeschoss warten"],
                    answer: "Neue Personalausweise ausstellen",
                    explain: "Wegen eines Computerproblems gibt es heute keine neuen Personalausweise." },
                  { id: "dtz-l1-2", type: "mcq", q: "Was müssen Leute mit einem Termin für einen Personalausweis tun?",
                    options: ["Einen neuen Termin online machen", "Nichts — der neue Termin kommt per Post", "Morgen früh wiederkommen"],
                    answer: "Nichts — der neue Termin kommt per Post",
                    explain: "„Sie bekommen … einen neuen Termin per Post. Sie müssen nichts tun.“" },
                  { id: "dtz-l1-3", type: "true-false", q: "Der Warteraum im zweiten Stock ist heute offen.",
                    options: ["Richtig", "Falsch"], answer: "Falsch",
                    explain: "Der Warteraum im zweiten Stock ist heute geschlossen." },
                  { id: "dtz-l1-4", type: "mcq", q: "Wo sollen die Besucher warten?",
                    options: ["Im zweiten Stock", "Vor dem Gebäude", "Im Erdgeschoss"],
                    answer: "Im Erdgeschoss",
                    explain: "„Bitte warten Sie im Erdgeschoss, bis Ihre Nummer aufgerufen wird.“" }
                ]
              },
              {
                id: "dtz-listen-2", title: "Der Handwerker kommt",
                script: "Frau Ahmed: Guten Tag, hier ist Ahmed. In meiner Küche tropft der Wasserhahn, und unter dem Waschbecken ist alles nass. Kann jemand kommen und das reparieren?\nFirma: Guten Tag, Frau Ahmed. Natürlich. Unser Handwerker kann morgen Vormittag zwischen neun und elf Uhr kommen. Passt Ihnen das?\nFrau Ahmed: Morgen Vormittag arbeite ich leider. Geht es auch am Nachmittag, so ab fünfzehn Uhr?\nFirma: Am Nachmittag ist Herr Krüger schon bei einem anderen Kunden. Aber übermorgen früh um acht Uhr hätte er Zeit.\nFrau Ahmed: Übermorgen um acht ist gut. Da bin ich zu Hause. Was kostet die Reparatur ungefähr?\nFirma: Das kann ich am Telefon nicht genau sagen. Herr Krüger schaut sich das erst an und sagt Ihnen dann den Preis. Die Anfahrt kostet fünfundzwanzig Euro.\nFrau Ahmed: In Ordnung. Vielen Dank, bis übermorgen!",
                items: [
                  { id: "dtz-l2-1", type: "mcq", q: "Was ist das Problem in Frau Ahmeds Küche?",
                    options: ["Die Heizung ist kaputt", "Der Wasserhahn tropft", "Das Fenster geht nicht zu"],
                    answer: "Der Wasserhahn tropft",
                    explain: "„In meiner Küche tropft der Wasserhahn…“" },
                  { id: "dtz-l2-2", type: "mcq", q: "Warum geht morgen Vormittag nicht?",
                    options: ["Frau Ahmed arbeitet dann", "Der Handwerker ist krank", "Die Firma hat geschlossen"],
                    answer: "Frau Ahmed arbeitet dann",
                    explain: "„Morgen Vormittag arbeite ich leider.“" },
                  { id: "dtz-l2-3", type: "mcq", q: "Wann kommt der Handwerker?",
                    options: ["Morgen zwischen neun und elf Uhr", "Morgen ab fünfzehn Uhr", "Übermorgen um acht Uhr"],
                    answer: "Übermorgen um acht Uhr",
                    explain: "„Übermorgen um acht ist gut. Da bin ich zu Hause.“" },
                  { id: "dtz-l2-4", type: "true-false", q: "Die Reparatur kostet genau fünfundzwanzig Euro.",
                    options: ["Richtig", "Falsch"], answer: "Falsch",
                    explain: "25 Euro kostet nur die Anfahrt; den Reparaturpreis sagt der Handwerker vor Ort." }
                ]
              }
            ]
          },
          {
            id: "language", title: "Language elements", titleDe: "Sprachbausteine",
            practiceMinutes: 8,
            realExam: { label: "45 minutes together with reading",
              note: "In the real DTZ, Sprachbausteine shares the 45-minute block with reading. This practice version has one text with 10 gaps." },
            instructions: "Choose the correct word for each gap. Only one answer fits grammatically and logically.",
            advice: "Read the whole sentence before you choose. Articles and cases (beim, zum, der/die/das) are tested again and again in the DTZ.",
            cloze: {
              title: "Meine neue Wohnung",
              passage: "Seit März wohne ich in einer neuen Wohnung, (1) ___ in Berlin-Neukölln liegt. Nach dem Umzug musste ich mich innerhalb von zwei Wochen (2) ___ Bürgeramt anmelden. Zuerst habe ich online einen Termin gemacht, (3) ___ ich nicht lange warten wollte.\n\nDer Mitarbeiter war freundlich und hat mir erklärt, (4) ___ Unterlagen er braucht. Ich hatte meinen Pass dabei, (5) ___ meine Meldebescheinigung hatte ich vergessen. Deshalb musste ich am nächsten Tag noch einmal (6) ___. Das war ärgerlich, aber es ging schnell.\n\nJetzt ist alles fertig, und ich fühle mich in der neuen Wohnung sehr (7) ___. Meine Nachbarin hilft mir oft, (8) ___ ich sie brauche. Am Wochenende lade ich sie (9) ___ Kaffee ein. Ich hoffe, (10) ___ ich lange hier wohnen kann.",
              items: [
                { id: "dtz-g-1", gap: 1, q: "Lücke 1: eine neue Wohnung, ___ in Berlin-Neukölln liegt.",
                  options: ["die", "der", "das"], answer: "die",
                  explain: "Die Wohnung (feminin) → Relativpronomen die." },
                { id: "dtz-g-2", gap: 2, q: "Lücke 2: Ich musste mich ___ Bürgeramt anmelden.",
                  options: ["beim", "im", "zum"], answer: "beim",
                  explain: "Sich anmelden bei + Dativ: beim Bürgeramt." },
                { id: "dtz-g-3", gap: 3, q: "Lücke 3: Ich habe online einen Termin gemacht, ___ ich nicht lange warten wollte.",
                  options: ["weil", "denn", "trotzdem"], answer: "weil",
                  explain: "Grund + Verb am Ende (wollte) → weil." },
                { id: "dtz-g-4", gap: 4, q: "Lücke 4: Er hat mir erklärt, ___ Unterlagen er braucht.",
                  options: ["welche", "welcher", "welchem"], answer: "welche",
                  explain: "Die Unterlagen (Plural, Akkusativ) → welche." },
                { id: "dtz-g-5", gap: 5, q: "Lücke 5: Ich hatte meinen Pass dabei, ___ meine Meldebescheinigung hatte ich vergessen.",
                  options: ["aber", "sondern", "denn"], answer: "aber",
                  explain: "Gegensatz zwischen zwei Hauptsätzen → aber." },
                { id: "dtz-g-6", gap: 6, q: "Lücke 6: Deshalb musste ich am nächsten Tag noch einmal ___.",
                  options: ["hingehen", "hingegangen", "hingeht"], answer: "hingehen",
                  explain: "Nach musste steht der Infinitiv am Ende: hingehen." },
                { id: "dtz-g-7", gap: 7, q: "Lücke 7: Ich fühle mich in der neuen Wohnung sehr ___.",
                  options: ["wohl", "gern", "lieber"], answer: "wohl",
                  explain: "Feste Verbindung: sich wohl fühlen." },
                { id: "dtz-g-8", gap: 8, q: "Lücke 8: Meine Nachbarin hilft mir oft, ___ ich sie brauche.",
                  options: ["wenn", "als", "ob"], answer: "wenn",
                  explain: "Wiederholte Situation in der Gegenwart → wenn." },
                { id: "dtz-g-9", gap: 9, q: "Lücke 9: Am Wochenende lade ich sie ___ Kaffee ein.",
                  options: ["zum", "zu", "zur"], answer: "zum",
                  explain: "Einladen zu + Dativ: zu dem Kaffee → zum Kaffee." },
                { id: "dtz-g-10", gap: 10, q: "Lücke 10: Ich hoffe, ___ ich lange hier wohnen kann.",
                  options: ["dass", "ob", "wenn"], answer: "dass",
                  explain: "Nach hoffen steht ein dass-Satz mit Verb am Ende." }
              ]
            }
          },
          {
            id: "writing", title: "Writing", titleDe: "Schreiben",
            practiceMinutes: 15,
            realExam: { label: "30 minutes",
              note: "In the real DTZ you choose one of two writing tasks and cover the content points." },
            instructions: "Write a formal e-mail and cover all four points. The score is an honest self-check: checklist plus word count — nobody corrects your grammar here.",
            advice: "Say the problem, since when, why it is urgent, and what you want — in that order. Short correct sentences beat long risky ones.",
            task: {
              title: "Heizung kaputt — E-Mail an die Hausverwaltung",
              situation: "Die Heizung in Ihrer Wohnung funktioniert seit drei Tagen nicht mehr. Es ist sehr kalt, besonders nachts. Sie haben ein kleines Kind. Sie haben schon zweimal bei der Hausverwaltung angerufen, aber niemand ist gekommen.",
              prompt: "Schreiben Sie eine E-Mail an die Hausverwaltung (Herrn Wolf).",
              points: [
                "Beschreiben Sie das Problem mit der Heizung.",
                "Schreiben Sie, seit wann die Heizung kaputt ist und dass Sie schon angerufen haben.",
                "Erklären Sie, warum es dringend ist (kleines Kind, kalte Wohnung).",
                "Bitten Sie um einen Termin für die Reparatur in dieser Woche."
              ],
              targetWords: { min: 60, max: 110 },
              checklist: [
                { id: "dtz-w-points", label: "All four content points are covered" },
                { id: "dtz-w-formal", label: "Formal greeting (Sehr geehrter Herr Wolf,) and closing (Mit freundlichen Grüßen)" },
                { id: "dtz-w-connectors", label: "At least three connectors used (weil, deshalb, aber, außerdem …)" },
                { id: "dtz-w-verbs", label: "Verb position checked: verb second in main clauses, verb at the end after weil/dass" },
                { id: "dtz-w-polite", label: "Polite but clear request (Könnten Sie bitte …? / Ich bitte um …)" }
              ],
              usefulPhrases: [
                "Sehr geehrter Herr Wolf,",
                "Seit drei Tagen funktioniert die Heizung in meiner Wohnung nicht mehr.",
                "Ich habe bereits zweimal angerufen, aber bisher ist niemand gekommen.",
                "Da ich ein kleines Kind habe, ist die Situation sehr dringend.",
                "Könnten Sie bitte noch in dieser Woche einen Handwerker schicken?",
                "Mit freundlichen Grüßen"
              ]
            }
          },
          {
            id: "speaking", title: "Speaking", titleDe: "Sprechen",
            practiceMinutes: 11,
            realExam: { label: "about 16 minutes for all three parts",
              note: "In the real DTZ you speak with a partner in front of examiners. Speaking is a gate: you need B1 here for a B1 result overall." },
            instructions: "Three parts: introduce yourself, talk about a picture/topic, plan something together. Use the prep timer, then speak for the full speaking time. Afterwards, rate yourself honestly with the rubric.",
            advice: "In Teil 1, prepare your introduction until it is automatic — a calm start carries the whole speaking part.",
            parts: [
              {
                id: "dtz-s-1", teil: 1, title: "Teil 1 — Sich vorstellen",
                task: "Stellen Sie sich vor. Sprechen Sie über alle Punkte.",
                points: ["Ihr Name und Ihr Herkunftsland", "Welche Sprachen sprechen Sie?", "Ihr Beruf oder Ihre Ausbildung", "Ihre Familie", "Ihre Hobbys", "Warum lernen Sie Deutsch?"],
                prepSeconds: 30, speakSeconds: 120,
                partnerNote: "End with a question back, like in the real exam: „Und Sie? Woher kommen Sie?“"
              },
              {
                id: "dtz-s-2", teil: 2, title: "Teil 2 — Über ein Bild und ein Thema sprechen: Auf dem Markt",
                task: "Beschreiben Sie das Bild und sprechen Sie dann über Ihre eigenen Erfahrungen zum Thema Einkaufen.",
                pictureDescription: "Auf dem Bild ist ein Wochenmarkt in einer Stadt. An einem Stand verkauft ein Mann Obst und Gemüse. Eine Frau mit einer Einkaufstasche bezahlt gerade. Neben ihr steht ein Kind und isst einen Apfel. Im Hintergrund sieht man andere Stände und viele Leute. Das Wetter ist sonnig.",
                points: ["Was sehen Sie auf dem Bild? (Personen, Ort, Aktivitäten)", "Kaufen Sie lieber auf dem Markt oder im Supermarkt? Warum?", "Wie ist das Einkaufen in Ihrem Heimatland?", "Was ist Ihnen beim Einkaufen wichtig: Preis, Qualität oder etwas anderes?"],
                prepSeconds: 60, speakSeconds: 180,
                partnerNote: "Start with the picture („Auf dem Bild sehe ich …“), then move to your own life („Bei mir ist das so: …“). Examiners listen for both halves."
              },
              {
                id: "dtz-s-3", teil: 3, title: "Teil 3 — Etwas gemeinsam planen",
                task: "Ihr gemeinsamer Freund Karim ist krank und liegt zu Hause im Bett. Planen Sie mit Ihrem Partner / Ihrer Partnerin einen Besuch bei ihm.",
                points: ["Wann besuchen Sie Karim?", "Was bringen Sie mit (Essen, Blumen, Medikamente)?", "Wer kauft die Sachen ein?", "Wie kommen Sie zu seiner Wohnung?", "Wie lange bleiben Sie?"],
                prepSeconds: 60, speakSeconds: 180,
                partnerNote: "Solo practice: make suggestions and react to imagined answers (\"Einverstanden. Und wer …?\") until every point is decided."
              }
            ]
          }
        ]
      }
    }
  };

  global.DD_EXAM = EXAM;
  if (typeof module !== "undefined" && module.exports) module.exports = EXAM;
})(typeof window !== "undefined" ? window : globalThis);
