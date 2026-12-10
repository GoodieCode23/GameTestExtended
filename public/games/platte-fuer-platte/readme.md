# Platte für Platte – by Klaus Oster

ab 16 Jahren (Freizeit, Erwachsene). Baumeister Klaus Oster ist untersetzt, hat dunkle Haare und ist glatt rasiert.
Er baut ein schickes Haus in der Eifel und hilft später den Nachbarn im Dorf. Der Spieler verkleidet mit ihm Ständerwände
mit Gipskartonplatten (GKB 12,5 mm, 125 cm breit, raumhoch). Er misst, sägt, schraubt und spachtelt.

## Aufträge

Jede Wand ist so breit, wie die Platten reichen. Die letzte Platte ist ein Reststück, das auf die Restbreite gesägt wird.

| Auftrag | Wand | Besonderheit | Überraschung |
|---|---|---|---|
| **Flur** (Klaus’ Haus in der Eifel) | 4,10 × 2,50 m, 4 Platten | Tür 88 × 201 cm, 150 cm vom Wandanfang | Nach Platte 2 steht Nachbars Schaf im Türloch. Dreimal antippen. |
| **Wohnzimmer** (Klaus’ Haus) | 4,70 × 2,50 m, 4 Platten | Fenster 110 × 120 cm, 90 cm über dem Boden, liegt über zwei Platten (Platte 3 beginnt mitten im Fenster) | Stromkabel: Licht aus, Funken. Die Sicherung wieder reindrücken (Knopf unten rechts). |
| **Partykeller** (Schützenverein) | 5,60 × 2,40 m, 5 Platten | Durchreiche zur Theke (80 × 60 cm, 100 cm über dem Boden) und Tür | Abflussleitung: Es gurgelt, und 5 Stinkwolken müssen weggewedelt werden (antippen). |
| **Ferienwohnung** (Frau Weber) | 3,75 m breit, Dachschräge ab 1,25 m von 2,50 auf 1,30 m | Platte 2 und 3 schräg sägen (Höhe links und rechts messen) | Wasserleitung: Eine Fontäne spritzt. Den Haupthahn 4× zudrehen. |

Umkleide (Feuerwehrhaus) steht im Menü als „bald“.

**Leitungen**: Kabel und Rohre sind im offenen Ständerwerk zu sehen, bevor die Platte darauf kommt. Die Panne beginnt,
sobald der Ständer mit der Leitung verschraubt wird. Sie ist eine Überraschung, kein Fehler: Wer sie behebt, bekommt
+50 Punkte, so wie beim Schaf. Ein Knopf unten rechts (Sicherung, Haupthahn) oder die Wolken auf der Wand.
Leertaste oder Enter gehen auch.

## Ablauf je Platte

1. **Setzen**: Die Platte vom Stapel (unten rechts) auf die Wand ziehen oder antippen. Der orange gestrichelte Umriss zeigt, wohin sie gehört.
2. **Zuschnitt** (nur bei Ausschnitt, Schräge oder Reststück): Mit dem 📏 Maßband auf der Wand von Kante zu Kante ziehen. Das Maßband rastet an Kanten ein.
   Bei der Schräge rastet es auch an der schrägen Oberkante ein. Dann die Maße eintragen
   (Breite, Abstand vom Plattenrand, Boden bis Fenster, Höhe, Höhe links/rechts). Je Feld gibt es 25 Punkte beim ersten Versuch, 10 Punkte beim zweiten.
   Ein falsches Maß zählt als Fehlversuch. Nach 3 Fehlversuchen sagt Klaus das Maß vor (0 Punkte).
   Wer vom Wandanfang statt vom Plattenrand misst, bekommt einen Hinweis.
3. **Sägen**: Die Platte liegt groß im Bild. Den Finger oder die Maus die orange Linie entlang ziehen.
   Bis 30 Punkte je Linie, abhängig von der mittleren Abweichung.
4. **Schrauben**: Die Drehmoment-Nadel pendelt. Den Ständer antippen, wenn sie im Grünen steht. Leertaste oder Enter gehen auch.
   Perfekt gibt 15 Punkte, gut 8. Im Roten geht die Schraube durch (0 Punkte, Klaus ärgert sich).
5. **Spachteln** (am Ende): Mit dem Finger die Fugen entlang fahren. 20 Punkte je Fuge.

## Abnahme

Am Ende gibt es eine Abrechnung: Zuschnitt, Sägen, Schrauben, Spachteln, Überraschung (+50) und den Zeitbonus
(bis 100 Punkte, voll unter 2 Minuten, 0 ab 7 Minuten). Dazu kommen 1–3 Sterne nach dem Anteil der Punkte ohne Zeitbonus
(ab 55 % zwei Sterne, ab 80 % drei) und ein Spruch von Klaus.

## Highscore

Punkte (mehr ist besser), bei Gleichstand gewinnt die kürzere Zeit. Jeder Auftrag hat eine eigene Bestenliste (`variant` = Auftrags-id,
z. B. `flur`). Der Spielstand (`platte_fuer_platte_v1`) merkt sich je Auftrag die besten Punkte und Sterne fürs Menü.

## Steuerung

- Computer: Maus (ziehen, klicken). Leertaste oder Enter schraubt. P = Pause, M = Ton.
- Tablet und Handy: Finger.
- Ausrichtung: hoch und quer, quer ist bequemer.
  - Quer liegt das Zuschnitt-Fenster rechts neben der Wand, damit es keine Maße verdeckt.
  - Hochkant liegt es unter der Wand.

## Aufbau

- `index.html`: Gerüst, Fenster, Anzeigen.
- `game.js`: Spiellogik und Zeichnen auf dem Canvas. Die Wandkoordinaten sind in cm. Aufträge in `AUFTRAEGE`:
  `wand` mit `oeffnungen` (`art` tuer/fenster/durchreiche, `x`, `b`, `unten`, `h`) und optional `schraege` (`ab`, `hoehe2`),
  dazu `ueberraschung` und bei Leitungen `leitung` (`x` = Ständer, `y` = Schraubenhöhe, `pfad`). Felder, Sägelinien,
  Schrauben und Fugen werden daraus berechnet (`plattenPlan`, `felderFuer`, `linienFuer`, `plattenDaten`). Bruchstein, Holz, Dämmwolle und Platte sind einmal erzeugte Texturen.
- `klaus.js`: Klaus als SVG mit Latzhose, Zollstock, Bleistift und Akkuschrauber.
- Leiste, Pause, Ton, Vollbild, Drehen-Hinweis und Speicher kommen aus `../shared/kit/`.
- Test-Haken: `window.SPIEL` (schnell, nadel, state(), wandPunkt, linie, spalte, schaf, wolke, leitungSpalte).

Durchspiel-Test: `node tools/spieltest.js platte-fuer-platte`
