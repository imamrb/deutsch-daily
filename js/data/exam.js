/* Deutsch Daily — Exam Simulator v1 data (original tasks, written fresh;
   format modelled on telc Deutsch A1/A2/B1 and DTZ, not copied from either).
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

  /* Compact constructors for the full A1/A2 mocks (same item schema). */
  function it(id, q, options, answer, explain) {
    return { id: id, type: "mcq", q: q, options: options, answer: answer, explain: explain };
  }
  function tf(id, q, answer, explain) {
    return { id: id, type: "true-false", q: q, options: ["Richtig", "Falsch"], answer: answer, explain: explain };
  }
  function txt(id, title, body, items) { return { id: id, title: title, body: body, items: items }; }
  function clip(id, title, script, items) { return { id: id, title: title, script: script, items: items }; }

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
      telcA1: {
        id: "telcA1", label: "telc Deutsch A1", short: "telc A1", level: "A1",
        description: "Full telc Deutsch A1 mock (Start Deutsch 1 format): Hören, Lesen, Schreiben, Sprechen — 15 points each, 60 in total.",
        passSummary: "Pass from 36 of 60 points. Only the total counts — a strong part can make up for a weaker one.",
        scoring: { type: "total", max: 60, pass: 36,
          sectionPoints: { listening: 15, reading: 15, writing: 15, speaking: 15 },
          note: "Each part is worth 15 points; pass from 36 of 60 in total." },
        sections: [
          { id: "listening", title: "Listening", titleDe: "Hören", practiceMinutes: 20,
            realExam: { label: "about 20 minutes, 3 parts, 15 tasks",
              note: "Teil 1 short conversations, Teil 2 announcements, Teil 3 phone messages. Here your device reads aloud; replays allowed but counted." },
            instructions: "Hören Teil 1–3: listen and choose a, b or c. Try one play per clip, like the real exam.",
            advice: "Listen for names, times, prices and places. The first number you hear is often not the answer.",
            clips: [
              clip("a1-h1-1", "Teil 1 · In der Bäckerei",
                "Frau: Guten Morgen, zwei Brötchen und ein Croissant, bitte.\nVerkäufer: Gern. Das macht drei Euro zwanzig.\nFrau: Hier sind fünf Euro.\nVerkäufer: Und eins achtzig zurück. Schönen Tag!",
                [it("a1-h1-1-q", "Wie viel kosten die Brötchen und das Croissant?", ["2,20 Euro", "3,20 Euro", "5,00 Euro"], "3,20 Euro", "„Das macht drei Euro zwanzig.“")]),
              clip("a1-h1-2", "Teil 1 · Am Bahnhof",
                "Mann: Entschuldigung, wann fährt der Zug nach Potsdam?\nFrau: Um neun Uhr fünfzehn, von Gleis drei.\nMann: Und wann kommt er an?\nFrau: Um neun Uhr fünfzig.",
                [it("a1-h1-2-q", "Wann fährt der Zug nach Potsdam ab?", ["Um 9:15 Uhr", "Um 9:50 Uhr", "Um 3:00 Uhr"], "Um 9:15 Uhr", "Abfahrt 9:15, Ankunft 9:50, Gleis 3.")]),
              clip("a1-h1-3", "Teil 1 · Beim Arzt",
                "Praxis: Praxis Dr. Klein, guten Tag.\nHerr Ali: Guten Tag, ich brauche einen Termin. Geht es am Montag?\nPraxis: Am Montag ist alles voll. Aber am Dienstag um zehn Uhr ist noch etwas frei.\nHerr Ali: Dienstag um zehn, das passt. Danke!",
                [it("a1-h1-3-q", "Wann ist der Termin von Herrn Ali?", ["Am Montag", "Am Dienstag um zehn Uhr", "Am Dienstag um zwölf Uhr"], "Am Dienstag um zehn Uhr", "Montag ist voll; Dienstag um zehn ist frei.")]),
              clip("a1-h1-4", "Teil 1 · Das Wetter",
                "Anna: Gehen wir morgen in den Park?\nBen: Morgen regnet es den ganzen Tag. Aber am Samstag ist es sonnig und warm.\nAnna: Gut, dann gehen wir am Samstag.",
                [it("a1-h1-4-q", "Wie ist das Wetter am Samstag?", ["Es regnet", "Es ist kalt", "Es ist sonnig und warm"], "Es ist sonnig und warm", "Morgen Regen, Samstag sonnig und warm.")]),
              clip("a1-h1-5", "Teil 1 · Telefonnummer",
                "Frau: Wie ist deine neue Telefonnummer, Paul?\nPaul: Null eins sieben sechs, vier vier, neun acht, zwei null.\nFrau: Danke, ich speichere sie.",
                [it("a1-h1-5-q", "Wie ist Pauls Telefonnummer?", ["0176 44 98 20", "0176 44 89 20", "0167 44 98 20"], "0176 44 98 20", "Null eins sieben sechs, vier vier, neun acht, zwei null.")]),
              clip("a1-h1-6", "Teil 1 · Im Kino",
                "Mann: Zwei Karten für den Film um zwanzig Uhr, bitte.\nFrau: Der Film um zwanzig Uhr ist leider voll. Es gibt noch Karten für achtzehn Uhr dreißig.\nMann: Gut, dann zwei Karten für achtzehn Uhr dreißig.",
                [it("a1-h1-6-q", "Für wann kauft der Mann Karten?", ["Für 20:00 Uhr", "Für 18:30 Uhr", "Für morgen"], "Für 18:30 Uhr", "20 Uhr ist voll, also 18:30 Uhr.")]),
              clip("a1-h2-1", "Teil 2 · Durchsage im Supermarkt",
                "Liebe Kunden, unser Supermarkt schließt heute schon um achtzehn Uhr. Morgen haben wir wieder von sieben bis zwanzig Uhr geöffnet. Vielen Dank für Ihren Einkauf.",
                [it("a1-h2-1-q", "Bis wann hat der Supermarkt heute geöffnet?", ["Bis 20 Uhr", "Bis 18 Uhr", "Bis 7 Uhr"], "Bis 18 Uhr", "Heute schließt er um 18 Uhr; morgen 7–20 Uhr.")]),
              clip("a1-h2-2", "Teil 2 · Durchsage am Bahnhof",
                "Achtung am Gleis fünf: Der Zug nach Leipzig fährt heute nicht von Gleis fünf, sondern von Gleis acht. Abfahrt ist um elf Uhr zwei.",
                [it("a1-h2-2-q", "Von welchem Gleis fährt der Zug nach Leipzig?", ["Gleis fünf", "Gleis acht", "Gleis zwei"], "Gleis acht", "Nicht Gleis 5, sondern Gleis 8.")]),
              clip("a1-h2-3", "Teil 2 · Durchsage in der Sprachschule",
                "Liebe Kursteilnehmer, der Deutschkurs A1 findet heute nicht in Raum zwölf statt, sondern in Raum vierzehn im zweiten Stock.",
                [it("a1-h2-3-q", "Wo findet der Deutschkurs heute statt?", ["In Raum zwölf", "In Raum vierzehn", "Im ersten Stock"], "In Raum vierzehn", "Raum 14 im zweiten Stock.")]),
              clip("a1-h2-4", "Teil 2 · Durchsage im Flughafen",
                "Passagiere für den Flug nach Wien: Bitte gehen Sie jetzt zu Ausgang B sieben. Das Flugzeug startet in dreißig Minuten.",
                [it("a1-h2-4-q", "Wohin müssen die Passagiere gehen?", ["Zu Ausgang B7", "Zu Ausgang B17", "Zum Bahnhof"], "Zu Ausgang B7", "Ausgang B sieben.")]),
              clip("a1-h3-1", "Teil 3 · Nachricht vom Zahnarzt",
                "Guten Tag, hier ist die Zahnarztpraxis Dr. Sommer. Ihr Termin am Freitag muss leider ausfallen. Bitte rufen Sie uns an und machen Sie einen neuen Termin. Unsere Nummer ist null drei null, fünf fünf, sechs sechs, sieben sieben.",
                [it("a1-h3-1-q", "Was soll die Person tun?", ["Am Freitag kommen", "Anrufen und einen neuen Termin machen", "Eine E-Mail schreiben"], "Anrufen und einen neuen Termin machen", "Der Termin fällt aus; bitte anrufen.")]),
              clip("a1-h3-2", "Teil 3 · Nachricht von Lena",
                "Hallo Imam, hier ist Lena. Am Samstag habe ich Geburtstag und mache eine kleine Party bei mir zu Hause. Es geht um neunzehn Uhr los. Kannst du kommen? Ruf mich bitte zurück!",
                [it("a1-h3-2-q", "Wann beginnt Lenas Party?", ["Am Samstag um 19 Uhr", "Am Sonntag um 19 Uhr", "Am Samstag um 9 Uhr"], "Am Samstag um 19 Uhr", "Samstag, neunzehn Uhr.")]),
              clip("a1-h3-3", "Teil 3 · Nachricht von der Bibliothek",
                "Guten Tag, hier ist die Stadtbibliothek. Das Buch, das Sie bestellt haben, ist jetzt da. Sie können es ab morgen an der Information abholen. Bitte bringen Sie Ihren Bibliotheksausweis mit.",
                [it("a1-h3-3-q", "Was muss die Person mitbringen?", ["Das Buch", "Geld", "Den Bibliotheksausweis"], "Den Bibliotheksausweis", "„Bitte bringen Sie Ihren Bibliotheksausweis mit.“")]),
              clip("a1-h3-4", "Teil 3 · Nachricht vom Vermieter",
                "Guten Tag, hier ist Herr Braun, Ihr Vermieter. Morgen kommt ein Handwerker und repariert die Heizung. Er ist zwischen acht und zehn Uhr bei Ihnen. Bitte bleiben Sie zu Hause.",
                [it("a1-h3-4-q", "Warum kommt der Handwerker?", ["Er repariert die Heizung", "Er bringt einen Schlüssel", "Er malt die Wohnung"], "Er repariert die Heizung", "Er repariert die Heizung, 8–10 Uhr.")]),
              clip("a1-h3-5", "Teil 3 · Nachricht von der Sprachschule",
                "Hallo, hier ist die Sprachschule Berlin. Ihr Deutschkurs beginnt am Montag, dem dritten März, um siebzehn Uhr in Raum neun. Bitte bringen Sie ein Heft und einen Stift mit.",
                [it("a1-h3-5-q", "Wann beginnt der Deutschkurs?", ["Am 3. März um 17 Uhr", "Am 3. März um 9 Uhr", "Am Montag um 19 Uhr"], "Am 3. März um 17 Uhr", "Montag, 3. März, 17 Uhr, Raum 9.")])
            ] },
          { id: "reading", title: "Reading", titleDe: "Lesen", practiceMinutes: 25,
            realExam: { label: "45 minutes together with Schreiben, 3 parts, 15 tasks",
              note: "Teil 1 short texts richtig/falsch, Teil 2 choose the fitting advert (a or b), Teil 3 signs/notices richtig/falsch." },
            instructions: "Lesen Teil 1–3: read and answer. One correct answer per task.",
            advice: "Read the question first. Names, days and times in the text are usually the answer.",
            texts: [
              txt("a1-l1-1", "Teil 1 · Nachricht von Sara",
                "Hallo Mia, ich bin heute krank und kann nicht zum Deutschkurs kommen. Kannst du mir bitte die Hausaufgaben schicken? Danke! Sara",
                [tf("a1-l1-1-q", "Sara kommt heute zum Deutschkurs.", "Falsch", "Sie ist krank und kann nicht kommen.")]),
              txt("a1-l1-2", "Teil 1 · E-Mail vom Sportverein",
                "Liebe Mitglieder, unser Fußballtraining ist ab sofort nicht mehr am Mittwoch, sondern am Donnerstag um 18 Uhr auf dem Sportplatz.",
                [tf("a1-l1-2-q", "Das Training ist jetzt am Donnerstag.", "Richtig", "Nicht mehr Mittwoch, sondern Donnerstag 18 Uhr.")]),
              txt("a1-l1-3", "Teil 1 · Zettel am Kühlschrank",
                "Liebling, ich bin einkaufen. Im Kühlschrank ist noch Suppe von gestern. Das Brot ist im Schrank. Bis später! Jonas",
                [tf("a1-l1-3-q", "Die Suppe ist im Schrank.", "Falsch", "Die Suppe ist im Kühlschrank, das Brot im Schrank.")]),
              txt("a1-l1-4", "Teil 1 · Nachricht vom Chef",
                "Guten Morgen, Frau Yilmaz. Das Meeting heute um 10 Uhr fällt aus. Wir treffen uns morgen um 9 Uhr in meinem Büro. Herr Wagner",
                [tf("a1-l1-4-q", "Das Meeting ist morgen um 9 Uhr.", "Richtig", "Heute fällt es aus; morgen 9 Uhr im Büro.")]),
              txt("a1-l1-5", "Teil 1 · Einladung",
                "Liebe Freunde, am 12. Mai feiern wir unsere Hochzeit im Restaurant „Zum Garten“. Die Feier beginnt um 16 Uhr. Bitte sagt bis zum 1. Mai Bescheid, ob ihr kommt.",
                [tf("a1-l1-5-q", "Man muss bis zum 12. Mai Bescheid sagen.", "Falsch", "Bescheid bis 1. Mai; die Feier ist am 12. Mai.")]),
              txt("a1-l2-1", "Teil 2 · Sie suchen einen Deutschkurs am Abend.",
                "Anzeige a: Deutschkurs A1, montags und mittwochs, 9–11 Uhr, Sprachschule Mitte.\n\nAnzeige b: Deutschkurs A1 am Abend, dienstags und donnerstags, 18–20 Uhr, VHS Marzahn.",
                [it("a1-l2-1-q", "Welche Anzeige passt?", ["Anzeige a", "Anzeige b"], "Anzeige b", "Abendkurs 18–20 Uhr ist Anzeige b.")]),
              txt("a1-l2-2", "Teil 2 · Sie möchten am Sonntag frisches Brot kaufen.",
                "Anzeige a: Bäckerei Schmidt — auch sonntags von 7 bis 12 Uhr geöffnet!\n\nAnzeige b: Bäckerei Schmidt — montags bis samstags 6 bis 18 Uhr, sonntags geschlossen.",
                [it("a1-l2-2-q", "Welche Anzeige passt?", ["Anzeige a", "Anzeige b"], "Anzeige a", "Sonntags geöffnet ist Anzeige a.")]),
              txt("a1-l2-3", "Teil 2 · Sie suchen ein Zimmer in Berlin für maximal 400 Euro.",
                "Anzeige a: Zimmer in Berlin-Neukölln, 550 Euro warm, ab sofort frei.\n\nAnzeige b: Kleines Zimmer in Berlin-Marzahn, 380 Euro warm, ab 1. Juni frei.",
                [it("a1-l2-3-q", "Welche Anzeige passt?", ["Anzeige a", "Anzeige b"], "Anzeige b", "380 Euro ist unter 400 Euro.")]),
              txt("a1-l2-4", "Teil 2 · Ihr Fahrrad ist kaputt. Sie suchen eine Reparatur.",
                "Anzeige a: Fahrradladen „Radhaus“: Verkauf von neuen Fahrrädern und Zubehör.\n\nAnzeige b: Fahrradwerkstatt „Schnell & Gut“: Reparaturen aller Art, oft am selben Tag fertig.",
                [it("a1-l2-4-q", "Welche Anzeige passt?", ["Anzeige a", "Anzeige b"], "Anzeige b", "Reparaturen macht die Werkstatt in Anzeige b.")]),
              txt("a1-l2-5", "Teil 2 · Sie möchten am Wochenende Fußball spielen und suchen einen Verein.",
                "Anzeige a: Sportverein Blau-Weiß: Fußballtraining für Erwachsene, samstags 10 Uhr. Neue Spieler willkommen!\n\nAnzeige b: Fitnessstudio „Kraft“: Krafttraining und Kurse, jeden Tag 6–22 Uhr.",
                [it("a1-l2-5-q", "Welche Anzeige passt?", ["Anzeige a", "Anzeige b"], "Anzeige a", "Fußball am Samstag ist Anzeige a.")]),
              txt("a1-l3-1", "Teil 3 · Schild an der Tür",
                "Arztpraxis Dr. Klein — Öffnungszeiten: Montag bis Freitag 8–12 Uhr und 15–18 Uhr. Mittwochnachmittag geschlossen.",
                [tf("a1-l3-1-q", "Am Mittwochnachmittag ist die Praxis geöffnet.", "Falsch", "Mittwochnachmittag ist geschlossen.")]),
              txt("a1-l3-2", "Teil 3 · Schild im Park",
                "Bitte Hunde an die Leine nehmen! Grillen ist in diesem Park nicht erlaubt.",
                [tf("a1-l3-2-q", "Man darf im Park grillen.", "Falsch", "Grillen ist nicht erlaubt.")]),
              txt("a1-l3-3", "Teil 3 · Aushang im Haus",
                "Liebe Mieter, am Dienstag wird von 9 bis 11 Uhr das Wasser abgestellt. Bitte speichern Sie vorher Wasser. Ihre Hausverwaltung",
                [tf("a1-l3-3-q", "Am Dienstag gibt es von 9 bis 11 Uhr kein Wasser.", "Richtig", "Das Wasser wird abgestellt.")]),
              txt("a1-l3-4", "Teil 3 · Schild im Supermarkt",
                "Angebot der Woche: Äpfel 1 Kilo nur 1,99 Euro. Bananen 1 Kilo 2,49 Euro. Nur solange der Vorrat reicht.",
                [tf("a1-l3-4-q", "Ein Kilo Bananen kostet 1,99 Euro.", "Falsch", "Äpfel 1,99 Euro, Bananen 2,49 Euro.")]),
              txt("a1-l3-5", "Teil 3 · Schild am Bahnhof",
                "Fahrkartenautomat defekt. Fahrkarten gibt es am Schalter in der Halle oder in der App.",
                [tf("a1-l3-5-q", "Man kann Fahrkarten am Schalter kaufen.", "Richtig", "Am Schalter oder in der App.")])
            ] },
          { id: "writing", title: "Writing", titleDe: "Schreiben", practiceMinutes: 20,
            realExam: { label: "45 minutes together with Lesen, 2 parts, 15 points",
              note: "Teil 1 fill in a form (5 points). Teil 2 write a short message of about 30 words covering 3 points (10 points)." },
            instructions: "Schreiben Teil 1: complete the form. Teil 2: write the message, about 30 words, all 3 points.",
            advice: "Short, correct sentences. Greeting + 3 points + closing — that is the whole task.",
            task: {
              title: "Teil 1 Formular + Teil 2 Nachricht",
              situation: "Teil 1: Lesen Sie den Text und füllen Sie das Formular aus: „Mein Name ist Maria Santos. Ich komme aus Portugal und wohne seit zwei Jahren in Berlin, in der Torstraße 14, 10119 Berlin. Ich bin Krankenschwester und arbeite im Krankenhaus. Meine Telefonnummer ist 0171 555 88 20. Ich spreche Portugiesisch, Englisch und ein bisschen Deutsch.“\n\nTeil 2: Sie haben Geburtstag und laden Ihren Freund Paul zu einer kleinen Party ein.",
              prompt: "Schreiben Sie eine Nachricht an Paul (ca. 30 Wörter).",
              points: ["Wann ist die Party? (Tag und Uhrzeit)", "Wo ist die Party?", "Was soll Paul mitbringen?"],
              targetWords: { min: 25, max: 45 },
              form: [
                { id: "a1-w-f1", q: "Familienname:", options: ["Maria", "Santos", "Torstraße"], answer: "Santos", explain: "Maria Santos — Familienname Santos." },
                { id: "a1-w-f2", q: "Herkunftsland:", options: ["Spanien", "Portugal", "Deutschland"], answer: "Portugal", explain: "Sie kommt aus Portugal." },
                { id: "a1-w-f3", q: "Adresse:", options: ["Torstraße 14, 10119 Berlin", "Torstraße 41, 10119 Berlin", "Torstraße 14, 10911 Berlin"], answer: "Torstraße 14, 10119 Berlin", explain: "Torstraße 14, 10119 Berlin." },
                { id: "a1-w-f4", q: "Beruf:", options: ["Ärztin", "Lehrerin", "Krankenschwester"], answer: "Krankenschwester", explain: "Sie ist Krankenschwester." },
                { id: "a1-w-f5", q: "Telefonnummer:", options: ["0171 555 88 20", "0171 555 88 02", "0177 555 88 20"], answer: "0171 555 88 20", explain: "0171 555 88 20." }
              ],
              checklist: [
                { id: "a1-w-points", label: "All 3 points covered (when, where, what to bring)" },
                { id: "a1-w-greet", label: "Greeting and closing (Hallo Paul, … Viele Grüße)" },
                { id: "a1-w-verbs", label: "Verb in position 2 checked in every sentence" },
                { id: "a1-w-words", label: "About 30 words — not much more" }
              ],
              usefulPhrases: ["Hallo Paul,", "Ich habe am Samstag Geburtstag und mache eine Party.", "Die Party ist bei mir zu Hause und beginnt um 19 Uhr.", "Kannst du bitte einen Salat mitbringen?", "Viele Grüße"]
            } },
          { id: "speaking", title: "Speaking", titleDe: "Sprechen", practiceMinutes: 15,
            realExam: { label: "about 15 minutes in a group of four, 3 parts, no preparation",
              note: "Solo practice here: speak each part out loud, imagine the others' answers, then rate yourself honestly." },
            instructions: "Sprechen Teil 1–3: introduce yourself, ask and answer questions, make requests and react.",
            advice: "Simple sentences, spoken clearly, beat long silence. Ask back: „Und du?“",
            parts: [
              { id: "a1-s-1", teil: 1, title: "Teil 1 — Sich vorstellen",
                task: "Stellen Sie sich vor. Die Stichwörter helfen Ihnen.",
                points: ["Name?", "Alter?", "Land?", "Wohnort?", "Sprachen?", "Beruf?", "Hobby?"],
                prepSeconds: 30, speakSeconds: 60,
                partnerNote: "Say one or two sentences per keyword: „Ich heiße …, ich komme aus …, ich wohne in …“" },
              { id: "a1-s-2", teil: 2, title: "Teil 2 — Informationen erfragen und geben",
                task: "Thema: Essen und Trinken. Stellen Sie Fragen zu den Wörtern und beantworten Sie Fragen dazu.",
                points: ["Wort: Kaffee — fragen Sie: „Trinkst du gern Kaffee?“ und antworten Sie selbst.", "Wort: Frühstück — fragen und antworten.", "Wort: Restaurant — fragen und antworten."],
                prepSeconds: 30, speakSeconds: 90,
                partnerNote: "Solo: ask the question out loud, then answer it as your partner would, then give your own answer." },
              { id: "a1-s-3", teil: 3, title: "Teil 3 — Bitten formulieren und reagieren",
                task: "Bitten Sie um etwas und reagieren Sie auf Bitten. Die Bilder zeigen: ein Fenster, ein Glas Wasser, ein Handy.",
                points: ["„Kannst du bitte das Fenster öffnen?“ — reagieren Sie: „Ja, gern.“ / „Nein, mir ist kalt.“", "Bitten Sie um ein Glas Wasser.", "Ihr Handy ist leer. Bitten Sie um Hilfe."],
                prepSeconds: 30, speakSeconds: 90,
                partnerNote: "Use „Kannst du bitte …?“ and „Ja, natürlich“ / „Tut mir leid, …“" }
            ] }
        ]
      },
      telcA2: {
        id: "telcA2", label: "telc Deutsch A2", short: "telc A2", level: "A2",
        description: "Full telc Deutsch A2 mock (Start Deutsch 2 format): Hören, Lesen, Schreiben, Sprechen — 15 points each, 60 in total.",
        passSummary: "Pass from 36 of 60 points. Only the total counts — a strong part can make up for a weaker one.",
        scoring: { type: "total", max: 60, pass: 36,
          sectionPoints: { listening: 15, reading: 15, writing: 15, speaking: 15 },
          note: "Each part is worth 15 points; pass from 36 of 60 in total." },
        sections: [
          { id: "listening", title: "Listening", titleDe: "Hören", practiceMinutes: 20,
            realExam: { label: "about 20 minutes, 3 parts, 15 tasks",
              note: "Teil 1 phone messages (twice), Teil 2 radio announcements (once), Teil 3 conversation matching (twice). Here TTS; replays counted." },
            instructions: "Hören Teil 1–3: complete the notes, choose a/b/c, match people to places.",
            advice: "Teil 2 is played once in the real exam — practise it with one play. Numbers must be exact.",
            clips: [
              clip("a2-h1-1", "Teil 1 · Nachricht von der Werkstatt",
                "Guten Tag, hier ist die Autowerkstatt Braun. Ihr Auto ist fertig. Sie können es heute bis achtzehn Uhr abholen. Die Reparatur kostet zweihundertfünfzig Euro.",
                [it("a2-h1-1-q", "Notiz: Reparatur kostet ___ Euro.", ["215 Euro", "250 Euro", "520 Euro"], "250 Euro", "Zweihundertfünfzig Euro.")]),
              clip("a2-h1-2", "Teil 1 · Nachricht vom Kindergarten",
                "Hallo Frau Ahmed, hier ist der Kindergarten Sonnenschein. Ihr Sohn hat heute Fieber. Können Sie ihn bitte bis zwölf Uhr abholen? Vielen Dank.",
                [it("a2-h1-2-q", "Notiz: Kind abholen bis ___ Uhr.", ["10 Uhr", "12 Uhr", "14 Uhr"], "12 Uhr", "Bis zwölf Uhr abholen.")]),
              clip("a2-h1-3", "Teil 1 · Nachricht vom Reisebüro",
                "Guten Tag, hier ist das Reisebüro Sommer. Ihr Flug nach Istanbul am Freitag startet nicht um zehn Uhr, sondern um dreizehn Uhr dreißig. Bitte seien Sie zwei Stunden vorher am Flughafen.",
                [it("a2-h1-3-q", "Notiz: Flug startet um ___ Uhr.", ["10:00 Uhr", "13:30 Uhr", "15:30 Uhr"], "13:30 Uhr", "Nicht 10 Uhr, sondern 13:30 Uhr.")]),
              clip("a2-h1-4", "Teil 1 · Nachricht vom Vermieter",
                "Guten Tag, hier spricht Herr Wolf, Ihr Vermieter. Am Donnerstag kommt zwischen neun und elf Uhr ein Techniker und prüft die Heizung. Bitte rufen Sie mich unter null eins sieben zwei, drei vier fünf, sechs sieben acht neun zurück.",
                [it("a2-h1-4-q", "Notiz: Rückrufnummer ___", ["0172 345 6789", "0172 354 6789", "0127 345 6789"], "0172 345 6789", "Null eins sieben zwei, drei vier fünf, sechs sieben acht neun.")]),
              clip("a2-h1-5", "Teil 1 · Nachricht von der Sprachschule",
                "Hallo, hier ist die Volkshochschule. Der A2-Kurs am Abend beginnt nicht am dritten, sondern am zehnten September. Der Kurs ist immer montags und mittwochs von siebzehn bis neunzehn Uhr.",
                [it("a2-h1-5-q", "Notiz: Kursbeginn ___ September.", ["3. September", "10. September", "13. September"], "10. September", "Nicht am 3., sondern am 10. September.")]),
              clip("a2-h2-1", "Teil 2 · Radio: Verkehr",
                "Und jetzt der Verkehr: Auf der A100 Richtung Neukölln gibt es einen Stau von fünf Kilometern. Autofahrer brauchen etwa dreißig Minuten länger. Die S-Bahn fährt heute pünktlich.",
                [it("a2-h2-1-q", "Was ist richtig?", ["Die S-Bahn hat Verspätung", "Auf der A100 ist ein Stau", "Der Stau ist 30 Kilometer lang"], "Auf der A100 ist ein Stau", "Stau 5 km, 30 Minuten länger; S-Bahn pünktlich.")]),
              clip("a2-h2-2", "Teil 2 · Radio: Wetter",
                "Das Wetter für morgen: Am Vormittag scheint die Sonne, aber am Nachmittag kommen Wolken und es regnet. Die Temperaturen liegen zwischen zwölf und sechzehn Grad.",
                [it("a2-h2-2-q", "Wie wird das Wetter morgen Nachmittag?", ["Sonnig und warm", "Wolken und Regen", "Schnee"], "Wolken und Regen", "Vormittag Sonne, Nachmittag Wolken und Regen.")]),
              clip("a2-h2-3", "Teil 2 · Radio: Stadtfest",
                "Am Wochenende findet in Marzahn das Stadtfest statt. Am Samstag gibt es Musik und Essen aus vielen Ländern. Am Sonntag ist der Eintritt für Kinder unter zwölf Jahren frei.",
                [it("a2-h2-3-q", "Wann ist der Eintritt für Kinder frei?", ["Am Samstag", "Am Sonntag", "Am ganzen Wochenende"], "Am Sonntag", "Sonntag frei für Kinder unter zwölf.")]),
              clip("a2-h2-4", "Teil 2 · Radio: Schwimmbad",
                "Das Schwimmbad in der Gartenstraße bleibt wegen Reparaturen bis Ende des Monats geschlossen. Das Freibad am See ist dagegen jeden Tag von neun bis zwanzig Uhr geöffnet.",
                [it("a2-h2-4-q", "Was ist richtig?", ["Das Freibad ist geschlossen", "Das Schwimmbad ist bis Monatsende geschlossen", "Beide Bäder sind geöffnet"], "Das Schwimmbad ist bis Monatsende geschlossen", "Schwimmbad geschlossen, Freibad geöffnet.")]),
              clip("a2-h2-5", "Teil 2 · Radio: Bibliothek",
                "Die Stadtbibliothek hat neue Öffnungszeiten: Sie ist jetzt auch am Samstag von zehn bis vierzehn Uhr geöffnet. Am Montag bleibt sie wie bisher geschlossen.",
                [it("a2-h2-5-q", "Wann ist die Bibliothek neu geöffnet?", ["Am Montag", "Am Samstag von 10 bis 14 Uhr", "Am Sonntag"], "Am Samstag von 10 bis 14 Uhr", "Neu: Samstag 10–14 Uhr; Montag geschlossen.")]),
              clip("a2-h3-1", "Teil 3 · Gespräch: Wohin gehen wir?",
                "Lena: Am Wochenende möchte ich mit meiner Mutter ins Theater gehen, sie liebt Musik. Mein Bruder Tom geht lieber ins Kino, er sieht gern Actionfilme. Ich selbst muss am Samstag in die Bibliothek, weil ich für eine Prüfung lernen muss. Mein Vater kauft am Samstag auf dem Markt ein, und meine Schwester Mia spielt Fußball im Stadion.\nBen: Und am Sonntag?\nLena: Da bleiben wir alle zu Hause und kochen zusammen.",
                [
                  it("a2-h3-1-q", "Lenas Mutter geht ___", ["a) ins Kino", "b) ins Theater", "c) in die Bibliothek", "d) auf den Markt", "e) ins Stadion"], "b) ins Theater", "Die Mutter liebt Musik und geht ins Theater."),
                  it("a2-h3-2-q", "Tom geht ___", ["a) ins Kino", "b) ins Theater", "c) in die Bibliothek", "d) auf den Markt", "e) ins Stadion"], "a) ins Kino", "Tom sieht gern Actionfilme im Kino."),
                  it("a2-h3-3-q", "Lena geht ___", ["a) ins Kino", "b) ins Theater", "c) in die Bibliothek", "d) auf den Markt", "e) ins Stadion"], "c) in die Bibliothek", "Lena lernt in der Bibliothek für eine Prüfung."),
                  it("a2-h3-4-q", "Lenas Vater geht ___", ["a) ins Kino", "b) ins Theater", "c) in die Bibliothek", "d) auf den Markt", "e) ins Stadion"], "d) auf den Markt", "Der Vater kauft auf dem Markt ein."),
                  it("a2-h3-5-q", "Mia geht ___", ["a) ins Kino", "b) ins Theater", "c) in die Bibliothek", "d) auf den Markt", "e) ins Stadion"], "e) ins Stadion", "Mia spielt Fußball im Stadion.")
                ])
            ] },
          { id: "reading", title: "Reading", titleDe: "Lesen", practiceMinutes: 25,
            realExam: { label: "50 minutes together with Schreiben, 3 parts, 15 tasks",
              note: "Teil 1 information board, Teil 2 text richtig/falsch, Teil 3 match situations to adverts (one has no match: x)." },
            instructions: "Lesen Teil 1–3: find the floor, judge the statements, match the adverts.",
            advice: "Teil 3: read all adverts first, cross out used ones. One situation has no advert — that is x.",
            texts: [
              txt("a2-l1-1", "Teil 1 · Wegweiser im Kaufhaus",
                "Erdgeschoss: Lebensmittel, Blumen, Café\n1. Stock: Damenkleidung, Schuhe\n2. Stock: Herrenkleidung, Sport\n3. Stock: Kinderkleidung, Spielzeug, Bücher\n4. Stock: Möbel, Lampen, Restaurant",
                [
                  it("a2-l1-1-q", "Sie suchen ein Geschenk für ein Kind. Wohin gehen Sie?", ["Erdgeschoss", "2. Stock", "3. Stock"], "3. Stock", "Kinderkleidung und Spielzeug im 3. Stock."),
                  it("a2-l1-2-q", "Sie möchten einen Tisch kaufen. Wohin gehen Sie?", ["1. Stock", "3. Stock", "4. Stock"], "4. Stock", "Möbel im 4. Stock."),
                  it("a2-l1-3-q", "Sie brauchen neue Laufschuhe für Ihren Mann. Wohin gehen Sie?", ["1. Stock", "2. Stock", "4. Stock"], "2. Stock", "Herrenkleidung und Sport im 2. Stock."),
                  it("a2-l1-4-q", "Sie möchten Blumen und Kaffee kaufen. Wohin gehen Sie?", ["Erdgeschoss", "1. Stock", "3. Stock"], "Erdgeschoss", "Lebensmittel, Blumen, Café im Erdgeschoss."),
                  it("a2-l1-5-q", "Sie suchen ein Kleid für Ihre Schwester. Wohin gehen Sie?", ["1. Stock", "2. Stock", "4. Stock"], "1. Stock", "Damenkleidung im 1. Stock.")
                ]),
              txt("a2-l2-1", "Teil 2 · Zeitungsartikel: Ein Garten für alle",
                "In Berlin-Kreuzberg gibt es seit letztem Jahr einen Gemeinschaftsgarten. Auf einem alten Parkplatz pflanzen jetzt etwa sechzig Nachbarn Gemüse, Obst und Blumen. Jeder kann mitmachen: Man muss nur einmal pro Woche zwei Stunden im Garten helfen. Dafür darf man Gemüse und Obst mit nach Hause nehmen. „Am Anfang kannten wir uns kaum“, sagt Frau Öztürk, die den Garten organisiert. „Heute sind wir Freunde und kochen oft zusammen.“ Besonders beliebt sind die Tomaten und die Erdbeeren. Im Winter ist der Garten geschlossen, aber im März geht es wieder los. Wer mitmachen möchte, kann sich im Nachbarschaftshaus anmelden.",
                [
                  tf("a2-l2-1-q", "Der Garten war früher ein Parkplatz.", "Richtig", "Auf einem alten Parkplatz pflanzen die Nachbarn."),
                  tf("a2-l2-2-q", "Man muss Geld bezahlen, wenn man mitmachen möchte.", "Falsch", "Man hilft zwei Stunden pro Woche; von Geld steht nichts da."),
                  tf("a2-l2-3-q", "Die Nachbarn kannten sich schon vorher gut.", "Falsch", "„Am Anfang kannten wir uns kaum.“"),
                  tf("a2-l2-4-q", "Im Winter kann man im Garten arbeiten.", "Falsch", "Im Winter ist der Garten geschlossen."),
                  tf("a2-l2-5-q", "Man meldet sich im Nachbarschaftshaus an.", "Richtig", "Anmeldung im Nachbarschaftshaus.")
                ]),
              txt("a2-l3-1", "Teil 3 · Anzeigen a–h",
                "a) Sprachschule Mitte: Deutschkurse A1–B2, auch am Abend und am Wochenende.\n\nb) Fahrradwerkstatt Schnell: Reparaturen in 24 Stunden, faire Preise.\n\nc) Musikschule Klang: Gitarren- und Klavierunterricht für Kinder und Erwachsene.\n\nd) Umzugsfirma Stark: Wir transportieren Ihre Möbel in ganz Berlin. Kostenloses Angebot!\n\ne) Nachhilfe Mathematik: Für Schüler der Klassen 5–10, auch online.\n\nf) Tierarztpraxis Dr. Wolf: Sprechzeiten Mo–Sa, Notdienst am Wochenende.\n\ng) Tanzstudio Move: Salsa- und Hip-Hop-Kurse für Anfänger, erste Stunde kostenlos.\n\nh) Autovermietung City: Kleine Autos ab 29 Euro pro Tag, auch am Wochenende.",
                [
                  it("a2-l3-1-q", "Ihre Tochter möchte Gitarre lernen. Welche Anzeige?", ["a", "c", "g", "x (keine Anzeige)"], "c", "Musikschule Klang: Gitarrenunterricht."),
                  it("a2-l3-2-q", "Sie ziehen um und brauchen Hilfe mit den Möbeln. Welche Anzeige?", ["b", "d", "h", "x (keine Anzeige)"], "d", "Umzugsfirma Stark transportiert Möbel."),
                  it("a2-l3-3-q", "Ihr Sohn hat Probleme in Mathematik. Welche Anzeige?", ["a", "c", "e", "x (keine Anzeige)"], "e", "Nachhilfe Mathematik für Klassen 5–10."),
                  it("a2-l3-4-q", "Ihr Hund ist krank und es ist Sonntag. Welche Anzeige?", ["f", "g", "h", "x (keine Anzeige)"], "f", "Tierarztpraxis mit Notdienst am Wochenende."),
                  it("a2-l3-5-q", "Sie suchen einen Kochkurs für italienisches Essen. Welche Anzeige?", ["a", "g", "h", "x (keine Anzeige)"], "x (keine Anzeige)", "Kein Kochkurs in den Anzeigen — x.")
                ])
            ] },
          { id: "writing", title: "Writing", titleDe: "Schreiben", practiceMinutes: 25,
            realExam: { label: "50 minutes together with Lesen, 2 parts, 15 points",
              note: "Teil 1 fill in a form (5 points). Teil 2 short message, about 40 words, choose 3 of 4 points (10 points)." },
            instructions: "Schreiben Teil 1: complete the form. Teil 2: write about 40 words, 3 of the 4 points.",
            advice: "Pick the 3 points you can say best. Past tense for what happened, weil/deshalb for reasons.",
            task: {
              title: "Teil 1 Formular + Teil 2 Nachricht",
              situation: "Teil 1: Lesen Sie den Text und füllen Sie das Formular aus: „Herr David Okafor wurde am 14. Mai 1992 in Lagos, Nigeria, geboren. Er lebt seit 2019 in Deutschland und wohnt jetzt in der Karl-Marx-Allee 88, 10243 Berlin. Er ist Elektriker und sucht eine neue Stelle. Seine E-Mail-Adresse ist david.okafor@example.de, seine Handynummer 0152 444 77 31. In seiner Freizeit spielt er Fußball und kocht gern.“\n\nTeil 2: Sie waren am Wochenende bei Ihrer Freundin Anna in Hamburg zu Besuch. Schreiben Sie Anna eine Nachricht und bedanken Sie sich.",
              prompt: "Schreiben Sie an Anna (ca. 40 Wörter). Wählen Sie 3 Punkte.",
              points: ["Bedanken Sie sich für das Wochenende.", "Was hat Ihnen in Hamburg besonders gefallen?", "Erzählen Sie von Ihrer Rückfahrt nach Berlin.", "Laden Sie Anna zu sich nach Berlin ein."],
              targetWords: { min: 35, max: 55 },
              form: [
                { id: "a2-w-f1", q: "Geburtsdatum:", options: ["14. Mai 1992", "4. Mai 1992", "14. Mai 1982"], answer: "14. Mai 1992", explain: "Geboren am 14. Mai 1992." },
                { id: "a2-w-f2", q: "Geburtsort:", options: ["Berlin", "Lagos", "Hamburg"], answer: "Lagos", explain: "Geboren in Lagos, Nigeria." },
                { id: "a2-w-f3", q: "Adresse:", options: ["Karl-Marx-Allee 88, 10243 Berlin", "Karl-Marx-Allee 88, 10234 Berlin", "Karl-Marx-Straße 88, 10243 Berlin"], answer: "Karl-Marx-Allee 88, 10243 Berlin", explain: "Karl-Marx-Allee 88, 10243 Berlin." },
                { id: "a2-w-f4", q: "Beruf:", options: ["Elektriker", "Koch", "Fußballspieler"], answer: "Elektriker", explain: "Er ist Elektriker; Fußball ist sein Hobby." },
                { id: "a2-w-f5", q: "Handynummer:", options: ["0152 444 77 31", "0152 444 77 13", "0125 444 77 31"], answer: "0152 444 77 31", explain: "0152 444 77 31." }
              ],
              checklist: [
                { id: "a2-w-points", label: "3 of the 4 points covered" },
                { id: "a2-w-greet", label: "Greeting and closing (Liebe Anna, … Viele Grüße)" },
                { id: "a2-w-past", label: "Past tense used for the weekend (war, hat gefallen, bin gefahren)" },
                { id: "a2-w-connectors", label: "Connectors used (weil, deshalb, aber, und dann)" }
              ],
              usefulPhrases: ["Liebe Anna,", "Vielen Dank für das schöne Wochenende bei dir!", "Hamburg hat mir sehr gefallen, besonders der Hafen.", "Die Rückfahrt war lang, aber ohne Probleme.", "Möchtest du mich bald in Berlin besuchen?", "Viele Grüße"]
            } },
          { id: "speaking", title: "Speaking", titleDe: "Sprechen", practiceMinutes: 15,
            realExam: { label: "about 15 minutes in pairs, 3 parts, no preparation",
              note: "Solo practice here: play both roles out loud, then rate yourself honestly." },
            instructions: "Sprechen Teil 1–3: introduce yourself, everyday conversation, agree on a time together.",
            advice: "Ask questions back. In Teil 3, say no politely once („Da kann ich leider nicht, weil …“) and suggest another time.",
            parts: [
              { id: "a2-s-1", teil: 1, title: "Teil 1 — Sich vorstellen",
                task: "Stellen Sie sich vor und beantworten Sie dann zwei Fragen des Prüfers.",
                points: ["Name, Alter, Herkunftsland, Wohnort, Sprachen, Beruf, Hobby", "Prüferfrage 1: „Warum lernen Sie Deutsch?“", "Prüferfrage 2: „Was machen Sie gern am Wochenende?“"],
                prepSeconds: 30, speakSeconds: 90,
                partnerNote: "Introduction first, then answer both examiner questions in full sentences." },
              { id: "a2-s-2", teil: 2, title: "Teil 2 — Ein Alltagsgespräch führen",
                task: "Thema: Einkaufen. Stellen Sie mit den Fragewörtern Fragen und beantworten Sie Fragen.",
                points: ["Wo …? — „Wo kaufst du ein?“", "Wie oft …? — „Wie oft gehst du einkaufen?“", "Was …? — „Was kaufst du am liebsten?“", "Beantworten Sie dieselben Fragen für sich selbst."],
                prepSeconds: 30, speakSeconds: 120,
                partnerNote: "Solo: ask each question, answer as your partner, then answer for yourself." },
              { id: "a2-s-3", teil: 3, title: "Teil 3 — Etwas aushandeln",
                task: "Sie möchten mit Ihrem Partner am Wochenende zusammen kochen. Finden Sie einen Termin. Ihr Kalender: Samstagvormittag Arbeit, Samstagnachmittag frei, Sonntagvormittag Sport, Sonntagnachmittag frei. Ihr Partner kann nur Samstagabend oder Sonntagvormittag.",
                points: ["Machen Sie einen Vorschlag.", "Sagen Sie einmal höflich nein und erklären Sie, warum.", "Einigen Sie sich auf einen Termin und eine Uhrzeit.", "Wer kauft ein? Was kochen Sie?"],
                prepSeconds: 30, speakSeconds: 120,
                partnerNote: "„Geht es am Samstagabend?“ — „Da kann ich leider nicht, weil … Wie wäre es am Sonntag …?“" }
            ] }
        ]
      },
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
