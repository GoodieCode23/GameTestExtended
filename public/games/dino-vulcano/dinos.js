/* Dino Vulcano – die 15 Dinos der Insel und die zwei Sonderkarten (Megalodon, Flugsaurier).

   Quelle der Dino-Werte: Dino Directory des Natural History Museum London
   (https://www.nhm.ac.uk/discover/dino-directory/ – Seite je Dino), Stand November 2026.
   Texte in eigenen Worten, kindgerecht. Gefragt wird nur, was die Quelle eindeutig sagt:
     laenge  Meter (Faktenkasten „Length“)          → Größenvergleich nur bei klarem Abstand (fragen.js)
     gewicht Kilogramm (Faktenkasten „Weight“)      → Vergleich mit dem Elefanten nur bei klarem Abstand
     essen   'pflanzen' | 'fleisch' | 'fisch' | null (null = nicht eindeutig, z. B. Allesfresser → keine Frage)
     zeit    'trias' | 'jura' | 'kreide'
     tempo   'schnell' | 'langsam' | null (nur wenn der Text es ausdrücklich sagt)
     wahr / falsch   Sätze für „Wahr oder falsch?“
     fakten  3 Sätze für die Lernkarte (kommt nach der 1. Frage)
     karte   Frage zur Lernkarte: f = Index des Fakts, t = Frage, a = Antworten (die erste ist richtig)
   form = Bauform des 3D-Modells (modelle.js), farbe/bauch = Hautfarben, extra = Besonderheiten am Modell. */

export const ZEITALTER = {
  trias: { name: 'Trias', text: 'in der Trias – das ist die älteste Dino-Zeit' },
  jura: { name: 'Jura', text: 'in der Jurazeit – das ist die mittlere Dino-Zeit' },
  kreide: { name: 'Kreide', text: 'in der Kreidezeit – das ist die jüngste Dino-Zeit' },
};

export const DINOS = [
  {
    id: 'tyrannosaurus', name: 'Tyrannosaurus', form: 'raeuber', farbe: 0x7a9a4a, bauch: 0xd9cf9a, extra: {},
    laenge: 12, gewicht: 7000, essen: 'fleisch', zeit: 'kreide', zeitText: 'vor 68 bis 66 Millionen Jahren', tempo: null,
    essenText: 'Er hat andere Tiere gefressen.',
    fakten: ['Sein Name bedeutet „Tyrannen-Echse“.', 'Er hatte etwa 60 spitze Zähne mit Sägekanten.', 'Seine Arme waren ganz kurz – aber er konnte sehr gut riechen.'],
    karte: { f: 1, t: 'Wie viele Zähne hatte Tyrannosaurus etwa?', a: ['etwa 60', 'etwa 6', 'etwa 600'] },
    wahr: ['Tyrannosaurus hatte ganz kurze Arme.', 'Tyrannosaurus lief auf zwei Beinen.'],
    falsch: ['Tyrannosaurus hat nur Gras gefressen.', 'Tyrannosaurus hatte ein großes Segel auf dem Rücken.'],
  },
  {
    id: 'triceratops', name: 'Triceratops', form: 'horn', farbe: 0xd98a4a, bauch: 0xf2d6a8, extra: {},
    laenge: 9, gewicht: 10000, essen: 'pflanzen', zeit: 'kreide', zeitText: 'vor 68 bis 66 Millionen Jahren', tempo: null,
    essenText: 'Er hat harte Palmblätter gefressen.',
    fakten: ['Sein Name bedeutet „Drei-Horn-Gesicht“.', 'Sein Nackenschild war fast einen Meter breit.', 'Mit seinen Hörnern konnte er sich gegen Tyrannosaurus wehren.'],
    karte: { f: 0, t: 'Was bedeutet der Name Triceratops?', a: ['Drei-Horn-Gesicht', 'Schnelle Echse', 'Langer Hals'] },
    wahr: ['Triceratops hatte drei Hörner im Gesicht.', 'Triceratops lief auf vier Beinen.'],
    falsch: ['Triceratops hatte ein Segel auf dem Rücken.', 'Triceratops hat andere Dinos gejagt.'],
  },
  {
    id: 'stegosaurus', name: 'Stegosaurus', form: 'platten', farbe: 0x5f9e8f, bauch: 0xcfe3c0, extra: {},
    laenge: 9, gewicht: null, essen: 'pflanzen', zeit: 'jura', zeitText: 'vor 152 bis 145 Millionen Jahren', tempo: 'langsam',
    essenText: 'Er war ein großer, langsamer Pflanzenfresser.',
    fakten: ['Auf dem Rücken trug er große, aufrechte Platten.', 'Mit seinem Stachelschwanz wehrte er sich.', 'Sein Gehirn war nur so groß wie eine Pflaume.'],
    karte: { f: 2, t: 'Wie groß war das Gehirn von Stegosaurus?', a: ['so groß wie eine Pflaume', 'so groß wie ein Fußball', 'so groß wie ein Kürbis'] },
    wahr: ['Stegosaurus hatte Stacheln am Schwanz.', 'Das Gehirn vom Stegosaurus war so klein wie eine Pflaume.'],
    falsch: ['Stegosaurus konnte fliegen.', 'Stegosaurus hat Fleisch gefressen.'],
  },
  {
    id: 'brachiosaurus', name: 'Brachiosaurus', form: 'langhals', farbe: 0x8aa0b8, bauch: 0xdde6ee, extra: { hoch: true },
    laenge: 22, gewicht: 46900, essen: 'pflanzen', zeit: 'jura', zeitText: 'vor 152 bis 145 Millionen Jahren', tempo: null,
    essenText: 'Er hat Blätter von hohen Bäumen gefressen.',
    fakten: ['Sein Name bedeutet „Arm-Echse“.', 'Seine Vorderbeine waren länger als die Hinterbeine.', 'Er schluckte die Blätter ganz, ohne zu kauen.'],
    karte: { f: 1, t: 'Welche Beine waren bei Brachiosaurus länger?', a: ['die Vorderbeine', 'die Hinterbeine', 'alle waren gleich lang'] },
    wahr: ['Brachiosaurus hatte lange Vorderbeine.', 'Brachiosaurus hat Blätter von hohen Bäumen gefressen.'],
    falsch: ['Brachiosaurus lief auf zwei Beinen.', 'Brachiosaurus hatte einen ganz kurzen Hals.'],
  },
  {
    id: 'diplodocus', name: 'Diplodocus', form: 'langhals', farbe: 0x9c8c6c, bauch: 0xe5dcc4, extra: { peitsche: true },
    laenge: 26, gewicht: 15000, essen: 'pflanzen', zeit: 'jura', zeitText: 'vor 152 bis 145 Millionen Jahren', tempo: null,
    essenText: 'Er hat weiche Pflanzen und Blätter gefressen.',
    fakten: ['Er hatte einen langen Hals und einen Schwanz wie eine Peitsche.', 'Seine Zähne standen in einer Reihe wie bei einem Kamm.', 'Im Museum in London stand viele Jahre ein Diplodocus namens „Dippy“.'],
    karte: { f: 2, t: 'Wie hieß der Diplodocus im Museum in London?', a: ['Dippy', 'Rexi', 'Bobo'] },
    wahr: ['Diplodocus hatte einen sehr langen Schwanz.', 'Die Zähne vom Diplodocus sahen aus wie ein Kamm.'],
    falsch: ['Diplodocus hatte einen kurzen Hals.', 'Diplodocus hat Fische gefangen.'],
  },
  {
    id: 'velociraptor', name: 'Velociraptor', form: 'klein', farbe: 0xb5763f, bauch: 0xf0d2a8, extra: { federn: true },
    laenge: 1.8, gewicht: 7, essen: 'fleisch', zeit: 'kreide', zeitText: 'vor 74 bis 70 Millionen Jahren', tempo: null,
    essenText: 'Er hat andere Tiere gefressen.',
    fakten: ['Sein Name bedeutet „schneller Räuber“.', 'Er wog nur etwa 7 Kilogramm – so viel wie ein kleiner Hund.', 'Er hatte wahrscheinlich Federn.'],
    karte: { f: 1, t: 'Wie schwer war Velociraptor etwa?', a: ['so schwer wie ein kleiner Hund', 'so schwer wie ein Auto', 'so schwer wie ein Elefant'] },
    wahr: ['Velociraptor hatte viele spitze Zähne.', 'Im Kino ist Velociraptor viel größer als in echt.'],
    falsch: ['Velociraptor war größer als ein Bus.', 'Velociraptor hat nur Blätter gefressen.'],
  },
  {
    id: 'spinosaurus', name: 'Spinosaurus', form: 'raeuber', farbe: 0xc0603a, bauch: 0xf3d0b0, extra: { segel: true, schnauze: true },
    laenge: 14, gewicht: 7400, essen: 'fisch', zeit: 'kreide', zeitText: 'vor 99 bis 94 Millionen Jahren', tempo: null,
    essenText: 'Er hat vor allem Fische gefressen.',
    fakten: ['Auf dem Rücken trug er ein großes Segel.', 'Er war wahrscheinlich oft im Wasser und hatte einen Schwanz wie ein Paddel.', 'Seine Zähne waren glatt und kegelförmig – gut für Fische.'],
    karte: { f: 0, t: 'Was trug Spinosaurus auf dem Rücken?', a: ['ein großes Segel', 'drei Hörner', 'eine dicke Keule'] },
    wahr: ['Spinosaurus hatte ein Segel auf dem Rücken.', 'Spinosaurus hat gern Fische gefressen.'],
    falsch: ['Spinosaurus hatte drei Hörner.', 'Spinosaurus hatte einen Panzer.'],
  },
  {
    id: 'ankylosaurus', name: 'Ankylosaurus', form: 'panzer', farbe: 0x8a7a5a, bauch: 0xd8ccae, extra: {},
    laenge: 8, gewicht: 8000, essen: 'pflanzen', zeit: 'kreide', zeitText: 'vor 68 bis 66 Millionen Jahren', tempo: 'langsam',
    essenText: 'Er hat Farne, Büsche und Früchte gefressen.',
    fakten: ['Sein Körper war mit Knochenplatten gepanzert.', 'Am Schwanz hatte er eine dicke Keule.', 'Er fraß jeden Tag etwa 60 Kilogramm Pflanzen.'],
    karte: { f: 1, t: 'Was hatte Ankylosaurus am Schwanz?', a: ['eine dicke Keule', 'ein Segel', 'lange Federn'] },
    wahr: ['Ankylosaurus hatte eine Keule am Schwanz.', 'Ankylosaurus hatte einen Panzer.'],
    falsch: ['Ankylosaurus hat andere Dinos gejagt.', 'Ankylosaurus hatte einen langen Hals.'],
  },
  {
    id: 'parasaurolophus', name: 'Parasaurolophus', form: 'entenschnabel', farbe: 0x6f8fc0, bauch: 0xe0e8f4, extra: { kamm: true },
    laenge: 9, gewicht: 5000, essen: 'pflanzen', zeit: 'kreide', zeitText: 'vor 77 bis 73 Millionen Jahren', tempo: null,
    essenText: 'Er hat Nadeln und Blätter von Bäumen gefressen.',
    fakten: ['Auf dem Kopf trug er einen langen, hohlen Kamm.', 'Er lebte wahrscheinlich in Herden.', 'Er hatte einen Schnabel und viele Zähne zum Kauen.'],
    karte: { f: 0, t: 'Wie war der Kamm auf dem Kopf von Parasaurolophus?', a: ['lang und hohl', 'klein und spitz', 'rund wie ein Ball'] },
    wahr: ['Parasaurolophus hatte einen langen Kamm auf dem Kopf.', 'Parasaurolophus hatte einen Schnabel.'],
    falsch: ['Parasaurolophus hatte einen Stachelschwanz.', 'Parasaurolophus hat Fleisch gefressen.'],
  },
  {
    id: 'iguanodon', name: 'Iguanodon', form: 'entenschnabel', farbe: 0x7ea65a, bauch: 0xdfe9c4, extra: { daumen: true },
    laenge: 10, gewicht: 4000, essen: 'pflanzen', zeit: 'kreide', zeitText: 'vor 140 bis 110 Millionen Jahren', tempo: null,
    essenText: 'Er hat Pflanzen gefressen.',
    fakten: ['Sein Name bedeutet „Leguan-Zahn“.', 'Am Daumen hatte er einen großen, spitzen Dorn.', 'Man hat ihn in England und Belgien gefunden.'],
    karte: { f: 1, t: 'Was hatte Iguanodon am Daumen?', a: ['einen großen, spitzen Dorn', 'einen kleinen Flügel', 'eine dicke Keule'] },
    wahr: ['Iguanodon hatte einen Dorn am Daumen.', 'Iguanodon hatte einen Schnabel.'],
    falsch: ['Iguanodon hat Fleisch gefressen.', 'Iguanodon hatte ein Segel auf dem Rücken.'],
  },
  {
    id: 'allosaurus', name: 'Allosaurus', form: 'raeuber', farbe: 0xa86a4a, bauch: 0xecd0b4, extra: { hoernchen: true },
    laenge: 9.7, gewicht: 2700, essen: 'fleisch', zeit: 'jura', zeitText: 'vor 152 bis 145 Millionen Jahren', tempo: null,
    essenText: 'Er hat andere Dinos gejagt, zum Beispiel Stegosaurus.',
    fakten: ['Über den Augen hatte er kleine Hörner.', 'Seine Zähne waren wie Dolche mit Sägekanten.', 'An jeder Hand hatte er drei Finger.'],
    karte: { f: 2, t: 'Wie viele Finger hatte Allosaurus an jeder Hand?', a: ['drei', 'zwei', 'fünf'] },
    wahr: ['Allosaurus hatte drei Finger an jeder Hand.', 'Allosaurus hatte kleine Hörner über den Augen.'],
    falsch: ['Allosaurus hat nur Blätter gefressen.', 'Allosaurus lief auf vier Beinen.'],
  },
  {
    id: 'plateosaurus', name: 'Plateosaurus', form: 'urahn', farbe: 0xc9a440, bauch: 0xf3e3b0, extra: {},
    laenge: 7, gewicht: 4000, essen: 'pflanzen', zeit: 'trias', zeitText: 'vor etwa 210 Millionen Jahren', tempo: null,
    essenText: 'Er hat Pflanzen gefressen.',
    fakten: ['Man hat ihn auch in Deutschland gefunden.', 'An jeder Hand hatte er fünf Finger und eine große Daumenkralle.', 'Er lebte wahrscheinlich in Herden.'],
    karte: { f: 0, t: 'In welchem Land hat man Plateosaurus auch gefunden?', a: ['in Deutschland', 'in Australien', 'in Brasilien'] },
    wahr: ['Plateosaurus wurde auch in Deutschland gefunden.', 'Plateosaurus hatte fünf Finger an jeder Hand.'],
    falsch: ['Plateosaurus hatte ein Segel auf dem Rücken.', 'Plateosaurus hat Fische gefangen.'],
  },
  {
    id: 'coelophysis', name: 'Coelophysis', form: 'klein', farbe: 0x5aa0a0, bauch: 0xd0ece6, extra: {},
    laenge: 2, gewicht: 27, essen: 'fleisch', zeit: 'trias', zeitText: 'vor 225 bis 190 Millionen Jahren', tempo: 'schnell',
    essenText: 'Er hat kleinere Tiere gejagt.',
    fakten: ['Seine Knochen waren hohl und leicht.', 'Er war ein flinker, wendiger Jäger.', 'Er war einer der ersten Dinos überhaupt.'],
    karte: { f: 0, t: 'Wie waren die Knochen von Coelophysis?', a: ['hohl und leicht', 'dick und schwer', 'weich wie Gummi'] },
    wahr: ['Coelophysis hatte hohle, leichte Knochen.', 'Coelophysis war ein flinker Jäger.'],
    falsch: ['Coelophysis war schwerer als ein Elefant.', 'Coelophysis hatte einen dicken Panzer.'],
  },
  {
    id: 'baryonyx', name: 'Baryonyx', form: 'raeuber', farbe: 0x7a8a9a, bauch: 0xdde2e8, extra: { schnauze: true },
    laenge: 10, gewicht: 2000, essen: 'fisch', zeit: 'kreide', zeitText: 'vor etwa 125 Millionen Jahren', tempo: null,
    essenText: 'Er hat vor allem Fische gefressen.',
    fakten: ['Sein Name bedeutet „schwere Kralle“.', 'Seine Daumenkralle war etwa 31 Zentimeter lang.', 'Sein Maul sah aus wie bei einem Krokodil.'],
    karte: { f: 1, t: 'Wie lang war die Daumenkralle von Baryonyx?', a: ['etwa 31 Zentimeter', 'etwa 3 Zentimeter', 'etwa 3 Meter'] },
    wahr: ['Baryonyx hatte ein Maul wie ein Krokodil.', 'Baryonyx hatte eine große Kralle am Daumen.'],
    falsch: ['Baryonyx hatte einen Panzer.', 'Baryonyx hat nur Blätter gefressen.'],
  },
  {
    id: 'gallimimus', name: 'Gallimimus', form: 'klein', farbe: 0xd0a060, bauch: 0xf5e6c8, extra: { strauss: true },
    laenge: 6, gewicht: 490, essen: null, zeit: 'kreide', zeitText: 'vor etwa 70 Millionen Jahren', tempo: 'schnell',
    essenText: 'Wahrscheinlich hat er Pflanzen und kleine Tiere gefressen.',
    fakten: ['Sein Name bedeutet „Hühner-Nachahmer“.', 'Er hatte einen Schnabel ohne Zähne.', 'Er war ein schneller Läufer – aber nicht so schnell wie ein Strauß.'],
    karte: { f: 1, t: 'Was hatte Gallimimus im Maul?', a: ['einen Schnabel ohne Zähne', '60 spitze Zähne', 'Zähne wie ein Kamm'] },
    wahr: ['Gallimimus hatte einen Schnabel ohne Zähne.', 'Gallimimus konnte schnell laufen.'],
    falsch: ['Gallimimus hatte vier kurze Beine.', 'Gallimimus hatte drei Hörner.'],
  },
];

/* Sonderkarten im Album – beide sind keine Dinosaurier.
   Quelle: allgemeines Schulwissen (Kinder-Sachbücher), keine Zahlen. */
export const MEGALODON = {
  id: 'megalodon', name: 'Megalodon', sonder: true,
  fakten: ['Megalodon war ein riesiger Hai – kein Dinosaurier!', 'Er lebte erst lange nach den Dinos im Meer.', 'Seine Zähne waren größer als eine Hand.'],
  karte: { f: 2, t: 'Wie groß waren die Zähne von Megalodon?', a: ['größer als eine Hand', 'so klein wie ein Reiskorn', 'so groß wie ein Auto'] },
  fragen: [
    { t: 'Wahr oder falsch? Megalodon war ein Dinosaurier.', a: ['✅ Wahr', '❌ Falsch'], r: 1, e: 'Falsch! Megalodon war ein riesiger Hai. Haie sind Fische – keine Dinos.' },
    { t: 'Wo hat Megalodon gelebt?', a: ['🌊 im Meer', '🏜️ in der Wüste', '🌲 im Wald'], r: 0, e: 'Megalodon hat im Meer gelebt. Er war ein Hai.' },
    { t: 'Was war Megalodon?', a: ['🦈 ein Hai', '🦕 ein Dino', '🐋 ein Wal'], r: 0, e: 'Megalodon war ein Hai – einer der größten, die es je gab.' },
  ],
};
export const FLUGSAURIER = {
  id: 'pteranodon', name: 'Pteranodon', sonder: true,
  fakten: ['Pteranodon war ein Flugsaurier – ein fliegendes Reptil, kein Dinosaurier.', 'Er lebte in der Kreidezeit, zur selben Zeit wie Tyrannosaurus.', 'Er flog übers Meer und fing Fische.'],
};
