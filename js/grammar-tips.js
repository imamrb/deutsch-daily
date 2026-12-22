/* Deutsch Daily grammar tips (v102, owner: explanation tips & tricks).
   Topic-matched learning aids: a formula to copy, a memory hook, and a
   right-vs-wrong contrast. Rules are ordered specific -> general and
   matched against the lesson grammar title; first match wins, so a
   review lesson gets the tip for its main topic. No generic filler:
   every rule is tied to its topic, exam-strategy lessons get exam tips.
   Loaded before js/app.js; also require()-able by tests/smoke.js. */
(function (root) {
  "use strict";
  /* [title regex, formula, tip, wrong, right] — wrong/right may be "". */
  var RULES = [
    [/sein \(to be\)/, "ich bin · du bist · er/sie/es ist · wir/sie sind · ihr seid",
      "Memory hook: bin–bist–ist sounds like a little staircase. Say the six forms out loud in order until they feel like one word.",
      "Ich ist Imam.", "Ich bin Imam."],
    [/haben \(to have\)/, "ich habe · du hast · er/sie/es hat · wir/sie haben · ihr habt",
      "Only du and er/sie/es drop the -b-: hast, hat. Everywhere else haben keeps its full shape.",
      "Du habst Zeit.", "Du hast Zeit."],
    [/Numbers/, "21 = einundzwanzig (one-and-twenty)",
      "German flips two-digit numbers: say the ones first, then the tens — dreiundvierzig = three-and-forty = 43. Hear the last digit first when listening.",
      "zwanzig-eins", "einundzwanzig"],
    [/Regular present/, "ich -e · du -st · er/sie/es -t · wir/sie -en · ihr -t",
      "Trick: wir and sie always copy the infinitive ending -en. If you know the infinitive, you know two forms for free.",
      "Wir macht das.", "Wir machen das."],
    [/Articles der\/die\/das/, "der (m) · die (f) · das (n) — always learn noun + article together",
      "Endings give clues: -ung, -heit, -keit, -ion are die; -chen, -lein are das; -er for people/jobs is usually der. Learn 'die Zeitung', never just 'Zeitung'.",
      "das Zeitung", "die Zeitung"],
    [/Verb-second/, "Position 1 = anything · Position 2 = verb · then the rest",
      "Think of the verb as glued to slot 2. Whatever you move to the front, the verb stays second and the subject hops behind it.",
      "Heute ich gehe zur Arbeit.", "Heute gehe ich zur Arbeit."],
    [/Negation kein\/nicht/, "kein + noun (no/not a) · nicht + verb/adjective (not)",
      "Ask: is there a noun with ein- or no article? Use kein-. Everything else takes nicht, usually near the end.",
      "Ich habe nicht Zeit.", "Ich habe keine Zeit."],
    [/es gibt/, "Es gibt + accusative (den/einen, die/eine, das/ein)",
      "es gibt never changes — only the thing after it does. Masculine is the only one that visibly changes: einen.",
      "Es gibt ein Supermarkt hier.", "Es gibt einen Supermarkt hier."],
    [/es ist \+ adjective/, "Es ist + adjective (no ending!) · gern → lieber → am liebsten",
      "After ist, adjectives wear no ending at all. And gern has no -er: the ladder is gern, lieber, am liebsten.",
      "Es ist kalte heute.", "Es ist kalt heute."],
    [/gern\/lieber|gern \/ lieber/, "gern (like) → lieber (prefer) → am liebsten (favourite)",
      "Three fixed steps, no endings to build. Ich trinke gern Tee, lieber Kaffee, am liebsten Wasser.",
      "Ich trinke gerner Kaffee.", "Ich trinke lieber Kaffee."],
    [/möchten vs wollen|möchten \+ infinitive/, "möchten (would like, polite) · wollen (want, direct) — infinitive at the end",
      "In shops and cafés möchten is the safe, friendly choice. wollen can sound like a demand.",
      "Ich möchte einen Kaffee trinken gehen.", "Ich möchte einen Kaffee trinken."],
    [/möchten/, "ich möchte · du möchtest · er/sie möchte — infinitive goes last",
      "möchten is a modal in disguise: it takes position 2 and pushes the real verb, unchanged, to the end.",
      "Ich möchte trinken einen Kaffee.", "Ich möchte einen Kaffee trinken."],
    [/können/, "ich kann · du kannst · er kann · wir können — infinitive at the end",
      "Modal sandwich: modal in position 2, infinitive at the end, everything else is the filling.",
      "Ich kann gut Deutsch sprechen kann.", "Ich kann gut Deutsch sprechen."],
    [/müssen/, "ich muss · du musst · er muss · wir müssen",
      "Careful: German muss is English 'must/have to'. 'Must not' is darf nicht — Ich muss nicht gehen = I don't have to go.",
      "Ich muss nicht rauchen. (meaning: forbidden)", "Ich darf nicht rauchen."],
    [/dürfen\/sollen/, "dürfen = may / be allowed · sollen = should / be supposed to",
      "Permission = dürfen, instruction from someone else = sollen. Darf ich? is the polite door-opener.",
      "Soll ich hier sitzen? (asking permission)", "Darf ich hier sitzen?"],
    [/Modal/, "Modal (position 2) + … + infinitive (end)",
      "One bracket, two verbs: the modal opens it early, the infinitive closes it at the end. Nothing goes after the infinitive.",
      "Ich muss morgen arbeiten gehen.", "Ich muss morgen arbeiten."],
    [/Accusative pronouns/, "mich · dich · ihn (m) · sie (f) · es (n) · uns · euch",
      "Only ihn changes shape for masculine. If you can say den, you say ihn — same case, same job.",
      "Ich sehe er.", "Ich sehe ihn."],
    [/Accusative/, "Only masculine changes: der → den, ein → einen",
      "Shortcut: in the accusative, die and das stay exactly as they are. Spend your energy on der → den only.",
      "Ich kaufe der Apfel.", "Ich kaufe den Apfel."],
    [/Directions|zu, nach, in/, "nach + city/country · zu + person/place · in + building/room",
      "People get zu (zu Anna, zum Arzt), cities get nach (nach Berlin), and going inside gets in (ins Kino).",
      "Ich fahre zu Berlin.", "Ich fahre nach Berlin."],
    [/Separable/, "Prefix flies to the end: Ich stehe um 7 Uhr auf.",
      "Picture the prefix as a boomerang: the verb throws it to the end of the sentence. In the infinitive it sticks back on: aufstehen.",
      "Ich aufstehe um 7 Uhr.", "Ich stehe um 7 Uhr auf."],
    [/TeKaMoLo|time before place/, "Time → Cause → Manner → Place (TeKaMoLo)",
      "German lines up details like train carriages: when, why, how, where. Time almost always boards first.",
      "Ich fahre nach Berlin morgen.", "Ich fahre morgen nach Berlin."],
    [/Prepositions \+ accusative|bis \/ entlang/, "durch · für · gegen · ohne · um (+ bis, entlang) → always accusative",
      "Memory word: FUDGO — Für, Um, Durch, Gegen, Ohne. After these five, masculine is always den/einen.",
      "Das ist für der Mann.", "Das ist für den Mann."],
    [/Imperative/, "du: stem! (Komm!) · ihr: stem + -t! (Kommt!) · Sie: infinitive + Sie (Kommen Sie!)",
      "du-form = du-form minus -st: du kommst → Komm! Separable prefix still flies to the end: Ruf mich an!",
      "Du komm hier!", "Komm hier!"],
    [/Dative pronouns/, "mir · dir · ihm (m/n) · ihr (f) · uns · euch · ihnen/Ihnen",
      "Dative answers 'to/for whom?'. ihm covers both der and das — one form less to learn.",
      "Ich helfe er.", "Ich helfe ihm."],
    [/weh tun/, "Mir tut der Kopf weh. / Die Füße tun mir weh.",
      "The body part is the subject, you are the dative victim: literally 'the head hurts to me'. Plural body part → tun.",
      "Ich tue Kopf weh.", "Mir tut der Kopf weh."],
    [/Dative/, "der/das → dem · die → der · plural → den (+ -n on the noun)",
      "Dative plural adds an -n to the noun itself: den Kindern, den Frauen. That extra -n is the dative's fingerprint.",
      "mit den Kinder", "mit den Kindern"],
    [/Possessive/, "mein/dein/sein/ihr/unser/euer — endings work like ein/eine",
      "Possessives copy ein: mein (m/n), meine (f/plural), meinen (m accusative). Learn ein and you know them all.",
      "Das ist meine Bruder.", "Das ist mein Bruder."],
    [/Perfekt with sein|haben vs\. sein/, "Movement or change of state → sein; everything else → haben",
      "Ask: did the subject end up somewhere/something different? gegangen, gefahren, aufgestanden, geworden → sein. When unsure, haben wins most of the time.",
      "Ich habe nach Berlin gefahren.", "Ich bin nach Berlin gefahren."],
    [/Perfekt irregular/, "ge- + changed stem + -en: trinken → getrunken, sehen → gesehen",
      "Strong verbs change their vowel like English sing–sang–sung. Learn participle with the verb: trinken – trank – getrunken.",
      "Ich habe Wasser getrinkt.", "Ich habe Wasser getrunken."],
    [/Perfekt with separable/, "Prefix + ge + stem: aufgestanden, eingekauft, angerufen",
      "The ge- squeezes into the middle of separable verbs, right after the prefix.",
      "Ich habe geaufstanden.", "Ich bin aufgestanden."],
    [/Perfekt word order/, "Auxiliary position 2 + … + participle last",
      "Same bracket as modals: habe/bin early, participle closes the sentence. Time phrases go in the middle.",
      "Ich habe gestern gekauft ein Brot.", "Ich habe gestern ein Brot gekauft."],
    [/Perfekt/, "haben/sein (position 2) + … + ge-…-t (end)",
      "Regular participles are friendly: ge- + stem + -t (gemacht, gekauft, gespielt). Verbs ending -ieren skip the ge-: studiert.",
      "Ich habe gestudiert.", "Ich habe studiert."],
    [/Dative prepositions/, "aus · bei · mit · nach · seit · von · zu → always dative",
      "Chant them as one rhythm: aus-bei-mit-nach-seit-von-zu. After these, der/das become dem, die becomes der — no exceptions.",
      "Ich fahre mit der Bus.", "Ich fahre mit dem Bus."],
    [/Position verbs/, "stellen (put upright) / stehen (be standing) · legen / liegen",
      "Pairs: the -en verb with umlaut-ish change puts it there (accusative), the other says it's already there (dative). Ich stelle die Flasche auf den Tisch. Sie steht auf dem Tisch.",
      "Ich stehe die Flasche auf den Tisch.", "Ich stelle die Flasche auf den Tisch."],
    [/Two-way|wo\? \/ wohin/, "wo? (where, still) → dative · wohin? (where to, moving) → accusative",
      "One question decides the case: is it already there (wo → dem/der) or on its way (wohin → den/die/das)?",
      "Ich gehe in dem Park.", "Ich gehe in den Park."],
    [/weil vs\. denn/, "weil → verb at the end · denn → normal word order",
      "weil is a verb-kicker, denn is not. Same meaning, different machinery: …, weil ich müde bin. / …, denn ich bin müde.",
      "Ich bleibe zu Hause, weil ich bin müde.", "Ich bleibe zu Hause, weil ich müde bin."],
    [/weil|dass/, "weil/dass + … + verb LAST",
      "After weil or dass, save the verb for the very end — it feels late, that's correct. Comma before weil/dass, always.",
      "Ich denke, dass er kommt morgen.", "Ich denke, dass er morgen kommt."],
    [/Superlative/, "am + -sten: am schnellsten · irregular: am besten, am meisten, am höchsten",
      "Two superlative costumes: am schnellsten (how) and der schnellste (which one). gut → besser → am besten is fully irregular, learn as a set.",
      "Das ist am gutsten.", "Das ist am besten."],
    [/Comparative/, "adjective + -er + als: größer als · irregular: gut → besser, viel → mehr",
      "Comparison word is als, not wie: größer als. wie is only for equal: so groß wie.",
      "Berlin ist größer wie München.", "Berlin ist größer als München."],
    [/Reflexive/, "sich freuen auf (looking forward) · sich freuen über (happy about) · sich interessieren für",
      "The preposition is part of the verb — learn the trio verb + sich + preposition as one chunk, with its case.",
      "Ich freue mich für den Urlaub. (looking forward)", "Ich freue mich auf den Urlaub."],
    [/Adjective endings after der|Adjective declension after definite/, "After der/die/das: mostly -e, plural/dative/genitive -en",
      "The article already shows gender and case, so the adjective can relax: der gute Film, die guten Filme. Weak endings, strong article.",
      "der guter Film", "der gute Film"],
    [/Adjective endings after ein|Adjective declension after ein/, "ein guter Film (m) · eine gute Serie (f) · ein gutes Buch (n)",
      "ein shows no gender for m/n, so the adjective must: -er for der-words, -es for das-words. The ending carries the missing signal.",
      "ein gute Film", "ein guter Film"],
    [/Adjective endings in the accusative/, "einen guten Film · eine gute Serie · ein gutes Buch",
      "Accusative masculine is the busy corner again: einen guten. Feminine and neuter keep their nominative endings.",
      "Ich sehe einen guter Film.", "Ich sehe einen guten Film."],
    [/Adjective endings without article/, "No article → adjective copies der/die/das endings: guter Wein, kalte Milch, frisches Brot",
      "With no article to signal gender, the adjective ending does the article's job: -er/-e/-es like der/die/das.",
      "Ich trinke kalt Wasser.", "Ich trinke kaltes Wasser."],
    [/Adjective/, "Article strong → adjective weak (-e/-en); article weak → adjective strong",
      "One signal is enough: either the article or the adjective shows gender clearly, never both at full strength.",
      "der guter Mann", "der gute Mann"],
    [/Präteritum of sein and haben/, "war (was) · hatte (had) — the two Präteritum forms you use daily",
      "Even in speech, war and hatte beat bin gewesen / habe gehabt. These two are always Präteritum.",
      "Gestern ich bin krank gewesen.", "Gestern war ich krank."],
    [/Modal Präteritum \+ infinitive|Präteritum of modal/, "konnte · musste · wollte · durfte · sollte + infinitive at the end",
      "Modal Präteritum drops the umlaut: können → konnte, müssen → musste. Same bracket, infinitive still last.",
      "Ich könnte gestern nicht kommen. (past fact)", "Ich konnte gestern nicht kommen."],
    [/Präteritum vs\. Perfekt/, "Speaking → Perfekt (ich habe gemacht) · Writing/stories → Präteritum (ich machte)",
      "In conversation, Perfekt is the default past. Keep Präteritum for war, hatte, modals — and for reading.",
      "Gestern ich ging einkaufen und kaufte Brot. (chatting)", "Gestern bin ich einkaufen gegangen und habe Brot gekauft."],
    [/Präteritum/, "ich/er -te · du -test · wir/sie -ten (regular verbs)",
      "Regular Präteritum is one -t- plus present endings: machte, machtest, machten. Strong verbs change vowel instead: ging, kam, sah.",
      "Ich machtet das gestern.", "Ich machte das gestern."],
    [/Indirect yes\/no|ob/, "…, ob + … + verb last (whether/if)",
      "ob is the yes/no question packed into a clause: Kommst du? → Ich weiß nicht, ob du kommst. Verb goes last.",
      "Ich weiß nicht, ob kommst du.", "Ich weiß nicht, ob du kommst."],
    [/Indirect questions/, "Wissen Sie, wo … ist? — question word + verb last, no inversion",
      "Indirect questions borrow subordinate word order: the verb waits at the end, and there's a comma before the question word.",
      "Wissen Sie, wo ist der Bahnhof?", "Wissen Sie, wo der Bahnhof ist?"],
    [/damit vs\. um/, "Same subject → um … zu · different subject → damit + verb last",
      "Check who does both actions. Same person: um … zu. Two people: damit. Ich lerne Deutsch, um in Berlin zu arbeiten. / Ich erkläre es, damit du es verstehst.",
      "Ich erkläre es, um du es verstehst.", "Ich erkläre es, damit du es verstehst."],
    [/um … zu/, "um + … + zu + infinitive (in order to)",
      "zu glues itself before the infinitive at the end; separable verbs take it in the middle: um aufzustehen.",
      "Ich lerne Deutsch, um zu arbeiten in Berlin.", "Ich lerne Deutsch, um in Berlin zu arbeiten."],
    [/Formal requests|Könnten Sie/, "Könnten Sie …? + infinitive last · Ich möchte gern …",
      "Konjunktiv II is the politeness cushion: Könnten Sie mir helfen? sounds softer than Können Sie…? in every office and shop.",
      "Könnten Sie mir helfen zu?", "Könnten Sie mir helfen?"],
    [/Konjunktiv II past for regrets|hätte … sollen/, "Ich hätte … sollen / Ich wäre … gegangen (should have / would have)",
      "Regret formula: hätte/wäre + participle + modal infinitive at the very end. Ich hätte früher lernen sollen.",
      "Ich hätte früher sollen lernen.", "Ich hätte früher lernen sollen."],
    [/Konjunktiv II past/, "hätte/wäre + Partizip II (would have done)",
      "Past Konjunktiv = hätte or wäre (same choice as Perfekt haben/sein) + participle at the end.",
      "Ich würde gestern gekommen sein.", "Ich wäre gestern gekommen."],
    [/als ob|als-wenn|Unreal/, "als ob / wenn + Konjunktiv II, verb last: als ob er reich wäre",
      "Unreal worlds wear Konjunktiv II: Wenn ich Zeit hätte, würde ich reisen. hätte/wäre in the wenn-clause, würde in the main clause.",
      "Wenn ich habe Zeit, würde ich reisen.", "Wenn ich Zeit hätte, würde ich reisen."],
    [/Konjunktiv II of modals/, "könnte · müsste · sollte · dürfte · wollte",
      "Umlaut returns in Konjunktiv II modals: konnte → könnte. sollte = should (advice), müsste = would have to.",
      "Du sollst mehr schlafen. (soft advice)", "Du solltest mehr schlafen."],
    [/wäre, hätte|würde\/wäre\/hätte/, "wäre (would be) · hätte (would have) — no würde with sein/haben",
      "sein and haben use their own Konjunktiv forms. würde sein / würde haben sound wrong to German ears.",
      "Ich würde gern reich sein.", "Ich wäre gern reich."],
    [/Konjunktiv II/, "würde + infinitive last (would do)",
      "würde is the universal 'would': Ich würde gern kommen. Only sein/haben/modals prefer their own forms (wäre, hätte, könnte).",
      "Ich würde gern kommen würde.", "Ich würde gern kommen."],
    [/meiner Meinung nach|Opinion/, "Meiner Meinung nach + verb second · Ich finde, dass … + verb last",
      "Two opinion frames, two word orders: meiner Meinung nach keeps verb-second; dass kicks the verb to the end.",
      "Meiner Meinung nach das ist gut.", "Meiner Meinung nach ist das gut."],
    [/Passive perfect/, "ist … worden (has been done) — worden, not geworden",
      "Passive perfect drops the ge-: ist gebaut worden. geworden belongs to werden = become.",
      "Das Haus ist gebaut geworden.", "Das Haus ist gebaut worden."],
    [/Passive past/, "wurde + Partizip II (was done)",
      "Passive tense lives in werden: wird gebaut (now), wurde gebaut (then), ist gebaut worden (has been). The participle never changes.",
      "Das Haus wurde gebaut werden.", "Das Haus wurde gebaut."],
    [/Passive with von/, "von + dative = by whom: Das Bild wurde von Anna gemalt.",
      "The doer, if mentioned at all, hides in von + dative. Most passive sentences drop the doer completely — that's the point.",
      "Das Bild wurde von die Frau gemalt.", "Das Bild wurde von der Frau gemalt."],
    [/man-constructions|Passive vs\. active/, "man + verb (people/one does) — the spoken alternative to passive",
      "In speech, man sagt / man kann hier parken often replaces passive. Exam writing likes passive; conversation likes man.",
      "Man wird hier Deutsch gesprochen.", "Hier spricht man Deutsch."],
    [/Passive/, "werden (position 2) + … + Partizip II (end)",
      "Passive = werden + participle, and the object becomes the subject: Der Brief wird geschrieben. No von-phrase needed.",
      "Der Brief ist geschrieben von mir. (present passive)", "Der Brief wird von mir geschrieben."],
    [/Formal register|Formal vs\. informal/, "Sehr geehrte Frau … / Sehr geehrter Herr … · Mit freundlichen Grüßen",
      "Formal email frame: Sehr geehrte/r + name, Sie-form throughout, Mit freundlichen Grüßen + full name. Memorise the frame, fill the middle.",
      "Hallo Frau Müller, ich will einen Termin.", "Sehr geehrte Frau Müller, ich hätte gern einen Termin."],
    [/Futur I/, "werden (position 2) + … + infinitive (end)",
      "German often uses present + time word for the future: Morgen fahre ich nach Berlin. Futur I adds promise/prediction flavour: Ich werde dir helfen.",
      "Ich werde morgen nach Berlin fahren werde.", "Ich werde morgen nach Berlin fahren."],
    [/Relative clauses with prepositions/, "Preposition + dem/der/denen: der Mann, mit dem ich spreche",
      "The preposition decides the case, the noun's gender decides dem/der: mit dem Mann, mit der Frau, mit denen (plural).",
      "der Mann, mit den ich spreche", "der Mann, mit dem ich spreche"],
    [/Relative clauses in the accusative/, "den (m) · die (f) · das (n) · die (plural) — verb last",
      "Relative pronoun copies the noun's gender; its case comes from its job inside the relative clause. Masculine object → den.",
      "der Film, der ich gesehen habe", "der Film, den ich gesehen habe"],
    [/Relative clauses/, "der/die/das (matching the noun) + … + verb last",
      "The relative pronoun is a copy of the article — same gender — and it kicks the verb to the end. Commas on both sides.",
      "Das ist die Frau, die wohnt hier.", "Das ist die Frau, die hier wohnt."],
    [/Genitive prepositions/, "wegen · trotz · während · statt + genitive",
      "These four demand genitive: wegen des Wetters, trotz des Regens. In speech you'll hear dative too — in the exam, write genitive.",
      "wegen dem Wetter (in writing)", "wegen des Wetters"],
    [/Genitive/, "des/eines + noun-(e)s (m/n) · der/einer (f/plural)",
      "Masculine and neuter nouns grow an -s in genitive: des Mannes, des Kindes. Feminine nouns don't change: der Frau.",
      "das Auto von der Mann (written style)", "das Auto des Mannes"],
    [/da-compounds|da-\/wo-compounds/, "da + preposition: darauf, damit, davon (about it/them)",
      "For things (not people), da- replaces pronoun + preposition: Ich warte darauf. For people keep auf ihn / auf sie.",
      "Ich warte auf es.", "Ich warte darauf."],
    [/wo-compounds/, "wo + preposition: Worauf? Womit? Wovon? (about what?)",
      "Question twin of da-: Worauf wartest du? — Darauf. Asking about people uses auf wen? instead.",
      "Auf was wartest du?", "Worauf wartest du?"],
    [/Verbs with prepositions/, "sich freuen auf + Akk. (future) · sich freuen über + Akk. (already here)",
      "auf looks forward, über looks at what's already true: Ich freue mich auf den Urlaub (coming), über das Geschenk (received).",
      "Ich freue mich über den Urlaub nächste Woche.", "Ich freue mich auf den Urlaub nächste Woche."],
    [/Participles as adjectives|Present vs past participles/, "arbeitend (doing) vs. geöffnet (done) + adjective ending",
      "-end = active, in progress (der arbeitende Mensch); ge-…-t/en = finished, passive (die geöffnete Tür). Then normal adjective endings apply.",
      "die öffnende Tür (already open)", "die geöffnete Tür"],
    [/Connectors|einerseits|Sequencing/, "zuerst → dann → danach → schließlich · einerseits … andererseits",
      "Connectors are exam points in disguise: each one you use correctly shows structure. Learn them as pairs: einerseits/andererseits, zwar/aber, nicht nur/sondern auch.",
      "Zuerst ich stehe auf, dann ich frühstücke.", "Zuerst stehe ich auf, dann frühstücke ich."],
    [/Formal email/, "Anrede – Grund – Bitte – Schluss",
      "Four blocks, always in this order. Examiners scan for the frame first: greeting, reason, request, closing.",
      "", ""],
    [/Informal email/, "Liebe/Lieber … – news – invitation/question – Liebe Grüße",
      "du-form, contractions welcome, but keep the frame: greeting, your news, a question back, warm closing.",
      "", ""],
    [/Complaint|enquiry/, "sich beschweren über + Akk. · anfragen · höflich bitten um + Akk.",
      "Complaints stay polite in German exams: Leider muss ich mich beschweren… + fact + clear request (Ich bitte um …).",
      "Ich beschwere mich für den Lärm.", "Ich beschwere mich über den Lärm."],
    [/Timed writing/, "Plan 3 min – write – check cases and endings",
      "Last 3 minutes are for checking, not new sentences: verb position, article cases, adjective endings, capital nouns.",
      "", ""],
    [/Hören|listening|Simulation: sich vorstellen/, "Read the questions first — then listen for keywords, not every word",
      "Distractors are the trap: the first number/time you hear is often corrected. Wait for aber / doch / eigentlich before you decide.",
      "", ""],
    [/Lesen|Scanning|Matching|Elimination/, "Scan for keywords, then read only the matching lines closely",
      "Underline names, numbers and negations (nicht, kein, nie) — exam answers usually hide next to them.",
      "", ""],
    [/Sprachbausteine/, "Check the gap's neighbours: preposition → case, connector → word order",
      "Grammar gaps are decided by the words around them. weil/dass/ob → verb last; denn/aber → verb second.",
      "", ""],
    [/Sprechen|speaking|Simulation|Fillers/, "Also, ehrlich gesagt … · Wie sagt man …? · Könntest du das wiederholen?",
      "Repair phrases buy thinking time without silence. A short sentence you finish beats a long one you abandon.",
      "", ""],
    [/mock|Mock|Exam day|Timed drills|Weak-point|Final templates|Light revision/, "Exam rule: answer everything — a guess costs nothing, a blank scores nothing",
      "Work in passes: easy questions first, mark hard ones, return with fresh eyes. Watch the clock per part, not per question.",
      "", ""],
    [/Review/, "Say each form out loud once — speaking it fixes it better than reading it",
      "Review trick: cover the examples, rebuild one sentence of your own per rule, then check. Producing beats recognising.",
      "", ""]
  ];


  /* v102 owner: properly formatted tables where prose listed forms —
     conjugation, article/case endings, word order. Keyed by formula;
     article words are colour-coded at render (der/die/das). */
  var TABLES = {
    "ich bin · du bist · er/sie/es ist · wir/sie sind · ihr seid":
      { head: ["", "sein"], rows: [["ich","bin"],["du","bist"],["er/sie/es","ist"],["wir/sie/Sie","sind"],["ihr","seid"]] },
    "ich habe · du hast · er/sie/es hat · wir/sie haben · ihr habt":
      { head: ["", "haben"], rows: [["ich","habe"],["du","hast"],["er/sie/es","hat"],["wir/sie/Sie","haben"],["ihr","habt"]] },
    "ich -e · du -st · er/sie/es -t · wir/sie -en · ihr -t":
      { head: ["", "Ending", "machen"], rows: [["ich","-e","mache"],["du","-st","machst"],["er/sie/es","-t","macht"],["wir/sie/Sie","-en","machen"],["ihr","-t","macht"]] },
    "der (m) · die (f) · das (n) — always learn noun + article together":
      { head: ["", "der (m)", "die (f)", "das (n)", "Plural"], rows: [["Nominative","der","die","das","die"],["Accusative","den","die","das","die"],["Dative","dem","der","dem","den"]] },
    "Only masculine changes: der → den, ein → einen":
      { head: ["", "der (m)", "die (f)", "das (n)"], rows: [["Nominative","der / ein","die / eine","das / ein"],["Accusative","den / einen","die / eine","das / ein"]] },
    "der/das → dem · die → der · plural → den (+ -n on the noun)":
      { head: ["", "der (m)", "die (f)", "das (n)", "Plural"], rows: [["Nominative","der","die","das","die"],["Dative","dem","der","dem","den + -n"]] },
    "mich · dich · ihn (m) · sie (f) · es (n) · uns · euch":
      { head: ["Subject", "Accusative"], rows: [["ich","mich"],["du","dich"],["er","ihn"],["sie","sie"],["es","es"],["wir","uns"],["ihr","euch"],["sie/Sie","sie/Sie"]] },
    "mir · dir · ihm (m/n) · ihr (f) · uns · euch · ihnen/Ihnen":
      { head: ["Subject", "Dative"], rows: [["ich","mir"],["du","dir"],["er/es","ihm"],["sie","ihr"],["wir","uns"],["ihr","euch"],["sie/Sie","ihnen/Ihnen"]] },
    "mein/dein/sein/ihr/unser/euer — endings work like ein/eine":
      { head: ["", "der (m)", "die (f)", "das (n)", "Plural"], rows: [["Nominative","mein","meine","mein","meine"],["Accusative","meinen","meine","mein","meine"]] },
    "Position 1 = anything · Position 2 = verb · then the rest":
      { head: ["1", "2 (verb)", "Rest"], rows: [["Ich","gehe","heute zur Arbeit."],["Heute","gehe","ich zur Arbeit."],["Zur Arbeit","gehe","ich heute."]] },
    "Time → Cause → Manner → Place (TeKaMoLo)":
      { head: ["Time", "Cause", "Manner", "Place"], rows: [["morgen","wegen der Arbeit","mit dem Zug","nach Berlin"]] },
    "Modal (position 2) + … + infinitive (end)":
      { head: ["Subject", "Modal", "…", "Infinitive"], rows: [["Ich","muss","morgen","arbeiten."],["Du","kannst","gut Deutsch","sprechen."]] },
    "haben/sein (position 2) + … + ge-…-t (end)":
      { head: ["Subject", "haben/sein", "…", "Participle"], rows: [["Ich","habe","gestern ein Brot","gekauft."],["Sie","ist","nach Berlin","gefahren."]] },
    "weil/dass + … + verb LAST":
      { head: ["Main clause", "weil/dass", "…", "Verb last"], rows: [["Ich bleibe zu Hause,","weil","ich müde","bin."],["Ich denke,","dass","er morgen","kommt."]] },
    "wo? (where, still) → dative · wohin? (where to, moving) → accusative":
      { head: ["Question", "Case", "Example"], rows: [["wo? (still)","Dative: dem/der","in dem Park"],["wohin? (moving)","Accusative: den/die/das","in den Park"]] },
    "ein guter Film (m) · eine gute Serie (f) · ein gutes Buch (n)":
      { head: ["", "der (m)", "die (f)", "das (n)"], rows: [["Nominative","ein guter","eine gute","ein gutes"],["Accusative","einen guten","eine gute","ein gutes"]] },
    "After der/die/das: mostly -e, plural/dative/genitive -en":
      { head: ["", "der (m)", "die (f)", "das (n)", "Plural"], rows: [["Nominative","der gute","die gute","das gute","die guten"],["Accusative","den guten","die gute","das gute","die guten"],["Dative","dem guten","der guten","dem guten","den guten"]] },
    "des/eines + noun-(e)s (m/n) · der/einer (f/plural)":
      { head: ["", "der (m)", "die (f)", "das (n)", "Plural"], rows: [["Genitive","des Mannes","der Frau","des Kindes","der Kinder"]] },
    "der/die/das (matching the noun) + … + verb last":
      { head: ["Noun", "Relative", "…", "Verb last"], rows: [["die Frau,","die","hier","wohnt"],["der Film,","den","ich gesehen","habe"],["das Buch,","das","ich","lese"]] },
    "werden (position 2) + … + Partizip II (end)":
      { head: ["Subject", "werden", "…", "Participle"], rows: [["Der Brief","wird","von mir","geschrieben."],["Die Tür","wurde","gestern","geöffnet."]] },
    "werden (position 2) + … + infinitive (end)":
      { head: ["Subject", "werden", "…", "Infinitive"], rows: [["Ich","werde","dir morgen","helfen."],["Es","wird","morgen","regnen."]] },
    "würde + infinitive last (would do)":
      { head: ["Subject", "würde", "…", "Infinitive"], rows: [["Ich","würde","gern","kommen."],["Wir","würden","lieber","bleiben."]] },
    "um + … + zu + infinitive (in order to)":
      { head: ["Main clause", "um", "…", "zu + infinitive"], rows: [["Ich lerne Deutsch,","um","in Berlin","zu arbeiten."]] },
    "gern (like) → lieber (prefer) → am liebsten (favourite)":
      { head: ["gern", "lieber", "am liebsten"], rows: [["Ich trinke gern Tee,","lieber Kaffee,","am liebsten Wasser."]] },
    "adjective + -er + als: größer als · irregular: gut → besser, viel → mehr":
      { head: ["", "Comparative", "Superlative"], rows: [["schnell","schneller","am schnellsten"],["gut","besser","am besten"],["viel","mehr","am meisten"],["gern","lieber","am liebsten"]] },
    "am + -sten: am schnellsten · irregular: am besten, am meisten, am höchsten":
      { head: ["", "Comparative", "Superlative"], rows: [["schnell","schneller","am schnellsten"],["gut","besser","am besten"],["hoch","höher","am höchsten"]] }
  };

  function matchTitle(title) {
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i][0].test(title)) {
        return { formula: RULES[i][1], tip: RULES[i][2],
                 wrong: RULES[i][3], right: RULES[i][4],
                 table: TABLES[RULES[i][1]] || null };
      }
    }
    return null;
  }
  function tipFor(lesson) {
    if (!lesson || !lesson.grammar) return null;
    var title = String(lesson.grammar.title || "");
    /* Review lessons inherit the tip of the topic they review
       ("Review: passive, formal register" -> passive tip), so the
       generic review tip is only a last resort. */
    var review = title.match(/^Review:\s*(.+)$/i);
    if (review) {
      var inner = matchTitle(review[1]) ||
        matchTitle(review[1].replace(/(^|[\s,])(\w)/g, function (m, p, c) {
          return p + c.toUpperCase();
        }));
      if (inner && !/^Say each form/.test(inner.formula)) return inner;
    }
    return matchTitle(title);
  }

  /* One memory hook per cheat sheet, keyed by sheet title. */
  var SHEET_TIPS = {
    "Articles & cases": "Only masculine visibly changes in the accusative (der → den). In the dative, plural nouns grow an -n: den Kindern.",
    "Personal pronouns": "ich bin, du bist, er ist — say the staircase out loud. Dative ihm covers both der and das.",
    "Present tense": "wir/sie copy the infinitive (-en). Modal sandwich: modal in position 2, infinitive at the end.",
    "Modal verbs": "dürfen = permission, sollen = someone else's instruction, müssen = have to. 'Must not' is darf nicht.",
    "Perfekt (spoken past)": "Movement/change → sein, everything else → haben. -ieren verbs skip the ge-: studiert, telefoniert.",
    "Prepositions & their cases": "FUDGO (für, um, durch, gegen, ohne) always accusative. aus-bei-mit-nach-seit-von-zu always dative. wo? → dative, wohin? → accusative.",
    "Connectors & word order": "weil/dass/ob kick the verb to the end; denn/aber/und keep verb-second. The connector decides, not the meaning.",
    "Konjunktiv II (would / could)": "würde + infinitive for most verbs; wäre/hätte/könnte for sein/haben/modals. Past: hätte/wäre + participle."
  };
  function sheetTip(title) { return SHEET_TIPS[title] || ""; }

  var api = { tipFor: tipFor, sheetTip: sheetTip, rules: RULES };
  root.DD_GRAMMAR_TIPS = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
