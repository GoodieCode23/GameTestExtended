/* Durchspiel-Test für „Platte für Platte – by Klaus Oster“. Aufruf: node tools/spieltest.js platte-fuer-platte
   Das Spiel bietet window.SPIEL: state(), wandPunkt(x, y), linie(), spalte(i), schaf() (Punkte im Spiel-Fenster),
   nadel (Drehmoment-Nadel fest einstellen), schnell (Animationen aus).
   Computer: der ganze Flur mit echter Maus – Platte auf die Wand ziehen, Maßband, falsches und richtiges Maß,
   Sägen entlang der Linien, Schrauben (einmal zu fest), Schaf rausscheuchen, Spachteln, Abnahme, gespeichertes Ergebnis.
   Danach Wohnzimmer (Fenster über zwei Platten, Stromkabel), Partykeller (Durchreiche + Tür, Abfluss) und
   Ferienwohnung (Dachschräge, Wasserleitung) im Schnellgang – je Auftrag die Panne fotografiert und gelöst.
   Handy hoch und quer: laufende Szene, Zuschnitt-Fenster und Sägen fotografieren, alles im Bild. */
export default async function (t) {
  const warte = (game, fn, arg, ms = 10000) => game.waitForFunction(fn, arg, { timeout: t.zeit(ms) });
  const rahmen = async (game) => (await game.frameElement()).boundingBox();
  const seite = async (game, p) => { const r = await rahmen(game); return { x: r.x + p.x, y: r.y + p.y }; };
  const schritt = (game, s) => warte(game, (s) => SPIEL.state().schritt === s, s);

  async function ziehen(page, a, b, steps = 24) {
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps }); await page.mouse.up();
  }
  async function platteAufWand(page, game, x) {
    const st = await game.locator('#stapel').boundingBox();
    const r = await rahmen(game);
    await ziehen(page, { x: r.x + st.x + st.width / 2, y: r.y + st.y + st.height / 2 }, await seite(game, await game.evaluate((x) => SPIEL.wandPunkt(x, 120), x)), 12);
  }
  async function alleSchrauben(page, game, nadel = 0.5) {
    await game.evaluate((n) => { SPIEL.nadel = n; }, nadel);
    const n = (await game.evaluate(() => SPIEL.state().spalten)).length;
    for (let i = 0; i < n; i++) {
      const p = await seite(game, await game.evaluate((i) => SPIEL.spalte(i), i));
      await page.mouse.click(p.x, p.y);
    }
  }
  async function saegen(page, game, steps = 30) {
    const n = await game.evaluate(() => SPIEL.state().linien);
    for (let i = 0; i < n; i++) {
      const [a, b] = await game.evaluate(() => SPIEL.linie());
      await ziehen(page, await seite(game, a), await seite(game, b), steps);
    }
  }
  async function eintragen(game, werte) {
    for (const [key, wert] of Object.entries(werte)) await game.fill(`#f-${key}`, String(wert));
    await game.click('#zuschnitt [type="submit"]');
  }
  const soll = async (game) => Object.fromEntries((await game.evaluate(() => SPIEL.state().felder)).map((f) => [f.key, f.soll]));

  /* ---------- Computer: ganzer Flur ---------- */
  {
    const page = await t.newPage(t.DESK);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL);
    t.check('Start: Auftrag Flur, weitere Aufträge „bald“, 🏠 Alle Spiele', await game.locator('[data-auftrag="flur"]').isVisible()
      && (await game.locator('[data-auftrag]').count()) === 4 && await game.locator('[data-screen="start"] a[href="../../#/"][target="_top"]').isVisible());
    await page.waitForTimeout(600);
    await t.shot(page, 'start-computer');
    await game.click('[data-auftrag="flur"]');
    await schritt(game, 'setzen');
    t.check('Leiste mit Pause, Ton und Alle Spiele', await game.locator('.gt-bar [aria-label="Pause"]').isVisible() && await game.locator('.gt-bar a[href="../../#/"][target="_top"]').isVisible());
    await game.click('.gt-bar [aria-label="Pause"]');
    t.check('Pause-Fenster', await game.locator('[data-gt="pause"]').isVisible());
    await game.click('[data-gt="weiter"]');

    /* Platte 1: vom Stapel auf die Wand ziehen, schrauben */
    await platteAufWand(page, game, 60);
    await schritt(game, 'schrauben');
    t.check('Platte 1 auf die Wand gezogen → sitzt', (await game.evaluate(() => SPIEL.state())).platten === 1);
    await alleSchrauben(page, game);
    await schritt(game, 'setzen');
    t.check('Platte 1: alle Ständer perfekt geschraubt', true);

    /* Platte 2: Türausschnitt – Maßband, erst falsch (vom Wandanfang statt vom Plattenrand), dann richtig */
    await game.click('#stapel');
    await schritt(game, 'zuschnitt');
    await ziehen(page, await seite(game, await game.evaluate(() => SPIEL.wandPunkt(125, 100))), await seite(game, await game.evaluate(() => SPIEL.wandPunkt(151, 100))));
    t.check('Maßband rastet an der Türkante ein: 25 cm', (await game.evaluate(() => SPIEL.state().massband)) === 25, String(await game.evaluate(() => SPIEL.state().massband)));
    await t.shot(page, 'zuschnitt-computer');
    const s2 = await soll(game);
    t.check('Türausschnitt verlangt: Abstand 25, Breite 88, Höhe 201', s2.l === 25 && s2.b === 88 && s2.h === 201, JSON.stringify(s2));
    await eintragen(game, { ...s2, l: 150 });
    await warte(game, () => document.querySelector('[data-feld="l"]').classList.contains('falsch'));
    t.check('falsches Maß → rot markiert, Fehlversuch, Klaus’ Hinweis', (await game.evaluate(() => SPIEL.state().fehler)) === 1
      && (await game.textContent('#blase')).includes('Plattenrand'));
    await eintragen(game, s2);
    await schritt(game, 'saegen');
    await page.mouse.move(10, 10);
    await t.shot(page, 'saegen-computer');
    await saegen(page, game);
    await schritt(game, 'schrauben');
    t.check('Platte 2 mit Türausschnitt sitzt', (await game.evaluate(() => SPIEL.state())).platten === 2);
    /* eine Spalte zu fest */
    await game.evaluate(() => { SPIEL.nadel = 0.97; });
    const p0 = await seite(game, await game.evaluate(() => SPIEL.spalte(0)));
    await page.mouse.click(p0.x, p0.y);
    t.check('Nadel im Roten → Schraube durch', (await game.evaluate(() => SPIEL.state().spalten[0])) === 'durch');
    await alleSchrauben(page, game);

    /* Überraschung: Schaf */
    await warte(game, () => SPIEL.state().schaf === 'steht');
    await t.shot(page, 'schaf-computer');
    for (let i = 0; i < 3; i++) { const p = await seite(game, await game.evaluate(() => SPIEL.schaf())); await page.mouse.click(p.x, p.y); }
    await schritt(game, 'setzen');
    t.check('Schaf dreimal angetippt → weg, +50', (await game.evaluate(() => SPIEL.state().teil.extra)) === 50);

    /* Platte 3 (antippen), Platte 4 (Restbreite 35 cm) */
    await game.click('#stapel');
    await schritt(game, 'schrauben');
    await alleSchrauben(page, game);
    await schritt(game, 'setzen');
    await game.click('#stapel');
    await schritt(game, 'zuschnitt');
    const s4 = await soll(game);
    t.check('letzte Platte: Restbreite 35 cm', s4.breite === 35, JSON.stringify(s4));
    await eintragen(game, s4);
    await schritt(game, 'saegen');
    await saegen(page, game);
    await schritt(game, 'schrauben');
    await alleSchrauben(page, game);
    await schritt(game, 'spachteln');
    await t.shot(page, 'spachteln-computer');

    /* Fugen spachteln */
    for (const x of [125, 250, 375]) {
      await ziehen(page, await seite(game, await game.evaluate((x) => SPIEL.wandPunkt(x, 3), x)), await seite(game, await game.evaluate((x) => SPIEL.wandPunkt(x, 247), x)), 30);
    }
    await game.waitForSelector('[data-screen="ende"]', { state: 'visible', timeout: t.zeit(8000) });
    const st = await game.evaluate(() => SPIEL.state());
    t.check('Abnahme: Punkte für alle Teile', st.teil.zuschnitt > 0 && st.teil.saegen > 0 && st.teil.schrauben > 0 && st.teil.spachteln === 60, JSON.stringify(st.teil));
    t.check('Abnahme mit Sternen, „Nochmal spielen“ und 🏠', (await game.locator('#ende-sterne span').count()) === 3
      && await game.locator('[data-action="nochmal"]').isVisible() && await game.locator('[data-screen="ende"] a[href="../../#/"]').isVisible());
    await page.waitForSelector('.html-game-toast');
    t.check('Ergebnis gespeichert (Punkte, Auftrag Flur)', page.scores.length === 1 && page.scores[0].variant === 'flur' && page.scores[0].points === st.punkte, JSON.stringify(page.scores));
    for (let i = 0; i < 30 && !page.states.length; i++) await page.waitForTimeout(100);
    t.check('Bestwert im Spielstand', page.states.some((s) => s.data && s.data.auftraege && s.data.auftraege.flur && s.data.auftraege.flur.punkte === st.punkte));
    await page.waitForTimeout(400);
    await t.shot(page, 'ende-computer');
    await game.click('[data-action="nochmal"]');
    t.check('„Nochmal spielen“ startet den Auftrag neu', await game.evaluate(() => SPIEL.state().phase === 'play' && SPIEL.state().platten === 0));

    /* ---------- weitere Aufträge im Schnellgang: Öffnungen, Schräge, Leitungen ---------- */
    const erwartet = {
      wohnzimmer: { art: 'strom', felder: [null, { l: 35, b: 90, u: 90, h: 120 }, { b: 20, u: 90, h: 120 }, { breite: 95 }] },
      partykeller: { art: 'abfluss', felder: [null, { l: 25, b: 80, u: 100, h: 60 }, null, { l: 25, b: 88, h: 201 }, { breite: 60 }] },
      ferienwohnung: { art: 'wasser', felder: [null, { hr: 190 }, { hl: 190, hr: 130 }] },
    };
    for (const [id, e] of Object.entries(erwartet)) {
      await game.evaluate(() => { SPIEL.schnell = true; });
      await game.evaluate(() => document.querySelector('[data-action="menue"]').click());
      await game.click(`[data-auftrag="${id}"]`);
      await schritt(game, 'setzen');
      let panneGesehen = false;
      for (let i = 0; i < e.felder.length; i++) {
        await game.click('#stapel');
        await warte(game, () => ['zuschnitt', 'schrauben'].includes(SPIEL.state().schritt));
        if (e.felder[i]) {
          const s = await soll(game);
          t.check(`${id}: Platte ${i + 1} verlangt ${JSON.stringify(e.felder[i])}`, JSON.stringify(s) === JSON.stringify(e.felder[i]), JSON.stringify(s));
          if (id === 'wohnzimmer' && i === 1) await t.shot(page, 'zuschnitt-fenster-computer');
          if (id === 'ferienwohnung' && i === 2) {
            await ziehen(page, await seite(game, await game.evaluate(() => SPIEL.wandPunkt(250, 64))), await seite(game, await game.evaluate(() => SPIEL.wandPunkt(250, 249))));
            t.check('Ferienwohnung: Maßband rastet an der Schräge ein: 190 cm', (await game.evaluate(() => SPIEL.state().massband)) === 190, String(await game.evaluate(() => SPIEL.state().massband)));
          }
          await eintragen(game, s);
          await schritt(game, 'saegen');
          if (id === 'ferienwohnung' && i === 2) await t.shot(page, 'saegen-schraege-computer');
          await saegen(page, game, 22);
          await schritt(game, 'schrauben');
        }
        await game.evaluate(() => { SPIEL.nadel = 0.5; });
        const n = (await game.evaluate(() => SPIEL.state().spalten)).length;
        const ls = await game.evaluate(() => SPIEL.leitungSpalte());
        for (let k = 0; k < n; k++) {
          if (await game.evaluate((k) => SPIEL.state().spalten[k], k)) continue;
          const pk = await seite(game, await game.evaluate((k) => SPIEL.spalte(k), k));
          await page.mouse.click(pk.x, pk.y);
          if (k === ls && !panneGesehen) {
            panneGesehen = true;
            await warte(game, () => SPIEL.state().schritt === 'panne');
            t.check(`${id}: Schraube trifft die Leitung → Panne „${e.art}“`, (await game.evaluate(() => SPIEL.state().panne.art)) === e.art);
            await game.evaluate(() => { SPIEL.schnell = false; });
            await page.waitForTimeout(450);
            await t.shot(page, `panne-${e.art}-computer`);
            for (let j = 0; j < 5 && (await game.evaluate(() => SPIEL.state().panne && !SPIEL.state().panne.fertig)); j++) {
              if (e.art === 'abfluss') { const w = await seite(game, await game.evaluate(() => SPIEL.wolke())); await page.mouse.click(w.x, w.y); }
              else await game.click('#panne-knopf');
            }
            await game.evaluate(() => { SPIEL.schnell = true; });
            await warte(game, () => !SPIEL.state().panne);
            t.check(`${id}: Panne gelöst → +50`, (await game.evaluate(() => SPIEL.state().teil.extra)) === 50);
          }
        }
        await warte(game, () => ['setzen', 'spachteln'].includes(SPIEL.state().schritt));
      }
      t.check(`${id}: Leitung angebohrt und repariert`, panneGesehen);
      if (id === 'wohnzimmer') await t.shot(page, 'spachteln-fenster-computer');
      const fugen = await game.evaluate(() => SPIEL.state().fugen.length);
      for (let k = 0; k < fugen; k++) {
        const x = (k + 1) * 125;
        await ziehen(page, await seite(game, await game.evaluate((x) => SPIEL.wandPunkt(x, 2), x)), await seite(game, await game.evaluate((x) => SPIEL.wandPunkt(x, 238), x)), 16);
      }
      await game.waitForSelector('[data-screen="ende"]', { state: 'visible', timeout: t.zeit(8000) });
      const st = await game.evaluate(() => SPIEL.state());
      t.check(`${id}: Abnahme, Ergebnis mit eigener Bestenliste`, page.scores.some((sc) => sc.variant === id && sc.points === st.punkte) && st.teil.spachteln === fugen * 20, JSON.stringify(st.teil));
    }
  }

  /* ---------- Handy hoch und quer: laufende Szene, Zuschnitt, Sägen ---------- */
  for (const [size, opts] of [['handy', t.PHONE], ['handy-quer', t.PHONE_QUER]]) {
    const page = await t.newPage(opts);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL);
    t.check(`${size}: kein „Bitte drehen“`, await game.locator('.gt-turn').isHidden());
    await game.click('[data-auftrag="flur"]');
    await schritt(game, 'setzen');
    await game.evaluate(() => { SPIEL.schnell = true; });
    await game.click('#stapel');
    await schritt(game, 'schrauben');
    await alleSchrauben(page, game);
    await schritt(game, 'setzen');
    await game.evaluate(() => { SPIEL.schnell = false; });
    const W = opts.viewport.width, H = opts.viewport.height;
    const wand = await game.evaluate(() => [SPIEL.wandPunkt(0, 0), SPIEL.wandPunkt(410, 250)]);
    t.check(`${size}: Wand ganz im Bild und groß`, wand[0].x >= 0 && wand[1].x <= W && wand[0].y >= 0 && wand[1].y <= H && (wand[1].x - wand[0].x) > W * 0.4, JSON.stringify(wand));
    const wz = await game.locator('#werkzeug').boundingBox();
    t.check(`${size}: Werkzeug verdeckt die Wand nicht`, wz.y >= wand[1].y - 2 || wz.x >= wand[1].x - 2, JSON.stringify(wz));
    await page.waitForTimeout(300);
    await t.shot(page, `spiel-${size}`);
    await game.click('#stapel');
    await schritt(game, 'zuschnitt');
    const z = await game.locator('#zuschnitt').boundingBox();
    t.check(`${size}: Zuschnitt-Fenster im Bild`, z.x >= 0 && z.y >= 0 && z.x + z.width <= W && z.y + z.height <= H, JSON.stringify(z));
    const tuer = await game.evaluate(() => [SPIEL.wandPunkt(150, 100), SPIEL.wandPunkt(238, 100)]);
    const frei = (p) => !(p.x > z.x && p.x < z.x + z.width && p.y > z.y && p.y < z.y + z.height);
    t.check(`${size}: Tür zum Messen sichtbar (nicht unter dem Zuschnitt-Fenster)`, frei(tuer[0]) && frei(tuer[1]));
    await ziehen(page, await seite(game, tuer[0]), await seite(game, tuer[1]));
    t.check(`${size}: Türbreite gemessen: 88 cm`, (await game.evaluate(() => SPIEL.state().massband)) === 88);
    await t.shot(page, `zuschnitt-${size}`);
    await eintragen(game, await soll(game));
    await schritt(game, 'saegen');
    const [a, b] = await game.evaluate(() => SPIEL.linie());
    await page.mouse.move((await seite(game, a)).x, (await seite(game, a)).y); await page.mouse.down();
    await page.mouse.move((await seite(game, a)).x + ((await seite(game, b)).x - (await seite(game, a)).x) * 0.5, (await seite(game, a)).y + ((await seite(game, b)).y - (await seite(game, a)).y) * 0.5, { steps: 12 });
    await t.shot(page, `saegen-${size}`);
    await page.mouse.up();
  }
}
