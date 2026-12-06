# Einhorn Zauberschule

Lernspiel für die 1. Klasse (1. Halbjahr) mit Zahlen und Buchstaben. Es ist die Lern-Ausgabe von „Einhorn Regenbogen“.
In der Übersicht steht es unter „Deutsch“, weil ein Spiel genau eine Kategorie hat. Das lässt sich im Admin ändern.

Das Einhorn galoppiert über die Zuckerwatte-Strecke, sammelt Süßes und Regenbogen-Portale und läuft durch **Zauber-Tore**.
Über jeder der drei Spuren hängt eine Tafel mit einer Antwort. Das Kind wechselt in die Spur der richtigen Antwort.
Lernen ist also die Bewegung, die das Kind sowieso macht. Es gibt kein Quiz-Fenster, das den Lauf unterbricht.

## Fächer

| Fach | Aufgabe | oben (vorgelesen) | auf den Tafeln |
|---|---|---|---|
| 🔢 Zahlen | Menge erkennen | „Wo sind 4?“ und die Ziffer 4 | Punktbilder: Zehnerfeld (Kraft der Fünf), Würfelbild oder Herzen |
| 🔢 Zahlen | Anzahl bestimmen | „Wie viele sind das?“ und ein Punktbild | Ziffern |
| 🔤 Buchstaben | Anlaut hören | „M wie Mond. Was fängt auch mit M an?“ mit M m und 🌙 | Bilder (🐭 Maus, 🍎 Apfel …) |
| 🔤 Buchstaben | Anfangsbuchstabe | „Womit fängt Maus an?“ und 🐭 | Buchstaben (Mm, Aa, Ll) |

- **Zahlen:**
  - Zahlenraum bis 5 oder bis 10, wählbar auf dem Start-Bildschirm.
  - Die falschen Antworten liegen nah an der richtigen (Nachbarzahlen). Das übt genaues Hinsehen.
- **Buchstaben:**
  - Unter „✏️ Buchstaben wählen“ tippt das Kind, ein Elternteil oder die Lehrkraft die Buchstaben an, die in der Schule schon dran waren (mindestens 3).
  - Vorauswahl: M A L I O E.
  - Zur Auswahl stehen 20 Buchstaben mit 70 Bildwörtern.
  - Alle Wörter haben einen klar hörbaren Anlaut, also keine Sch-, St-, Sp-, Au- oder Ei-Anfänge.
- **Wiederholung wie mit einer Lernkartei:**
  - Jede Zahl und jeder Buchstabe liegt in einem Fach von 0 bis 4.
  - Gleich richtig: ein Fach weiter. Falsch: zurück auf 0.
  - Was unsicher ist, kommt öfter dran. Der Stand bleibt im Spielstand gespeichert.

## Ablauf

1. **Start:**
   - Fach wählen (Zahlen oder Buchstaben), dazu den Zahlenraum oder die Buchstaben.
   - „Los geht's!“, dann 3-2-1-Los.
2. **Laufen:** wie bei Einhorn Regenbogen, aber gemütlicher:
   - Herzen, Sterne, Cupcakes, Glitzersteine, Magnet und Seifenblase sammeln;
   - Regenbogen-Portale füllen die Regenbogen-Leiste;
   - Schlammlöcher lassen das Einhorn ausrutschen (−20 Punkte).
   - Es gibt **keine Herzen und kein vorzeitiges Ende**.
3. **Zauber-Tor (6 pro Runde):**
   - Das Tor erscheint mit Glöckchen, und das Einhorn bleibt davor stehen.
   - Die Frage steht oben mit Bild und wird vorgelesen. 🔈 liest sie nochmal vor.
   - Dann trabt das Einhorn langsam auf das Tor zu. Es gibt **keinen Zeitdruck**, und die Spur lässt sich jederzeit wechseln.
   - Vor einem Tor liegt kein Schlamm.
   - **Richtig:**
     - +100 Punkte, ⭐ in der Tor-Anzeige, Lob mit Vorlesen und Konfetti.
     - Dazu ein Streifen der Regenbogen-Leiste. Sind 7 voll, startet der Regenbogen-Turbo.
   - **Falsch:**
     - Das Spiel sagt freundlich „Fast!“ und erklärt kurz, was es war, zum Beispiel „Das waren drei.“.
     - Dieselbe Frage kommt gleich nochmal, in anderer Reihenfolge. Im zweiten Versuch gibt es +50.
   - **Zweimal falsch:**
     - Das Spiel zeigt die Lösung.
     - Die Aufgabe zählt als geübt (💜) und kommt in späteren Runden öfter.
4. **Ziel:**
   - Nach dem 6. Tor läuft das Einhorn durch den Zielbogen.
   - Das Ende-Fenster zeigt Sterne: 6 gleich richtig ⭐⭐⭐, ab 4 ⭐⭐, sonst ⭐.
   - Dazu Punkte und die Liste der Tore (⭐ 4, 💜 7 …).

## Steuerung

- **Computer:** ← → oder A D wechseln die Spur, ↑, W oder Leertaste springen, P ist Pause, M schaltet den Ton.
- **Tablet/Handy:** ◀ ▶ unten links, ▲ unten rechts, oder wischen. Kurz links oder rechts tippen wechselt ebenfalls die Spur.

Ausrichtung: any (hoch und quer). Hochkant hebt die Kamera den Blick vor einem Tor, damit alle drei Tafeln gut im Bild sind.

## Highscore

- Gewertet werden die Punkte, mehr ist besser. Bei Gleichstand gewinnt die kürzere Zeit.
- Es gibt eine eigene Bestenliste je Fach (`variant`: `mathe`, `deutsch`).
- Gleich richtige Antworten bringen die meisten Punkte. Probieren lohnt sich darum nicht, anders als bei reinen Quiz-Spielen.

## Spielstand

`saveKey` `einhorn_zauberschule_v1` enthält:

- Fach, Zahlenraum und die gewählten Buchstaben;
- die Zahl der Runden und die Glitzersteine;
- `wissen`: die Lernkartei je Fach, zum Beispiel `{ "mathe": { "4": 2 }, "deutsch": { "M": 0 } }`.

## Vorlesen

- Die Sprachausgabe des Geräts liest vor (`createSpeech` aus dem Kit). Sie wählt die beste deutsche Stimme.
- Am schönsten klingt es auf iPhone und iPad mit „Anna (Premium)“: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch.
- Ist der Ton aus oder kann das Gerät nicht vorlesen, wartet das Spiel eine kurze Lesezeit und trabt dann weiter.
- Solange vorgelesen wird, spielt die Musik leiser.

## Technik

- Die Einhorn-Welt teilt sich das Spiel mit Einhorn Regenbogen: `../shared/einhorn/` mit Welt, Einhorn, Dingen, Glitzer, Ton, Jubel und `einhorn.css`.
- Eigene Dateien:
  - `game.js`: Ablauf, Tore, Vorlesen, Kamera, Anzeigen
  - `tor.js`: das 3D-Zauber-Tor mit Zuckerstangen, drei Tafeln als Canvas-Texturen und schimmerndem Vorhang
  - `lernen.js`: Aufgaben, Wörter, Lernkartei, Tafeln malen
- Es gibt keine Bild- und keine Tondateien. Die Tafeln werden auf `<canvas>` gemalt (Ziffern, Punktbilder, Emojis), die Klänge kommen aus Web Audio.
- Leistung wie bei Einhorn Regenbogen. Das Tor braucht 9 Zeichenaufrufe zusätzlich.

Durchspiel-Test: `node tools/spieltest.js einhorn-zauberschule`. Er nutzt `window.SPIEL` (`torJetzt`, `aufgabe`, `ruhe`, `ohneTore`, `schnell`) und prüft je 200 erzeugte Aufgaben pro Fach auf Fehler.
