# Skat

Klassisches Skat für Erwachsene (Freizeit), gespielt gegen zwei Computer-Spieler: Lisa (links) und Max (rechts).
Eine Runde ist eine **Liste mit 12 Spielen**, gewertet nach Seeger-Fabian. Die Regeln folgen der Internationalen Skatordnung (ISkO).
Passen alle, wird Ramsch gespielt.

## Spielablauf

1. **Geben:**
   - Jeder bekommt 10 Karten, 2 liegen im Skat.
   - Der Geber wechselt jedes Spiel. Im ersten Spiel gibt Max, du bist also Vorhand.
2. **Reizen:**
   - Mittelhand sagt Vorhand Werte (18, 20, 22, 23 …), Vorhand hört („Ja“) oder passt.
   - Danach reizt Hinterhand den Sieger.
   - Passen Mittel- und Hinterhand sofort, darf Vorhand 18 spielen. Passt auch sie, gibt es **Ramsch**.
3. **Skat und Ansage:**
   - Der Alleinspieler nimmt den Skat auf und drückt zwei Karten, oder er spielt **Hand**.
   - Zur Wahl stehen Farbspiel (♣ 12, ♠ 11, ♥ 10, ♦ 9), Grand (24) und Null (23, Hand 35, Ouvert 46, Ouvert Hand 59).
   - Bei Hand gibt es außerdem die Ansagen Schneider, Schwarz und Ouvert.
   - Das Bedienfeld zeigt den Spielwert. Liegt er unter dem Reizwert, steht dort „überreizt“.
4. **Spielen:**
   - Es gibt 10 Stiche, Vorhand spielt aus.
   - Man muss bedienen, Buben gehören zum Trumpf. Erlaubte Karten leuchten, die anderen sind abgedunkelt.
   - Tippst du eine falsche Karte an, kommt der Hinweis „Du musst … bedienen“.
   - Bei Null endet das Spiel sofort, wenn der Alleinspieler einen Stich macht.
5. **Abrechnung:**
   - Gewonnen ist das Spiel mit 61 Augen. Schneider heißt 90 Augen, Schwarz heißt alle Stiche.
   - Der Spielwert ist Grundwert × (Spitzen + Spiel + Hand + Schneider + angesagt + Schwarz + angesagt + Ouvert).
   - Ein überreiztes Spiel ist verloren. Sein Wert ist dann das nächste Vielfache des Grundwerts über dem Reizwert.
   - Das Ergebnis-Fenster zeigt die Zählung so, wie Skatspieler zählen („mit 2, Spiel 3, Hand 4 → 4 × 12 = 48“), dazu die Augen, den Skat und die Punkte.

## Liste (Seeger-Fabian)

- **Gewonnen:** Spielwert + 50.
- **Verloren:** −2 × Spielwert − 50, die beiden Gegenspieler bekommen je +40.
- **Ramsch:**
  - Wer die meisten Augen hat, bekommt sie als Minuspunkte (bei Gleichstand alle).
  - Jede „Jungfrau“ (ein Spieler ohne Stich) verdoppelt.
  - Ein Durchmarsch (alle Stiche) bringt +120. Der Skat geht an den letzten Stich.
- **Unterbrechen:**
  - Die Liste lässt sich jederzeit über 🏠 verlassen und später mit „Liste fortsetzen“ weiterspielen. Sie steht im Spielstand.
  - Im Pause-Fenster gibt es „📋 Liste ansehen“.

## Highscore

- Gewertet wird die Summe deiner Liste nach 12 Spielen, mehr ist besser.
- Eine Liste im Minus wird mit 0 eingetragen. Die Tabelle `game_scores` erlaubt nur Punkte ab 0, und negative Punkte für alle Spiele zuzulassen, würde Schummeln bei den „weniger ist besser“-Spielen ermöglichen. Im Spiel siehst du den echten Stand.

## Spielstand

`saveKey` `skat_v1` enthält `{ liste }` mit dem Geber, den Zeilen (Spiel, Alleinspieler, Wert, Punkte je Spieler) und den Summen. Nach dem 12. Spiel ist die Liste leer.

## Computer-Spieler (`ki.js`)

- **Reizen:**
  - Sie bewerten das Blatt für jede Spielart: Buben, Trumpflänge, Asse, Zehnen mit Ass, blanke Farben und Null-Gefahr.
  - Sie reizen bis zum Wert des besten Spiels.
- **Skat:** Sie probieren alle Kartenpaare zum Drücken für jedes Spiel durch und wählen das beste Spiel, das den Reizwert erreicht.
- **Spielen:**
  - Als Alleinspieler ziehen sie Trumpf und spielen sichere Asse und Zehnen.
  - Als Gegenspieler spielen sie Asse in Farben, die der Alleinspieler noch hat. Sonst gilt: „kurzer Weg, lange Farbe – langer Weg, kurze Farbe“.
  - Liegt der Partner vorn, geben sie Augen dazu („schmieren“), ansonsten werfen sie Wertloses ab.
  - Null und Ramsch spielen sie mit eigener Strategie.
  - Sie merken sich gespielte Karten und Fehlfarben.
- **Abgestimmt per Simulation** (2000 Spiele): etwa 6 % Ramsch, Alleinspieler gewinnen etwa 80 %, die Spielarten verteilen sich auf etwa 78 % Farbe, 17 % Grand und 4 % Null.
- Sie spielen nie Hand und schauen nicht in fremde Karten.

## Bedienung

- **Antippen oder klicken:**
  - Karten im Fächer (unten) spielen;
  - Bedienfeld: Reizen („18 sagen“ / „Ja“ / „Passe“), Skat aufnehmen oder Hand, zwei Karten zum Drücken antippen, Spiel wählen.
- **Tastatur:** Tab und Enter (Karten sind Knöpfe), P für Pause, M für den Ton.
- **Ausrichtung:** any. Hoch und quer passt sich der Tisch an. Die Hand überlappt so, dass alle Karten mit ihrer Ecke sichtbar bleiben.

## Technik

- `regeln.js`: Skatordnung ohne Darstellung.
- `ki.js`: Computer-Spieler.
- `karten.js`: Kartenbild als HTML, ohne Bilddateien.
  - Französisches Turnierblatt mit vier Farben: Kreuz schwarz, Pik grün, Herz rot, Karo orange.
  - Ecken mit Wert und Symbol; Augenbilder bei 7–10, großes Symbol beim Ass, gerahmte Bildkarten bei B, D und K.
- `game.js`: Tisch, Ablauf, Bedienung, Liste.
- Kein Canvas und kein 3D. Die Klänge kommen aus dem Kit (`sound.beep`).

Durchspiel-Test: `node tools/spieltest.js skat`. Er nutzt `window.SPIEL` mit `schnell`, `auto` (die KI spielt auch für dich), `seed`, `naechsteHand()` und `stopNach`. Er prüft:

- die Regeln;
- 300 Spiele der Computer gegeneinander;
- ein Spiel von Hand: Reizen, Skat, Drücken, Ansage, falsche Karte;
- 11 Spiele automatisch bis zum Ende, das gespeicherte Ergebnis und das Fortsetzen einer Liste;
- auf Handy hoch und quer, dass alle Karten im Bild sind.
