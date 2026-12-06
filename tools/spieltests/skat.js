/* Durchspiel-Test für „Skat“. Aufruf: node tools/spieltest.js skat
   Das Spiel bietet window.SPIEL: state(), regeln (regeln.js), ki (ki.js), schnell (keine Wartezeiten), auto (die KI spielt
   auch für Thomas), seed (feste Kartenverteilung), naechsteHand() (vorgegebene Hände), stopNach (nach n Spielen anhalten).

   Regeln: Spielwerte, Spitzen, Stiche, Bedienen, Überreizen, Seeger-Fabian, Ramsch.
   KI: 300 Spiele der Computer gegeneinander – keine regelwidrige Karte, immer 120 Augen.
   Computer: Start, Kurzregeln, ein Spiel von Hand (18 spielen, Skat aufnehmen, zwei drücken, Kreuz ansagen mit Wertvorschau,
     Karten anklicken, falsche Karte → Hinweis), Ergebnis mit Liste; dann 11 Spiele automatisch → Ende, Ergebnis gespeichert.
   Handy: Hand passt ins Bild, Reizen/Spielwahl/Ergebnis im Bild, Liste fortsetzen nach dem Neuladen. Handy quer: Tisch. */
export default async function (t) {
  const warte = (game, fn, arg, ms = 10000) => game.waitForFunction(fn, arg, { timeout: t.zeit(ms) });
  const sichtbar = (game, sel) => game.locator(sel).isVisible();
  /* Karte im (gebogenen, überlappenden) Fächer anklicken: an einer Stelle, an der wirklich diese Karte oben liegt */
  async function klickKarte(game, k) {
    const loc = game.locator(`#hand .karte[data-k="${k}"]`);
    /* Maus vom Fächer weg, bis keine Karte mehr vergrößert ist – sonst verschiebt der Zoom die Klickstelle */
    if (await game.evaluate(() => !!document.querySelector('#hand .karte.fokus'))) {
      await game.page().mouse.move(2, 2);
      await game.waitForFunction(() => !document.querySelector('#hand .karte.fokus'), null, { timeout: t.zeit(2000) }).catch(() => {});
      await game.page().waitForTimeout(240);   // Rückfederung des Zooms
    }
    const pos = await loc.evaluate((el) => {
      const r = el.getBoundingClientRect();
      for (let y = 0.12; y < 0.9; y += 0.08) for (let x = 0.04; x < 0.96; x += 0.04) {
        const px = r.left + r.width * x, py = r.top + r.height * y;
        const hit = document.elementFromPoint(px, py);
        if (hit && hit.closest('.karte') === el) return { x: px - r.left, y: py - r.top };
      }
      return null;
    });
    if (!pos) return loc.click();
    /* echter Mausklick an diesem Punkt (position von locator.click passt nicht zu gedrehten Karten) */
    const rahmen = await (await game.frameElement()).boundingBox();
    const r = await loc.evaluate((el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top }; });
    await game.page().mouse.click(rahmen.x + r.x + pos.x, rahmen.y + r.y + pos.y);
  }

  /* Mitte des sichtbaren Streifens einer Karte im Fächer (Seiten-Koordinaten) */
  async function streifenPunkt(game, k) {
    const r = await game.evaluate((k) => {
      const h = document.getElementById('hand'), c = h.querySelector(`.karte[data-k="${k}"]`), n = c.nextElementSibling;
      const hr = h.getBoundingClientRect(), cr = c.getBoundingClientRect();
      return { x: hr.left + c.offsetLeft + (n ? n.offsetLeft - c.offsetLeft : c.offsetWidth) / 2, y: cr.top + cr.height * 0.55 };
    }, k);
    const rahmen = await (await game.frameElement()).boundingBox();
    return { x: rahmen.x + r.x, y: rahmen.y + r.y };
  }
  /* Daumen: auf die Karte, seitlich zur Nachbarin (die wird groß), zurück, nach oben schnippen → Karte gespielt */
  async function schnippen(page, game, k, name) {
    const hand = await game.evaluate(() => [...document.querySelectorAll('#hand .karte')].map((c) => c.dataset.k));
    const nachbar = hand[hand.indexOf(k) + 1] || hand[hand.indexOf(k) - 1];
    const a = await streifenPunkt(game, k), b = await streifenPunkt(game, nachbar);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    t.check(`${name}: Daumen auf der Karte → sie wird groß`, await game.evaluate((k) => document.querySelector('#hand .karte.fokus')?.dataset.k === k, k));
    await page.mouse.move(b.x, b.y, { steps: 5 });
    const fokus = await game.evaluate(() => document.querySelector('#hand .karte.fokus')?.dataset.k);
    t.check(`${name}: seitlich fahren → die Nachbarkarte wird groß`, fokus === nachbar, `${fokus} statt ${nachbar}`);
    await page.waitForTimeout(250);   // Federung der Vergrößerung
    await t.shot(page, `faecher-${name}`);
    await page.mouse.move(a.x, a.y, { steps: 5 });
    await page.mouse.move(a.x + 4, a.y - 150, { steps: 6 });
    await page.mouse.up();
    await game.waitForFunction((k) => !SPIEL.state().hand.includes(k), k, { timeout: t.zeit(5000) }).catch(() => {});
    t.check(`${name}: nach oben schnippen → Karte geworfen`, !(await game.evaluate(() => SPIEL.state().hand)).includes(k));
  }

  /* Ein Spiel von Hand: auf jede Frage im Bedienfeld antworten, Karten anklicken, bis das Ergebnis kommt */
  async function spielVonHand(page, game, { name, foto, falscheKartePruefen = false, mitSchnippen = false } = {}) {
    let falschGeprueft = !falscheKartePruefen, fotos = new Set(), geschnippt = !mitSchnippen;
    for (let schritt = 0; schritt < 200; schritt++) {
      if (await sichtbar(game, '[data-screen="ergebnis"]')) return { falschGeprueft };
      const st = await game.evaluate(() => SPIEL.state());
      if (st.panel) {
        const knoepfe = game.locator('#aktion .gt-btn');
        const texte = await knoepfe.allTextContents();
        const nimm = async (re) => { const i = texte.findIndex((x) => re.test(x)); if (i >= 0) { await knoepfe.nth(i).click(); return true; } return false; };
        if (st.drueckt) {
          if (foto && !fotos.has('druecken')) { fotos.add('druecken'); await t.shot(page, `druecken-${name}`); }
          const hand = await game.evaluate(() => SPIEL.state().hand);
          const sel = await game.locator('#hand .karte.gewaehlt').count();
          if (sel < 2) {
            const augen = { A: 11, Z: 10, K: 4, D: 3 };
            const kandidat = hand.filter((k) => k[1] !== 'B' && k[0] !== 'c').sort((a, b) => (augen[a[1]] || 0) - (augen[b[1]] || 0));   // die wertlosesten
            const k = kandidat[sel] || hand.find((x) => x[1] !== 'B');
            await klickKarte(game, k);
          } else await game.locator('#aktion [data-ok]').click();
          continue;
        }
        if (/Welches Spiel/.test(st.panel)) {
          if (foto && !fotos.has('spielwahl')) { fotos.add('spielwahl'); await t.shot(page, `spielwahl-${name}`); }
          await game.locator('#aktion [data-art="farbe"][data-trumpf="c"]').click();
          const wert = await game.textContent('#aktion .wert');
          t.check(`${name}: Spielwahl zeigt den Wert (Kreuz)`, /Wert: (mindestens )?\d+/.test(wert), wert);
          await game.locator('#aktion [data-ok]').click();
          continue;
        }
        if (foto && !fotos.has('reizen')) { fotos.add('reizen'); await t.shot(page, `reizen-${name}`); }
        if (await nimm(/sagen|Ja \(|18 spielen|Skat aufnehmen/)) continue;
        await knoepfe.first().click();
        continue;
      }
      if (st.wartetAufKarte) {
        const legal = await game.evaluate(() => { const s = SPIEL.state(); return SPIEL.regeln.erlaubt(s.hand, s.stich, s.spiel); });
        if (!falschGeprueft && st.stich.length) {
          const falsch = st.hand.find((k) => !legal.includes(k));
          if (falsch) {
            await klickKarte(game, falsch);
            t.check(`${name}: falsche Karte → Hinweis „bedienen“, Karte bleibt auf der Hand`, (await game.textContent('.gt-toast')).includes('bedienen') && (await game.evaluate((k) => SPIEL.state().hand.includes(k), falsch)));
            falschGeprueft = true;
          }
        }
        if (foto && !fotos.has('spiel') && st.stich.length) { fotos.add('spiel'); await t.shot(page, `spiel-${name}`); }
        if (!geschnippt && st.hand.length >= 3) { geschnippt = true; await schnippen(page, game, legal[0], name); continue; }
        await klickKarte(game, legal[0]);
        continue;
      }
      await page.waitForTimeout(30);
    }
    throw new Error('Spiel endet nicht');
  }

  /* ---------- Computer ---------- */
  {
    const page = await t.newPage(t.DESK);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.regeln, null, { timeout: t.zeit(20000) });

    /* Regeln */
    const regeln = await game.evaluate(() => {
      const R = SPIEL.regeln, out = [];
      const pik = { art: 'farbe', trumpf: 's' }, grand = { art: 'grand' }, nul = { art: 'null' };
      const ok = (n, c) => { if (!c) out.push(n); };
      ok('Reizwerte', R.REIZWERTE.slice(0, 8).join() === '18,20,22,23,24,27,30,33');
      ok('Pik mit 2 = 33', R.spielwert(pik, 2) === 33);
      ok('Grand Hand ohne 4 = 144', R.spielwert({ ...grand, hand: true }, 4) === 144);
      ok('Null Ouvert Hand = 59', R.spielwert({ art: 'null', ouvert: true, hand: true }) === 59);
      ok('Spitzen', JSON.stringify(R.spitzen(['cB', 'sB', 'sA', 'sZ', 'h7'], pik)) === '{"mit":true,"n":2}' && JSON.stringify(R.spitzen(['hB'], grand)) === '{"mit":false,"n":2}');
      ok('Bube sticht Ass', R.stichGewinner([{ spieler: 0, karte: 'sA' }, { spieler: 1, karte: 'dB' }, { spieler: 2, karte: 'sZ' }], pik).spieler === 1);
      ok('Zehn vor König', R.stichGewinner([{ spieler: 0, karte: 'hK' }, { spieler: 1, karte: 'hZ' }, { spieler: 2, karte: 'h9' }], grand).spieler === 1);
      ok('Null-Reihenfolge', R.stichGewinner([{ spieler: 0, karte: 'hZ' }, { spieler: 1, karte: 'hB' }, { spieler: 2, karte: 'h9' }], nul).spieler === 1);
      ok('Bube bedient Trumpf, nicht Farbe', R.erlaubt(['sB', 'h7', 'hA'], [{ spieler: 0, karte: 'h9' }], pik).join() === 'h7,hA');
      const k12 = ['cB', 'sB', 'sA', 'sZ', 'sK', 'cA', 'cZ', 'hA', 'h7', 'd8', 'd9', 'dK'];
      const e = R.abrechnen({ spiel: pik, reizwert: 36, karten12: k12, augenAllein: 75, sticheAllein: 6 });
      ok('überreizt', !e.gewonnen && e.ueberreizt && e.wert === 44 && e.punkte === -88);
      ok('Schneider', R.abrechnen({ spiel: pik, reizwert: 18, karten12: k12, augenAllein: 95, sticheAllein: 8 }).wert === 44);
      ok('Seeger-Fabian', R.listenPunkte({ alleinspieler: 0, ergebnis: { gewonnen: false, wert: 33 } }).join() === '-116,40,40');
      ok('Ramsch Jungfrau', R.abrechnenRamsch({ augenJe: [50, 70, 0], sticheJe: [4, 6, 0] }).punkte.join() === '0,-140,0');
      const grund = R.abrechnen({ spiel: pik, reizwert: 18, karten12: k12, augenAllein: 70, sticheAllein: 6 });   // mit 2, Spiel 3 → 33
      const k = R.verdoppeln(grund, { kontra: 1 }), re = R.verdoppeln(grund, { kontra: 2, bock: 1 });
      ok('Kontra ×2', k.wert === 66 && k.gewonnen && /Kontra × 2/.test(k.faktorText));
      ok('Kontra, Re und Bock ×8', re.wert === 264 && /Kontra, Re, Bock × 8/.test(re.faktorText));
      ok('verloren mit Kontra: −2 × doppelter Wert − 50', R.listenPunkte({ alleinspieler: 0, ergebnis: R.verdoppeln({ ...grund, gewonnen: false }, { kontra: 1 }) })[0] === -182);
      ok('Bock nach Kontra, 60:60, Grand Hand', R.bockAusloeser({ spiel: pik, kontra: 1, augenAllein: 70 }).join() === 'Kontra'
        && R.bockAusloeser({ spiel: pik, augenAllein: 60 }).join() === '60:60' && R.bockAusloeser({ spiel: { art: 'grand', hand: true }, augenAllein: 80 }).join() === 'Grand Hand'
        && R.bockAusloeser({ spiel: pik, augenAllein: 61 }).length === 0);
      const K = SPIEL.ki;
      ok('KI: Kontra mit 5 Trümpfen, nicht mit wenigen, nie gegen Null', K.kontraSagen(['sB', 'sA', 'sZ', 's9', 's8', 'hA', 'h7', 'd7', 'd8', 'c7'], pik)
        && !K.kontraSagen(['h8', 'h9', 'hA', 'dA', 'cA', 'c7', 'c8', 'd7', 'd8', 's7'], pik) && !K.kontraSagen(['sB', 'sA', 'sZ', 's9', 's8', 'hA', 'h7', 'd7', 'd8', 'c7'], nul));
      return out;
    });
    t.check('Regeln: Werte, Spitzen, Stiche, Bedienen, Überreizen, Liste, Ramsch', regeln.length === 0, regeln.join(', '));

    /* KI gegen KI */
    const sim = await game.evaluate(() => {
      const R = SPIEL.regeln, K = SPIEL.ki, rnd = R.zufallsquelle(7);
      const st = { illegal: 0, augen: 0, spiele: 0, ramsch: 0, gewonnen: 0 };
      for (let n = 0; n < 300; n++) {
        const b = R.mischen(R.neuesBlatt(), rnd);
        const hand = [b.slice(0, 10), b.slice(10, 20), b.slice(20, 30)], skat = b.slice(30);
        const max = hand.map((h) => K.bewerten(h).maxReiz);
        const p = max.indexOf(Math.max(...max));
        const allein = max[p] >= 18 ? p : -1;
        let spiel = { art: 'ramsch' }, k12, wert = 18;
        if (allein >= 0) { k12 = [...hand[allein], ...skat]; const e = K.nachSkat(k12, wert); spiel = e.spiel; hand[allein] = k12.filter((k) => !e.druecken.includes(k)); skat.splice(0, 2, ...e.druecken); }
        const gespielt = new Set(), fehl = [new Set(), new Set(), new Set()], aug = [0, 0, 0], sti = [0, 0, 0];
        let aus = n % 3;
        for (let s = 0; s < 10; s++) {
          const stich = [];
          for (let i = 0; i < 3; i++) {
            const q = (aus + i) % 3;
            const k = K.karteWaehlen({ ich: q, hand: hand[q], stich, spiel, allein, gespielt, fehl, skat: q === allein ? skat : [] });
            if (!R.erlaubt(hand[q], stich, spiel).includes(k)) st.illegal++;
            hand[q] = hand[q].filter((x) => x !== k); stich.push({ spieler: q, karte: k }); gespielt.add(k);
          }
          const g = R.stichGewinner(stich, spiel).spieler; aug[g] += R.augen(stich.map((x) => x.karte)); sti[g]++; aus = g;
        }
        if (aug[0] + aug[1] + aug[2] + R.augen(skat) !== 120) st.augen++;
        if (allein < 0) st.ramsch++; else { st.spiele++; if (R.abrechnen({ spiel, reizwert: wert, karten12: k12, augenAllein: aug[allein] + R.augen(skat), sticheAllein: sti[allein] }).gewonnen) st.gewonnen++; }
      }
      return st;
    });
    t.check('KI: 300 Spiele ohne regelwidrige Karte, immer 120 Augen', sim.illegal === 0 && sim.augen === 0, JSON.stringify(sim));
    t.check('KI: Alleinspieler gewinnen meistens (60–95 %)', sim.gewonnen / sim.spiele > 0.6 && sim.gewonnen / sim.spiele < 0.95, `${Math.round(sim.gewonnen / sim.spiele * 100)} %`);

    /* Spielstärke: Stufe 1 macht Fehler, Stufe 5 nie; gegen Stufe 1 holt ein starker Spieler mehr Punkte als gegen Stufe 5 */
    const stufen = await game.evaluate(() => {
      const R = SPIEL.regeln, K = SPIEL.ki;
      const liste = (gegner) => {
        const rnd = R.zufallsquelle(99), niv = [5, gegner, gegner];
        let punkte = 0, illegal = 0;
        for (let n = 0; n < 240; n++) {
          const b = R.mischen(R.neuesBlatt(), rnd);
          const hand = [b.slice(0, 10), b.slice(10, 20), b.slice(20, 30)], skat = b.slice(30);
          const max = hand.map((h, p) => K.bewerten(h, niv[p]).maxReiz);
          const allein = Math.max(...max) >= 18 ? max.indexOf(Math.max(...max)) : -1;
          if (allein < 0) continue;
          const reiz = Math.max(18, Math.min(...max.filter((m, p) => p !== allein).map((m) => R.REIZWERTE.filter((w) => w <= m).pop() || 0)));
          const k12 = [...hand[allein], ...skat]; const e = K.nachSkat(k12, reiz); const spiel = R.ansagenErgaenzen(e.spiel);
          hand[allein] = k12.filter((k) => !e.druecken.includes(k));
          const gespielt = new Set(), fehl = [new Set(), new Set(), new Set()], aug = [0, 0, 0], sti = [0, 0, 0];
          let aus = n % 3;
          for (let s = 0; s < 10; s++) {
            const stich = [];
            for (let i = 0; i < 3; i++) {
              const q = (aus + i) % 3;
              const k = K.karteWaehlen({ ich: q, hand: hand[q], stich, spiel, allein, gespielt, fehl, skat: q === allein ? e.druecken : [], niveau: niv[q], rnd, salz: n });
              if (!R.erlaubt(hand[q], stich, spiel).includes(k)) illegal++;
              hand[q] = hand[q].filter((x) => x !== k); stich.push({ spieler: q, karte: k }); gespielt.add(k);
            }
            const g = R.stichGewinner(stich, spiel).spieler; aug[g] += R.augen(stich.map((x) => x.karte)); sti[g]++; aus = g;
            if (spiel.art === 'null' && g === allein) break;
          }
          const erg = R.abrechnen({ spiel, reizwert: reiz, karten12: k12, augenAllein: aug[allein] + (spiel.art === 'null' ? 0 : R.augen(e.druecken)), sticheAllein: sti[allein] });
          punkte += R.listenPunkte({ alleinspieler: allein, ergebnis: erg })[0];
        }
        return { punkte, illegal };
      };
      return { leicht: liste(1), stark: liste(5), quote1: K.fehlerQuote(1), quote5: K.fehlerQuote(5) };
    });
    t.check('Spielstärke: Stufe 1 legt manchmal zufällige Karten, Stufe 5 nie; nie regelwidrig', stufen.quote1 > 0.3 && stufen.quote5 === 0 && stufen.leicht.illegal === 0 && stufen.stark.illegal === 0, JSON.stringify(stufen));
    t.check('Spielstärke: gegen Stufe 1 mehr Punkte als gegen Stufe 5', stufen.leicht.punkte > stufen.stark.punkte, `${stufen.leicht.punkte} > ${stufen.stark.punkte}`);

    /* Start und Kurzregeln */
    await game.waitForSelector('[data-screen="start"]', { state: 'visible' });
    t.check('computer: Start-Bildschirm mit „🏠 Alle Spiele“', await sichtbar(game, '[data-screen="start"] a[href="../../#/"][target="_top"]'));
    await game.click('[data-action="regeln"]');
    t.check('computer: Kurzregeln', (await game.textContent('[data-screen="regeln"]')).includes('Seeger-Fabian'));
    await game.click('[data-action="zurueck"]');
    /* Weihnachten (nur im Dezember): hier ein- und ausgeschaltet, unabhängig vom Datum */
    const fest = await game.evaluate(() => {
      SPIEL.weihnachten(true);
      const an = { muetzen: document.querySelectorAll('.avatar .muetze').length, flocken: document.querySelectorAll('.schnee .flocke').length,
        kristalle: document.querySelectorAll('.frost .kristall').length, lichter: document.querySelectorAll('.lichterkette i').length,
        karte: !!document.querySelector('#start-karten use[href="#k-stechpalme"]') };
      SPIEL.weihnachten(false);
      const aus = document.querySelectorAll('.muetze, .schnee, .frost, .lichterkette').length + document.querySelectorAll('#start-karten use[href="#k-stechpalme"]').length;
      SPIEL.weihnachten(true);
      return { an, aus };
    });
    t.check('Weihnachten: Mützen, Schnee, Eiskristalle, Lichterkette, festliche Karten – und wieder aus', fest.an.muetzen === 2 && fest.an.flocken >= 18 && fest.an.kristalle === 4
      && fest.an.lichter > 10 && fest.an.karte && fest.aus === 0, JSON.stringify(fest));
    t.check('computer: Start mit Schaltern „Kontra & Re“ und „Bockrunden“ (an)', await game.isChecked('#opt-kontra') && await game.isChecked('#opt-bock'));
    t.check('computer: Start zeigt die Spielstärke (Anfänger, ★☆☆☆☆)', (await game.textContent('#start-niveau')).includes('Anfänger') && (await game.textContent('#start-niveau')).includes('★☆☆☆☆'));
    await page.waitForTimeout(450);   // Fenster blendet ein
    await t.shot(page, 'start-computer');

    /* Spiel 1 von Hand: vorgegebene Karten – du hast alle vier Buben in Kreuz, Lisa spielt aus.
       Lisa hat 4 Kreuz und ein Ass: als Anfängerin sagt sie Kontra, du antwortest mit Re (Bockrunde folgt). */
    await game.evaluate(() => {
      SPIEL.schnell = true;
      let einmal = true;
      SPIEL.naechsteHand = () => (einmal ? (einmal = false, {
        hand: [['cB', 'sB', 'hB', 'dB', 'cA', 'cZ', 'cK', 'hZ', 'hK', 'sA'], ['c9', 'c8', 'c7', 'cD', 'hA', 'h9', 'sZ', 'sK', 'd7', 'd8'], ['hD', 'h8', 'h7', 'sD', 's9', 's8', 's7', 'dA', 'dZ', 'dK']],
        skat: ['d9', 'dD'], geber: 0,   // Lisa ist Vorhand und spielt aus, du bist Hinterhand und sagst
      }) : null);
      SPIEL.seed = 11;
    });
    await game.click('[data-action="neu"]');
    await warte(game, () => SPIEL.state().panel || SPIEL.state().wartetAufKarte);
    t.check('computer: Leiste mit Pause, Ton und Alle Spiele', await sichtbar(game, '.gt-bar [aria-label="Pause"]') && await sichtbar(game, '.gt-bar a[href="../../#/"][target="_top"]'));
    t.check('computer: Liste oben (Spiel 1/12, Punkte aller drei)', (await game.textContent('#spielnr')).includes('1/12') && (await game.textContent('#stand')).includes('Lisa'));
    const r = await spielVonHand(page, game, { name: 'computer', foto: true, falscheKartePruefen: true });
    let st = await game.evaluate(() => SPIEL.state());
    t.check('computer: gereizt (du sagst als Hinterhand), du spielst Kreuz nach Skat und Drücken', st.allein === 0 && st.spiel.art === 'farbe' && st.spiel.trumpf === 'c' && !st.spiel.hand, JSON.stringify(st.spiel));
    t.check('computer: falsche Karte wurde geprüft', r.falschGeprueft);
    t.check('computer: Lisa sagt Kontra, du sagst Re → Wert × 4, Bockrunde (3 Spiele)', st.kontra === 2 && (await game.textContent('#erg-spiel')).includes('Kontra, Re × 4')
      && st.bock === 3 && await sichtbar(game, '#erg-bock'), `${st.kontra} · ${await game.textContent('#erg-spiel')} · Bock ${st.bock}`);
    t.check('computer: Ergebnis mit Titel, Spielwert, Skat und Punkten', (await game.textContent('#erg-titel')).includes('Kreuz') && (await game.locator('#erg-skat .karte').count()) === 2 && (await game.textContent('#erg-punkte')).includes('Lisa'));
    t.check('computer: Liste stimmt (Punkte = Summe)', st.liste.spiele === 1 && st.liste.summe.join() === st.liste.zeilen[0].punkte.join(), JSON.stringify(st.liste.summe));
    t.check('computer: gewonnen → Lisa und Max werden etwas stärker (1 → 1,3)', st.niveau === 1.3, String(st.niveau));
    await page.waitForTimeout(450);   // Fenster blendet ein
    await t.shot(page, 'ergebnis-computer');
    await game.click('[data-screen="ergebnis"] [data-action="liste"]');
    t.check('computer: Liste ansehen (eine Zeile, Summe)', (await game.locator('#liste-tabelle tbody tr').count()) === 1);
    await game.click('[data-action="liste-zu"]');

    /* die übrigen 11 Spiele automatisch */
    await game.evaluate(() => { SPIEL.auto = true; });
    for (let i = 0; i < 11; i++) {
      await game.click('[data-action="naechstes"]');
      await game.waitForFunction((n) => SPIEL.state().liste && SPIEL.state().liste.spiele >= n || !document.querySelector('[data-screen="ende"]').hidden, i + 2, { timeout: t.zeit(15000) });
      if (await sichtbar(game, '[data-screen="ende"]')) break;
      await game.waitForSelector('[data-screen="ergebnis"]', { state: 'visible', timeout: t.zeit(15000) });
    }
    const zeilen = await game.evaluate(() => SPIEL.state().liste.zeilen);
    const summe = zeilen.reduce((s, z) => s + z.punkte[0], 0);
    t.check('computer: 12 Spiele, verschiedene Spielarten und Alleinspieler', zeilen.length === 12 && new Set(zeilen.map((z) => z.allein)).size >= 2, zeilen.map((z) => `${z.allein}:${z.spiel}`).join(' | '));
    await game.click('[data-action="naechstes"]');
    await game.waitForSelector('[data-screen="ende"]', { state: 'visible', timeout: t.zeit(10000) });
    t.check('computer: Ende mit Liste, „Neue Liste“ und „🏠 Alle Spiele“', (await game.locator('#ende-tabelle tbody tr').count()) === 12 && await sichtbar(game, '[data-screen="ende"] [data-action="neu"]') && await sichtbar(game, '[data-screen="ende"] a[href="../../#/"]'));
    await page.waitForSelector('.html-game-toast', { timeout: t.zeit(5000) });
    t.check('computer: Ergebnis gespeichert (Summe der Liste, mindestens 0)', page.scores.length === 1 && page.scores[0].game_key === 'skat' && page.scores[0].points === Math.max(0, summe), JSON.stringify(page.scores));
    await page.waitForTimeout(450);   // Fenster blendet ein
    await t.shot(page, 'ende-computer');
  }

  /* ---------- Handy ---------- */
  {
    const page = await t.newPage(t.PHONE);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.regeln, null, { timeout: t.zeit(20000) });
    await game.evaluate(() => { SPIEL.schnell = true; SPIEL.seed = 3; SPIEL.stopNach = 1; });
    await game.click('[data-action="neu"]');
    await warte(game, () => SPIEL.state().panel || SPIEL.state().wartetAufKarte);
    const hand = await game.locator('#hand .karte').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom }; }));
    const schritte = hand.slice(1).map((h, i) => h.l - hand[i].l);
    t.check('handy: alle 10 Karten im Bild, jede mindestens 24 px sichtbar', hand.length === 10 && hand[0].l >= 0 && hand[9].r <= 390 && hand.every((h) => h.b <= 844) && Math.min(...schritte) >= 24, `${Math.round(hand[0].l)}…${Math.round(hand[9].r)}, Schritt ${Math.round(Math.min(...schritte))}`);
    const panel = await game.locator('#aktion').boundingBox();
    t.check('handy: Bedienfeld im Bild', !panel || (panel.x >= 0 && panel.x + panel.width <= 390 && panel.y >= 0), JSON.stringify(panel));
    await spielVonHand(page, game, { name: 'handy', foto: true, mitSchnippen: true });
    const box = await game.locator('[data-screen="ergebnis"] .gt-card').boundingBox();
    t.check('handy: Ergebnis im Bild', box && box.y >= 0 && box.y + box.height <= 844, JSON.stringify(box));
    await page.waitForTimeout(450);   // Fenster blendet ein
    await t.shot(page, 'ergebnis-handy');
    /* Liste fortsetzen: neue Seite mit dem gespeicherten Spielstand (so lädt ihn die App aus der Datenbank) */
    const findeStand = () => [...page.states].reverse().find((s) => s.data && s.data.liste && s.data.liste.zeilen.length === 1);
    for (let i = 0; i < 50 && !findeStand(); i++) await page.waitForTimeout(100);   // Spielstände kommen verzögert an
    const stand = findeStand();
    t.check('handy: laufende Liste, Spielstärke und Einstellungen im Spielstand gespeichert', !!stand && stand.data.liste.zeilen.length === 1 && Number.isFinite(stand.data.niveau) && stand.data.einstellungen && stand.data.einstellungen.kontra === true);
    const page2 = await t.newPage(t.PHONE, { states: { skat: stand ? stand.data : {} } });
    await page2.goto(t.url, { waitUntil: 'load' });
    const game2 = await t.frame(page2);
    await game2.waitForSelector('[data-screen="start"]', { state: 'visible', timeout: t.zeit(20000) });
    t.check('handy: nach dem Neuladen „Liste fortsetzen (Spiel 2/12)“', await sichtbar(game2, '[data-action="weiter"]') && (await game2.textContent('[data-action="weiter"]')).includes('2/12'));
    await t.shot(page2, 'start-handy');

    /* Spielerauswahl: Figur von hinten und Oberteil (ohne Namenseingabe) */
    t.check('spieler: Account-Name im Tattoo-Stil auf dem Rücken (testkind → Testkind)', (await game2.textContent('#thomas textPath')) === 'Testkind');
    await game2.click('[data-action="spieler"]');
    await game2.waitForSelector('[data-screen="spieler"]', { state: 'visible' });
    t.check('spieler: 4 Figuren und 6 Farben zur Wahl, keine Namenseingabe', (await game2.locator('[data-figur-wahl]').count()) === 4 && (await game2.locator('[data-farbe-wahl]').count()) === 6 && (await game2.locator('[data-screen="spieler"] input').count()) === 0);
    await game2.click('[data-figur-wahl="opa"]');
    await game2.click('[data-farbe-wahl="rot"]');
    t.check('spieler: Vorschau zeigt die gewählte Figur', (await game2.getAttribute('[data-figur-wahl="opa"]', 'aria-pressed')) === 'true' && (await game2.textContent('#spieler-vorschau textPath')) === 'Testkind');
    const karte = await game2.locator('[data-screen="spieler"] .gt-card').boundingBox();
    t.check('spieler: Fenster passt aufs Handy', karte && karte.y >= 0 && karte.y + karte.height <= 844 && karte.x >= 0 && karte.x + karte.width <= 390, JSON.stringify(karte));
    await page2.waitForTimeout(300);
    for (const f of ['glatze', 'opa', 'frau', 'kind']) { await game2.click(`[data-figur-wahl="${f}"]`); await t.shot(page2, `spieler-${f}-handy`); }
    await game2.click('[data-figur-wahl="frau"]');
    t.check('spieler: Name auch bei der jungen Frau, nicht vom Zopf verdeckt', await game2.evaluate(() => {
      const text = document.querySelector('#spieler-vorschau text'), zopf = [...document.querySelectorAll('#spieler-vorschau path')].find((x) => x.getAttribute('d').startsWith('M188,140'));
      if (!text || !zopf) return false;
      const a = text.getBoundingClientRect(), b = zopf.getBoundingClientRect();
      return b.bottom <= a.top + 2;
    }));
    await game2.click('[data-figur-wahl="glatze"]');
    await game2.click('[data-farbe-wahl="xmas"]');
    t.check('spieler: Weihnachtspulli mit Strickmuster', (await game2.locator('#spieler-vorschau [id$="-rumpf"]').count()) === 1);
    await t.shot(page2, 'spieler-xmas-handy');
    await game2.click('[data-farbe-wahl="rot"]');
    await game2.click('[data-figur-wahl="opa"]');
    await t.shot(page2, 'spieler-handy');
    await game2.click('#spieler-fertig');
    await game2.waitForSelector('[data-screen="start"]', { state: 'visible' });
    t.check('spieler: neue Figur am Tisch, Name bleibt', (await game2.textContent('#thomas textPath')) === 'Testkind' && (await game2.locator('#thomas [data-ruecken="opa"]').count()) === 1);
    const sp = await game2.evaluate(() => SPIEL.state().spieler);
    t.check('spieler: Auswahl im Spielstand', sp.figur === 'opa' && sp.farbe === 'rot' && !('name' in sp), JSON.stringify(sp));
    for (let i = 0; i < 50 && ((page2.states.at(-1) || {}).data || {}).spieler?.figur !== 'opa'; i++) await page2.waitForTimeout(100);
    t.check('spieler: Auswahl gespeichert (game_states)', ((page2.states.at(-1) || {}).data || {}).spieler?.farbe === 'rot');
    await game2.evaluate(() => { SPIEL.schnell = true; SPIEL.seed = 3; });
    await game2.click('[data-action="neu"]');
    await warte(game2, () => SPIEL.state().panel || SPIEL.state().wartetAufKarte);
    await game2.evaluate(() => { SPIEL.schnell = false; });
    await page2.waitForTimeout(400);
    await t.shot(page2, 'spieler-im-spiel-handy');
  }

  /* ---------- Handy quer ---------- */
  {
    const page = await t.newPage(t.PHONE_QUER);
    await page.goto(t.url, { waitUntil: 'load' });
    const game = await t.frame(page);
    await game.waitForFunction(() => window.SPIEL && SPIEL.regeln, null, { timeout: t.zeit(20000) });
    t.check('handy-quer: kein „Bitte drehen“', await game.locator('.gt-turn').isHidden());
    await game.evaluate(() => { SPIEL.schnell = true; SPIEL.seed = 5; SPIEL.auto = true; });
    await game.click('[data-action="neu"]');
    await warte(game, () => SPIEL.state().stich.length >= 2);
    await game.evaluate(() => { SPIEL.schnell = false; });
    await page.waitForTimeout(300);
    const hand = await game.locator('#hand .karte').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
    t.check('handy-quer: Hand ganz im Bild', hand.length > 0 && hand.every((h) => h.l >= 0 && h.r <= 844 && h.b <= 390), JSON.stringify(hand[0]));
    await t.shot(page, 'spiel-handy-quer');
  }
}
