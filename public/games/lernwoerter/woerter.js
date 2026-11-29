/* Lernwörter der Klasse 3c – hier kommen neue Listen dazu.

   Neue Liste: unten in LISTEN einen Block anhängen (die neueste Liste zuletzt). Das Spiel zeigt dann eine
   Auswahl der Listen und „Alle Wörter“. Sonst ist nichts zu ändern (keine Änderung an games.json nötig).

   Felder je Wort:
     w        das Wort, genau so geschrieben wie auf dem Blatt (Nomen groß)
     tipp     Merksatz, kurz und kindgerecht – erscheint nach dem Lösen
     luecken  Lückenwörter: die Merkstelle in [eckigen Klammern] und 2–3 Antworten, die erste ist richtig.
              Die Merkstellen werden beim Anschauen farbig hervorgehoben.
     falsch   drei typische Falschschreibungen für „Richtig geschrieben?“ – keine echten anderen Wörter
   Der Durchspiel-Test (tools/spieltests/lernwoerter.js) prüft jede Liste auf Fehler. */

export const LISTEN = [
  {
    id: 'advent',
    titel: 'Advent',
    emoji: '🎄',
    woerter: [
      { w: 'vornehmen', tipp: 'vor schreibt man mit v. Bei nehmen hörst du das h nicht – merk es dir!',
        luecken: [['[v]ornehmen', 'v', 'f', 'w'], ['vorne[h]men', 'h', 'e', 'r']], falsch: ['fornehmen', 'vornemen', 'vorneemen'] },
      { w: 'mehr', tipp: 'mehr mit h – genau wie sehr.',
        luecken: [['me[h]r', 'h', 'e', 'r']], falsch: ['mer', 'meer', 'mähr'] },
      { w: 'sehr', tipp: 'sehr mit h – genau wie mehr.',
        luecken: [['se[h]r', 'h', 'e', 'r']], falsch: ['ser', 'seer', 'sähr'] },
      { w: 'Weihnachten', tipp: 'Weihnachten ist ein Nomen: groß! In Weih steckt ein h.',
        luecken: [['Wei[h]nachten', 'h', 'n', 'e'], ['Weihna[ch]ten', 'ch', 'sch', 'k'], ['[W]eihnachten', 'W', 'w']],
        falsch: ['Weinachten', 'Weihnachen', 'weihnachten'] },
      { w: 'Schluss', tipp: 'Nach dem kurzen u kommt ss. Schluss ist ein Nomen: groß!',
        luecken: [['Schlu[ss]', 'ss', 's', 'ß'], ['[S]chluss', 'S', 's']], falsch: ['Schlus', 'Schluß', 'schluss'] },
      { w: 'erzählen', tipp: 'erzählen mit ä und h – wie die Erzählung.',
        luecken: [['erz[ä]hlen', 'ä', 'e', 'a'], ['erzä[h]len', 'h', 'l', 'e']], falsch: ['erzälen', 'erzehlen', 'ärzählen'] },
      { w: 'denn', tipp: 'denn mit nn: „Ich lache, denn es ist lustig.“',
        luecken: [['de[nn]', 'nn', 'n', 'hn']], falsch: ['dehn', 'dän', 'dehnn'] },
      { w: 'danach', tipp: 'danach = da + nach. Am Ende steht ch.',
        luecken: [['dana[ch]', 'ch', 'g', 'sch'], ['da[n]ach', 'n', 'nn', 'm']], falsch: ['danag', 'dannach', 'dahnach'] },
      { w: 'Adventskalender', tipp: 'Advent mit v. In der Mitte ein s: Advent-s-kalender.',
        luecken: [['Ad[v]entskalender', 'v', 'w', 'f'], ['Advent[s]kalender', 's', 'z', 'ß'], ['Adventskalend[er]', 'er', 'a', 'ar']],
        falsch: ['Adwentskalender', 'Adventkalender', 'Adventskalenda'] },
      { w: 'Jahr', tipp: 'Jahr mit h. Es ist ein Nomen: groß!',
        luecken: [['Ja[h]r', 'h', 'a', 'r'], ['[J]ahr', 'J', 'j']], falsch: ['Jar', 'Jaar', 'jahr'] },
      { w: 'ohne', tipp: 'ohne mit h – das h hörst du nicht.',
        luecken: [['o[h]ne', 'h', 'n', 'o']], falsch: ['one', 'ohnne', 'oone'] },
      { w: 'zuerst', tipp: 'zuerst = zu + erst. Am Ende st, nicht scht.',
        luecken: [['zuer[st]', 'st', 'scht', 'sd'], ['[z]uerst', 'z', 's', 'ts']], falsch: ['zuerscht', 'zurst', 'suerst'] },
      { w: 'Uhr', tipp: 'Uhr mit h. Es ist ein Nomen: groß!',
        luecken: [['U[h]r', 'h', 'u', 'r'], ['[U]hr', 'U', 'u']], falsch: ['Uer', 'uhr', 'Uhrr'] },
      { w: 'sich freuen', tipp: 'freuen mit eu – wie die Freude. sich mit ch.',
        luecken: [['sich fr[eu]en', 'eu', 'äu', 'oi'], ['si[ch] freuen', 'ch', 'sch', 'g']], falsch: ['sich froien', 'sich fräuen', 'sisch freuen'] },
      { w: 'ihre', tipp: 'ihre mit h – wie ihr.',
        luecken: [['i[h]re', 'h', 'e']], falsch: ['iere', 'ire', 'ihrre'] },
      { w: 'Stühle', tipp: 'ein Stuhl – viele Stühle. Mit h und groß geschrieben.',
        luecken: [['St[ü]hle', 'ü', 'u', 'ue'], ['Stü[h]le', 'h', 'l', 'e'], ['[St]ühle', 'St', 'Scht']],
        falsch: ['Stüle', 'Schtühle', 'stühle'] },
    ],
  },
];
