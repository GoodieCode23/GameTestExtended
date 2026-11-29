# Lernwörter-Blasen

3. Klasse, Deutsch – für die Klasse 3c. Krake Klecks pustet unter Wasser Blasen. Die Kinder üben damit ihre
Lernwörter. Inhalt: die Lernwörter-Liste „Advent“ vom Blatt (16 Wörter): vornehmen, mehr, sehr, Weihnachten,
Schluss, erzählen, denn, danach, Adventskalender, Jahr, ohne, zuerst, Uhr, sich freuen, ihre, Stühle.

Vier Übungen (je eine eigene Bestenliste):
- **🫧 Wort-Blasen**: Das Wort erscheint mit farbig markierten Merkstellen (z. B. das h in „mehr“). Merken,
  dann aus Buchstaben-Blasen bauen. Dazwischen schwimmen Ablenker: typische Verwechslungen (e statt ä, f statt v,
  ß statt ss …) und der erste Buchstabe in der anderen Schreibung – so wird Groß- und Kleinschreibung mitgeübt.
  „👀 Spicken“ zeigt das Wort kurz noch einmal (zählt als ein Fehlversuch).
- **🔍 Richtig geschrieben?**: drei Wort-Blasen, nur eine ist richtig (mehr – mer – meer).
- **🧩 Lücken-Wort**: Die Merkstelle fehlt (me ? r), die richtige Blase füllt die Lücke (h – e – r).
- **🔤 ABC-Ordnung**: vier Wörter nach dem ABC antippen – wie das Nummerieren auf dem Blatt. Bei gleichem
  Anfangsbuchstaben gibt es den Tipp, auf den nächsten Buchstaben zu schauen.

Eine Runde hat 8 Wörter (ABC: 5 Gruppen mit 4 Wörtern), etwa 3–5 Minuten. Kein Zeitdruck. Falsche Blasen
wackeln, Klecks wundert sich, es gibt einen freundlichen Hinweis und einen neuen Versuch; nach zwei Fehlern an
derselben Stelle leuchtet die richtige Blase. Nach jedem Wort erscheint ein kurzer Merksatz.
🔊 Vorlesen liest das Wort mit der Sprachausgabe des Geräts vor (nur wenn eine deutsche Stimme da ist).

Steuerung: Computer: Maus, Buchstaben tippen (Wort-Blasen), Zahlen 1–4 (andere Übungen), Enter = weiter
(P/Esc = Pause; M und P sind beim Bauen Buchstaben, Pause dann mit Esc oder dem Knopf) · Tablet/Handy: Blasen
antippen.

Ausrichtung: any (hoch und quer). Die Blasen ordnen sich in der freien Fläche unter der Wort-Tafel an.

Highscore: Fehlversuche (weniger ist besser), bei Gleichstand die Zeit. Varianten = Übungen
(`blasen`, `richtig`, `luecke`, `abc`), unabhängig von der Wörterliste.

Spielstand (`saveKey` `lernwoerter_v1`, pro Spieler in der Datenbank): Sterne je Wort (ein Stern für jedes Mal ohne
Fehler, höchstens 3) und die gewählte Liste. Wörter mit wenig Sternen kommen öfter dran. „📒 Meine Wörter“ zeigt die
Sterne.

**Neue Lernwörter**: in `woerter.js` eine neue Liste an `LISTEN` anhängen (Felder dort beschrieben: Wort, Merksatz,
Lückenwörter mit Antworten, drei Falschschreibungen). Ab zwei Listen zeigt der Start-Bildschirm eine Auswahl und
„🌈 Alle Wörter“. Sonst muss nichts geändert werden; der Durchspiel-Test prüft die Daten jeder Liste.

Aufbau: `index.html` (Gerüst, Wort-Tafel, Fenster), `game.js` (Spiellogik, Szene als Canvas), `woerter.js` (Lernwörter).
Leiste, Pause, Ton, Vollbild, Drehen-Hinweis und Speicher kommen aus `../shared/kit/` (docs/GAME_STANDARD.md).
Keine Bilder oder Töne als Dateien – Szene und Klänge werden im Browser erzeugt.

Hinweise:
- Wörter und Reihenfolge stammen vom Lernwörter-Blatt der Klasse 3c. Merksätze, Lücken und Falschschreibungen sind
  für das Spiel ergänzt.

Durchspiel-Test: `node tools/spieltest.js lernwoerter`
