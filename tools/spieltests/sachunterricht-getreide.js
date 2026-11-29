/* Durchspiel-Test für „Getreide-Abenteuer“. Aufruf: node tools/spieltest.js sachunterricht-getreide
   Das Spiel wird mit ?test geladen und bietet dann window.GETREIDE (stations, openQuiz, state()).
   Geprüft wird: alle 10 Stationen (die erste zuerst mit falscher Antwort), „Merke“ und „Weiterfahren“,
   Gewinn-Bildschirm mit Fehlversuchen und Zeit, gespeichertes Ergebnis, Link zurück zur Übersicht. */
export default async function (t) {
  for (const [size, options] of [['computer', t.DESK], ['handy', t.PHONE], ['handy-quer', t.PHONE_QUER]]) {
    const page = await t.newPage(options);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.goto(`${game.url().split('?')[0]}?test`, { waitUntil: 'load' });
    await game.waitForFunction(() => window.GETREIDE && GETREIDE.stations.length === 10);
    t.check(`${size}: Start-Bildschirm mit „🏠 Alle Spiele“`, await game.locator('[data-screen="start"] a[href="../../#/"][target="_top"]').isVisible());
    await game.click('#startBtn');
    t.check(`${size}: „🏠 Alle Spiele“ während des Spiels (Leiste des Kits)`, await game.locator('.gt-bar a[href="../../#/"][target="_top"]').isVisible());
    await t.shot(page, `spiel-${size}`); // laufende Szene

    for (let i = 0; i < 10; i++) {
      await game.evaluate((i) => GETREIDE.openQuiz(GETREIDE.stations[i]), i);
      if (i === 0) await t.shot(page, `aufgabe-${size}`);
      if (i === 0) {
        await game.click('#check-btn');
        t.check(`${size}: falsche Antwort → freundlicher Hinweis`, /noch einmal/.test(await game.textContent('#feedback')));
      }
      await game.evaluate(() => document.querySelectorAll('#q-body .ans-field').forEach((f) => {
        if (f.tagName === 'INPUT') f.value = f.dataset.answer; else f.dataset.value = f.dataset.answer;
      }));
      await game.click('#check-btn');
      t.check(`${size}: Station ${i + 1} gelöst, mit „Merke“`, /Alles richtig/.test(await game.textContent('#feedback')) && /Merke/.test(await game.textContent('#tip-box')));
      await game.click('#next-btn');
      await game.waitForFunction(() => !GETREIDE.state().offen, null, { timeout: 5000 });
    }

    await game.waitForSelector('#win-screen', { state: 'visible' });
    t.check(`${size}: Gewinn-Bildschirm zeigt 1 Fehlversuch`, (await game.textContent('#win-stats')).includes('Fehlversuche: 1'));
    await page.waitForSelector('.html-game-toast');
    t.check(`${size}: Ergebnis gespeichert`, page.scores.length === 1 && page.scores[0].game_key === 'sachunterricht-getreide' && page.scores[0].points === 1 && page.scores[0].seconds >= 0, JSON.stringify(page.scores));
    await t.shot(page, `ende-${size}`);
    await game.click('#win-screen a[href="../../#/"]');
    await page.waitForSelector('.game-tile');
    t.check(`${size}: „🏠 Alle Spiele“ führt zur Übersicht`, !(await page.$('iframe')));
  }
}
