# Dino Vulcano

6–9 Jahre (1.–3. Klasse), Sachkunde. Auf einem Flugsaurier über eine 3D-Urzeitinsel fliegen. Dort leben 15 bekannte
Dinosaurier zwischen Vulkanen, Farnen, Flüssen und Skeletten; im Meer taucht als Überraschung der Megalodon auf
(ein Hai, kein Dino). Wer über einen Dino fliegt, bekommt sein Quiz mit 3 Fragen. Nach der ersten Frage kommt eine
Lernkarte mit 3 Fakten und einem Größenvergleich (Dino neben Kind und Bus) – die letzte Frage wird zu dieser Karte
gestellt („Hast du genau gelesen?“). Die Kinder lernen Namen, Ernährung, Zeitalter, Größe und Besonderheiten der Dinos.

## Lernkarte

- Kommt **zwischen** den Fragen, nicht danach: So lohnt sich das Lesen, denn Frage 3 fragt nach einem Fakt der Karte
  (`karte` in `dinos.js`, `kartenFrage()` in `fragen.js`).
- „Weiter zur Frage“ erscheint erst nach 4 Sekunden – kein Zeitdruck, aber kein schnelles Wegtippen.
- Die Karte wird **nicht automatisch** vorgelesen: Die Kinder lesen selbst. Ein Tipp auf einen Fakt liest diesen Satz
  vor, 🔈 oben liest die ganze Karte. Die Quizfragen werden weiter automatisch vorgelesen.
- **Fakten abhaken:** Nach dem Antippen und Anhören eines Fakts erscheint ein grüner Haken ✅ und ein fröhlicher Ton.
  Alle drei angehört → kleine Fanfare, Lob, und „Weiter“ erscheint sofort. (Ohne Vorlesen – Ton aus – kommt der
  Haken nach der Lesezeit.)
- Nach der letzten Frage zeigt eine kurze Ergebnis-Karte Sterne, Punkte und wie viele Quizze ohne Fehler noch fehlen.

## Spielablauf

- Eine Runde dauert höchstens **2:30 Minuten Flugzeit**. Die Vulkane zeigen die Zeit: alle 37,5 Sekunden werden sie eine
  Stufe unruhiger (mehr und dunklerer Rauch, stärkere Glut, lauteres Grollen, ab Stufe 3 ein leichtes Beben).
  Nach 2:30 brechen sie aus. Der Ausbruch bleibt sanft: Ascheregen, langsame Glutfunken, tiefes Grollen.
  Dann fliegt der Flugsaurier ins Nest – die Punkte zählen trotzdem (Teilziele des Auftrags werden genannt).
- Die Uhr läuft **nur im Flug**. Während Quiz und Lernkarte steht sie: Die Kinder können in Ruhe lesen.
- **Ziel: ein Auftrag pro Runde** (`auftrag.js`) mit 3 Teilzielen, passend zur Stufe: ein Wissensziel
  („Finde 2 Dinos aus der Kreidezeit“, „Finde einen Pflanzenfresser“, „… so lang wie ein Bus“), ein Quiz-Ziel
  („Löse zwei Quizze ohne Fehler“) und ein Entdecker-Ziel (Dino-Ei, Fossil, 5 Bernstein, alle Ringe, Kristallhöhle).
  Der Auftrag wird zu Beginn angesagt (und vorgelesen); oben zeigt „📜 1/3“ den Stand – antippen öffnet ihn, die Uhr
  steht solange. Pfeil und Minikarte zeigen zuerst zu Dinos, die zum Auftrag passen.
- **Sternschnuppen-Finale:** Alle 3 Ziele erfüllt → +500 Punkte, die Vulkane erlöschen, der Himmel wird abendlich,
  Sterne, Sternschnuppen und ein buntes Sternen-Feuerwerk erscheinen, der Blick hebt sich zum Himmel. Das Finale
  dauert 14 Sekunden zum Genießen; nach 4 Sekunden erscheint „👆 Tippen = weiter“.
- **Freude-Effekte** (`jubel.js`, nur DOM/CSS): Konfetti aus der richtigen Antwort und „+100“, das zur Punkte-Anzeige
  fliegt; goldenes Banner „Ziel geschafft!“ mit Konfetti für jedes Auftragsziel; „+1 🟠“ beim Bernstein, „⭕ 3/5“ bei
  den Ringen; Sterne im Ergebnis ploppen nacheinander mit Ton auf (drei Sterne → Konfetti); nach einem Quiz ohne
  Fehler dreht der Flugsaurier eine Freudenrolle. Bei „Bewegung reduzieren“ entfallen Konfetti und Flug.
- Pfeil am Bildschirmrand und Minikarte zeigen zum nächsten Dino, der in dieser Runde noch fehlt
  (noch nicht entdeckte Dinos zuerst). Über unentdeckten Dinos schwebt ein „?“, entdeckte tragen ihren Namen.
- **Album im Flug:** Der Knopf 📖 oben links öffnet das Dino-Album. Solange es offen ist, steht die Vulkan-Uhr;
  „Zurück“ führt wieder in den Flug.
- Der **Megalodon** zieht vor der Küste seine Kreise und taucht ab und zu auf. Wer über ihn fliegt, bekommt ein
  Sonder-Quiz (Punkte zählen, aber nicht für den Auftrag).

## Landschaft und Abenteuer im Flug

Die Insel ist groß (Radius 135) und abwechslungsreich: drei Vulkane, eine **Lagune** im Südosten, eine kleine
**Nachbarinsel** draußen im Meer, ein **Hochplateau** mit Bach und **Wasserfall** in einen See (mit Gischt und
Regenbogen) und ein **Bergrücken mit Höhle** (`insel.js`, `abenteuer.js`). Nur zum Erleben, keine Punkte:

- **Höhle zum Durchfliegen:** Wer in die Schlucht vor dem Bergrücken fliegt, wird sanft hindurchgeführt (mittig und
  tief, die Kamera geht nah heran). Innen leuchten Kristalle und Glühwürmchen.
- **Ringflug:** 5 goldene Ringe führen vom Nest zum Wasserfall. Vor dem leuchtenden Ring geht der Flugsaurier von
  selbst auf die richtige Höhe und lenkt leicht zur Mitte. Alle 5 geschafft → 5 Sekunden Turbo.
  Wer 25 Sekunden keinen Ring trifft, fängt wieder beim ersten an.
- **Aufwind:** Über einem Krater trägt die warme Luft den Flugsaurier hoch hinauf (Kamera zeigt die Insel von oben),
  danach gleitet er ein paar Sekunden schneller.
- Beim ersten Mal je Runde gibt es einen kurzen Hinweis. Die Vulkan-Uhr läuft dabei weiter.

## Sammeln (`sammeln.js`)

Reine Belohnung – zählt nicht für die Bestenliste, kein Zeitdruck. Gespeichert im Spielstand (Album).
- **Bernstein:** 14 Tropfen pro Runde an besonderen Orten (Höhle, Wasserfall, Plateau, über den Kratern im Aufwind,
  Nachbarinsel, Lagune …). In der Nähe fliegen sie dem Flugsaurier entgegen – niemand muss genau zielen.
  Anzeige 🟠 oben links (diese Runde), im Album die Summe. In einem steckt eine **Mücke**: kurzer Lern-Hinweis,
  wie Harz Tiere Millionen Jahre erhält.
- **Dino-Ei:** Jede Runde liegt an einem anderen versteckten Ort ein Ei, ein Lichtstrahl hilft beim Finden.
  Drüberfliegen → ein Baby schlüpft (am liebsten ein Dino, der noch keins hat) und kommt ins Album (🐣).
- **Fossilien ausgraben:** 7 Skelette gehören zu 7 Dinos; dort funkelt es, solange noch etwas zu finden ist.
  Drüberfliegen → Ausgrabung: Sand mit dem Finger (oder der Maus) wegwischen oder 🖌️ Pinsel antippen (auch für
  Tastatur). Je Besuch ein Teil – Zahn, Kralle, Schädel; bei 3 von 3 ist das Skelett komplett (🦴 im Album).
  Die Vulkan-Uhr steht beim Graben.

## Nest & Museum (zwischen den Runden)

Vom Start- und vom Ende-Bildschirm aus: **🪺 Nest & Museum** mit drei Bereichen.
- **🏛️ Museum:** die 7 Skelette (Fossilien aus dem Ausgraben). Jedes gefundene Teil lässt das Skelett ein Stück
  weiter erscheinen; 3 von 3 = komplett (goldener Rahmen).
- **🕰️ Zeitstrahl:** Trias → Jurazeit → Kreidezeit mit Jahreszahlen; entdeckte Dinos stehen in ihrem Zeitalter,
  ein Tipp öffnet den Steckbrief.
- **🟠 Laden** (`laden.js`): Bernstein ausgeben – 5 Farben und 4 Hüte für den Flugsaurier (Forscherkappe, Blumenkranz,
  Zauberhut, Dino-Krone), 4 Nest-Dekos (Blumen, Leuchtkristalle, Wimpelkette, Bernstein-Schatz, `nest.js`). Preise
  8–25, zusammen rund 180 Bernstein (bis zu 14 pro Runde). Gekauftes bleibt; Hut und Deko lassen sich an- und ablegen.
  Nur Aussehen – hilft nicht bei Quiz oder Punkten. Gespeichert im Spielstand (`ausgegeben`, `gekauft`, `stil`).

## Album-Sterne

Jeder Dino hat bis zu 3 Sterne: ⭐ entdeckt · ⭐ ein Quiz ganz ohne Fehler · ⭐ alle Fragearten zu ihm schon einmal
richtig beantwortet (die Karte im Album zeigt, wie viele noch fehlen). Dazu Abzeichen 🐣 (Baby) und 🦴 (Fossilien) –
die erscheinen schon auf verdeckten Karten.

## Überraschungen

Nur zum Entdecken – keine Punkte, beim ersten Mal je Runde ein kurzer Hinweis (`ueberraschungen.js`):
- **Geysir:** alle 16 Sekunden schießt eine Wasserfontäne hoch, danach steht kurz ein Regenbogen darüber.
- **Dino-Babys:** drei kleine Triceratops und zwei Parasaurolophus laufen hinter ihrer Mutter her.
- **Flugsaurier-Schwarm:** kreist über dem höchsten Vulkan; wer hinfliegt, bekommt 15 Sekunden Begleitung.
- **Felsbogen** an der Küste.
- **Im Meer:** neben dem Megalodon streckt ein **Plesiosaurier** (Meeresreptil, kein Dino) in einer Bucht den Hals
  aus dem Wasser und schaut zum Flugsaurier; ab und zu springen Fische in Bögen.

## Stufen

Beim ersten Start fragt das Spiel „Wer spielt?“ (im Startbildschirm unter „ändern“ jederzeit umstellbar, gemerkt im
Spielstand). Die Bestenliste hat je Stufe eine eigene Liste (Varianten in games.json), damit sich niemand mit
Älteren vergleichen muss.

| Stufe | Fragearten | erste Frage |
|---|---|---|
| 🐣 Ich kann noch nicht lesen | nur Bild und Hören: Schatten, Wer war länger? (2 Bilder), Finde den Pflanzen-/Fleischfresser (3 Bilder), Futter-Symbole, Größe (Auto/Bus), Tempo | Schatten oder Wer war länger? |
| 🦕 1.–2. Klasse | dazu Name, Wahr oder falsch, Zeitalter | Name |
| 🦖 3.–4. Klasse | dazu Gewicht (Elefant) und Länge in Metern | Name |

**Wiederholung:** Eine falsch beantwortete Frageart merkt sich das Spiel je Dino (`wiederholen` im Spielstand). Beim
nächsten Quiz zu diesem Dino kommt sie bevorzugt wieder – bis sie einmal richtig beantwortet ist.

## Fragen

Immer 3 Fragen je Dino: 2 in wechselnden Formaten (`fragen.js`) und die Frage zur Lernkarte. „Wie heißt dieser
Dino?“ kommt immer zuerst, damit die anderen Fragen den Namen nicht verraten. Die Antworten tragen **Nummern 1, 2, 3**
und werden so vorgelesen („Eins: Trias. Zwei: Jura. Drei: Kreide.“) – so können auch Kinder, die noch nicht lesen,
die gehörte Antwort zuordnen. Bei einem Fehler: „Richtig ist Nummer 2“. Am Computer wählen die Tasten 1–3. Die Fragen werden vorgelesen
(🔈 wiederholt). Beim Megalodon genauso: 2 seiner Sonderfragen, dann die Frage zu seiner Karte.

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
- `dinos.js` – Steckbriefe · `fragen.js` – Quizfragen · `modelle.js` – 3D-Modelle · `insel.js` – Insel ·
  `himmel.js` – Himmel, Wolken, Wind, Schatten · `ueberraschungen.js` – Überraschungen · `ton.js` – Klänge
- Baut auf den Flugspielen auf: `../shared/flug/flug.css` (Szene, Minikarte), `makeLabel` aus `karte.js`, `isMobile`
  aus `flug.js`. `createFlug` selbst passt nicht: Rundenzeit, Quiz beim Überfliegen ohne Landen, Fehler mit Erklärung
  statt neuem Versuch und das Album sind ein anderer Ablauf.
- Kit: Leiste, Pause, Ton, Vollbild, Drehen-Hinweis, Speicher, Spielschleife (`createLoop`), Detailstufe (`createQuality`).

Die Dinos (8 Bauformen: Raubsaurier, kleiner Raubsaurier, Langhals, Horn-Dino, Platten-Dino, Panzer-Dino,
Entenschnabel, Ur-Langhals), der Flugsaurier, der Megalodon und der Plesiosaurier entstehen aus Three.js-Grundformen
(r128 aus `shared/vendor/`), es gibt keine Modell- oder Bilddateien. Das Spiel lädt darum nur ca. 0,7 MB (Three.js
eingerechnet).

Grafik:
- Dinos: glatte Formen, Haut mit Streifen oder Flecken und hellem Bauch (kleine Canvas-Textur je Dino), Lider,
  Nasenlöcher, Krallen, Rückenzacken; der Schwanz schwingt zweiteilig nach, der Kopf dreht sich zum Flugsaurier.
  Teile, die sich nicht gegeneinander bewegen, werden zu einem Mesh je Material verschmolzen (`buendeln`).
- `himmel.js`: Himmel mit Verlauf und Sonne, ziehende Wolken, Wind; echte Schatten der Sonne in einem Ausschnitt
  um den Flugsaurier – nur im Flug. Senkt die Detailstufe (`createQuality`) bis Stufe 2, gibt es stattdessen nur den
  weichen Fleck unter dem Flugsaurier.
- `insel.js`: Palmen, Farne, Schachtelhalme und Blumen wiegen sich im Wind (im Vertex-Shader), Schaum und
  Glitzern an der Küste (Tiefe aus einer kleinen Höhenkarte), Gesteinsschichten und Lavarinnen an den Vulkanen
  (glühen stärker mit jeder Stufe, nach dem Sieg grau), der Rauch weht mit dem Wind.

Gleiche Pflanzen, Felsen und Knochen sind je ein `InstancedMesh`, Dinos weit im Dunst werden nicht gezeichnet.
Im Menü und hinter Fenstern zeichnet die Szene nur mit 12 Bildern/s (sie liegt unscharf unter dem Glas), in der
Pause gar nicht.

Durchspiel-Test: `node tools/spieltest.js dino-vulcano` (Zugang `window.SPIEL`; für Fotos `SPIEL.foto = true`:
der Flugsaurier schwebt, kein Quiz; `SPIEL.nach(x, z, zielX, zielZ)` und `SPIEL.orte()` für die Überraschungen).
