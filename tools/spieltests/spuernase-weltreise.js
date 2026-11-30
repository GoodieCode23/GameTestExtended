/* Durchspiel-Test für „Spürnase auf Weltreise“. Aufruf: node tools/spieltest.js spuernase-weltreise
   Das Spiel bietet einen Zugang window.SPIEL (state(), fall(), daten, loop). Flüge laufen im Zeitraffer
   (loop.timeScale), nur für die Fotos der fliegenden Szene in echter Geschwindigkeit.
   Geprüft wird auf Computer, Handy hoch und quer: Daten (jedes Land hat genug Hinweise, jede Person der Bande ist
   eindeutig), Start- und Fall-Fenster, Leiste des Kits (Pause), drei Zeugen je Stadt, ein falscher Flug (niemand hat
   etwas gesehen, Zurückfliegen), die ganze Spur, Akte mit Haftbefehl, Festnahme (ohne Haftbefehl: Hinweis; am Computer
   auch ein falscher Haftbefehl), Gewinn-Bildschirm, gespeichertes Ergebnis und Spielstand, „Nochmal spielen“. */
export default async function (t) {
  for (const [size, options] of [['computer', t.DESK], ['handy', t.PHONE], ['handy-quer', t.PHONE_QUER]]) {
    const page = await t.newPage(options);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL, null, { timeout: 30000 });

    if (size === 'computer') {
      const d = await game.evaluate(() => {
        const { LAENDER, BANDE, MERKMALE } = SPIEL.daten;
        const kurz = LAENDER.filter((l) => [l.lm, l.essen, l.fahne, l.stadt, l.info].some((x) => !x)).map((l) => l.id);
        const combos = new Set(BANDE.map((g) => MERKMALE.map((m) => g[m.art]).join('|')));
        /* 50 Fälle würfeln: jede Spur hat 5 verschiedene Länder und 4 Ziele mit dem richtigen darunter */
        const fehler = [];
        for (let i = 0; i < 50; i++) {
          const f = SPIEL.neuerFall();
          if (new Set(f.route).size !== 5) fehler.push(`Spur doppelt: ${f.route}`);
          if (f.ziele.length !== 4 || !f.ziele.includes(f.route[1]) || new Set(f.ziele).size !== 4) fehler.push(`Ziele: ${f.ziele}`);
        }
        return { n: LAENDER.length, kurz, eindeutig: combos.size === BANDE.length, fehler };
      });
      t.check(`${d.n} Länder, jedes mit Sehenswürdigkeit, Essen, Fahne, Stadt und Info`, d.n >= 30 && d.kurz.length === 0, d.kurz.join(', '));
      t.check('jede Person der Bande hat eine eigene Kombination aus Merkmalen', d.eindeutig);
      t.check('50 zufällige Fälle: 5 verschiedene Länder, 4 Ziele mit dem richtigen', d.fehler.length === 0, d.fehler.slice(0, 3).join(' | '));
    }

    t.check(`${size}: Start-Bildschirm mit „🏠 Alle Spiele“`, await game.locator('[data-screen="start"] a[href="../../#/"][target="_top"]').isVisible());
    await game.click('[data-action="start"]');
    await game.waitForSelector('[data-screen="fall"]', { state: 'visible' });
    t.check(`${size}: Fall-Fenster nennt Stadt und Beute`, /wurde .+ gestohlen/.test(await game.textContent('#fall-text')));
    await game.click('[data-action="ermitteln"]');
    await game.waitForFunction(() => SPIEL.state().phase === 'stadt');
    await game.evaluate(() => { SPIEL.loop.timeScale = 40; });

    /* Leiste und Pause aus dem Kit */
    t.check(`${size}: Leiste mit Pause, Ton und Alle Spiele`,
      await game.locator('.gt-bar [aria-label="Pause"]').isVisible() && await game.locator('.gt-bar a[href="../../#/"][target="_top"]').isVisible());
    await game.click('.gt-bar [aria-label="Pause"]');
    t.check(`${size}: Pause-Fenster`, await game.locator('[data-gt="pause"]').isVisible());
    await game.click('[data-gt="weiter"]');
    t.check(`${size}: weiter nach der Pause`, await game.locator('[data-gt="pause"]').isHidden());

    const fall = await game.evaluate(() => SPIEL.fall());
    let fehler = 0;
    for (let idx = 0; idx < 4; idx++) {
      /* drei Zeugen befragen */
      for (let i = 0; i < 3; i++) await game.click(`#orte .sp-ort >> nth=${i}`);
      const aussagen = await game.$$eval('#orte .sp-sagt', (els) => els.map((e) => e.textContent));
      t.check(`${size}: Stadt ${idx + 1}: drei Zeugen sagen etwas`, aussagen.length === 3 && aussagen.every((a) => /„.+“/.test(a)), aussagen.join(' | '));
      if (idx === 0) {
        const box = await game.locator('#b-flug').boundingBox();
        t.check(`${size}: Knopf „Fliegen“ sichtbar und groß genug`, box && box.height >= 48 && box.y + box.height <= options.viewport.height, JSON.stringify(box));
        await t.shot(page, `stadt-${size}`);
      }
      /* in der ersten Stadt zuerst ein falscher Flug */
      const ziele = (await game.evaluate(() => SPIEL.fall())).ziele;
      if (idx === 0) {
        await game.click('#b-flug');
        await game.waitForSelector('[data-screen="flug"]', { state: 'visible' });
        t.check(`${size}: Flug-Fenster zeigt die Hinweise und 4 Länder`, (await game.textContent('#flug-notizen')).includes('Deine Hinweise') && (await game.$$('#ziele .gt-option')).length === 4);
        await game.click(`#ziele [data-land="${ziele.find((z) => z !== fall.route[1])}"]`);
        await game.waitForFunction(() => SPIEL.state().phase === 'stadt' && SPIEL.state().falsch);
        fehler++;
        await game.click('#orte .sp-ort >> nth=0');
        t.check(`${size}: falsches Land → niemand hat etwas gesehen, ❌ 1`, !/„.*(wollte|hatte|Hunger|Fahne|Ticket|Wörterbuch|gesagt)/.test(await game.textContent('#orte')) && (await game.textContent('#fehler')).includes('1'));
        await game.click('#b-flug');
        await game.waitForFunction(() => SPIEL.state().phase === 'stadt' && !SPIEL.state().falsch && SPIEL.state().idx === 0);
        t.check(`${size}: zurück in der richtigen Stadt`, await game.evaluate((id) => SPIEL.state().hier === id, fall.route[0]));
      }
      await game.click('#b-flug');
      await game.waitForSelector('[data-screen="flug"]', { state: 'visible' });
      if (idx === 1) await game.evaluate(() => { SPIEL.loop.timeScale = 1; });
      await game.click(`#ziele [data-land="${fall.route[idx + 1]}"]`);
      if (idx === 1) {
        await game.waitForFunction(() => SPIEL.state().flugT > 0.45, null, { timeout: 20000 });
        await game.evaluate(() => { SPIEL.loop.timeScale = 0; });
        await t.shot(page, `flug-${size}`);   // laufende Szene: Flugzeug über der Karte
        await game.evaluate(() => { SPIEL.loop.timeScale = 40; });
      }
      await game.waitForFunction((n) => SPIEL.state().phase === 'stadt' && SPIEL.state().idx === n, idx + 1, { timeout: 20000 });
    }
    t.check(`${size}: Spur bis ins 5. Land verfolgt`, await game.evaluate((id) => SPIEL.state().hier === id, fall.route[4]));

    /* Versteck ohne Haftbefehl → Hinweis */
    const versteck = (await game.evaluate(() => SPIEL.fall())).versteck;
    await game.click(`#orte .sp-ort >> nth=${versteck}`);
    t.check(`${size}: Dieb gefunden, aber ohne Haftbefehl → Hinweis auf die Akte`, (await game.textContent(`#orte .sp-ort >> nth=${versteck}`)).includes('Haftbefehl'));

    /* Akte: am Computer zuerst ein falscher Haftbefehl */
    const setze = async (merkmale) => {
      await game.click('#b-akte');
      await game.waitForSelector('[data-screen="akte"]', { state: 'visible' });
      for (const [art, wert] of Object.entries(merkmale)) {
        if ((await game.getAttribute(`.sp-chip[data-art="${art}"][data-wert="${wert}"]`, 'aria-pressed')) !== 'true') await game.click(`.sp-chip[data-art="${art}"][data-wert="${wert}"]`);
      }
      await game.click('#b-haft');
      const haft = await game.textContent('#haft');
      await game.click('[data-action="akte-zu"]');
      return haft;
    };
    if (size === 'computer') {
      const anderer = await game.evaluate(() => { const f = SPIEL.fall(); return SPIEL.daten.BANDE.find((g) => g.id !== f.taeter); });
      await setze({ hut: anderer.hut, hobby: anderer.hobby, fahrzeug: anderer.fahrzeug });
      await game.click(`#orte .sp-ort >> nth=${versteck}`);
      fehler++;
      t.check('computer: falscher Haftbefehl → freundlicher Hinweis, ❌ 2', (await game.textContent(`#orte .sp-ort >> nth=${versteck}`)).includes('passt nicht') && (await game.textContent('#fehler')).includes('2'));
    }
    const haft = await setze(fall.merkmale);
    t.check(`${size}: Haftbefehl für die richtige Person`, haft.includes('Haftbefehl für'), haft);
    await game.click(`#orte .sp-ort >> nth=${versteck}`);

    await game.waitForSelector('[data-screen="ende"]', { state: 'visible' });
    t.check(`${size}: Gewinn-Bildschirm mit „🏠 Alle Spiele“`, await game.locator('[data-screen="ende"] a[href="../../#/"]').isVisible());
    t.check(`${size}: Ergebnis angezeigt`, new RegExp(`Fehlversuche: ${fehler} · Zeit: .*\\d+ s`).test(await game.textContent('#ergebnis')), await game.textContent('#ergebnis'));
    await page.waitForSelector('.html-game-toast');
    t.check(`${size}: Ergebnis gespeichert (${fehler} Fehlversuche)`, page.scores.length === 1 && page.scores[0].game_key === t.game.key && page.scores[0].points === fehler, JSON.stringify(page.scores));
    /* Die App speichert den Spielstand gesammelt nach etwa 1 Sekunde in game_states */
    const gespeichert = () => page.states.some((s) => s.game_key === t.game.key && s.data.faelle === 1);
    for (let n = 0; n < 40 && !gespeichert(); n++) await page.waitForTimeout(100);
    t.check(`${size}: Spielstand gespeichert (1 Fall gelöst)`, gespeichert(), JSON.stringify(page.states));
    await t.shot(page, `ende-${size}`);

    await game.click('[data-action="nochmal"]');
    await game.waitForSelector('[data-screen="fall"]', { state: 'visible' });
    t.check(`${size}: „Nochmal spielen“ startet einen neuen Fall`, await game.evaluate(() => SPIEL.state().fehler === 0 && SPIEL.state().idx === 0));
  }
}
