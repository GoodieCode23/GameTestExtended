# Skat

Klassisches Skat für Erwachsene (Freizeit), gespielt gegen zwei Computer-Spieler: Lisa (links) und Max (rechts).
Eine Runde ist eine **Liste mit 12 Spielen**, gewertet nach Seeger-Fabian. Die Regeln folgen der Internationalen Skatordnung (ISkO).
Passen alle, wird Ramsch gespielt.

Du siehst dich selbst von hinten (3rd person). Ohne eigene Wahl ist das Thomas (andere Figuren: siehe „Dein Spieler“): ein kräftiger Mann mit ovaler Glatze,
einer Krone hinter das linke Ohr tätowiert und einem hellen Langarm-Oberteil, auf dessen Rücken dein Account-Name im Tattoo-Stil steht. Sein Kopf ist immer ganz zu sehen, die Karten liegen darunter. Lisa und Max sitzen dir gegenüber an einem ovalen Holztisch mit grünem Filz unter warmem Lampenlicht.

## Spielstärke (passt sich an)

- Lisa und Max beginnen als **Anfänger** (Stufe 1 von 5, ★☆☆☆☆) und passen sich nach jedem Spiel an dich an:
  - Du gewinnst dein Spiel: +0,3. Du verlierst es: −0,3.
  - Lisa oder Max verlieren ihr Spiel gegen dich: +0,2. Sie gewinnen es: −0,15.
  - Ramsch ohne Minuspunkte für dich: +0,1, sonst −0,1.
  - Am Ende der Liste: Platz 1 +0,4, Platz 3 −0,4.
- Die Stufe (gerundet: Anfänger, Gelegenheitsspieler, Stammtisch, Vereinsspieler, Meister) steht im Start-Fenster,
  oben als Sterne und im Ergebnis-Fenster. Ändert sie sich, meldet das Ergebnis-Fenster: „Lisa und Max spielen jetzt stärker“.
- Die Stufe steht im Spielstand und gilt auch für die nächste Liste.
- Was eine niedrige Stufe ausmacht (`ki.js`, Kommazahl 1…5):
  - Sie legen öfter eine zufällige erlaubte Karte (Stufe 1: 50 %, Stufe 5: nie).
  - Sie vergessen gespielte Karten (Stufe 1 merkt sich nur 30 %) und wer welche Farbe nicht mehr hat.
  - Sie reizen mutiger und verlieren knappe Spiele öfter.
- Simulation mit 3000 Spielen, ein Spieler mit voller Stärke gegen Lisa und Max:

  | Stufe von Lisa und Max | Punkte nach 12 Spielen: Spieler | Lisa / Max |
  |---|---|---|
  | 1 | ≈ 350 | ≈ 130 |
  | 3 | ≈ 300 | ≈ 170 |
  | 5 | ≈ 240 | ≈ 245 |

## Dein Spieler

Im Start-Fenster öffnet „👤 Dein Spieler“ eine große Vorschau von hinten:

- **Figur**: Glatze mit Krone (Thomas), Opa (Glatze nur oben, sonst kurze graue Haare, Brillenbügel, runde Schultern und leicht gebeugter Rücken, Hemd mit Kragen statt Pulli), junge Asiatin (weiblicher
  Körperbau mit schmalen Schultern, schwarzer Zopf, Spange) oder Junge (kleiner, mit rotem Cappy).
- **Oberteil**: hell, blau, grün, Weihnachtspulli (rot mit gestrickten Borten und Schneeflocken), rot oder schwarz.
- **Name auf dem Rücken**: der Account-Name (Benutzername) im Tattoo-Stil, erster Buchstabe groß. Das Spiel fragt ihn über
  `kit.storage.getPlayer()` bei der App ab; allein geöffnet (ohne App) bleibt der Rücken frei. Eine eigene Namenseingabe gibt es nicht.

Die Auswahl wird im Spielstand gespeichert (`spieler: { figur, farbe }`).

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

## Kontra, Re und Bock (Stammtisch-Regeln)

Beide lassen sich im Start-Fenster abschalten („Kontra & Re“, „🐐 Bockrunden“). Die Schalter stehen im Spielstand.
Sie sind nicht Teil der Turnierregeln, darum waren sie anfangs nicht dabei.

- **Kontra:**
  - Nach der Ansage, vor der ersten Karte, darf jeder Gegenspieler Kontra sagen. Das verdoppelt den Spielwert.
  - Der Alleinspieler kann mit **Re** noch einmal verdoppeln (× 4).
  - Gegen Null und im Ramsch gibt es kein Kontra.
- **Bockrunde 🐐:**
  - Ausgelöst durch Kontra/Re, ein 60:60 oder einen Grand Hand.
  - Danach zählen die nächsten 3 Spiele doppelt, auch Ramsch. Mehrere Bockrunden hängen sich hintereinander.
  - Oben zeigt 🐐 die Zahl der verbleibenden Bockspiele.
- **Zählung:** Spielwert × 2 je Kontra, Re und Bock, zum Beispiel „… = 33 · Kontra, Bock × 4 = 132“.
  Die Liste rechnet damit wie gewohnt: + Wert + 50 bzw. −2 × Wert − 50, die Gegner bekommen je 40.
- **Computer** (`ki.js`, per Simulation mit 20 000 Spielen):
  - Kontra mit 5 Trümpfen oder mit 4 Trümpfen und 2 Assen (Anfänger: schon mit einem Ass). Das kommt in etwa 7 % der Spiele vor, knapp die Hälfte davon gewinnt die Gegenpartei. Ohne Kontra gewinnt sie nur etwa 14 %.
  - Re sagen sie, wenn ihr Blatt deutlich stärker ist als nötig. Das ist bei etwa jedem siebten Kontra der Fall, und es stimmt in etwa 3 von 4 Fällen.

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

`saveKey` `skat_v1` enthält `{ liste, niveau, einstellungen, spieler }`:

- `liste`: Geber, Zeilen (Spiel, Alleinspieler, Wert, Punkte je Spieler) und Summen. Nach dem 12. Spiel ist sie leer.
- `niveau`: die Spielstärke von Lisa und Max, 1…5.
- `einstellungen`: `{ kontra, bock }`. Dazu kommt in `liste.bock` die Zahl der verbleibenden Bockspiele.
- `spieler`: `{ figur, farbe }` – siehe „Dein Spieler“.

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
- Die Tabelle oben beschreibt die volle Stärke (Stufe 5). Die niedrigeren Stufen stehen unter „Spielstärke“.

## Weihnachten (nur im Dezember)

`weihnachten.js` schaltet sich automatisch im Dezember ein. Alles ist zart gehalten und stört das Spiel nicht:

- Lisa und Max tragen Weihnachtsmützen.
- In den Ecken liegen Eiskristalle, der Rand ist leicht frostig.
- Zarte, halbtransparente Schneeflocken fallen langsam von oben nach unten, hinter Karten und Figuren.
- Am oberen Tischrand funkelt eine Lichterkette, das Lampenlicht ist etwas wärmer.
- Die Karten (`karten.js`, `setzeThema('weihnachten')`):
  - weinrote Rückseite mit Goldflocken und einem Tannenbaum im Medaillon;
  - Ass im Tannenkranz mit Beeren und Schleife;
  - Stechpalmenzweig an Bube, Dame und König;
  - zarte Schneeflocke auf 7–10.
- Das Konfetti enthält zusätzlich ❄ und ★.
- Bei „Bewegung reduzieren“ fällt kein Schnee, und die Lichter funkeln nicht.

## Bedienung

- **Daumen-Fächer:**
  - Mit gedrücktem Daumen seitlich über das Blatt fahren: Die Karte unter dem Daumen wird groß, die Nachbarn etwas (wie ein Dock).
  - Nach oben ziehen greift die Karte, sie folgt dem Daumen und kippt leicht mit. Weit genug oder schnell nach oben loslassen wirft sie in die Mitte.
  - Eine falsche Karte wackelt und springt zurück, dazu kommt der Hinweis „Du musst … bedienen“.
  - Auf Android vibriert es leicht beim Überstreichen und Werfen. Mit der Maus vergrößert schon das Überfahren, Ziehen nach oben wirft ebenso.
- **Antippen oder klicken:**
  - Karten im Fächer (unten) spielen;
  - Bedienfeld: Reizen („18 sagen“ / „Ja“ / „Passe“), Skat aufnehmen oder Hand, zwei Karten zum Drücken antippen, Spiel wählen.
- **Tastatur:** Tab und Enter (Karten sind Knöpfe), P für Pause, M für den Ton.
- **Ausrichtung:** any. Hoch und quer passt sich der Tisch an.
  - Die Hand ist ein leicht gebogener Fächer. Sie überlappt so, dass alle Karten mit ihrer Ecke sichtbar bleiben.
  - Hochkant und am Computer sitzt Thomas unten in der Mitte über dem Fächer: die Schultern hinter den Karten, der Kopf ganz frei.
    Name und Stiche stehen links daneben, Bedienfelder über seinem Kopf.
  - Quer sitzt Thomas links unten.

## Technik

- `regeln.js`: Skatordnung ohne Darstellung.
- `ki.js`: Computer-Spieler.
- `effekte.js`: Animationen.
  - Austeilen: Die Karten fliegen in Paketen 3 – Skat – 4 – 3 vom Geber zu den Spielern.
  - Gespielte Karten fliegen in die Mitte. Die stechende Karte leuchtet golden, „+Augen“ steigt beim Gewinner auf.
  - Die Spiel-Ansage springt in die Mitte. Bei einem Sieg regnet Konfetti aus Kartensymbolen, bei einer Niederlage wackelt der Titel.
  - Dazu in `index.html` (CSS):
    - Thomas atmet, Lisa und Max blinzeln, wer am Zug ist, „denkt“ (•••).
    - Spielbare Karten pulsieren golden, das Lampenlicht schimmert, Staub schwebt im Licht.
    - Die Sterne blitzen bei einer neuen Stufe.
  - Im Test-Schnellmodus und bei „Bewegung reduzieren“ sind sie aus.
- `figuren.js`: eigener Spieler von hinten (`rueckenSvg`, 4 Figuren, 5 Oberteile), Lisa und Max als Brustbild (SVG, ohne Bilddateien).
- `karten.js`: Kartenbild als SVG, ohne Bilddateien.
  - Französisches Turnierblatt mit vier Farben: Kreuz schwarz, Pik grün, Herz rot, Karo orange. Die Farbsymbole sind Vektorformen mit Farbverlauf.
  - Große Ecken mit Wert und Symbol, damit sie im Fächer lesbar sind. Auf 7 bis 10 Augenbilder mit gedrehter unterer Hälfte, beim Ass ein großes Symbol im goldenen Kranz.
  - Bube (Federhut, Hellebarde), Dame (Diadem, Blume) und König (Krone, Bart, Hermelin, Zepter) als gezeichnete Doppelfiguren, Kleidung in der Kartenfarbe.
  - Rückseite: Rautenmuster, goldener Rahmen, Medaillon mit den vier Farben.
  - Die gemeinsamen Teile liegen einmal als SVG-Sprite im Dokument, jede Karte setzt sie mit `<use>` zusammen.
- `game.js`: Tisch, Ablauf, Bedienung, Liste.
- Kein Canvas und kein 3D. Die Klänge kommen aus dem Kit (`sound.beep`).

Durchspiel-Test: `node tools/spieltest.js skat`. Er nutzt `window.SPIEL` mit `schnell`, `auto` (die KI spielt auch für dich), `seed`, `naechsteHand()` und `stopNach`. Er prüft:

- die Regeln, auch Kontra, Re und Bock;
- 300 Spiele der Computer gegeneinander;
- die Spielstärke: Stufe 1 macht Fehler, Stufe 5 nicht, gegen Stufe 1 gibt es mehr Punkte; nach einem gewonnenen Spiel steigt die Stufe;
- ein Spiel von Hand: Reizen, Skat, Drücken, Ansage, Kontra von Lisa und Re von dir, Bockrunde, falsche Karte;
- 11 Spiele automatisch bis zum Ende, das gespeicherte Ergebnis und das Fortsetzen einer Liste;
- auf Handy hoch und quer, dass alle Karten im Bild sind;
- den Daumen-Fächer: Karte wird groß, seitlich fahren vergrößert die Nachbarin, nach oben schnippen wirft;
- das Weihnachts-Thema, ein- und ausgeschaltet, unabhängig vom Datum.
