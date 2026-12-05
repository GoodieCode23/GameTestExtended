/* Durchspiel-Test für „Einhorn Regenbogen“. Aufruf: node tools/spieltest.js einhorn-regenbogen
   Das Spiel bietet window.SPIEL: state(), setze(art, spur, abstand), zeitVor(s), bogen(n), verwundbar(), ruhe, schnell, loop.
   Mit SPIEL.ruhe = true legt das Spiel selbst nichts auf die Strecke – der Test legt genau das hin, was er prüft.

   Computer (Mittel): Start mit Stufenwahl, Leiste und Pause, Spur wechseln und springen (Tasten), Herz und Portal einsammeln,
     Schlammloch (Herz weg, Punkte weniger, langsamer), Regenbogen-Turbo (fliegen, doppelte Punkte, Schlamm egal),
     Glitzer-Magnet, Seifenblase schützt, Ziel nach 90 s, Ende mit Sternen, Ergebnis je Stufe, Spielstand, Nochmal.
   Handy (Einfach): Touch-Knöpfe groß genug, Wischen und Tippen, 5× Schlamm = Ende, Punkte zählen trotzdem.
   Handy quer: laufende Szene. Von allen Größen Fotos der laufenden Szene.
   Im Menü zeichnet das Spiel nur 12 Bilder/s – für Fotos dort stellt foto() die Bildrate kurz hoch. */
export default async function (t) {
  const warte = (game, fn, arg, ms = 8000) => game.waitForFunction(fn, arg, { timeout: t.zeit(ms) });
  const foto = async (page, game, name) => {
    await game.evaluate(() => SPIEL.loop.setMaxFps(0));
    await t.shot(page, name);
    await game.evaluate(() => SPIEL.loop.setMaxFps(12));
  };

  /* ---------- Computer ---------- */
  {
    const page = await t.newPage(t.DESK);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    t.check('computer: Start-Bildschirm mit „🏠 Alle Spiele“', await game.locator('[data-screen="start"] a[href="../../#/"][target="_top"]').isVisible());
    t.check('computer: nur der Tastatur-Hinweis', await game.locator('.nur-maus').isVisible() && await game.locator('.nur-touch').isHidden());
    await page.waitForTimeout(800);
    await foto(page, game, 'start-computer');
    await game.evaluate(() => { document.querySelector('[data-screen="start"]').hidden = true; });
    await page.waitForTimeout(1200);
    await foto(page, game, 'einhorn-vorne-computer');
    await game.evaluate(() => { document.querySelector('[data-screen="start"]').hidden = false; });
    t.check('computer: drei Stufen zur Wahl', (await game.locator('[data-stufe]').count()) === 3);
    await game.click('[data-stufe="mittel"]');
    t.check('computer: Stufe „Mittel“ gewählt und gemerkt', await game.evaluate(() => SPIEL.state().stufe === 'mittel' && SPIEL.stand().stufe === 'mittel'));
    await game.evaluate(() => { SPIEL.ruhe = true; });
    await game.click('[data-action="start"]');
    t.check('computer: Countdown 3-2-1', await game.locator('#zaehler b').isVisible());
    await warte(game, () => SPIEL.state().phase === 'lauf');
    t.check('computer: Rennen läuft mit 3 Herzen', await game.evaluate(() => SPIEL.state().herzen === 3));

    t.check('computer: Leiste mit Pause, Ton und Alle Spiele',
      await game.locator('.gt-bar [aria-label="Pause"]').isVisible() && await game.locator('.gt-bar a[href="../../#/"][target="_top"]').isVisible());
    await game.click('.gt-bar [aria-label="Pause"]');
    t.check('computer: Pause-Fenster', await game.locator('[data-gt="pause"]').isVisible());
    /* erst messen, wenn die Pause steht – mit echtem 3D-Zeichnen dauert der Klick selbst schon mehrere Bilder */
    const t0 = await game.evaluate(() => SPIEL.state().t);
    await page.waitForTimeout(400);
    const t1 = await game.evaluate(() => SPIEL.state().t);
    await game.click('[data-gt="weiter"]');
    t.check('computer: in der Pause steht die Uhr', Math.abs(t1 - t0) < 0.06, `${t0.toFixed(2)} → ${t1.toFixed(2)}`);

    await page.keyboard.press('ArrowLeft');
    await warte(game, () => SPIEL.state().x < -2.2);
    t.check('computer: ← wechselt die Spur', true);
    await page.keyboard.press('ArrowUp');
    await warte(game, () => SPIEL.state().y > 0.8);
    t.check('computer: ↑ springt', true);
    await warte(game, () => SPIEL.state().y === 0);

    await game.evaluate(() => SPIEL.setze('herz', -1, 12));
    await warte(game, () => (SPIEL.state().gesammelt.herz || 0) >= 1);
    t.check('computer: Herz eingesammelt, 15 Punkte (×1,5 bei Mittel)', await game.evaluate(() => SPIEL.state().punkte === 15), await game.evaluate(() => SPIEL.state().punkte));

    await game.evaluate(() => SPIEL.setze('portal', -1, 14));
    await warte(game, () => SPIEL.state().portale >= 1);
    t.check('computer: durchs Portal → Regenbogen-Leiste 1/7, +150', await game.evaluate(() => SPIEL.state().bogen === 1 && SPIEL.state().punkte === 165), JSON.stringify(await game.evaluate(() => SPIEL.state())));
    await t.shot(page, 'lauf-computer');

    const vorher = await game.evaluate(() => SPIEL.state());
    await game.evaluate(() => SPIEL.setze('schlamm', -1, 12));
    await warte(game, () => SPIEL.state().schlamm >= 1);
    await page.waitForTimeout(150);
    const nach = await game.evaluate(() => SPIEL.state());
    t.check('computer: Schlammloch → ein Herz weg, −50 Punkte, langsamer', nach.herzen === 2 && nach.punkte === vorher.punkte - 50 && nach.v < vorher.v * 0.8,
      `${vorher.herzen}→${nach.herzen} Herzen, ${vorher.punkte}→${nach.punkte}, Tempo ${vorher.v.toFixed(1)}→${nach.v.toFixed(1)}`);
    t.check('computer: Herz in der Anzeige leer', (await game.locator('#herzen span.leer').count()) === 1);
    await game.evaluate(() => SPIEL.verwundbar());

    /* Seitenspur ausweichen: Schlamm in Spur 0, Einhorn bleibt links */
    await game.evaluate(() => SPIEL.setze('schlamm', 0, 10));
    await warte(game, () => SPIEL.state().dinge === 0);
    t.check('computer: Schlamm in einer anderen Spur trifft nicht', await game.evaluate(() => SPIEL.state().schlamm === 1));

    /* über Schlamm springen */
    /* Absprung nach Spielzeit, nicht nach Wanduhr: ohne Grafikkarte läuft das Spiel langsamer als die echte Zeit
       (dt ist je Bild gedeckelt). Darum drückt der Test die Leertaste im Bild, in dem der Schlamm 4,5 vorne liegt. */
    await game.evaluate(() => SPIEL.setze('schlamm', -1, 9));
    await game.evaluate(() => new Promise((fertig) => {
      const schau = () => {
        if (SPIEL.state().vorne > 4.5) { requestAnimationFrame(schau); return; }
        dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
        dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
        fertig();
      };
      schau();
    }));
    await warte(game, () => SPIEL.state().dinge === 0);
    t.check('computer: Sprung über ein Schlammloch', await game.evaluate(() => SPIEL.state().schlamm === 1), await game.evaluate(() => JSON.stringify(SPIEL.state())));

    /* Seifenblase schützt einmal */
    await game.evaluate(() => SPIEL.setze('blase', -1, 10));
    await warte(game, () => SPIEL.state().schild);
    await game.evaluate(() => SPIEL.verwundbar());
    await game.evaluate(() => SPIEL.setze('schlamm', -1, 10));
    await warte(game, () => !SPIEL.state().schild);
    t.check('computer: Seifenblase fängt den Schlamm ab', await game.evaluate(() => SPIEL.state().herzen === 2 && SPIEL.state().schlamm === 1));

    /* Glitzer-Magnet zieht Herzen aus der Nachbarspur heran */
    await game.evaluate(() => SPIEL.setze('magnet', -1, 10));
    await warte(game, () => SPIEL.state().magnet > 0);
    const herzen = await game.evaluate(() => SPIEL.state().gesammelt.herz || 0);
    await game.evaluate(() => SPIEL.setze('herz', 0, 14));
    await warte(game, (n) => (SPIEL.state().gesammelt.herz || 0) > n, herzen);
    t.check('computer: Glitzer-Magnet holt ein Herz aus der Nachbarspur', true);

    /* 7. Portal → Regenbogen-Turbo */
    await game.evaluate(() => { SPIEL.bogen(6); SPIEL.setze('portal', -1, 12); });
    await warte(game, () => SPIEL.state().turbo > 0);
    await warte(game, () => SPIEL.state().y > 1.5);
    t.check('computer: 7 Portale → Regenbogen-Turbo, das Einhorn fliegt', true);
    t.check('computer: Turbo-Anzeige ×2', await game.locator('#punkte-pill .mal').isVisible());
    const p0 = await game.evaluate(() => SPIEL.state().punkte);
    await game.evaluate(() => { SPIEL.setze('stern', 1, 10); SPIEL.setze('schlamm', -1, 8); });
    await warte(game, (p) => SPIEL.state().punkte > p, p0);
    t.check('computer: im Turbo doppelte Punkte (Stern aus der anderen Spur: 15 × 1,5 × 2 = 45)', await game.evaluate((p) => SPIEL.state().punkte - p === 45, p0), await game.evaluate((p) => SPIEL.state().punkte - p, p0));
    await warte(game, () => SPIEL.state().dinge === 0);
    t.check('computer: im Turbo stört Schlamm nicht', await game.evaluate(() => SPIEL.state().herzen === 2));
    await t.shot(page, 'turbo-computer');
    await warte(game, () => SPIEL.state().turbo <= 0, null, 9000);
    t.check('computer: nach dem Turbo ist die Leiste wieder leer', await game.evaluate(() => SPIEL.state().bogen === 0));

    /* Ziel */
    await game.evaluate(() => { SPIEL.schnell = true; SPIEL.zeitVor(90); });
    await game.waitForSelector('[data-screen="ende"]', { state: 'visible', timeout: t.zeit(12000) });
    t.check('computer: nach 90 s Zielbogen und Ende „Geschafft!“', (await game.textContent('#ende-titel')).includes('Geschafft'));
    t.check('computer: Ende mit Sternen, Punkten, „Nochmal spielen“ und „🏠 Alle Spiele“',
      (await game.locator('#ende-sterne .stern').count()) === 3 && await game.locator('[data-action="nochmal"]').isVisible() && await game.locator('[data-screen="ende"] a[href="../../#/"]').isVisible());
    const st = await game.evaluate(() => SPIEL.state());
    t.check('computer: Herz-Bonus 2 × 100 × 1,5 = 300', (await game.textContent('#ende-bonus')).includes('+300'));
    await page.waitForSelector('.html-game-toast', { timeout: t.zeit(5000) });
    t.check('computer: Ergebnis gespeichert (Punkte, Stufe Mittel)', page.scores.length === 1 && page.scores[0].game_key === t.game.key && page.scores[0].points === st.punkte && page.scores[0].variant === 'mittel', JSON.stringify(page.scores));
    const gespeichert = () => page.states.some((s) => s.data && s.data.runden === 1);
    for (let i = 0; i < 50 && !gespeichert(); i++) await page.waitForTimeout(100);
    t.check('computer: Spielstand gespeichert (Stufe, Runden)', page.states.some((s) => s.data && s.data.stufe === 'mittel' && s.data.runden === 1), JSON.stringify(page.states.map((s) => s.data)));
    await t.shot(page, 'ende-computer');
    await game.click('[data-action="nochmal"]');
    await warte(game, () => SPIEL.state().phase === 'lauf' && SPIEL.state().punkte === 0);
    t.check('computer: „Nochmal spielen“ startet eine neue Runde', true);
    /* ohne Ruhe: das Spiel legt selbst Muster auf die Strecke */
    await game.evaluate(() => { SPIEL.ruhe = false; });
    await warte(game, () => SPIEL.state().dinge >= 5, null, 6000);
    t.check('computer: Strecke füllt sich mit Herzen, Portalen und Schlamm', true, await game.evaluate(() => SPIEL.state().dinge));
    await page.close();
  }

  /* ---------- Handy hoch: Touch, Wischen, Game Over ---------- */
  {
    const page = await t.newPage(t.PHONE);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    t.check('handy: nur der Touch-Hinweis', await game.locator('.nur-touch').isVisible() && await game.locator('.nur-maus').isHidden());
    await foto(page, game, 'start-handy');
    /* das Einhorn von vorn (hinter dem Start-Fenster) */
    await game.evaluate(() => { document.querySelector('[data-screen="start"]').hidden = true; });
    await page.waitForTimeout(1200);
    await foto(page, game, 'einhorn-vorne-handy');
    await game.evaluate(() => { document.querySelector('[data-screen="start"]').hidden = false; });
    await game.click('[data-stufe="einfach"]');
    await game.evaluate(() => { SPIEL.ruhe = true; SPIEL.schnell = true; });
    await game.click('[data-action="start"]');
    await warte(game, () => SPIEL.state().phase === 'lauf');
    t.check('handy: Einfach mit 5 Herzen', await game.evaluate(() => SPIEL.state().herzen === 5 && document.querySelectorAll('#herzen span').length === 5));
    const knoepfe = game.locator('#steuerung-links .gt-ctl, #steuerung-rechts .gt-ctl');
    const boxen = await Promise.all([0, 1, 2].map((i) => knoepfe.nth(i).boundingBox()));
    t.check('handy: Touch-Knöpfe ◀ ▶ ▲ mindestens 64 px', boxen.every((b) => b && b.width >= 64 && b.height >= 64), boxen.map((b) => b && Math.round(b.width)).join(', '));
    const vp = page.viewportSize();
    t.check('handy: Knöpfe ganz im Bild', boxen.every((b) => b.y + b.height <= vp.height - 8 && b.x >= 0 && b.x + b.width <= vp.width));
    await knoepfe.nth(1).dispatchEvent('pointerdown');
    await knoepfe.nth(1).dispatchEvent('pointerup');
    await warte(game, () => SPIEL.state().x > 2.2);
    t.check('handy: Knopf ▶ wechselt die Spur', true);
    await knoepfe.nth(2).dispatchEvent('pointerdown');
    await knoepfe.nth(2).dispatchEvent('pointerup');
    await warte(game, () => SPIEL.state().y > 0.5);
    t.check('handy: Knopf ▲ springt', true);
    const gl = game.locator('#gl');
    await gl.dispatchEvent('pointerdown', { pointerId: 7, clientX: 250, clientY: 420 });
    await gl.dispatchEvent('pointermove', { pointerId: 7, clientX: 150, clientY: 425 });
    await gl.dispatchEvent('pointerup', { pointerId: 7, clientX: 150, clientY: 425 });
    await warte(game, () => SPIEL.state().spur === 0);
    t.check('handy: nach links wischen wechselt die Spur', true);
    await gl.dispatchEvent('pointerdown', { pointerId: 8, clientX: 40, clientY: 420 });
    await gl.dispatchEvent('pointerup', { pointerId: 8, clientX: 40, clientY: 420 });
    await warte(game, () => SPIEL.state().spur === -1);
    t.check('handy: links tippen wechselt die Spur', true);
    await game.evaluate(() => { SPIEL.setze('herz', -1, 10); SPIEL.setze('herz', -1, 12.5); SPIEL.setze('stern', -1, 15); SPIEL.setze('portal', 0, 30); SPIEL.setze('schlamm', 1, 25); SPIEL.setze('cupcake', 0, 22); SPIEL.setze('lolli', 1, 40); SPIEL.setze('diamant', -1, 36); });
    await page.waitForTimeout(450);
    await t.shot(page, 'lauf-handy');

    /* fünfmal in den Schlamm → Ende, Punkte zählen */
    await warte(game, () => (SPIEL.state().gesammelt.herz || 0) >= 2);
    for (let i = 0; i < 5; i++) {
      await game.evaluate(() => { SPIEL.verwundbar(); SPIEL.setze('schlamm', SPIEL.state().spur, 8); });
      await warte(game, (n) => SPIEL.state().schlamm > n, i);
      if (i === 0) await t.shot(page, 'schlamm-handy');
    }
    await game.waitForSelector('[data-screen="ende"]', { state: 'visible', timeout: t.zeit(10000) });
    t.check('handy: 5× Schlamm → Ende „Oh nein, Schlamm!“', (await game.textContent('#ende-titel')).includes('Schlamm'));
    await page.waitForSelector('.html-game-toast', { timeout: t.zeit(5000) });
    t.check('handy: Punkte zählen trotzdem (Stufe Einfach)', page.scores.length === 1 && page.scores[0].variant === 'einfach' && page.scores[0].points >= 0, JSON.stringify(page.scores));
    await t.shot(page, 'ende-handy');
    await page.close();
  }

  /* ---------- Handy quer ---------- */
  {
    const page = await t.newPage(t.PHONE_QUER);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    t.check('handy-quer: kein „Bitte drehen“ (beide Richtungen erlaubt)', await game.locator('.gt-turn').count() === 0 || await game.locator('.gt-turn').isHidden());
    await game.evaluate(() => { SPIEL.ruhe = true; SPIEL.schnell = true; });
    await game.click('[data-action="start"]');
    await warte(game, () => SPIEL.state().phase === 'lauf');
    await game.evaluate(() => { SPIEL.setze('herz', 0, 12); SPIEL.setze('herz', 0, 14.6); SPIEL.setze('portal', 1, 24); SPIEL.setze('schlamm', -1, 20); SPIEL.setze('lolli', -1, 30); });
    await page.waitForTimeout(500);
    await t.shot(page, 'lauf-handy-quer');
    const hud = await game.locator('#hud').boundingBox();
    t.check('handy-quer: Anzeigen oben links im Bild', hud && hud.y >= 0 && hud.y + hud.height < page.viewportSize().height / 2);
    await page.close();
  }
}
