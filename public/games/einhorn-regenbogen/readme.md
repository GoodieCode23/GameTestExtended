# Einhorn Regenbogen

Für Kinder von 5 bis 10 Jahren (Freizeit). Ein Einhorn galoppiert 90 Sekunden über eine Zuckerwatte-Strecke mit drei
Spuren. Es sammelt Regenbogen-Portale und süße Sachen und weicht Schlammlöchern aus oder springt darüber.
Die Welt ist ganz in Candy-Farben gehalten:

- Zuckerguss-Straße mit Regenbogen-Rand und Kaugummikugeln;
- Lolli-Bäume, Zuckerwatte, Eistüten und Herz-Ballons;
- ein Schloss am Horizont, das im Lauf der Runde näherkommt.

## Ablauf

1. **Start:** Stufe wählen und „Los geht's!“ drücken. Es folgt ein Countdown 3-2-1-Los.
2. **Rennen (90 s):** Das Einhorn läuft von selbst und wird langsam schneller.

   | Gegenstand | Punkte |
   |---|---|
   | 💖 Herz | 10 |
   | ⭐ Stern | 15 |
   | 🧁 Cupcake | 20 |
   | 🍭 Lolli | 25 |
   | 💎 Glitzerstein | 50 |
   | 👑 Krönchen | 100 |

   - **🌈 Regenbogen-Portal:**
     - Es gibt 100 Punkte, in einer Serie mehr (150, 200 … bis 300).
     - Jedes Portal füllt einen Streifen der Regenbogen-Leiste.
     - Sind alle 7 Streifen voll, startet der **Regenbogen-Turbo**:
       - 6 s fliegen, mit Flügeln und Regenbogen-Band;
       - doppelte Punkte;
       - alle Sachen fliegen von selbst heran;
       - Schlamm stört nicht.
   - **🧲 Glitzer-Magnet:** 7 s lang kommen die Sachen aus den Nachbarspuren angeflogen.
   - **🫧 Seifenblase:** Sie fängt das nächste Schlammloch ab.
   - **Schlammloch:**
     - Das Einhorn rutscht aus und dreht sich.
     - Es wird kurz langsamer, verliert 50 Punkte (nie unter 0) und ein Herz.
     - Danach blinkt es 2 Sekunden lang und ist so lange geschützt.
     - Eine Spur bleibt immer frei.
3. **Ziel:**
   - Nach 90 s läuft das Einhorn durch den Zielbogen.
   - Jedes übrige Herz bringt 100 Punkte Bonus.
   - Danach kommt das Ende-Fenster mit 1–3 Sternen: Sie richten sich danach, welcher Anteil der möglichen Punkte gesammelt wurde.
4. **Keine Herzen mehr:**
   - Das Einhorn setzt sich in den Schlamm, und es kommt „Oh nein, Schlamm!“.
   - Die bis dahin gesammelten Punkte zählen trotzdem für die Bestenliste, nur der Herz-Bonus fehlt.

## Stufen

| Stufe | Tempo | Herzen | Punkte |
|---|---|---|---|
| 🌸 Einfach | gemütlich | 5 | × 1 |
| 🦄 Mittel | schneller | 3 | × 1,5 |
| ⚡ Schwer | sehr schnell | 3 | × 2 |

- Bei Mittel kommen doppelte Schlammlöcher und Slalom dazu.
- Bei Schwer kommen enge Gassen zum Portal dazu.
- Ab Mittel gibt es Glitzersteine, die nur mit einem Sprung erreichbar sind.

## Steuerung

- **Computer:**
  - ← → oder A D: Spur wechseln
  - ↑, W oder Leertaste: springen
  - ↓ oder S: in der Luft schnell landen
  - P: Pause, M: Ton
- **Tablet/Handy:**
  - ◀ ▶ unten links und ▲ unten rechts
  - oder wischen: links/rechts = Spur, hoch = springen, runter = landen
  - kurz links oder rechts tippen wechselt ebenfalls die Spur
- Ein Sprung, der kurz vor der Landung gedrückt wird, wird gemerkt.

Ausrichtung: any (hoch und quer). Die Kamera passt den Blickwinkel an, damit hochkant alle drei Spuren zu sehen sind.

## Highscore

- Gewertet werden die Punkte, mehr ist besser.
- Für jede Stufe gibt es eine eigene Bestenliste (`variant`: `einfach`, `mittel`, `schwer`).
- Gespeichert wird bei jedem Ende, also auch nach dem letzten Herz.

## Spielstand

`saveKey` `einhorn_regenbogen_v1` enthält:

- die zuletzt gewählte Stufe;
- die Zahl der Runden;
- alle gesammelten Glitzersteine, die für einen späteren Einhorn-Stall gedacht sind (Mähne, Horn, Flügel kaufen).

## Technik und Leistung

- Three.js r128 aus `../shared/vendor/`. Alles wird im Code gebaut, es gibt keine Bilder und keine Tondateien:
  - Texturen werden beim Start auf `<canvas>` gemalt (`shared/einhorn/texturen.js`).
  - Klänge und die Spieluhr-Musik kommen aus Web Audio (`shared/einhorn/ton.js`).
- **Leistung:**
  - Das Einhorn bleibt bei z = 0, die Welt läuft ihm entgegen.
  - Gleiche Dinge sind ein `InstancedMesh` (`Sorte` in `bau.js`): Kulissen, Sachen auf der Strecke, Schatten.
  - Glitzer und Schlammspritzer sind zwei Punkt-Wolken.
  - Insgesamt sind es etwa 70 Zeichenaufrufe, ohne Echtzeit-Schatten.
  - `createQuality` senkt bei Bedarf die Pixeldichte, dann fallen Blumen und Luftglitzer weg, und es gibt weniger Funken.
  - Im Menü zeichnet das Spiel höchstens 20 Bilder/s.
- **Effekte:**
  - Regenbogen-Rand-Leuchten im Turbo;
  - Plus-Punkte, Konfetti und Banner (`jubel.js`, nur DOM);
  - Schlammkleckse am Bildschirmrand.
  - Bei „Bewegung reduzieren“ entfallen Konfetti, Wackeln und die meisten Funken.
- **Dateien:**
  - `game.js`: Ablauf, Muster, Treffer, Kamera, Anzeigen
  - gemeinsam mit „Einhorn Zauberschule“ in `../shared/einhorn/`:
    - `welt.js`: Welt
    - `einhorn.js`: Modell und Galopp
    - `dinge.js`: Sachen auf der Strecke
    - `funken.js`: Glitzer und Regenbogen-Band
    - `ton.js`, `jubel.js`, `bau.js`, `texturen.js`, `einhorn.css` (Design, Anzeigen, Start/Ende)
  - Änderungen dort betreffen beide Spiele (der Workflow spielt dann beide durch).

Durchspiel-Test: `node tools/spieltest.js einhorn-regenbogen`. Er nutzt `window.SPIEL`; mit `SPIEL.ruhe = true` legt das Spiel selbst nichts auf die Strecke.
