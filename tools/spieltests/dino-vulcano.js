/* Durchspiel-Test für „Dino Vulcano“. Aufruf: node tools/spieltest.js dino-vulcano
   Das Spiel bietet window.SPIEL (state(), quiz(), offen(), zuDino(id), zeitVor(s), album(), schnell).
   Mit SPIEL.schnell = true entfallen die kurzen Wartezeiten nach richtigen Antworten und der Flug ins Nest.
   Geprüft wird auf Computer und Handy hoch: Start-Bildschirm, Album (17 Karten), Leiste des Kits (Pause, Ton,
   Alle Spiele), Steuerung (Pfeiltaste bzw. Steuerkreuz ≥ 48 px), ein Quiz mit einem Fehler (Erklärung, zählt nicht),
   Auftrag (3 Ziele) erfüllen → Sternschnuppen-Finale, Punkte in der Bestenliste, Album im Spielstand, „Nochmal spielen“.
   Album-Knopf im Flug (Uhr steht, zurück in den Flug). Abenteuer: Höhle, Ringflug, Aufwind.
   Sammeln: Bernstein, Dino-Ei, Fossil ausgraben (Pinsel), Album-Sterne und Abzeichen. Nest: Museum, Zeitstrahl, Laden. Am Computer zusätzlich: Vulkanausbruch nach 2:30 (Punkte zählen trotzdem). Handy quer: „Bitte Gerät drehen“. */

/* Fenster blenden mit einer kurzen Animation ein – Playwright wartet vor jedem Klick darauf. Im Test abschalten. */
const ohneAnimation = (game) => game.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' });

/* Start: beim ersten Mal fragt das Spiel „Wer spielt?“ (Stufe) */
async function starte(game, stufe = 'kl12') {
  await game.click('[data-screen="start"] [data-action="start"]');
  await game.waitForSelector('[data-screen="stufe"]', { state: 'visible' });
  await game.click(`[data-stufe="${stufe}"]`);
  await auftragLos(game);
}
/* Rundenbeginn: Auftrag wird angesagt (3 Ziele), „Los geht's“ startet den Flug */
async function auftragLos(game) {
  await game.waitForSelector('[data-screen="auftrag"]', { state: 'visible' });
  await game.click('[data-action="auftrag-los"]');
  await game.waitForFunction(() => SPIEL.state().phase === 'flug');
}

async function quizLoesen(t, game, size, { fehler = false, pruefen = false } = {}) {
  let fehlerGemacht = false;
  for (let i = 0; i < 3; i++) {
    await game.waitForFunction((n) => {
      const q = SPIEL.quiz();
      return q && q.i === n && !document.querySelector('[data-screen="quiz"]').hidden && document.querySelector('#antworten .gt-option:not([disabled])');
    }, i);
    const q = await game.evaluate(() => SPIEL.quiz());
    const f = q.fragen[i];
    const knoepfe = game.locator('#antworten .gt-option');
    if (pruefen && i === 0) {
      const nr = await game.$$eval('#antworten .nr', (xs) => xs.map((x) => x.textContent).join(','));
      t.check(`${size}: Antworten mit Nummern 1, 2, 3`, nr === Array.from({ length: f.n }, (_, k) => k + 1).join(','), nr);
    }
    if (pruefen && i === 1 && size === 'computer') {
      /* Taste mit der Nummer der richtigen Antwort */
      await game.locator('body').press(String(f.r + 1));
      await game.waitForFunction((n) => !SPIEL.quiz() || SPIEL.quiz().i > n || document.querySelector('#antworten .gt-good'), i);
      t.check(`${size}: Taste ${f.r + 1} wählt Antwort Nummer ${f.r + 1}`, true);
      continue;
    }
    if (fehler && i === 0) {
      await knoepfe.nth(f.r === 0 ? 1 : 0).click();
      t.check(`${size}: falsche Antwort → freundliche Erklärung (${f.typ})`, (await game.textContent('#rueckmeldung')).includes('Nicht schlimm') && (await game.textContent('#erklaerung')) === f.e);
      t.check(`${size}: richtige Antwort wird gezeigt`, await game.locator('#antworten .gt-option.zeige').count() === 1);
      await game.click('[data-action="weiter"]');
      fehlerGemacht = true;
    } else {
      await knoepfe.nth(f.r).click();
    }
    /* nach der ersten Frage: Lernkarte, die letzte Frage gehört zu ihr */
    if (i === 0) {
      await game.waitForSelector('[data-screen="steckbrief"]', { state: 'visible' });
      if (pruefen) {
        t.check(`${size}: Lernkarte nach Frage 1 mit 3 Fakten, Größenvergleich und Hinweis`, await game.locator('#steck-fakten li button').count() === 3 && await game.locator('#vergleich').isVisible() && (await game.textContent('#steck-ziel')).includes('Frage zu dieser Karte'));
        t.check(`${size}: Lernkarte liest nicht von selbst vor`, !(await game.evaluate(() => speechSynthesis.speaking)));
        /* Fakten antippen → grüner Haken; alle drei → Lob */
        const fakten = game.locator('#steck-fakten li');
        await fakten.nth(0).locator('button').click();
        await game.waitForSelector('#steck-fakten li.gelesen', { timeout: t.zeit(10000) });
        t.check(`${size}: angetippter Fakt bekommt einen Haken`, await fakten.nth(0).evaluate((x) => x.classList.contains('gelesen')) && await game.locator('#steck-fakten li.gelesen').count() === 1);
        for (const k of [1, 2]) { await fakten.nth(k).locator('button').click(); await game.waitForFunction((n) => document.querySelectorAll('#steck-fakten li.gelesen').length >= n, k + 1, { timeout: t.zeit(10000) }); }
        t.check(`${size}: alle 3 Fakten angehört → Lob`, (await game.textContent('#steck-ziel')).includes('alle Fakten'));
        if (size === 'handy') await t.shot(game.page(), 'lernkarte-handy');
      }
      await game.click('[data-action="steck-weiter"]');
    }
  }
  if (pruefen) {
    const q = await game.evaluate(() => SPIEL.quiz());
    t.check(`${size}: letzte Frage ist die Frage zur Lernkarte`, q.fragen[2].typ === 'karte' && q.fragen[2].e.startsWith('Auf der Karte stand'));
  }
  await game.waitForSelector('[data-screen="steckbrief"]', { state: 'visible' });
  return fehlerGemacht;
}

export default async function (t) {
  for (const [size, options] of [['computer', t.DESK], ['handy', t.PHONE]]) {
    const touch = size !== 'computer';
    const page = await t.newPage(options);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    await ohneAnimation(game);
    /* Mit echtem Zeichnen ohne Grafikkarte (CI) schafft die CPU nur wenige Bilder/s. Das Spiel ginge dort von selbst
       auf die einfachste Stufe, aber erst nach 60 Bildern – so lange würden Klicks ins Zeitlimit laufen. */
    if (t.zeichnen) await game.evaluate(() => SPIEL.quality(2));
    t.check(`${size}: Start-Bildschirm mit „🏠 Alle Spiele“`, await game.locator('[data-screen="start"] a[href="../../#/"][target="_top"]').isVisible());

    /* Album vom Start aus: 15 Dinos + 2 Sonderkarten, noch alles verdeckt */
    await game.click('[data-screen="start"] [data-action="album"]');
    await game.waitForSelector('[data-screen="album"]', { state: 'visible' });
    t.check(`${size}: Album mit 17 Karten (noch verdeckt)`, await game.locator('.karte').count() === 17 && await game.locator('.karte:disabled').count() === 16);
    await game.click('[data-action="album-zurueck"]');
    await game.waitForSelector('[data-screen="start"]', { state: 'visible' });

    await starte(game);
    t.check(`${size}: Stufe gewählt und gemerkt (1.–2. Klasse)`, (await game.evaluate(() => SPIEL.album().stufe)) === 'kl12');
    const auftrag = await game.evaluate(() => SPIEL.auftrag());
    t.check(`${size}: Auftrag mit 3 Zielen (Wissen, Quiz, Entdecken)`, auftrag.ziele.length === 3 && auftrag.ziele[1].art === 'ohneFehler', JSON.stringify(auftrag.ziele.map((z) => z.text)));
    /* „📜“ oben zeigt den Auftrag, die Uhr steht solange */
    await game.click('#punkte');
    await game.waitForSelector('[data-screen="auftrag"]', { state: 'visible' });
    const zeitAuftrag = await game.evaluate(() => SPIEL.state().zeit);
    await game.waitForTimeout(300);
    t.check(`${size}: Auftrag jederzeit ansehen, Uhr steht`, (await game.evaluate(() => SPIEL.state().zeit)) === zeitAuftrag && await game.locator('#auftrag-liste li').count() === 3);
    if (size === 'handy') await t.shot(page, 'auftrag-handy');
    await auftragLos(game);

    /* Leiste und Pause aus dem Kit */
    t.check(`${size}: Leiste mit Pause, Ton und Alle Spiele`,
      await game.locator('.gt-bar [aria-label="Pause"]').isVisible() && await game.locator('.gt-bar a[href="../../#/"][target="_top"]').isVisible());
    await game.click('.gt-bar [aria-label="Pause"]');
    t.check(`${size}: Pause-Fenster`, await game.locator('[data-gt="pause"]').isVisible());
    const zeitPause = await game.evaluate(() => SPIEL.state().zeit);
    await game.click('[data-gt="weiter"]');
    t.check(`${size}: weiter nach der Pause, Vulkan-Uhr stand still`, await game.locator('[data-gt="pause"]').isHidden() && (await game.evaluate(() => SPIEL.state().zeit)) - zeitPause < 1);

    /* Steuerung: Pfeiltaste bzw. Steuerkreuz */
    const yaw0 = await game.evaluate(() => SPIEL.state().yaw);
    if (touch) {
      const btn = game.locator('#kreuz .gt-ctl').nth(1);
      const box = await btn.boundingBox();
      t.check(`${size}: Steuerkreuz groß genug`, box && box.width >= 48 && box.height >= 48, box && `${Math.round(box.width)}×${Math.round(box.height)}`);
      await btn.dispatchEvent('pointerdown');
      await game.waitForFunction((y) => SPIEL.state().yaw < y - 0.2, yaw0);
      await btn.dispatchEvent('pointerup');
    } else {
      await page.keyboard.down('ArrowLeft');
      await game.waitForFunction((y) => SPIEL.state().yaw < y - 0.2, yaw0);
      await page.keyboard.up('ArrowLeft');
    }
    t.check(`${size}: Flugsaurier lässt sich lenken`, true);

    /* Album-Knopf oben links: öffnet das Album, die Vulkan-Uhr steht, „Zurück“ führt in den Flug */
    const albumBox = await game.locator('#album-knopf').boundingBox();
    t.check(`${size}: Album-Knopf oben links, groß genug`, albumBox && albumBox.x < 80 && albumBox.y < 80 && albumBox.width >= 44, JSON.stringify(albumBox));
    await game.click('#album-knopf');
    await game.waitForSelector('[data-screen="album"]', { state: 'visible' });
    const zeitAlbum = await game.evaluate(() => SPIEL.state().zeit);
    await game.waitForTimeout(400);
    t.check(`${size}: im Album steht die Vulkan-Uhr`, (await game.evaluate(() => SPIEL.state().zeit)) === zeitAlbum && await game.locator('.karte').count() === 17);
    await game.click('[data-action="album-zurueck"]');
    await game.waitForFunction(() => SPIEL.state().phase === 'flug');
    t.check(`${size}: „Zurück“ führt wieder in den Flug`, await game.locator('#album-knopf').isVisible());
    await t.shot(page, `flug-${size}`);

    /* Quiz 1 mit einem Fehler: Erklärung, kommt ins Album, zählt aber nicht für die 5 */
    await game.evaluate(() => { SPIEL.schnell = true; });
    const erste = (await game.evaluate(() => SPIEL.offen()))[0];
    await game.evaluate((id) => SPIEL.zuDino(id), erste);
    await game.waitForFunction(() => SPIEL.state().phase === 'quiz');
    t.check(`${size}: Überfliegen startet das Quiz`, true);
    if (size === 'handy') await t.shot(page, 'quiz-handy');
    await quizLoesen(t, game, size, { fehler: true, pruefen: true });
    let st = await game.evaluate(() => SPIEL.state());
    t.check(`${size}: falsche Frageart kommt in die Wiederholung`, Object.keys(await game.evaluate(() => SPIEL.album().wiederholen)).length === 1);
    t.check(`${size}: Quiz mit Fehler: 200 Punkte, zählt nicht`, st.punkte === 200 && st.perfekt === 0, JSON.stringify(st));
    t.check(`${size}: Ergebnis-Karte mit Sternen und Punkten, ohne Fakten`, await game.locator('#steck-sterne').isVisible() && (await game.textContent('#steck-punkte')).includes('+200') && await game.locator('#steck-fakten').isHidden());
    if (size === 'handy') await t.shot(page, 'ergebnis-handy');
    await game.click('[data-action="steck-weiter"]');
    await game.waitForFunction(() => SPIEL.state().phase === 'flug');

    /* Fester Auftrag für den Test: 3 Quizze ohne Fehler, ein Pflanzenfresser, das Dino-Ei */
    await game.evaluate(() => SPIEL.auftragSetzen([{ art: 'ohneFehler', n: 3 }, { art: 'essen', essen: 'pflanzen', n: 1 }, { art: 'ei', n: 1 }]));
    const offen = await game.evaluate(() => SPIEL.offen().map((id) => ({ id, ...SPIEL.info(id) })));
    const reihe = [offen.find((d) => d.essen === 'pflanzen'), ...offen.filter((d) => d.essen !== 'pflanzen')].slice(0, 3);
    for (const d of reihe) {
      await game.evaluate((x) => SPIEL.zuDino(x), d.id);
      await game.waitForFunction(() => SPIEL.state().phase === 'quiz');
      await quizLoesen(t, game, size);
      await game.click('[data-action="steck-weiter"]');
      await game.waitForFunction(() => SPIEL.state().phase === 'flug');
    }
    const halb = await game.evaluate(() => SPIEL.auftrag());
    t.check(`${size}: Auftrag: Quizze und Pflanzenfresser erfüllt, Ei noch offen`, halb.ziele[0].fertig && halb.ziele[1].fertig && !halb.ziele[2].fertig && !halb.fertig, JSON.stringify(halb.ziele.map((z) => [z.art, z.wert, z.fertig])));
    t.check(`${size}: Anzeige oben „📜 2/3“`, (await game.textContent('#punkte')).includes('📜 2/3'));
    /* letztes Ziel: das Ei → Sternschnuppen-Finale */
    const ei = (await game.evaluate(() => SPIEL.sammeln())).orte.ei;
    /* Handy: das Finale wirklich laufen lassen (Feuerwerk, „Tippen = weiter“) und fotografieren */
    if (size === 'handy') await game.evaluate(() => { SPIEL.schnell = false; });
    /* liegt zufällig ein Dino neben dem Ei, startet erst sein Quiz – dann lösen und nochmal zum Ei */
    for (let versuch = 0; versuch < 3; versuch++) {
      await game.evaluate((e) => SPIEL.nach(e.x - 2, e.z, e.x, e.z), ei);
      await game.waitForFunction(() => ['quiz', 'finale', 'ende'].includes(SPIEL.state().phase), null, { timeout: t.zeit(15000) });
      if ((await game.evaluate(() => SPIEL.state().phase)) !== 'quiz') break;
      await quizLoesen(t, game, size);
      await game.click('[data-action="steck-weiter"]');
    }
    if (size === 'handy') {
      await game.waitForSelector('#finale-weiter', { state: 'visible', timeout: t.zeit(15000) });
      t.check('handy: Finale bleibt stehen, nach 4 s „Tippen = weiter“', await game.evaluate(() => SPIEL.state().phase === 'finale'));
      await game.waitForTimeout(1200);   // Feuerwerk aufgehen lassen
      await t.shot(page, 'finale-handy');
      await game.click('#finale-weiter');
      await game.evaluate(() => { SPIEL.schnell = true; });
    }
    await game.waitForSelector('[data-screen="ende"]', { state: 'visible' });
    st = await game.evaluate(() => SPIEL.state());
    t.check(`${size}: Auftrag erfüllt → Sternschnuppen-Finale`, st.ausgang === 'gewonnen' && (await game.textContent('#ende-titel')).includes('Auftrag erfüllt'));
    t.check(`${size}: Punkte 200 + 3 × 600 + 500 Bonus = 2500 (+ 600 je Quiz, das am Ei dazwischenkam)`, st.punkte >= 2500 && (st.punkte - 2500) % 600 === 0, st.punkte);
    t.check(`${size}: Ende mit „Nochmal spielen“ und „🏠 Alle Spiele“`, await game.locator('[data-action="nochmal"]').isVisible() && await game.locator('[data-screen="ende"] a[href="../../#/"]').isVisible());
    await page.waitForSelector('.html-game-toast');
    t.check(`${size}: Ergebnis gespeichert (Punkte, Flugzeit, Stufe)`, page.scores.length === 1 && page.scores[0].game_key === t.game.key && page.scores[0].points === st.punkte && page.scores[0].seconds >= 0 && page.scores[0].variant === 'kl12', JSON.stringify(page.scores));
    /* Die App bündelt Spielstände (speichert höchstens einmal pro Sekunde) – kurz darauf warten */
    const albumVoll = () => page.states.some((r) => r.game_key === t.game.key && Object.keys(r.data.dinos || {}).length >= 4 && r.data.runden === 1);
    for (let i = 0; i < 40 && !albumVoll(); i++) await page.waitForTimeout(100);
    t.check(`${size}: Album im Spielstand (4 Dinos, 1 Runde)`, albumVoll(), JSON.stringify(page.states.at(-1)?.data));
    await t.shot(page, `ende-${size}`);

    await game.click('[data-screen="ende"] [data-action="album"]');
    t.check(`${size}: Album zeigt die entdeckten Dinos`, await game.locator('.karte:not(:disabled)').count() >= 5); // + Flugsaurier
    t.check(`${size}: Album-Sterne: entdeckt + ohne Fehler = mindestens ⭐⭐`, (await game.textContent('#album-liste')).includes('⭐⭐'));
    await game.locator('.karte:not(:disabled)').first().click();
    await game.waitForSelector('[data-screen="steckbrief"]', { state: 'visible' });
    t.check(`${size}: Steckbrief im Album erklärt die Sterne`, (await game.textContent('#steck-abzeichen')).includes('alle Fragearten'));
    await game.click('[data-action="steck-weiter"]');
    await game.click('[data-action="album-zurueck"]');
    /* Nest & Museum (vom Ende aus): Museum mit 7 Skeletten, Zeitstrahl mit den entdeckten Dinos, Laden */
    await game.click('[data-screen="ende"] [data-action="nest"]');
    await game.waitForSelector('[data-screen="nest"]', { state: 'visible' });
    t.check(`${size}: Museum mit 7 Skelett-Plätzen`, await game.locator('.museum-karte').count() === 7);
    await game.click('[data-nest-tab="zeit"]');
    const entdeckt = await game.locator('.zeitalter .reihe button:not(:disabled)').count();
    t.check(`${size}: Zeitstrahl Trias → Jura → Kreide mit den entdeckten Dinos`, await game.locator('.zeitalter').count() === 3 && entdeckt >= 4, entdeckt);
    await game.locator('.zeitalter .reihe button:not(:disabled)').first().click();
    await game.waitForSelector('[data-screen="steckbrief"]', { state: 'visible' });
    await game.click('[data-action="steck-weiter"]');
    await game.waitForSelector('[data-screen="nest"]', { state: 'visible' });
    t.check(`${size}: Steckbrief führt zurück zum Zeitstrahl`, await game.locator('.zeitstrahl').isVisible());
    /* Laden: 30 Bernstein gutschreiben, Türkis (8) und Krone (20) kaufen, dann reicht es nicht mehr für den Schatz (25) */
    await game.evaluate(() => SPIEL.bernsteinGeben(30 - SPIEL.stil().guthaben));
    await game.click('[data-nest-tab="laden"]');
    await game.click('[data-artikel="tuerkis"]');
    await game.click('[data-artikel="krone"]');
    await game.click('[data-artikel="schatz"]');
    const stil = await game.evaluate(() => SPIEL.stil());
    t.check(`${size}: Laden: Farbe und Hut gekauft und angezogen, zu teuer wird abgelehnt`, stil.farbe === 'tuerkis' && stil.hut === 'krone' && stil.guthaben === 2 && !stil.deko.includes('schatz'), JSON.stringify(stil));
    t.check(`${size}: Laden zeigt „✓ an“ und neues Guthaben`, (await game.textContent('[data-artikel="krone"]')).includes('✓ an') && (await game.textContent('.guthaben')).includes('2'));
    if (size === 'handy') await t.shot(page, 'laden-handy');
    await game.click('[data-action="nest-zurueck"]');
    await game.waitForSelector('[data-screen="ende"]', { state: 'visible' });
    await game.click('[data-action="nochmal"]');
    await auftragLos(game);
    st = await game.evaluate(() => SPIEL.state());
    t.check(`${size}: „Nochmal spielen“ startet eine neue Runde`, st.phase === 'flug' && st.punkte === 0 && st.erledigt === 0 && st.zeit < 2);
  }

  /* Abenteuer im Flug: Höhle durchfliegen, Ringflug, Aufwind über dem Krater */
  {
    const page = await t.newPage(t.DESK);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    await ohneAnimation(game);
    if (t.zeichnen) await game.evaluate(() => SPIEL.quality(2));
    await starte(game);
    const o = (await game.evaluate(() => SPIEL.abenteuer())).orte;
    /* vor den Südeingang der Höhle setzen, Blick hinein – die Flughilfe führt hindurch, unter dem Dach */
    await game.evaluate((tu) => SPIEL.nach(tu.x + 3, tu.zB + 24, tu.x, tu.zA), o.tunnel);
    await game.waitForFunction((tu) => SPIEL.abenteuer().tunnel && SPIEL.state().z < tu.zA - 2, o.tunnel, { timeout: t.zeit(15000) });
    const a1 = await game.evaluate(() => SPIEL.abenteuer());
    t.check('Abenteuer: durch die Höhle geflogen, unter dem Dach', a1.tunnel && a1.tunnelMaxHoehe < o.tunnel.rad * 0.95 + 4.6, a1.tunnelMaxHoehe.toFixed(2));
    t.check('Sammeln: Bernstein in der Höhle eingesammelt (Anzeige oben links)', (await game.evaluate(() => SPIEL.sammeln().bernstein)) >= 2 && (await game.textContent('#bern-anzeige')).includes('🟠'));
    /* Ringflug: vor den ersten Ring setzen – alle Ringe nacheinander, danach Turbo */
    const r0 = o.ringe[0];
    await game.evaluate((r) => SPIEL.nach(r.x - r.nx * 22, r.z - r.nz * 22, r.x, r.z), r0);
    await game.waitForFunction(() => { const a = SPIEL.abenteuer(); return a.ringeGeschafft === a.ringe; }, null, { timeout: t.zeit(20000) });
    t.check(`Abenteuer: Ringflug ${o.ringe.length}/${o.ringe.length} geschafft`, true);
    /* Aufwind: über den Krater – der Flugsaurier steigt hoch über den Vulkan */
    const v = o.vulkane[0];
    await game.evaluate((x) => SPIEL.nach(x.x + x.r * 0.7, x.z, x.x, x.z), v);
    await game.waitForFunction((x) => SPIEL.abenteuer().aufwind && SPIEL.state().y > x.top + 8, v, { timeout: t.zeit(15000) });
    t.check('Abenteuer: Aufwind trägt über den Vulkan', true);
    t.check('Abenteuer: Vulkan-Uhr lief dabei weiter (kein Anhalten)', (await game.evaluate(() => SPIEL.state().zeit)) > 3);
    /* Dino-Ei: drüberfliegen → ein Baby schlüpft und kommt ins Album */
    const so = (await game.evaluate(() => SPIEL.sammeln())).orte;
    /* direkt daneben; steht zufällig ein Dino am Ei, startet erst sein Quiz – lösen und nochmal hin */
    for (let versuch = 0; versuch < 3; versuch++) {
      await game.evaluate((e) => SPIEL.nach(e.x - 2, e.z, e.x, e.z), so.ei);
      await game.waitForFunction(() => SPIEL.sammeln().eiGefunden || SPIEL.state().phase === 'quiz', null, { timeout: t.zeit(10000) });
      if ((await game.evaluate(() => SPIEL.state().phase)) !== 'quiz') break;
      await quizLoesen(t, game, 'computer');
      await game.click('[data-action="steck-weiter"]');
      await game.waitForFunction(() => SPIEL.state().phase === 'flug');
    }
    await game.waitForFunction(() => SPIEL.sammeln().eiGefunden && Object.keys(SPIEL.album().babys).length === 1, null, { timeout: t.zeit(10000) });
    t.check('Sammeln: Dino-Ei gefunden, Baby im Album', true);
    /* Fossil ausgraben: über ein Skelett → Ausgrabung, Uhr steht, Pinsel legt frei */
    const sk = so.skelette[0];
    await game.evaluate((k) => SPIEL.nach(k.x - 1.5, k.z, k.x, k.z), sk);
    await game.waitForFunction(() => SPIEL.state().phase === 'graben' && !document.querySelector('[data-screen="graben"]').hidden, null, { timeout: t.zeit(10000) });
    const zeitGraben = await game.evaluate(() => SPIEL.state().zeit);
    for (let k = 0; k < 4 && await game.locator('[data-action="pinsel"]').isVisible(); k++) await game.click('[data-action="pinsel"]');
    await game.waitForSelector('[data-action="graben-weiter"]', { state: 'visible' });
    const fossil = await game.evaluate(() => SPIEL.album().fossilien);
    t.check('Sammeln: Fossil ausgegraben (Pinsel), zählt im Album', fossil[sk.dino] === 1 && (await game.textContent('#graben-text')).includes('gefunden'), JSON.stringify(fossil));
    t.check('Sammeln: Vulkan-Uhr steht beim Ausgraben', (await game.evaluate(() => SPIEL.state().zeit)) - zeitGraben < 0.5);
    await t.shot(page, 'graben-computer');
    await game.click('[data-action="graben-weiter"]');
    await game.waitForFunction(() => SPIEL.state().phase === 'flug');
    /* Album: verdeckte Karten zeigen schon Baby und Fossil */
    await game.click('#album-knopf');
    await game.waitForSelector('[data-screen="album"]', { state: 'visible' });
    const albumText = await game.textContent('#album-liste');
    t.check('Album: Baby 🐣 und Fossil 🦴 auf den Karten', albumText.includes('🐣') && albumText.includes('🦴1'));
    t.check('Album: Bernstein gesamt angezeigt', (await game.textContent('#album-info')).includes('Bernstein'));
    await game.click('[data-action="album-zurueck"]');
  }

  /* Vulkanausbruch nach 2:30 – die Punkte zählen trotzdem */
  {
    const page = await t.newPage(t.DESK);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    await ohneAnimation(game);
    if (t.zeichnen) await game.evaluate(() => SPIEL.quality(2));
    await starte(game, 'kl34');
    await game.evaluate(() => { SPIEL.schnell = true; SPIEL.zuDino(SPIEL.offen()[0]); });
    await game.waitForFunction(() => SPIEL.state().phase === 'quiz');
    await quizLoesen(t, game, 'Ausbruch');
    await game.click('[data-action="steck-weiter"]');
    await game.evaluate(() => { SPIEL.schnell = false; SPIEL.zeitVor(3 * 37.5 + 5); });
    await game.waitForFunction(() => SPIEL.state().stufe === 3 && document.querySelectorAll('#vulkan .stufen i.heiss').length >= 3);
    t.check('Ausbruch: Vulkane werden stufenweise unruhiger (Stufe 3)', true);
    await game.evaluate(() => SPIEL.zeitVor(100));
    await game.waitForFunction(() => SPIEL.state().ausgang === 'ausbruch');
    await t.shot(page, 'ausbruch-computer');
    await game.evaluate(() => { SPIEL.schnell = true; });
    await game.waitForSelector('[data-screen="ende"]', { state: 'visible' });
    t.check('Ausbruch: Ende „ausgebrochen“, Punkte zählen', (await game.textContent('#ende-titel')).includes('ausgebrochen') && (await game.evaluate(() => SPIEL.state().punkte)) === 600);
    await page.waitForSelector('.html-game-toast');
    t.check('Ausbruch: Ergebnis gespeichert (600 Punkte)', page.scores.length === 1 && page.scores[0].points === 600 && page.scores[0].seconds === 150 && page.scores[0].variant === 'kl34', JSON.stringify(page.scores));
  }

  /* Home-Bildschirm-App auf dem iPhone (nachgestellt: navigator.standalone, Statusleiste 59 pt): iOS 26 legt oben
     einen Glas-Verlauf über die Seite – game-test.js setzt --gt-top tiefer, Anzeigen und Knöpfe liegen darunter */
  {
    const page = await t.newPage(t.PHONE);
    await page.addInitScript(() => {
      if (window !== window.top) return;
      Object.defineProperty(navigator, 'standalone', { get: () => true });
      addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'div[style*="safe-area-inset-top"] { height: 59px !important; }'; document.head.appendChild(st); });
    });
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    await ohneAnimation(game);
    if (t.zeichnen) await game.evaluate(() => SPIEL.quality(2));
    await starte(game);
    const oben = await game.evaluate(() => ({ top: getComputedStyle(document.documentElement).getPropertyValue('--gt-top').trim(), pause: document.querySelector('.gt-bar, .gt-topbar, [data-gt-bar]')?.getBoundingClientRect().top ?? null, links: document.getElementById('links').getBoundingClientRect().top }));
    t.check('App auf dem iPhone: Anzeigen unter dem Glas-Verlauf von iOS (--gt-top 103px)', oben.top === '103px' && oben.links >= 100, JSON.stringify(oben));
    await t.shot(page, 'app-iphone');
  }

  /* Handy quer: das Spiel ist für hochkant gebaut → „Bitte Gerät drehen“, Spiel pausiert */
  {
    const page = await t.newPage(t.PHONE_QUER);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.state().phase === 'menu', null, { timeout: t.zeit(30000) });
    t.check('handy-quer: Hinweis „Bitte dreh dein Gerät hochkant“', await game.locator('.gt-turn').isVisible() && (await game.textContent('.gt-turn')).includes('hochkant'));
    await t.shot(page, 'handy-quer');
  }
}
