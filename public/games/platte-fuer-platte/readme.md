# Platte für Platte – by Klaus Oster

ab 16 Jahren (Freizeit, Erwachsene). Baumeister Klaus Oster ist untersetzt, hat dunkle Haare und ist glatt rasiert.
Er baut ein schickes Haus in der Eifel und hilft später den Nachbarn im Dorf. Der Spieler verkleidet mit ihm Ständerwände
mit Gipskartonplatten (GKB 12,5 mm, 125 cm breit, raumhoch). Er misst, sägt, schraubt und spachtelt.

## Aufträge

- **Flur** (Klaus’ Haus in der Eifel): Die Wand ist 4,10 × 2,50 m groß und hat eine Tür (88 × 201 cm, 150 cm vom linken Wandende). Das sind 4 Platten:
  - Platte 1: ganze Platte.
  - Platte 2: mit Türausschnitt (Abstand vom Plattenrand 25 cm, Breite 88 cm, Höhe 201 cm).
  - Platte 3: ganze Platte.
  - Platte 4: Reststück, 35 cm breit.
  - Überraschung: Nach der zweiten Platte steht ein Schaf im Türloch.
- Wohnzimmer, Partykeller, Ferienwohnung und Umkleide stehen im Menü als „bald“.

## Ablauf je Platte

1. **Setzen**: Die Platte vom Stapel (unten rechts) auf die Wand ziehen oder antippen. Der orange gestrichelte Umriss zeigt, wohin sie gehört.
2. **Zuschnitt** (nur bei Ausschnitt oder Reststück): Mit dem 📏 Maßband auf der Wand von Kante zu Kante ziehen. Das Maßband rastet an Kanten ein.
   Dann die Maße eintragen. Je Feld gibt es 25 Punkte beim ersten Versuch, 10 Punkte beim zweiten.
   Ein falsches Maß zählt als Fehlversuch. Nach 3 Fehlversuchen sagt Klaus das Maß vor (0 Punkte).
   Wer vom Wandanfang statt vom Plattenrand misst, bekommt einen Hinweis.
3. **Sägen**: Die Platte liegt groß im Bild. Den Finger oder die Maus die orange Linie entlang ziehen.
   Bis 30 Punkte je Linie, abhängig von der mittleren Abweichung.
4. **Schrauben**: Die Drehmoment-Nadel pendelt. Den Ständer antippen, wenn sie im Grünen steht. Leertaste oder Enter gehen auch.
   Perfekt gibt 15 Punkte, gut 8. Im Roten geht die Schraube durch (0 Punkte, Klaus ärgert sich).
5. **Spachteln** (am Ende): Mit dem Finger die Fugen entlang fahren. 20 Punkte je Fuge.

## Abnahme

Am Ende gibt es eine Abrechnung: Zuschnitt, Sägen, Schrauben, Spachteln, Extras (Schaf +50) und den Zeitbonus
(bis 100 Punkte, voll unter 2 Minuten, 0 ab 7 Minuten). Dazu kommen 1–3 Sterne nach dem Anteil der Punkte ohne Zeitbonus
(ab 55 % zwei Sterne, ab 80 % drei) und ein Spruch von Klaus.

## Highscore

Punkte (mehr ist besser), bei Gleichstand gewinnt die kürzere Zeit. Jeder Auftrag hat eine eigene Bestenliste (`variant` = Auftrags-id,
z. B. `flur`). Der Spielstand (`platte_fuer_platte_v1`) merkt sich je Auftrag die besten Punkte und Sterne fürs Menü.

## Steuerung

- Computer: Maus (ziehen, klicken). Leertaste oder Enter schraubt. P = Pause, M = Ton.
- Tablet und Handy: Finger.
- Ausrichtung: hoch und quer, quer ist bequemer.
  - Quer auf dem Handy liegt das Zuschnitt-Fenster rechts neben der Wand.
  - Hochkant liegt es unter der Wand.

## Aufbau

- `index.html`: Gerüst, Fenster, Anzeigen.
- `game.js`: Spiellogik und Zeichnen auf dem Canvas. Die Wandkoordinaten sind in cm. Bruchstein, Holz, Dämmwolle und Platte sind einmal erzeugte Texturen.
- `klaus.js`: Klaus als SVG mit Latzhose, Zollstock, Bleistift und Akkuschrauber.
- Leiste, Pause, Ton, Vollbild, Drehen-Hinweis und Speicher kommen aus `../shared/kit/`.
- Test-Haken: `window.SPIEL` (schnell, nadel, state(), wandPunkt, linie, spalte, schaf).

Durchspiel-Test: `node tools/spieltest.js platte-fuer-platte`
