# Dino Vulcano

6–9 Jahre (1.–3. Klasse), Sachkunde. Auf einem Flugsaurier über eine 3D-Urzeitinsel fliegen. Dort leben 15 bekannte
Dinosaurier zwischen Vulkanen, Farnen, Flüssen und Skeletten; im Meer taucht als Überraschung der Megalodon auf
(ein Hai, kein Dino). Wer über einen Dino fliegt, bekommt sein Quiz mit 3 Fragen. Danach folgt ein vorgelesener
Steckbrief mit 3 Fakten und einem Größenvergleich (Dino neben Kind und Bus). Die Kinder lernen Namen, Ernährung,
Zeitalter, Größe und Besonderheiten der Dinos.

## Spielablauf

- Eine Runde dauert höchstens **5 Minuten Flugzeit**. Die Vulkane zeigen die Zeit: alle 75 Sekunden werden sie eine
  Stufe unruhiger (mehr und dunklerer Rauch, stärkere Glut, lauteres Grollen, ab Stufe 3 ein leichtes Beben).
  Nach 5:00 brechen sie aus. Der Ausbruch bleibt sanft: Ascheregen, langsame Glutfunken, tiefes Grollen.
  Dann fliegt der Flugsaurier ins Nest – die Punkte zählen trotzdem.
- Die Uhr läuft **nur im Flug**. Während Quiz und Steckbrief steht sie: Die Kinder können in Ruhe lesen und zuhören.
- **Ziel:** 5 Dino-Quizze ganz ohne Fehler. Dann erlöschen die Vulkane, und die Runde ist gewonnen.
  Ein Quiz mit Fehler kommt trotzdem ins Album, zählt aber nicht für die 5.
- Pfeil am Bildschirmrand und Minikarte zeigen zum nächsten Dino, der in dieser Runde noch fehlt
  (noch nicht entdeckte Dinos zuerst). Über unentdeckten Dinos schwebt ein „?“, entdeckte tragen ihren Namen.
- Der **Megalodon** zieht vor der Küste seine Kreise und taucht ab und zu auf. Wer über ihn fliegt, bekommt ein
  Sonder-Quiz (Punkte zählen, aber nicht für die 5 Dino-Quizze).

## Fragen

Immer 3 Fragen je Dino, in wechselnden Formaten (`fragen.js`); „Wie heißt dieser Dino?“ kommt immer zuerst,
damit die anderen Fragen den Namen nicht verraten. Alles wird vorgelesen (🔈 wiederholt).

| Format | Antworten |
|---|---|
| Name erkennen | Dino-Bild, 3 Namen |
| Ernährung | Bildsymbole 🌿 Pflanzen · 🍖 Fleisch · 🐟 Fische (Fischfresser: 🐟 · 🌿 · 🍓) |
| Zeitalter | Zeitleiste Trias – Jura – Kreide |
| Größe | kürzer als ein Auto · so lang wie ein Bus · so lang wie zwei Busse |
| Gewicht | leichter als / genauso schwer wie / schwerer als ein Elefant |
| Tempo | schnell · langsam (2 Antworten) |
| Wahr oder falsch | Satz zum Dino (2 Antworten) |
| Schatten | 3 Schatten, einer gehört zum Dino |

Falsche Antwort: Die richtige wird grün gezeigt, kurz erklärt und vorgelesen, dann geht es mit „Weiter“ weiter.

## Inhalte und Quelle

`dinos.js`: 15 Steckbriefe – Tyrannosaurus, Triceratops, Stegosaurus, Brachiosaurus, Diplodocus, Velociraptor,
Spinosaurus, Ankylosaurus, Parasaurolophus, Iguanodon, Allosaurus, Plateosaurus, Coelophysis, Baryonyx, Gallimimus
(Trias, Jura und Kreide sind vertreten).

Quelle der Dino-Werte: **Dino Directory des Natural History Museum London**
(`https://www.nhm.ac.uk/discover/dino-directory/<name>.html`, abgerufen November 2026), Texte in eigenen Worten.
Gefragt wird nur, was die Quelle eindeutig sagt:
- Ernährung nur bei klarer Angabe (Gallimimus ist dort „wahrscheinlich Allesfresser“ → keine Ernährungsfrage).
  Spinosaurus und Baryonyx: laut Quelle vor allem Fische → „Was hat … vor allem gefressen?“ ohne „Fleisch“ als Antwort.
- Größe als Vergleich: Auto ≈ 4 m, Bus ≈ 12 m. Gefragt nur bei klarem Abstand (unter 3,5 m, 8,5–15 m, ab 20 m).
- Gewicht im Vergleich zum Elefanten (≈ 6 t): nur bei unter 3 t oder über 12 t.
- Tempo nur, wo der Text es ausdrücklich sagt (Stegosaurus und Ankylosaurus langsam, Coelophysis und Gallimimus schnell).

Megalodon und Flugsaurier (Pteranodon) sind Sonderkarten mit allgemeinem Schulwissen ohne Zahlen
(das Dino Directory führt beide nicht).

## Punkte und Highscore

100 Punkte je richtige Antwort, +300 Bonus für ein Quiz ohne Fehler. Die Zeit bringt keine Punkte.
Bestenliste: mehr Punkte sind besser, bei Gleichstand zählt die kürzere Flugzeit (`seconds`).
Gemeldet wird am Rundenende (gewonnen oder Ausbruch) mit `kit.storage.saveScore`.

## Spielstand

Dino-Album (`saveKey` `dino_vulcano_v1`, pro Spieler über `kit.storage.saveProgress`): entdeckte Dinos mit ihren
besten Sternen (richtige Antworten 0–3), der Megalodon, Anzahl der Runden. Das Album ist im Startmenü ein eigener
Bildschirm: 15 Karten mit Sternen, dazu Megalodon und Flugsaurier als Sonderkarten; jede Karte öffnet den Steckbrief.

## Steuerung

- Computer: Pfeiltasten oder W A S D (← → lenken, ↑ schneller, ↓ langsamer), P = Pause, M = Ton.
- Handy/Tablet: Steuerkreuz unten links oder mit dem Finger über die Szene ziehen (seitlich = lenken,
  nach oben/unten = schneller/langsamer).
- Der Flugsaurier fliegt von selbst vorwärts, die Höhe stellt sich automatisch ein (auch über die Vulkane).

Ausrichtung: `portrait` (hochkant). Auf Handy und Tablet quer gehalten erscheint „Bitte dreh dein Gerät hochkant“.

## Ton

Alles wird im Browser mit Web Audio erzeugt, es gibt keine Tondateien: leiser Dschungel-Loop (weiche Akkorde,
Marimba-Töne, Vögel, Zirpen, ferne Tierrufe), Flügelschlag, Vulkangrollen, das mit jeder Stufe lauter wird,
gelegentliches gedämpftes Brüllen in Dino-Nähe, Erfolgs- und sanfter Fehlerklang, leiser Ausbruch.
Vorlesen mit der Sprachausgabe des Geräts über `createSpeech()` aus dem Kit: Es nimmt die beste deutsche Stimme
(Premium/Erweitert, „Natural“, Google vor einfachen Stimmen), liest Satz für Satz in fast normalem Tempo und lässt
Emojis weg. Am natürlichsten klingt es auf iPhone/iPad mit einer geladenen Premium-Stimme („Anna“ oder „Helena“):
Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch. Mit Ton aus wird auch nicht
vorgelesen; das Spiel ist ohne Ton vollständig spielbar.

## Aussehen

Look iOS des Kits (`startKit({ look: 'ios' })`): Systemschrift, Fenster aus mattem Glas, Hauptknopf als breite
Kapsel, Text-Antworten als iOS-Liste mit ✓/✕, Anzeigen, Steuerkreuz und Minikarte aus Glas.

## Aufbau

- `index.html` – Gerüst, Anzeigen, Fenster (Start, Quiz, Steckbrief, Album, Ende)
- `game.js` – Ablauf, Flug, Kamera, Quiz, Steckbrief, Album, Bestenliste
- `dinos.js` – Steckbriefe · `fragen.js` – Quizfragen · `modelle.js` – 3D-Modelle · `insel.js` – Insel · `ton.js` – Klänge
- Baut auf den Flugspielen auf: `../shared/flug/flug.css` (Szene, Minikarte), `makeLabel` aus `karte.js`, `isMobile`
  aus `flug.js`. `createFlug` selbst passt nicht: Rundenzeit, Quiz beim Überfliegen ohne Landen, Fehler mit Erklärung
  statt neuem Versuch und das Album sind ein anderer Ablauf.
- Kit: Leiste, Pause, Ton, Vollbild, Drehen-Hinweis, Speicher, Spielschleife (`createLoop`), Detailstufe (`createQuality`).

Die Dinos (8 Bauformen: Raubsaurier, kleiner Raubsaurier, Langhals, Horn-Dino, Platten-Dino, Panzer-Dino,
Entenschnabel, Ur-Langhals), der Flugsaurier und der Megalodon entstehen aus Three.js-Grundformen (r128 aus
`shared/vendor/`), es gibt keine Modell- oder Bilddateien. Das Spiel lädt darum nur ca. 0,7 MB (Three.js eingerechnet).
Gleiche Pflanzen, Felsen und Knochen sind je ein `InstancedMesh`. Im Menü und hinter Fenstern zeichnet die Szene
nur mit 20 Bildern/s, in der Pause gar nicht.

Durchspiel-Test: `node tools/spieltest.js dino-vulcano` (Zugang `window.SPIEL`).
