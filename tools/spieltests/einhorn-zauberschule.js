/* Durchspiel-Test für „Einhorn Zauberschule“. Aufruf: node tools/spieltest.js einhorn-zauberschule
   Das Spiel bietet window.SPIEL: state(), torJetzt(abstand), aufgabe(fach), setze(…), stand(), ruhe, schnell, ohneTore, loop.
   Mit SPIEL.ruhe = true legt das Spiel selbst nichts auf die Strecke; Tore stellt der Test mit torJetzt() auf.

   Aufgaben: je 200 zufällige Aufgaben pro Fach – drei verschiedene Antworten, genau eine richtige, Text und Lösung.
   Computer (Zahlen bis 10): Start mit Fach-Wahl, Leiste und Pause, Spur und Sprung, Zauber-Tor (Frage oben, Einhorn steht,
     dann Trab), richtig (+100, Regenbogen-Streifen, ⭐), falsch (freundlich, gleiche Frage nochmal), zweimal falsch
     (Lösung, zählt als geübt), 6 Tore → Ziel → Ende mit Sternen und Liste, Ergebnis je Fach, Spielstand mit Lernkartei.
   Handy (Buchstaben): Buchstaben wählen, Touch-Knöpfe, Tor mit Bildern, Antwort per Knopf. Handy quer: Szene mit Tor.
   Fotos der laufenden Szene mit Tor auf allen Größen. */
/* Vier Durchläufe mit vielen Toren: im ausführlichen Test (--zeichnen) nur die Fotos echt zeichnen. Auf der CPU
   mit Handy-Pixeldichte dauerte der Test sonst über 8 Minuten und lief ins Zeitlimit; echtes Zeichnen in allen
   Größen prüft smoke.js --zeichnen. */
export const zeichnen = 'nur-fotos';

export default async function (t) {
  const warte = (game, fn, arg, ms = 10000) => game.waitForFunction(fn, arg, { timeout: t.zeit(ms) });
  const foto = async (page, game, name) => {
    const fps = await game.evaluate(() => SPIEL.state().phase === 'menu' || SPIEL.state().phase === 'ende');
    if (fps) await game.evaluate(() => SPIEL.loop.setMaxFps(0));
    await t.shot(page, name);
    if (fps) await game.evaluate(() => SPIEL.loop.setMaxFps(12));
  };
  /* in die Spur gehen (Tasten oder Touch-Knöpfe) */
  const gehe = async (page, game, ziel, touch = false) => {
    for (let i = 0; i < 4; i++) {
      const spur = await game.evaluate(() => SPIEL.state().spur);
      if (spur === ziel) return;
      if (touch) await game.locator(`#steuerung-links .gt-ctl >> nth=${ziel < spur ? 0 : 1}`).dispatchEvent('pointerdown').then(() => game.locator(`#steuerung-links .gt-ctl >> nth=${ziel < spur ? 0 : 1}`).dispatchEvent('pointerup'));
      else await page.keyboard.press(ziel < spur ? 'ArrowLeft' : 'ArrowRight');
    }
  };
  /* ein Tor bis zur Antwort durchlaufen: gewaehlt(richtig) → Spur (-1 … 1) */
  const torSpielen = async (page, game, gewaehlt, { touch = false } = {}) => {
    await warte(game, () => SPIEL.state().tor && SPIEL.state().tor.phase !== 'kommt');
    const r = await game.evaluate(() => SPIEL.state().tor.richtig);
    await gehe(page, game, gewaehlt(r) - 1, touch);
    const vorher = await game.evaluate(() => SPIEL.state().ergebnisse.length + (SPIEL.state().wiederholung ? 0.5 : 0));
    await warte(game, (n) => !SPIEL.state().tor || SPIEL.state().ergebnisse.length + (SPIEL.state().wiederholung ? 0.5 : 0) !== n, vorher, 20000);
    await warte(game, () => !SPIEL.state().tor);
    return r;
  };

  /* ---------- Computer: Zahlen ---------- */
  {
    const page = await t.newPage(t.DESK);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    const fehler = await game.evaluate(() => {
      const out = [];
      for (const fach of ['mathe', 'deutsch']) {
        for (let i = 0; i < 200; i++) {
          const a = SPIEL.aufgabe(fach);
          const schluessel = a.tafeln.map((x) => JSON.stringify([x.n, x.e, x.b]));
          const r = a.tafeln[a.richtig];
          let ok = a.tafeln.length === 3 && new Set(schluessel).size === 3 && a.text && a.sprich && a.loesung && a.lob && a.richtig >= 0 && a.richtig < 3;
          if (a.art === 'menge' || a.art === 'anzahl') ok = ok && r.n === a.id && a.tafeln.every((x) => x.n >= 1 && x.n <= 10);
          if (a.art === 'laut') ok = ok && r.b === a.id;
          if (a.art === 'anlaut') ok = ok && r.w[0].toUpperCase() === a.id && a.tafeln.filter((x) => x.w[0].toUpperCase() === a.id).length === 1;
          if (!ok) out.push(`${fach}/${a.art}: ${a.text} ${JSON.stringify(a.tafeln)}`);
        }
      }
      return out;
    });
    t.check('Aufgaben: drei verschiedene Antworten, genau eine richtige (je 200 Zahlen und Buchstaben)', fehler.length === 0, fehler.slice(0, 3).join(' | '));
    const arten = await game.evaluate(() => [...new Set(Array.from({ length: 80 }, (_, i) => SPIEL.aufgabe(i % 2 ? 'mathe' : 'deutsch').art))].sort());
    t.check('Aufgaben: alle vier Arten (Menge, Anzahl, Anlaut, Laut)', arten.join() === 'anlaut,anzahl,laut,menge', arten.join());
    t.check('computer: Start-Bildschirm mit „🏠 Alle Spiele“', await game.locator('[data-screen="start"] a[href="../../#/"][target="_top"]').isVisible());
    t.check('computer: Fach-Wahl Zahlen und Buchstaben', await game.locator('[data-fach="mathe"]').isVisible() && await game.locator('[data-fach="deutsch"]').isVisible());
    await game.click('[data-fach="mathe"]');
    await game.click('[data-raum="10"]');
    t.check('computer: Zahlen bis 10 gewählt', await game.evaluate(() => SPIEL.stand().raum === 10 && SPIEL.stand().fach === 'mathe'));
    await page.waitForTimeout(600);
    await foto(page, game, 'start-computer');

    await game.evaluate(() => { SPIEL.ruhe = true; SPIEL.ohneTore = true; });
    await game.click('[data-action="start"]');
    await warte(game, () => SPIEL.state().phase === 'lauf');
    t.check('computer: Leiste mit Pause, Ton und Alle Spiele',
      await game.locator('.gt-bar [aria-label="Pause"]').isVisible() && await game.locator('.gt-bar a[href="../../#/"][target="_top"]').isVisible());
    await game.click('.gt-bar [aria-label="Pause"]');
    t.check('computer: Pause-Fenster mit „Anderes Fach“', await game.locator('[data-gt="pause"]').isVisible() && (await game.textContent('[data-gt="pause"]')).includes('Anderes Fach'));
    const t0 = await game.evaluate(() => SPIEL.state().t);
    await page.waitForTimeout(400);
    const t1 = await game.evaluate(() => SPIEL.state().t);
    await game.click('[data-gt="weiter"]');
    t.check('computer: in der Pause steht die Uhr', Math.abs(t1 - t0) < 0.06, `${t0.toFixed(2)} → ${t1.toFixed(2)}`);
    await page.keyboard.press('ArrowLeft');
    await warte(game, () => SPIEL.state().x < -2.2);
    await page.keyboard.press('ArrowUp');
    await warte(game, () => SPIEL.state().y > 0.8);
    t.check('computer: ← wechselt die Spur, ↑ springt', true);
    await warte(game, () => SPIEL.state().y === 0);

    /* Tor 1: Frage, Einhorn bleibt stehen, dann richtig (Zeitraffer bis zum Halt) */
    await game.evaluate(() => { SPIEL.loop.timeScale = 3; SPIEL.torJetzt(40); });
    await warte(game, () => SPIEL.state().tor && SPIEL.state().tor.phase === 'frage');
    await warte(game, () => SPIEL.state().v < 0.4);
    await game.evaluate(() => { SPIEL.loop.timeScale = 1; });
    t.check('computer: vor dem Tor bleibt das Einhorn stehen, die Frage steht oben', await game.locator('#frage').isVisible() && (await game.textContent('#frage-text')).length > 5, await game.textContent('#frage-text'));
    t.check('computer: Vorlesen-Knopf 🔈', await game.locator('#vorlesen').isVisible());
    t.check('computer: Tor zeigt sich als aktueller Platz', (await game.locator('#tore i.jetzt').count()) === 1);
    await foto(page, game, 'tor-computer');
    await game.evaluate(() => { SPIEL.schnell = true; });
    await warte(game, () => SPIEL.state().tor && SPIEL.state().tor.phase === 'trab');
    await warte(game, () => SPIEL.state().v > 2.2);
    t.check('computer: danach trabt es langsam weiter (kein Zeitdruck)', await game.evaluate(() => SPIEL.state().v < 3.5));
    await game.evaluate(() => { SPIEL.loop.timeScale = 3; });   // ab hier Zeitraffer
    const p0 = await game.evaluate(() => SPIEL.state().punkte);
    await torSpielen(page, game, (r) => r);
    let st = await game.evaluate(() => SPIEL.state());
    t.check('computer: richtige Spur → +100, ⭐, Regenbogen-Streifen', st.punkte - p0 === 100 && st.gleich === 1 && st.erledigt === 1 && st.bogen === 1 && st.ergebnisse[0].ok, JSON.stringify({ p: st.punkte - p0, g: st.gleich, b: st.bogen }));
    t.check('computer: Lob oben', await game.evaluate(() => document.getElementById('frage').classList.contains('gut')));   // im Zeitraffer schon wieder zu
    t.check('computer: ⭐ in der Tor-Anzeige', (await game.locator('#tore i.gut').count()) === 1);

    /* Tor 2: falsch, falsch */
    await game.evaluate(() => SPIEL.torJetzt(30));
    const falsch = (r) => (r + 1) % 3;
    await torSpielen(page, game, falsch);
    st = await game.evaluate(() => SPIEL.state());
    t.check('computer: falsche Spur → freundlich „Fast!“, gleiche Frage kommt nochmal', st.wiederholung && st.erledigt === 1 && await game.evaluate(() => document.getElementById('frage').classList.contains('fast')) && (await game.textContent('#frage-text')).includes('Fast'), await game.textContent('#frage-text'));
    await game.evaluate(() => { SPIEL.ohneTore = false; });
    await warte(game, () => SPIEL.state().tor && SPIEL.state().tor.versuch === 2);
    t.check('computer: zweiter Versuch mit derselben Frage', (await game.evaluate(() => SPIEL.state().tor.text)).length > 0);
    await game.evaluate(() => { SPIEL.ohneTore = true; });
    await torSpielen(page, game, falsch);
    st = await game.evaluate(() => SPIEL.state());
    t.check('computer: zweimal falsch → Lösung gezeigt, zählt als geübt (💜)', st.erledigt === 2 && !st.ergebnisse[1].ok && !st.wiederholung && (await game.textContent('#frage-text')).includes('Richtig war'), await game.textContent('#frage-text'));
    t.check('computer: Lernkartei merkt sich die geübte Zahl (Fach 0)', await game.evaluate(() => Object.values(SPIEL.stand().wissen.mathe).includes(0)));

    /* restliche 4 Tore richtig */
    for (let i = 0; i < 4; i++) {
      await game.evaluate(() => SPIEL.torJetzt(30));
      await torSpielen(page, game, (r) => r);
    }
    st = await game.evaluate(() => SPIEL.state());
    t.check('computer: 6 Tore erledigt, 5 gleich richtig', st.erledigt === 6 && st.gleich === 5, JSON.stringify({ e: st.erledigt, g: st.gleich }));
    await game.waitForSelector('[data-screen="ende"]', { state: 'visible', timeout: t.zeit(20000) });
    await game.evaluate(() => { SPIEL.loop.timeScale = 1; });
    t.check('computer: nach dem 6. Tor Zielbogen und Ende „Geschafft!“', (await game.textContent('#ende-titel')).includes('Geschafft'));
    t.check('computer: Ende mit 2 Sternen, Liste der Tore, „Nochmal spielen“, „🏠 Alle Spiele“',
      (await game.locator('#ende-sterne .stern:not(.leer)').count()) === 2 && (await game.locator('#ende-ergebnisse span').count()) === 6
      && await game.locator('[data-action="nochmal"]').isVisible() && await game.locator('[data-screen="ende"] a[href="../../#/"]').isVisible());
    st = await game.evaluate(() => SPIEL.state());
    await page.waitForSelector('.html-game-toast', { timeout: t.zeit(5000) });
    t.check('computer: Ergebnis gespeichert (Punkte, Fach Zahlen)', page.scores.length === 1 && page.scores[0].game_key === t.game.key && page.scores[0].points === st.punkte && page.scores[0].variant === 'mathe', JSON.stringify(page.scores));
    const gespeichert = () => page.states.some((s) => s.data && s.data.runden === 1);
    for (let i = 0; i < 50 && !gespeichert(); i++) await page.waitForTimeout(100);
    t.check('computer: Spielstand gespeichert (Fach, Zahlenraum, Runden, Lernkartei)', page.states.some((s) => s.data && s.data.fach === 'mathe' && s.data.raum === 10 && s.data.runden === 1 && Object.keys(s.data.wissen.mathe).length > 0), JSON.stringify(page.states.map((s) => s.data).slice(-1)));
    await foto(page, game, 'ende-computer');
    await game.click('[data-action="nochmal"]');
    await warte(game, () => SPIEL.state().phase === 'lauf' && SPIEL.state().erledigt === 0);
    t.check('computer: „Nochmal spielen“ startet eine neue Runde', true);
    await game.evaluate(() => { SPIEL.ruhe = false; SPIEL.ohneTore = false; });
    await warte(game, () => SPIEL.state().dinge > 0);
    await warte(game, () => !!SPIEL.state().tor, null, 20000);
    t.check('computer: Strecke füllt sich, Zauber-Tor kommt von selbst', true);
  }

  /* ---------- Handy: Buchstaben ---------- */
  {
    const page = await t.newPage(t.PHONE);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    t.check('handy: nur der Touch-Hinweis', await game.locator('.nur-touch').isVisible() && await game.locator('.nur-maus').isHidden());
    await game.click('[data-fach="deutsch"]');
    t.check('handy: Buchstaben-Fach zeigt die gewählten Buchstaben', (await game.textContent('#buchstaben-liste')).includes('M'));
    await game.click('[data-action="buchstaben"]');
    await game.waitForSelector('[data-screen="buchstaben"]', { state: 'visible' });
    t.check('handy: Buchstaben-Auswahl mit 20 Buchstaben', (await game.locator('#buchstaben-chips .gt-option').count()) === 20);
    await game.click('[data-buchstabe="S"]');
    await game.click('[data-buchstabe="M"]');
    t.check('handy: Buchstaben an- und abwählen', await game.evaluate(() => SPIEL.stand().buchstaben.includes('S') && !SPIEL.stand().buchstaben.includes('M')));
    await foto(page, game, 'buchstaben-handy');
    await game.click('[data-action="buchstaben-fertig"]');
    await game.waitForSelector('[data-screen="start"]', { state: 'visible' });
    await foto(page, game, 'start-handy');
    await game.evaluate(() => { SPIEL.ruhe = true; SPIEL.ohneTore = true; });
    await game.click('[data-action="start"]');
    await warte(game, () => SPIEL.state().phase === 'lauf');
    const boxen = await game.locator('#steuerung-links .gt-ctl, #steuerung-rechts .gt-ctl').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, b: r.bottom, r: r.right }; }));
    t.check('handy: Touch-Knöpfe ◀ ▶ ▲ mindestens 64 px und im Bild', boxen.length === 3 && boxen.every((b) => b.w >= 64 && b.h >= 64 && b.b <= 844 && b.r <= 390), boxen.map((b) => Math.round(b.w)).join(', '));
    await game.evaluate(() => { SPIEL.loop.timeScale = 3; SPIEL.torJetzt(40); });
    await warte(game, () => SPIEL.state().tor && SPIEL.state().tor.phase === 'frage');
    await warte(game, () => SPIEL.state().v < 0.4);
    const box = await game.locator('#frage').boundingBox();
    t.check('handy: Frage oben, ganz im Bild', box && box.x >= 0 && box.x + box.width <= 390 && box.y > 60 && box.y < 300, JSON.stringify(box));
    const text = await game.textContent('#frage-text');
    t.check('handy: Buchstaben-Frage (Anlaut oder „Womit fängt … an?“)', /fängt/.test(text), text);
    await foto(page, game, 'tor-handy');
    await game.evaluate(() => { SPIEL.schnell = true; SPIEL.loop.timeScale = 3; });
    await torSpielen(page, game, (r) => r, { touch: true });
    const st = await game.evaluate(() => SPIEL.state());
    t.check('handy: Antwort mit den Knöpfen ◀ ▶ richtig', st.gleich === 1 && st.fach === 'deutsch');
  }

  /* ---------- Handy quer ---------- */
  {
    const page = await t.newPage(t.PHONE_QUER);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    t.check('handy-quer: kein „Bitte drehen“ (beide Richtungen erlaubt)', await game.locator('.gt-turn').isHidden());
    await game.evaluate(() => { SPIEL.ohneTore = true; });
    await game.click('[data-action="start"]');
    await warte(game, () => SPIEL.state().phase === 'lauf');
    await game.evaluate(() => { SPIEL.loop.timeScale = 3; SPIEL.torJetzt(40); });
    await warte(game, () => SPIEL.state().tor && SPIEL.state().tor.phase === 'frage');
    await warte(game, () => SPIEL.state().v < 0.4);
    const hud = await game.locator('#hud').boundingBox(), frage = await game.locator('#frage').boundingBox();
    t.check('handy-quer: Anzeigen oben links, Frage im Bild', hud && hud.x < 120 && hud.y < 80 && frage && frage.x >= 0 && frage.x + frage.width <= 844 && frage.y + frage.height < 200, JSON.stringify(frage));
    await foto(page, game, 'tor-handy-quer');
  }
}
