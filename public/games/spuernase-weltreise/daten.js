/* Spürnase auf Weltreise – Inhalte: Länder mit Hinweisen, die Langfinger-Bande, Zeugen und Beute.
   Alle Texte kindgerecht und kurz (3. Klasse). Hinweise sind Sätze mit {P} = „Er“/„Sie“ (Satzanfang).

   Land: id (ISO, auch Flaggen-Datei), land, nach („nach Frankreich“ / „in die USA“), stadt, lon/lat (Stadt),
         lab = [lon, lat, Größe] der Beschriftung, kont (Kontinent, '' = zwei Kontinente),
         lm (Sehenswürdigkeit im 4. Fall), essen, tier (Mehrzahl, oder ''), fahne, sprache (oder ''), info. */

export const LAENDER = [
  /* Europa */
  { id: 'DE', land: 'Deutschland', nach: 'nach Deutschland', stadt: 'Berlin', lon: 13.40, lat: 52.52, lab: [9.7, 51.3, 1.12], kont: 'Europa',
    lm: 'das Brandenburger Tor', essen: 'Brezeln und Bratwurst', tier: '', fahne: 'schwarz, rot und gold', sprache: 'Deutsch',
    info: 'Berlin ist die Hauptstadt von Deutschland. Hier steht das Brandenburger Tor.' },
  { id: 'AT', land: 'Österreich', nach: 'nach Österreich', stadt: 'Wien', lon: 16.37, lat: 48.21, lab: [14.4, 47.6, 0.69], kont: 'Europa',
    lm: 'das Schloss Schönbrunn', essen: 'Wiener Schnitzel und Apfelstrudel', tier: '', fahne: 'rot, weiß, rot – in Streifen übereinander', sprache: 'Deutsch',
    info: 'Wien ist die Hauptstadt von Österreich. Im Schloss Schönbrunn wohnte früher die Kaiserin Sisi.' },
  { id: 'FR', land: 'Frankreich', nach: 'nach Frankreich', stadt: 'Paris', lon: 2.35, lat: 48.86, lab: [2.4, 47, 1.31], kont: 'Europa',
    lm: 'den Eiffelturm', essen: 'Croissants', tier: '', fahne: 'blau, weiß und rot – in Streifen nebeneinander', sprache: 'Französisch',
    info: 'Paris ist die Hauptstadt von Frankreich. Der Eiffelturm ist 330 Meter hoch.' },
  { id: 'IT', land: 'Italien', nach: 'nach Italien', stadt: 'Rom', lon: 12.50, lat: 41.90, lab: [10.6, 45.3, 0.74], kont: 'Europa',
    lm: 'das Kolosseum', essen: 'Pizza und Spaghetti', tier: '', fahne: 'grün, weiß und rot', sprache: 'Italienisch',
    info: 'Rom ist die Hauptstadt von Italien. Das Kolosseum ist fast 2000 Jahre alt.' },
  { id: 'ES', land: 'Spanien', nach: 'nach Spanien', stadt: 'Barcelona', lon: 2.17, lat: 41.39, lab: [-3.7, 39.5, 1.21], kont: 'Europa',
    lm: 'die Kirche Sagrada Família', essen: 'Paella mit Reis und Meeresfrüchten', tier: '', fahne: 'rot und gelb, mit einem breiten gelben Streifen', sprache: 'Spanisch',
    info: 'Barcelona liegt in Spanien am Mittelmeer. An der Kirche Sagrada Família bauen sie seit über 140 Jahren.' },
  { id: 'PT', land: 'Portugal', nach: 'nach Portugal', stadt: 'Lissabon', lon: -9.14, lat: 38.72, lab: [-7.7, 40.7, 0.59], kont: 'Europa',
    lm: 'den Turm von Belém am Fluss', essen: 'kleine Puddingtörtchen', tier: '', fahne: 'grün und rot, mit einem Wappen', sprache: 'Portugiesisch',
    info: 'Lissabon ist die Hauptstadt von Portugal. Von hier segelten früher Entdecker über die Meere.' },
  { id: 'GB', land: 'Großbritannien', nach: 'nach Großbritannien', stadt: 'London', lon: -0.13, lat: 51.51, lab: [-1.5, 52.7, 0.77], kont: 'Europa',
    lm: 'den Glockenturm Big Ben', essen: 'Fish and Chips', tier: '', fahne: 'blau, mit roten und weißen Kreuzen', sprache: 'Englisch',
    info: 'London ist die Hauptstadt von Großbritannien. Der König wohnt im Buckingham-Palast.' },
  { id: 'NL', land: 'Niederlande', nach: 'in die Niederlande', stadt: 'Amsterdam', lon: 4.90, lat: 52.37, lab: [6.1, 52.8, 0.54], kont: 'Europa',
    lm: 'die Windmühlen und Tulpenfelder', essen: 'Käse', tier: '', fahne: 'rot, weiß und blau – in Streifen übereinander', sprache: 'Niederländisch',
    info: 'Amsterdam ist die Hauptstadt der Niederlande. Dort gibt es mehr Fahrräder als Menschen.' },
  { id: 'GR', land: 'Griechenland', nach: 'nach Griechenland', stadt: 'Athen', lon: 23.73, lat: 37.98, lab: [21.7, 39.7, 0.62], kont: 'Europa',
    lm: 'die Akropolis', essen: 'Oliven und Schafskäse', tier: '', fahne: 'blau-weiß gestreift, mit einem weißen Kreuz', sprache: 'Griechisch',
    info: 'Athen ist die Hauptstadt von Griechenland. Die Tempel auf der Akropolis sind fast 2500 Jahre alt.' },
  { id: 'NO', land: 'Norwegen', nach: 'nach Norwegen', stadt: 'Oslo', lon: 10.75, lat: 59.91, lab: [9.3, 60.9, 0.97], kont: 'Europa',
    lm: 'die tiefen Fjorde', essen: 'Lachs', tier: 'Rentiere', fahne: 'rot, mit einem blau-weißen Kreuz', sprache: 'Norwegisch',
    info: 'Oslo ist die Hauptstadt von Norwegen. Im Sommer wird es dort fast nie dunkel.' },
  { id: 'SE', land: 'Schweden', nach: 'nach Schweden', stadt: 'Stockholm', lon: 18.07, lat: 59.33, lab: [18.4, 65.6, 1.05], kont: 'Europa',
    lm: 'das alte Schiff Vasa im Museum', essen: 'Köttbullar – kleine Fleischbällchen', tier: 'Elche', fahne: 'blau, mit einem gelben Kreuz', sprache: 'Schwedisch',
    info: 'Stockholm ist die Hauptstadt von Schweden. Die Stadt ist auf 14 Inseln gebaut.' },
  { id: 'IS', land: 'Island', nach: 'nach Island', stadt: 'Reykjavík', lon: -21.94, lat: 64.15, lab: [-18.9, 64.6, 0.74], kont: 'Europa',
    lm: 'die heißen Springquellen (Geysire)', essen: 'Fischsuppe', tier: 'Papageitaucher', fahne: 'blau, mit einem rot-weißen Kreuz', sprache: 'Isländisch',
    info: 'Reykjavík ist die Hauptstadt von Island. Auf der Insel gibt es Vulkane und Gletscher.' },
  { id: 'RU', land: 'Russland', nach: 'nach Russland', stadt: 'Moskau', lon: 37.62, lat: 55.76, lab: [95.2, 63.5, 1.4], kont: 'Europa',
    lm: 'die bunte Basilius-Kathedrale', essen: 'Borschtsch – eine rote Suppe', tier: 'Braunbären', fahne: 'weiß, blau und rot', sprache: 'Russisch',
    info: 'Moskau ist die Hauptstadt von Russland. Russland ist das größte Land der Welt.' },
  { id: 'TR', land: 'Türkei', nach: 'in die Türkei', stadt: 'Istanbul', lon: 28.98, lat: 41.01, lab: [33.9, 39.3, 1.18], kont: '',
    lm: 'die Blaue Moschee', essen: 'Döner und Baklava', tier: '', fahne: 'rot, mit einem weißen Mond und Stern', sprache: 'Türkisch',
    info: 'Istanbul liegt in der Türkei. Die Stadt liegt in zwei Erdteilen: in Europa und in Asien.' },

  /* Asien */
  { id: 'CN', land: 'China', nach: 'nach China', stadt: 'Peking', lon: 116.40, lat: 39.90, lab: [107.6, 33.2, 1.4], kont: 'Asien',
    lm: 'die Chinesische Mauer', essen: 'Frühlingsrollen', tier: 'Pandabären', fahne: 'rot, mit fünf gelben Sternen', sprache: 'Chinesisch',
    info: 'Peking ist die Hauptstadt von China. Die Chinesische Mauer ist über 20 000 Kilometer lang.' },
  { id: 'JP', land: 'Japan', nach: 'nach Japan', stadt: 'Tokio', lon: 139.69, lat: 35.69, lab: [142.7, 43.5, 0.69], kont: 'Asien',
    lm: 'den Vulkan Fuji', essen: 'Sushi', tier: 'Schneeaffen', fahne: 'weiß, mit einem roten Kreis', sprache: 'Japanisch',
    info: 'Tokio ist die Hauptstadt von Japan. Es ist eine der größten Städte der Welt.' },
  { id: 'IN', land: 'Indien', nach: 'nach Indien', stadt: 'Neu-Delhi', lon: 77.21, lat: 28.61, lab: [79.5, 22.6, 1.4], kont: 'Asien',
    lm: 'den weißen Palast Taj Mahal', essen: 'scharfes Curry', tier: 'Tiger', fahne: 'orange, weiß und grün, mit einem blauen Rad', sprache: 'Hindi',
    info: 'Neu-Delhi ist die Hauptstadt von Indien. In Indien leben mehr als 1,4 Milliarden Menschen.' },
  { id: 'TH', land: 'Thailand', nach: 'nach Thailand', stadt: 'Bangkok', lon: 100.50, lat: 13.76, lab: [101.1, 15.5, 0.99], kont: 'Asien',
    lm: 'die goldenen Tempel', essen: 'Mango mit Klebreis', tier: 'Elefanten', fahne: 'rot, weiß und blau gestreift', sprache: 'Thai',
    info: 'Bangkok ist die Hauptstadt von Thailand. Auf dem Fluss gibt es schwimmende Märkte.' },
  { id: 'AE', land: 'Vereinigte Arabische Emirate', nach: 'in die Vereinigten Arabischen Emirate', stadt: 'Dubai', lon: 55.27, lat: 25.20, lab: [54.4, 23.4, 0.57], kont: 'Asien',
    lm: 'den Burj Khalifa (das höchste Haus der Welt)', essen: 'süße Datteln', tier: 'Kamele', fahne: 'grün, weiß und schwarz, mit einem roten Streifen', sprache: 'Arabisch',
    info: 'Dubai liegt in den Vereinigten Arabischen Emiraten. Das höchste Haus der Welt ist hier 828 Meter hoch!' },
  { id: 'NP', land: 'Nepal', nach: 'nach Nepal', stadt: 'Kathmandu', lon: 85.32, lat: 27.71, lab: [82.1, 28.9, 0.67], kont: 'Asien',
    lm: 'den Mount Everest (den höchsten Berg der Welt)', essen: 'Momos – kleine Teigtaschen', tier: 'Yaks', fahne: 'nicht eckig, sondern aus zwei roten Dreiecken', sprache: 'Nepali',
    info: 'Kathmandu ist die Hauptstadt von Nepal. In Nepal steht der höchste Berg der Welt.' },

  /* Afrika */
  { id: 'EG', land: 'Ägypten', nach: 'nach Ägypten', stadt: 'Kairo', lon: 31.24, lat: 30.04, lab: [29.4, 25.7, 1.4], kont: 'Afrika',
    lm: 'die Pyramiden', essen: 'Falafel', tier: 'Krokodile im Nil', fahne: 'rot, weiß und schwarz, mit einem goldenen Adler', sprache: 'Arabisch',
    info: 'Kairo ist die Hauptstadt von Ägypten. Die Pyramiden sind über 4500 Jahre alt.' },
  { id: 'MA', land: 'Marokko', nach: 'nach Marokko', stadt: 'Marrakesch', lon: -7.99, lat: 31.63, lab: [-6.8, 31.9, 0.95], kont: 'Afrika',
    lm: 'den großen Markt mit den Gauklern', essen: 'Couscous', tier: '', fahne: 'rot, mit einem grünen Stern', sprache: 'Arabisch',
    info: 'Marrakesch liegt in Marokko. Die Häuser der Altstadt sind rot-orange.' },
  { id: 'KE', land: 'Kenia', nach: 'nach Kenia', stadt: 'Nairobi', lon: 36.82, lat: -1.29, lab: [37.7, 0.1, 1.19], kont: 'Afrika',
    lm: 'eine Safari im Nationalpark', essen: 'Ugali – einen festen Maisbrei', tier: 'Giraffen und Löwen', fahne: 'schwarz, rot und grün, mit einem Schild', sprache: 'Suaheli',
    info: 'Nairobi ist die Hauptstadt von Kenia. Gleich neben der Stadt leben Giraffen und Zebras.' },
  { id: 'ZA', land: 'Südafrika', nach: 'nach Südafrika', stadt: 'Kapstadt', lon: 18.42, lat: -33.92, lab: [23.3, -30.6, 1.38], kont: 'Afrika',
    lm: 'den Tafelberg', essen: 'Biltong – Trockenfleisch', tier: 'Pinguine am Strand', fahne: 'bunt, mit einem grünen Y', sprache: '',
    info: 'Kapstadt liegt in Südafrika. Am Strand dort leben echte Pinguine!' },
  { id: 'MG', land: 'Madagaskar', nach: 'nach Madagaskar', stadt: 'Antananarivo', lon: 47.52, lat: -18.88, lab: [46.7, -18.1, 1.03], kont: 'Afrika',
    lm: 'die dicken Affenbrotbäume', essen: 'Reis mit Gemüse', tier: 'Lemuren', fahne: 'weiß, rot und grün', sprache: 'Madagassisch',
    info: 'Madagaskar ist eine riesige Insel vor Afrika. Lemuren gibt es nur hier.' },

  /* Nordamerika */
  { id: 'US', land: 'USA', nach: 'in die USA', stadt: 'New York', lon: -74.01, lat: 40.71, lab: [-97.4, 39.3, 1.4], kont: 'Nordamerika',
    lm: 'die Freiheitsstatue', essen: 'Hamburger und Hotdogs', tier: 'Weißkopfseeadler', fahne: 'rot-weiß gestreift, mit 50 weißen Sternen auf Blau', sprache: 'Englisch',
    info: 'New York ist die größte Stadt der USA. Die Freiheitsstatue war ein Geschenk aus Frankreich.' },
  { id: 'CA', land: 'Kanada', nach: 'nach Kanada', stadt: 'Toronto', lon: -79.38, lat: 43.65, lab: [-117.3, 58.5, 1.4], kont: 'Nordamerika',
    lm: 'die Niagarafälle', essen: 'Pfannkuchen mit Ahornsirup', tier: 'Biber', fahne: 'rot und weiß, mit einem roten Ahornblatt', sprache: '',
    info: 'Toronto ist die größte Stadt Kanadas. Ganz in der Nähe donnern die Niagarafälle.' },
  { id: 'MX', land: 'Mexiko', nach: 'nach Mexiko', stadt: 'Mexiko-Stadt', lon: -99.13, lat: 19.43, lab: [-101.9, 24.1, 1.4], kont: 'Nordamerika',
    lm: 'die alten Pyramiden der Azteken', essen: 'Tacos', tier: '', fahne: 'grün, weiß und rot, mit einem Adler', sprache: 'Spanisch',
    info: 'Mexiko-Stadt ist die Hauptstadt von Mexiko. Kakao für Schokolade kommt ursprünglich aus Mexiko.' },
  { id: 'CU', land: 'Kuba', nach: 'nach Kuba', stadt: 'Havanna', lon: -82.37, lat: 23.11, lab: [-76.2, 20.5, 0.52], kont: 'Nordamerika',
    lm: 'die bunten alten Autos', essen: 'Reis mit schwarzen Bohnen', tier: '', fahne: 'blau-weiß gestreift, mit einem roten Dreieck', sprache: 'Spanisch',
    info: 'Havanna ist die Hauptstadt von Kuba. Dort fahren bunte Autos, die über 60 Jahre alt sind.' },

  /* Südamerika */
  { id: 'BR', land: 'Brasilien', nach: 'nach Brasilien', stadt: 'Rio de Janeiro', lon: -43.21, lat: -22.91, lab: [-50.1, -11, 1.4], kont: 'Südamerika',
    lm: 'die große Christus-Statue auf dem Berg', essen: 'frische Kokosnüsse', tier: 'Tukane und Papageien', fahne: 'grün, mit einer gelben Raute und einer blauen Kugel', sprache: 'Portugiesisch',
    info: 'Rio de Janeiro liegt in Brasilien. Jedes Jahr feiern hier Millionen Menschen Karneval.' },
  { id: 'AR', land: 'Argentinien', nach: 'nach Argentinien', stadt: 'Buenos Aires', lon: -58.38, lat: -34.60, lab: [-64.2, -32, 1.4], kont: 'Südamerika',
    lm: 'die Tango-Tänzer auf der Straße', essen: 'Empanadas – gefüllte Teigtaschen', tier: '', fahne: 'hellblau und weiß, mit einer goldenen Sonne', sprache: 'Spanisch',
    info: 'Buenos Aires ist die Hauptstadt von Argentinien. Hier wurde der Tanz Tango erfunden.' },
  { id: 'PE', land: 'Peru', nach: 'nach Peru', stadt: 'Cusco', lon: -71.97, lat: -13.53, lab: [-72.6, -13.3, 1.24], kont: 'Südamerika',
    lm: 'die Inka-Stadt Machu Picchu', essen: 'bunte Kartoffeln', tier: 'Lamas', fahne: 'rot, weiß, rot – in Streifen nebeneinander', sprache: 'Spanisch',
    info: 'Cusco liegt hoch in den Bergen von Peru. Früher war es die Hauptstadt der Inka.' },

  /* Australien und Ozeanien */
  { id: 'AU', land: 'Australien', nach: 'nach Australien', stadt: 'Sydney', lon: 151.21, lat: -33.87, lab: [132.3, -23.4, 1.4], kont: 'Australien und Ozeanien',
    lm: 'das Opernhaus mit dem Muschel-Dach', essen: 'Würstchen vom Strand-Grill', tier: 'Kängurus und Koalas', fahne: 'blau, mit dem britischen Kreuz und weißen Sternen', sprache: 'Englisch',
    info: 'Sydney ist die größte Stadt Australiens. Australien ist ein Land und ein ganzer Kontinent.' },
  { id: 'NZ', land: 'Neuseeland', nach: 'nach Neuseeland', stadt: 'Wellington', lon: 174.78, lat: -41.29, lab: [169.1, -45.3, 0.76], kont: 'Australien und Ozeanien',
    lm: 'die Höhlen mit den Glühwürmchen', essen: 'Lammbraten', tier: 'Kiwis (Vögel, die nicht fliegen können)', fahne: 'blau, mit dem britischen Kreuz und vier roten Sternen', sprache: 'Englisch',
    info: 'Wellington ist die Hauptstadt von Neuseeland. Dort leben mehr Schafe als Menschen.' },
];

/* Hinweise auf das nächste Land. f(Land) → Satz mit {P}. pruef: welche Länder der Hinweis auch passen würde
   (die dürfen dann nicht als falsche Antwort zur Auswahl stehen). */
export const LAND_HINWEISE = [
  { art: 'lm', ok: (l) => !!l.lm, f: (l) => `{P} wollte unbedingt ${l.lm} sehen.` },
  { art: 'essen', ok: (l) => !!l.essen, f: (l) => `{P} hatte großen Hunger auf ${l.essen}.` },
  { art: 'tier', ok: (l) => !!l.tier, f: (l) => `{P} wollte ${l.tier} fotografieren.` },
  { art: 'fahne', ok: (l) => !!l.fahne, f: (l) => `{P} hatte eine kleine Fahne dabei. Die Fahne war ${l.fahne}.` },
  { art: 'sprache', ok: (l) => !!l.sprache, f: (l) => `{P} hat ein Wörterbuch für ${l.sprache} gekauft.`, gleich: (a, b) => a.sprache === b.sprache },
  { art: 'stadt', ok: () => true, f: (l) => `{P} hat ein Flugticket nach ${l.stadt} gekauft.` },
  { art: 'kont', ok: (l) => !!l.kont, f: (l) => `{P} hat gesagt: „Bald bin ich in ${l.kont === 'Australien und Ozeanien' ? 'Ozeanien' : l.kont}!“`, gleich: (a, b) => !a.kont || !b.kont || a.kont === b.kont },
];

/* Merkmale der Verdächtigen – jede Kombination gibt es nur einmal */
export const MERKMALE = [
  { art: 'hut', titel: 'Kopf', werte: [
    { id: 'zylinder', icon: '🎩', name: 'Zylinder', satz: '{P} trug einen schwarzen Zylinder auf dem Kopf.' },
    { id: 'kappe', icon: '🧢', name: 'Kappe', satz: '{P} hatte eine blaue Kappe auf.' },
    { id: 'strohhut', icon: '👒', name: 'Strohhut', satz: '{P} trug einen Strohhut mit Schleife.' },
  ] },
  { art: 'hobby', titel: 'Hobby', werte: [
    { id: 'fussball', icon: '⚽', name: 'Fußball', satz: '{P} hat die ganze Zeit mit einem Fußball gespielt.' },
    { id: 'malen', icon: '🎨', name: 'Malen', satz: '{P} hatte einen Pinsel und bunte Farben dabei.' },
    { id: 'gitarre', icon: '🎸', name: 'Gitarre', satz: '{P} hatte eine Gitarre auf dem Rücken.' },
  ] },
  { art: 'fahrzeug', titel: 'Fahrzeug', werte: [
    { id: 'roller', icon: '🛴', name: 'Roller', satz: '{P} ist auf einem Roller davongeflitzt.' },
    { id: 'fahrrad', icon: '🚲', name: 'Fahrrad', satz: '{P} ist mit einem Fahrrad weggefahren.' },
    { id: 'motorrad', icon: '🏍️', name: 'Motorrad', satz: '{P} ist mit einem knatternden Motorrad weggefahren.' },
  ] },
];

/* Die Langfinger-Bande. er = true → „Er“, sonst „Sie“ */
export const BANDE = [
  { id: 'fritzi', name: 'Fritzi Fuchs', icon: '🦊', er: true, hut: 'zylinder', hobby: 'gitarre', fahrzeug: 'motorrad' },
  { id: 'rudi', name: 'Rudi Waschbär', icon: '🦝', er: true, hut: 'kappe', hobby: 'fussball', fahrzeug: 'roller' },
  { id: 'elvira', name: 'Elvira Elster', icon: '🐦', er: false, hut: 'strohhut', hobby: 'malen', fahrzeug: 'fahrrad' },
  { id: 'mimi', name: 'Mimi Mieze', icon: '🐱', er: false, hut: 'zylinder', hobby: 'malen', fahrzeug: 'roller' },
  { id: 'rocco', name: 'Rocco Ratte', icon: '🐀', er: true, hut: 'kappe', hobby: 'gitarre', fahrzeug: 'fahrrad' },
  { id: 'wanda', name: 'Wanda Wölfin', icon: '🐺', er: false, hut: 'strohhut', hobby: 'fussball', fahrzeug: 'motorrad' },
  { id: 'otto', name: 'Otto Affe', icon: '🐒', er: true, hut: 'zylinder', hobby: 'fussball', fahrzeug: 'fahrrad' },
  { id: 'kira', name: 'Kira Krokodil', icon: '🐊', er: false, hut: 'kappe', hobby: 'malen', fahrzeug: 'motorrad' },
];

/* Orte in jeder Stadt, mit Zeugin oder Zeuge */
export const ORTE = [
  { id: 'museum', icon: '🏛️', name: 'Museum', zeuge: '👩‍🏫', wer: 'Museumsführerin' },
  { id: 'markt', icon: '🛒', name: 'Markt', zeuge: '🧑‍🌾', wer: 'Marktverkäufer' },
  { id: 'hotel', icon: '🏨', name: 'Hotel', zeuge: '🛎️', wer: 'Hotel-Portier' },
  { id: 'bahnhof', icon: '🚉', name: 'Bahnhof', zeuge: '👮', wer: 'Polizistin' },
  { id: 'hafen', icon: '⚓', name: 'Hafen', zeuge: '🧑‍✈️', wer: 'Kapitän' },
  { id: 'buecherei', icon: '📚', name: 'Bücherei', zeuge: '👵', wer: 'Bibliothekarin' },
  { id: 'park', icon: '🌳', name: 'Park', zeuge: '👴', wer: 'Opa auf der Parkbank' },
  { id: 'eis', icon: '🍦', name: 'Eisdiele', zeuge: '🧑‍🍳', wer: 'Eisverkäufer' },
];

/* Was die Bande gestohlen hat */
export const BEUTE = [
  'die goldene Krone der Königin', 'einen riesigen blauen Diamanten', 'eine uralte Schatzkarte',
  'ein Dinosaurier-Ei aus Stein', 'die Geige des Stadtorchesters', 'einen goldenen Pokal',
  'eine Perlenkette, so lang wie ein Bus', 'das Lieblingsbild des Museums',
];

/* Antworten, wenn die Spur hier nicht weitergeht (falsche Stadt) */
export const NICHTS = [
  'Tut mir leid, hier war niemand Verdächtiges.',
  'Hm, so jemanden habe ich hier nicht gesehen.',
  'Hier ist heute alles ruhig. Vielleicht bist du auf der falschen Spur?',
  'Nein, eine solche Person kenne ich nicht.',
];

/* Ränge der Detektei – nach gelösten Fällen */
export const RAENGE = [
  { ab: 0, name: 'Junior-Spürnase', icon: '🐣' },
  { ab: 2, name: 'Spürnase', icon: '🔎' },
  { ab: 5, name: 'Meister-Spürnase', icon: '🕵️' },
  { ab: 10, name: 'Super-Spürnase', icon: '🏅' },
  { ab: 20, name: 'Welt-Detektiv', icon: '🌟' },
];
