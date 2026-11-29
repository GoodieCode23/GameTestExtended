/* Durchspiel-Test für „Lernwörter-Blasen“. Aufruf: node tools/spieltest.js lernwoerter
   Das Spiel bietet einen Zugang window.SPIEL (listen, state(), aufgabe(), blasen(), stand()).
   Geprüft: die Wörterlisten (Lücken, Falschschreibungen), Start-Bildschirm, Leiste und Pause des Kits,
   „Andere Übung“ im Pause-Fenster, je Größe eine ganze Runde einer Übung (die erste Aufgabe zuerst falsch) –
   Blasen werden echt angeklickt bzw. angetippt, am Computer auch Buchstaben getippt –, Gewinn-Bildschirm,
   gespeichertes Ergebnis mit Variante, Spielstand, „Meine Wörter“, „Nochmal spielen“.
   Die laufende Szene (Wort-Blasen) wird auf Handy hoch und quer fotografiert. */
export default async function (t) {
  const plan = [
    ['computer', t.DESK, 'blasen'],
    ['handy', t.PHONE, 'richtig'],
    ['tablet', t.TABLET, 'luecke'],
    ['handy-quer', t.PHONE_QUER, 'abc'],
  ];
  for (const [size, options, modus] of plan) {
    const touch = size !== 'computer';
    const page = await t.newPage(options);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL);
    const off = await page.locator('iframe.html-game').boundingBox();

    if (size === 'computer') pruefeDaten(t, await game.evaluate(() => SPIEL.listen));
    t.check(`${size}: Start-Bildschirm mit „🏠 Alle Spiele“`, await game.locator('[data-screen="start"] a[href="../../#/"][target="_top"]').isVisible());
    t.check(`${size}: vier Übungen zur Auswahl`, (await game.locator('[data-uebung]').count()) === 4);

    const tippe = async (text) => {
      await game.waitForFunction((x) => SPIEL.blasen().some((b) => b.text === x), text);
      const b = await game.evaluate((x) => SPIEL.blasen().find((bl) => bl.text === x), text);
      if (touch) await page.touchscreen.tap(off.x + b.x, off.y + b.y);
      else await page.mouse.click(off.x + b.x, off.y + b.y);
    };
    const falschTippen = async () => {
      await game.waitForFunction(() => SPIEL.blasen().length > 1);
      const soll = await game.evaluate(() => SPIEL.aufgabe().loesung[SPIEL.state().pos]);
      const anders = await game.evaluate((s) => SPIEL.blasen().find((b) => b.text !== s).text, soll);
      await tippe(anders);
      const text = await game.textContent('#rueckmeldung');
      t.check(`${size}: falsche Blase → freundlicher Hinweis, neuer Versuch`, /^🤔/.test(text.trim()) && (await game.evaluate(() => SPIEL.state().phase)) === 'bauen', text);
    };

    /* Handy: zuerst Wort-Blasen anspielen und die laufende Szene fotografieren, dann über die Pause zurück */
    if (size !== 'computer' && size !== 'tablet') {
      await game.click('[data-uebung="blasen"]');
      await game.waitForFunction(() => SPIEL.state().phase === 'merken');
      await game.click('[data-action="gemerkt"]');
      await game.waitForFunction(() => SPIEL.state().phase === 'bauen' && SPIEL.blasen().length === SPIEL.aufgabe().loesung.length + 3);
      const blasen = await game.evaluate(() => SPIEL.blasen());
      const klein = Math.min(...blasen.map((b) => b.r * 2));
      t.check(`${size}: Buchstaben-Blasen groß genug (≥ 44 px)`, klein >= 44, `${Math.round(klein)} px`);
      const tafel = await game.locator('#tafel').boundingBox();
      t.check(`${size}: Blasen unter der Wort-Tafel und im Bild`, blasen.every((b) => b.y - b.r >= tafel.y + tafel.height - 2 && b.y + b.r <= options.viewport.height + 2 && b.x - b.r >= 0 && b.x + b.r <= options.viewport.width),
        JSON.stringify(blasen.map((b) => [Math.round(b.x), Math.round(b.y)])));
      await tippe((await game.evaluate(() => SPIEL.aufgabe().loesung[0])));
      await t.shot(page, `spiel-${size}`);
      await game.click('.gt-bar [aria-label="Pause"]');
      t.check(`${size}: Pause-Fenster`, await game.locator('[data-gt="pause"]').isVisible());
      await game.click('[data-gt="pause"] button:has-text("Andere Übung")');
      t.check(`${size}: „Andere Übung“ führt zur Auswahl`, await game.locator('[data-screen="start"]').isVisible() && (await game.evaluate(() => SPIEL.state().phase)) === 'menu');
    }

    await game.click(`[data-uebung="${modus}"]`);
    await game.waitForFunction(() => ['merken', 'bauen'].includes(SPIEL.state().phase));
    t.check(`${size}: Leiste mit Pause, Ton und Alle Spiele`,
      await game.locator('.gt-bar [aria-label="Pause"]').isVisible() && await game.locator('.gt-bar a[href="../../#/"][target="_top"]').isVisible());
    if (size === 'computer' || size === 'tablet') {
      await game.click('.gt-bar [aria-label="Pause"]');
      t.check(`${size}: Pause-Fenster`, await game.locator('[data-gt="pause"]').isVisible());
      await game.click('[data-gt="weiter"]');
      t.check(`${size}: weiter nach der Pause`, await game.locator('[data-gt="pause"]').isHidden());
    }

    const anzahl = await game.evaluate(() => SPIEL.state().anzahl);
    for (let i = 0; i < anzahl; i++) {
      const a = await game.evaluate(() => SPIEL.aufgabe());
      if (a.typ === 'blasen') {
        t.check(`${size}: Wort ${i + 1} zum Merken sichtbar`, (await game.textContent('#wort')).replace(/\s/g, '') === a.wort.replace(/\s/g, ''));
        if (i === 1) await page.keyboard.press('Enter'); else await game.click('[data-action="gemerkt"]');
        await game.waitForFunction(() => SPIEL.state().phase === 'bauen');
      }
      if (i === 0) await falschTippen();
      for (let p = 0; p < a.loesung.length; p++) {
        const text = a.loesung[p];
        /* am Computer beim zweiten Wort die Buchstaben tippen */
        if (!touch && a.typ === 'blasen' && i === 1 && /^[a-zA-Z]$/.test(text)) {
          await game.waitForFunction((x) => SPIEL.blasen().some((b) => b.text === x), text);
          await page.keyboard.press(text);
          await game.waitForFunction((n) => SPIEL.state().pos > n || SPIEL.state().phase === 'geloest', p);
        } else await tippe(text);
      }
      await game.waitForFunction(() => SPIEL.state().phase === 'geloest');
      if (i === 0) t.check(`${size}: gelöst → Lob und Merksatz`, (await game.textContent('#rueckmeldung')).startsWith('✅'));
      if (size === 'tablet' && i === 0) await t.shot(page, `geloest-${size}`);
      await game.click('[data-action="weiter"]');
    }

    await game.waitForSelector('[data-screen="ende"]', { state: 'visible' });
    t.check(`${size}: Gewinn-Bildschirm mit „🏠 Alle Spiele“`, await game.locator('[data-screen="ende"] a[href="../../#/"]').isVisible());
    const ergebnis = await game.textContent('#ergebnis');
    t.check(`${size}: Ergebnis angezeigt`, /Fehlversuche: 1 · Zeit: \d+ s/.test(ergebnis), ergebnis);
    await page.waitForSelector('.html-game-toast');
    t.check(`${size}: Ergebnis gespeichert (1 Fehlversuch, Übung ${modus})`,
      page.scores.length === 1 && page.scores[0].game_key === t.game.key && page.scores[0].points === 1 && page.scores[0].variant === modus, JSON.stringify(page.scores));
    if (modus !== 'abc') {
      /* Die App speichert den Spielstand gesammelt nach etwa 1 Sekunde in game_states */
      const voll = () => page.states.some((r) => r.game_key === t.game.key && Object.keys(r.data?.woerter || {}).length >= 8);
      for (let n = 0; n < 40 && !voll(); n++) await page.waitForTimeout(100);
      t.check(`${size}: Spielstand gespeichert (Sterne je Wort)`, voll(), JSON.stringify(page.states.at(-1)));
    }
    await t.shot(page, `ende-${size}`);

    if (size === 'computer') {
      await game.click('[data-action="menue"]');
      await game.click('[data-action="meine"]');
      const sterne = await game.locator('#woerter-liste li').count();
      t.check('computer: „Meine Wörter“ zeigt alle 16 Wörter', sterne === 16, String(sterne));
      t.check('computer: Sterne für Wörter ohne Fehler', (await game.textContent('#woerter-liste')).includes('★'));
      await game.click('[data-action="zurueck"]');
      await game.click('[data-uebung="blasen"]');
      t.check('computer: neue Runde startet', await game.evaluate(() => SPIEL.state().idx === 0 && SPIEL.state().fehler === 0 && SPIEL.state().phase === 'merken'));
    } else {
      await game.click('[data-action="nochmal"]');
      t.check(`${size}: „Nochmal spielen“ startet neu`, await game.evaluate((m) => SPIEL.state().idx === 0 && SPIEL.state().modus === m && SPIEL.state().fehler === 0, modus));
    }
  }
}

/* Wörterlisten prüfen – damit neue Listen in woerter.js keine Fehler einschleppen */
function pruefeDaten(t, listen) {
  const fehler = [];
  const ids = new Set();
  for (const l of listen) {
    if (!l.id || ids.has(l.id)) fehler.push(`Liste ohne eindeutige id: ${l.id}`);
    ids.add(l.id);
    if (!l.titel || !Array.isArray(l.woerter) || l.woerter.length < 4) fehler.push(`${l.id}: Titel fehlt oder weniger als 4 Wörter`);
    const gesehen = new Set();
    for (const w of l.woerter || []) {
      const wo = `${l.id}/${w.w}`;
      if (!w.w || gesehen.has(w.w)) fehler.push(`${wo}: Wort fehlt oder doppelt`);
      gesehen.add(w.w);
      if (!w.tipp) fehler.push(`${wo}: Merksatz (tipp) fehlt`);
      if (!Array.isArray(w.falsch) || w.falsch.length < 2 || w.falsch.includes(w.w) || new Set(w.falsch).size !== w.falsch.length) fehler.push(`${wo}: mindestens 2 verschiedene Falschschreibungen, keine davon richtig`);
      if (!Array.isArray(w.luecken) || !w.luecken.length) fehler.push(`${wo}: Lückenwort fehlt`);
      for (const [muster, ...opt] of w.luecken || []) {
        const m = /^([^[\]]*)\[([^[\]]+)\]([^[\]]*)$/.exec(muster);
        if (!m) { fehler.push(`${wo}: Lücke „${muster}“ braucht genau eine [Merkstelle]`); continue; }
        if (m[1] + m[2] + m[3] !== w.w) fehler.push(`${wo}: Lücke „${muster}“ ergibt nicht das Wort`);
        if (opt[0] !== m[2]) fehler.push(`${wo}: erste Antwort von „${muster}“ muss „${m[2]}“ sein`);
        if (opt.length < 2 || new Set(opt).size !== opt.length) fehler.push(`${wo}: Lücke „${muster}“ braucht 2–3 verschiedene Antworten`);
      }
    }
  }
  t.check('Wörterlisten: Lücken, Merksätze und Falschschreibungen stimmen', fehler.length === 0, fehler.join(' | '));
}
