#!/usr/bin/env node
/* Öffnet die App im Browser (Computer, Tablet und Handy – Tablet und Handy mit hoher Pixeldichte
   wie bei iPad und iPhone) mit nachgestelltem Login und meldet:
   JavaScript-Fehler, fehlende Dateien, Zugriffe auf fremde Server, Kacheln und Bilder der
   Übersicht, Seite breiter als der Bildschirm, fehlender Link „🏠 Alle Spiele“ im Spiel,
   Spielfläche (<canvas>) größer als der Bildschirm, Spielfläche auf Tablet/Handy (hoch und quer) zu klein,
   App und ein Spiel ohne Netz (Service Worker, nur beim Lauf mit Übersicht).
   Screenshots landen in test-ergebnisse/ zum Ansehen.

   Aufruf:  node tools/smoke.js                       Übersicht, Highscores und alle Spiele
            node tools/smoke.js elisabeth weltflug    nur diese Spiele (auch mit Komma)
   Optionen:
            --groesse handy,tablet    nur diese Größen (Chromium: computer, tablet, handy, handy-quer;
                                      WebKit: iphone, iphone-quer, ipad, ipad-hoch)
            --browser webkit          mit der Safari-Engine und echten iPhone-/iPad-Maßen (statt Chromium)
            --nur-seiten              nur Übersicht und Highscores, keine Spiele
            --parallel <n>            so viele Seiten gleichzeitig (Standard: Kerne − 1, höchstens 4)
            --zeichnen                3D-Szenen auch beim Laden wirklich zeichnen (sonst nur für den Screenshot,
                                      siehe ohne3dZeichnen in lib.js – ohne Grafikkarte ist das viel schneller)

   Der Test spielt die Spiele nicht durch – dafür gibt es tools/spieltest.js. */
import fs from 'node:fs';
import path from 'node:path';
import { devices } from 'playwright';
import {
  OUT, PARALLEL, buildTestApp, gameFrame, launchBrowser, loadGames, loginFuer, mockSupabase, ohne3dZeichnen,
  parseArgs, pool, sichtbarFuerKinder, startServer, TEST_USERS, zeichnenAn,
} from './lib.js';

const SIZES = {
  chromium: [
    { name: 'computer', viewport: { width: 1280, height: 800 } },
    { name: 'tablet', viewport: { width: 1080, height: 810 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    { name: 'handy', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
    { name: 'handy-quer', viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  ],
  /* Safari-Maße: Bildschirm minus Browserleisten, wie auf dem echten Gerät */
  webkit: [
    { name: 'iphone', ...devices['iPhone 15'] },
    { name: 'iphone-quer', ...devices['iPhone 15 landscape'] },
    { name: 'ipad', ...devices['iPad (gen 7) landscape'] },
    { name: 'ipad-hoch', ...devices['iPad (gen 7)'] },
  ],
};
/* Spiele mit Spielfläche (<canvas>) sollen auf Tablet und Handy den Bildschirm nutzen: Die größte Spielfläche
   muss mindestens so viel der Bildschirmfläche bedecken (0.6 = 60 %). Kleinere Canvas (Vorschau, Deko) zählen nicht. */
const MIN_PLAY_AREA = 0.6;

const { keys, opts } = parseArgs(process.argv.slice(2), ['nur-seiten', 'zeichnen']);
const browserName = opts.browser || 'chromium';
const all = loadGames();
const unknown = keys.filter((k) => !all.some((g) => g.key === k));
if (unknown.length) { console.log(`✗ Kein Spiel "${unknown.join('", "')}" in src/games/games.json.`); process.exit(1); }
const games = opts['nur-seiten'] ? [] : keys.length ? all.filter((g) => keys.includes(g.key)) : all;
const withPages = !keys.length;
const sizesAll = SIZES[browserName];
if (!sizesAll) { console.log(`✗ Unbekannter Browser "${browserName}" (chromium oder webkit).`); process.exit(1); }
const wantedSizes = opts.groesse ? opts.groesse.split(',') : sizesAll.map((s) => s.name);
const sizes = sizesAll.filter((s) => wantedSizes.includes(s.name));
if (sizes.length !== wantedSizes.length) {
  console.log(`✗ Größe unbekannt: ${wantedSizes.join(', ')} – möglich mit ${browserName}: ${sizesAll.map((s) => s.name).join(', ')}`);
  process.exit(1);
}

buildTestApp();
fs.mkdirSync(OUT, { recursive: true });
const { server, url } = await startServer();
const browser = await launchBrowser(browserName);
const started = Date.now();
let failed = 0;

const HAENGT = opts.zeichnen ? 90000 : 45000; // so lange darf eine Prüfung höchstens dauern (ms)

async function visit({ hash, size, shot, check, login }) {
  const problems = [];
  const warnings = [];
  const { name, ...options } = size;
  const context = await browser.newContext({ serviceWorkers: 'block', ...options });
  /* Echtes 3D ohne Grafikkarte (--zeichnen): die CPU rechnet jedes Bild, Laden dauert dann viel länger */
  context.setDefaultTimeout(opts.zeichnen ? 60000 : 20000);
  /* Fremde Server werden gesperrt und gemeldet (Supabase stellt mockSupabase nach). */
  await context.route((u) => !u.href.startsWith(url) && u.hostname !== 'test.supabase.co' && /^https?:/.test(u.protocol), (route) => {
    problems.push(`Zugriff auf fremden Server: ${route.request().url()}`);
    return route.abort();
  });
  if (!opts.zeichnen) await ohne3dZeichnen(context);
  const mock = await mockSupabase(context, login);
  const page = await context.newPage();
  page.logins = mock.logins;
  page.on('pageerror', (e) => problems.push(`JavaScript-Fehler: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`Konsole: ${m.text()}`); });
  /* 400 beim Anmelden ist im Login-Test gewollt (falsche Bilder) */
  page.on('response', (r) => { if (r.status() >= 400 && !/\/auth\/v1\/token/.test(r.url())) problems.push(`HTTP ${r.status()}: ${r.url().replace(url, '')}`); });
  try {
    await page.goto(url + hash, { waitUntil: 'load', timeout: opts.zeichnen ? 60000 : 30000 });
    await page.waitForTimeout(1500);
    /* Eine hängende Prüfung (z. B. ein Bild, das nie lädt) darf den Lauf nicht blockieren */
    if (check) {
      let timer;
      await Promise.race([
        check(page, problems, warnings),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`Prüfung hängt (über ${HAENGT / 1000} s)`)), HAENGT); }),
      ]).finally(() => clearTimeout(timer));
    }
    if (!opts.zeichnen) await zeichnenAn(page, true);
    await page.screenshot({ path: path.join(OUT, `${shot}-${name}.png`) });
  } catch (e) {
    problems.push(`Seite lässt sich nicht öffnen: ${e.message.split('\n')[0]}`);
  }
  await context.close();
  return { problems: [...new Set(problems)], warnings };
}

const noOverflow = async (page, problems) => {
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) {
    problems.push('Seite ist breiter als der Bildschirm (waagerechtes Scrollen).');
  }
};

/* Das Testkind ist kein Admin: Entwürfe stehen nicht in seiner Übersicht und nicht unter Highscores */
const fuerKinder = all.filter(sichtbarFuerKinder);

async function checkOverview(page, problems) {
  const tiles = await page.locator('.game-tile').count();
  if (tiles !== fuerKinder.length) problems.push(`${tiles} Kacheln sichtbar, erwartet ${fuerKinder.length}.`);
  /* Bereiche nach Zielgruppe: Knöpfe „Alle“, „Kinder · Lernen“, „Erwachsene · Spaß“ (wenn beide vorkommen) */
  const kinder = fuerKinder.filter((g) => g.zielgruppe === 'kinder').length;
  const areas = page.locator('.area-filter button');
  if (kinder && kinder < fuerKinder.length) {
    if (await areas.count() !== 3) problems.push(`${await areas.count()} Bereichs-Knöpfe, erwartet 3 (Alle, Kinder, Erwachsene).`);
    else {
      await areas.nth(1).click();
      const shown = await page.locator('.game-tile').count();
      if (shown !== kinder) problems.push(`Bereich „Kinder · Lernen“ zeigt ${shown} Kacheln, erwartet ${kinder}.`);
      await areas.nth(0).click();
    }
  }
  /* Kategorien: Filter-Knöpfe und Abschnitte (mockSupabase verteilt die Spiele auf TEST_CATEGORIES).
     Dieselbe Kategorie kann in beiden Bereichen vorkommen – ein Knopf je Kategorie. */
  const titles = new Set(await page.locator('.category-section .category-title').allTextContents());
  if (titles.size < 2) problems.push(`${titles.size} Kategorien sichtbar, erwartet mehrere.`);
  const filter = page.locator('.category-filter button');
  if (await filter.count() !== titles.size + 1) problems.push('Filter-Knöpfe passen nicht zu den Kategorien (+ „Alle“).');
  else {
    await filter.nth(1).click();
    const shown = new Set(await page.locator('.category-section .category-title').allTextContents());
    if (shown.size !== 1) problems.push(`Nach Klick auf eine Kategorie ${shown.size} Kategorien sichtbar, erwartet 1.`);
    await filter.nth(0).click();
  }
  /* Vorschaubilder laden erst beim Scrollen (loading="lazy") – für die Prüfung alle sofort laden */
  await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
  const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')));
  broken.forEach((src) => problems.push(`Vorschaubild lädt nicht: ${src}`));
  /* Die Übersicht lädt die WebP-Fassung (thumbnail.webp), JPEG nur als Ersatz */
  const notWebp = await page.evaluate(() => [...document.querySelectorAll('.game-tile-img')].filter((i) => i.currentSrc && !/\.webp$/.test(i.currentSrc)).map((i) => i.currentSrc));
  if (notWebp.length) problems.push(`Vorschaubilder nicht als WebP geladen: ${notWebp.slice(0, 3).join(', ')}`);
  await noOverflow(page, problems);
}

async function checkHighscores(page, problems) {
  const withScore = fuerKinder.filter((g) => g.highscore).length;
  const tabs = await page.locator('main .tabs').first().locator('button').count();
  if (tabs !== withScore) problems.push(`${tabs} Spiele unter Highscores, erwartet ${withScore} (nur Spiele mit Highscore).`);
  await noOverflow(page, problems);
}

/* Eine Spielfläche darf nicht größer als der Bildschirm angezeigt werden. Typischer Fehler: canvas ohne
   CSS-Breite/-Höhe – bei hoher Pixeldichte (iPad, iPhone) sieht man dann nur einen vergrößerten Ausschnitt. */
async function checkCanvas(target, problems) {
  const big = await target.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => {
    const r = c.getBoundingClientRect();
    return r.width > window.innerWidth + 1 || r.height > window.innerHeight + 1
      ? `${c.id ? `#${c.id}` : 'canvas'} ${Math.round(r.width)}×${Math.round(r.height)} bei Bildschirm ${window.innerWidth}×${window.innerHeight}` : '';
  }).filter(Boolean));
  big.forEach((b) => problems.push(`Spielfläche größer als der Bildschirm (${b}) – canvas braucht CSS-Breite/-Höhe, devicePixelRatio beachten.`));
}

/* Spielfläche zu klein: typischer Fehler ist ein festes Hochformat-Raster mit Rand, Anzeigen darüber und
   Steuerkreuz darunter – auf dem Handy bleibt dann nur ein kleines Feld (vor allem quer). */
async function checkPlayArea(target, size, problems) {
  if (!size.isMobile) return;
  const share = await target.evaluate(() => {
    /* Nur sichtbare Spielflächen (versteckte Canvas, z. B. für ein Bonus-Spiel, haben die Größe 0). */
    const areas = [...document.querySelectorAll('canvas')].map((c) => {
      const r = c.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
      const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      return w * h;
    }).filter((a) => a > 0);
    return areas.length ? Math.max(...areas) / (innerWidth * innerHeight) : null;
  });
  if (share !== null && share < MIN_PLAY_AREA) {
    problems.push(`Spielfläche bedeckt nur ${Math.round(share * 100)} % des Bildschirms (mindestens ${MIN_PLAY_AREA * 100} %) – Spielszene bildschirmfüllend zeichnen, Anzeigen und Steuerung darüberlegen (siehe CLAUDE.md „Aussehen auf Handy und Tablet“).`);
  }
}

const checkGame = (g, size) => async (page, problems, warnings) => {
  if (g.type === 'html') {
    const frame = await gameFrame(page);
    await checkCanvas(frame, problems);
    await checkPlayArea(frame, size, problems);
    const links = frame.locator('a[href="../../#/"]');
    let visible = false;
    for (let i = 0; i < await links.count(); i++) if (await links.nth(i).isVisible()) visible = true;
    if (!visible) problems.push('Auf dem Start-Bildschirm ist kein Link „🏠 Alle Spiele“ sichtbar.');
  } else {
    const link = page.locator('main a[href="#/"]', { hasText: 'Alle Spiele' });
    if (!(await link.count()) || !(await link.first().isVisible())) problems.push('Kein sichtbarer Link „🏠 Alle Spiele“ zur Übersicht.');
    await checkCanvas(page, problems);
    await checkPlayArea(page, size, problems);
    await noOverflow(page, problems);
  }
};

/* Verwaltung (als Admin): mobil zuerst – unter 600 px keine Tabellen, Touch-Ziele mindestens 44 px,
   nichts breiter als der Bildschirm. Die Statistik bleibt eine Tabellen-Seite (nur Breite geprüft). */
const ADMIN_SEITEN = [
  { hash: '#/admin', shot: 'admin', text: ['Neuen Spieler anlegen', 'Spieler', 'Gruppen', 'Spiele', 'Kategorien', 'Statistik', '1 ohne Gruppe'] },
  { hash: '#/admin/spieler', shot: 'admin-spieler', text: ['mia', 'ohnegruppe', 'Ohne Gruppe – sieht keine Spiele', 'Testgruppe'] },
  { hash: '#/admin/spieler/neu', shot: 'admin-spieler-neu', text: ['Fantasiename', 'Anlegen und Zugang teilen', 'Bilder'], extra: async (page, problems) => {
    /* Standard: Bilder-Passwort (4 Bilder); 🎲 würfelt neue; „Text“ zeigt ein Textfeld mit Vorschlag */
    const bilder = () => page.getAttribute('.bilder-pw', 'aria-label');
    const vorher = await bilder();
    if (!vorher || (await page.locator('.bilder-pw > span').count()) !== 4) problems.push('Kein Bilder-Passwort mit 4 Bildern vorgeschlagen.');
    let anders = false;
    for (let k = 0; k < 3 && !anders; k++) { await page.click('button[aria-label="Neues Passwort würfeln"]'); anders = (await bilder()) !== vorher; }
    if (!anders) problems.push('Der Würfel ändert die Bilder nicht.');
    await page.click('.passwort-wahl .segmented button:has-text("Text")');
    const pw = await page.inputValue('input[aria-label="Passwort"]');
    if (pw.length < 8) problems.push('Text-Passwort-Vorschlag fehlt.');
    await page.click('.passwort-wahl .segmented button:has-text("Bilder")');
    /* Anlegen → Spieler-Seite mit Zugangskarte (Name, Bilder, QR-Code, Teilen, Drucken) */
    await page.fill('input[aria-label="Benutzername"]', 'sternenfuchs');
    await page.click('button:has-text("Anlegen und Zugang teilen")');
    await page.waitForSelector('.zugangskarte', { timeout: 10000 }).catch(() => {});
    const karte = page.locator('.zugangskarte');
    if (!(await karte.isVisible())) problems.push('Nach dem Anlegen erscheint keine Zugangskarte.');
    else {
      if (!(await karte.textContent()).includes('sternenfuchs') || (await karte.locator('.zk-bilder > span').count()) !== 4) problems.push('Zugangskarte ohne Name oder ohne 4 Bilder.');
      if (((await karte.locator('.zk-qr path').getAttribute('d')) || '').length < 200) problems.push('Zugangskarte ohne QR-Code.');
      for (const k of ['Teilen', 'Drucken']) if (!(await page.locator(`.sheet button:has-text("${k}")`).isVisible())) problems.push(`Knopf „${k}“ fehlt auf der Zugangskarte.`);
      await page.waitForTimeout(400);   // Einblenden abwarten (Foto)
    }
    if (!(await page.locator('input[role="switch"]').count())) problems.push('Keine Gruppen-Schalter beim neuen Spieler.');
  } },
  { hash: `#/admin/spieler/${TEST_USERS.kind}`, shot: 'admin-spieler-detail', text: ['Gruppen', 'Neues Passwort'], extra: async (page, problems) => {
    page.on('dialog', (d) => { problems.push(`Browser-Dialog statt eigenem Dialog: ${d.message()}`); d.dismiss(); });
    await page.click('text=Neues Passwort …');
    if (!(await page.locator('.sheet[role="dialog"] .bilder-pw').isVisible())) problems.push('Dialog „Neues Passwort“ (mit Bildern) erscheint nicht.');
    await page.waitForTimeout(400);   // Einblenden abwarten (Foto)
  } },
  { hash: '#/admin/gruppen', shot: 'admin-gruppen', text: ['Testgruppe', '1 Mitglied'] },
  { hash: '#/admin/gruppen/1', shot: 'admin-gruppe', text: ['Spiele', 'Mitglieder', 'Alle', 'Keine', 'Umbenennen'], extra: async (page, problems) => {
    if (!(await page.locator('.age-pill').count()) && all.some((g) => g.zielgruppe === 'erwachsene')) problems.push('Erwachsenen-Spiele ohne Altersschild.');
    await page.click('.segmented button:has-text("Mitglieder")');
    if (!(await page.locator('label:has-text("mia") input[role="switch"]').isChecked())) problems.push('Mitglied mia ist nicht eingeschaltet.');
  } },
  { hash: '#/admin/spiele', shot: 'admin-spiele', text: [all[0].title] },
  { hash: `#/admin/spiele/${all[0].key}`, shot: 'admin-spiel', text: ['Kategorie', 'Sichtbar für', 'Spiel öffnen'] },
  { hash: '#/admin/kategorien', shot: 'admin-kategorien', text: ['Anlegen'] },
  { hash: '#/admin/statistik', shot: 'admin-statistik', text: ['Statistik'], tabellenOk: true },
];
/* Zugangskarte als Link: #/login?z=… meldet an (Mock lehnt ab → freundliche Meldung) und verschwindet aus der Adresszeile */
const KARTE = { u: 'sternenfuchs', p: 'Fuchs-Rakete-Mond-Eule' };
const KARTE_HASH = `#/login?z=${Buffer.from(JSON.stringify(KARTE)).toString('base64url')}`;
async function checkKartenLogin(page, problems) {
  await page.waitForSelector('.login-fehler', { timeout: 10000 }).catch(() => {});
  const login = page.logins.at(-1);
  if (!login || login.password !== KARTE.p || login.email !== `${KARTE.u}@game-test.local`) problems.push(`Karten-Link meldet nicht mit Name und Passwort an: ${JSON.stringify(login)}`);
  if ((await page.evaluate(() => location.hash)).includes('z=')) problems.push('Zugang bleibt in der Adresszeile stehen.');
  if (!((await page.textContent('.login-fehler').catch(() => '')) || '').includes('passt nicht mehr')) problems.push('Keine Meldung bei ungültiger Karte.');
}
/* Karte auf einem Gerät, auf dem schon jemand angemeldet ist: nachfragen */
async function checkKartenWechsel(page, problems) {
  if (!(await page.locator('button:has-text("Als sternenfuchs anmelden")').isVisible())) problems.push('Keine Nachfrage beim Wechsel auf einen anderen Zugang.');
  await page.click('button:has-text("weiterspielen")');
  await page.waitForSelector('.overview, .large-title');
  if ((await page.evaluate(() => location.hash)).includes('z=')) problems.push('Zugang bleibt nach „weiterspielen“ in der Adresszeile.');
}

/* Login (niemand angemeldet): Bilder-Passwort – 16 große Bilder, 4 antippen → Anmeldung mit der Wortfolge,
   bei falschen Bildern freundliche Meldung und alles wieder leer. „Passwort“ zeigt das Textfeld. */
const checkLogin = (size) => async (page, problems) => {
  await page.waitForSelector('.bilder-raster');
  const bilder = page.locator('.bilder-raster button.bild');
  if (await bilder.count() !== 16) problems.push(`${await bilder.count()} Bilder statt 16.`);
  const klein = await page.evaluate(() => [...document.querySelectorAll('.login button, .login input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).length);
  if (size.hasTouch && klein) problems.push(`${klein} Knöpfe/Felder kleiner als 44 px.`);
  await page.fill('input[autocomplete="username"]', 'sternenfuchs');
  for (const w of ['Fuchs', 'Rakete', 'Mond', 'Eule']) await page.click(`.bilder-raster button[aria-label="${w}"]`);
  await page.waitForSelector('.login-fehler');
  const login = page.logins.at(-1);
  if (!login || login.password !== 'Fuchs-Rakete-Mond-Eule' || login.email !== 'sternenfuchs@game-test.local') problems.push(`Anmeldung nicht mit der Bilder-Wortfolge: ${JSON.stringify(login)}`);
  if (!(await page.textContent('.login-fehler')).includes('nicht deine Bilder')) problems.push('Keine freundliche Meldung bei falschen Bildern.');
  if (await page.locator('.bilder-gewaehlt .slot.voll').count()) problems.push('Nach falschen Bildern ist die Auswahl nicht leer.');
  await page.click('.login-art button:has-text("Passwort")');
  if (!(await page.locator('input[type="password"]').isVisible())) problems.push('„Passwort“ zeigt kein Passwortfeld.');
  await page.click('.login-art button:has-text("Bilder")');
  await noOverflow(page, problems);
};

const checkAdmin = (seite, size) => async (page, problems) => {
  await page.waitForSelector('.large-title');
  await page.waitForFunction(() => !document.querySelector('main .center.muted'), null, { timeout: 10000 }).catch(() => {});
  const text = await page.textContent('main');
  for (const t of seite.text) if (!text.includes(t)) problems.push(`Text fehlt: „${t}“`);
  await noOverflow(page, problems);
  if (seite.tabellenOk) return;
  const breite = size.viewport.width;
  if (breite < 600 && await page.locator('main table').count()) problems.push('Tabelle unter 600 px Breite – dort Listen verwenden.');
  if (size.hasTouch) {
    const klein = await page.evaluate(() => [...document.querySelectorAll('main a, main button, main input, main select, .sheet button, .sheet input')]
      /* Schalter: die ganze Zeile (label) ist das Touch-Ziel */
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && !(e.type === 'checkbox' && e.closest('label') && e.closest('label').getBoundingClientRect().height >= 44) && (r.height < 43.5 || r.width < 43.5); })
      .map((e) => `${e.tagName.toLowerCase()} „${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)}“ ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`));
    if (klein.length) problems.push(`Touch-Ziele kleiner als 44 px: ${klein.slice(0, 4).join(', ')}`);
  }
  if (seite.extra) await seite.extra(page, problems);
};

/* Alle Besuche: je Größe Übersicht, Highscores und die Spiele */
const visits = [];
for (const size of sizes) {
  if (withPages) {
    visits.push({ label: `Übersicht (${size.name})`, hash: '#/', size, shot: 'uebersicht', check: checkOverview });
    visits.push({ label: `Highscores (${size.name})`, hash: '#/highscores', size, shot: 'highscores', check: checkHighscores });
    visits.push({ label: `Login (${size.name})`, hash: '#/', size, shot: 'login', check: checkLogin(size), login: { ohneLogin: true } });
    if (['handy', 'iphone'].includes(size.name)) {
      visits.push({ label: `Zugangskarte-Link (${size.name})`, hash: KARTE_HASH, size, shot: 'login-karte', check: checkKartenLogin, login: { ohneLogin: true } });
      visits.push({ label: `Zugangskarte bei angemeldetem Gerät (${size.name})`, hash: KARTE_HASH, size, shot: 'login-wechsel', check: checkKartenWechsel });
    }
    /* Verwaltung: Handy und Computer (bzw. iPhone und iPad) reichen – sie ist mobil zuerst gebaut */
    if (['handy', 'computer', 'iphone', 'ipad'].includes(size.name)) {
      for (const seite of ADMIN_SEITEN) visits.push({ label: `Verwaltung ${seite.hash.slice(1)} (${size.name})`, hash: seite.hash, size, shot: seite.shot, check: checkAdmin(seite, size), login: { role: 'admin' } });
    }
  }
  for (const g of games) visits.push({ label: `${g.key} (${size.name})`, hash: `#/spiele/${g.key}`, size, shot: g.key, check: checkGame(g, size), login: loginFuer(g) });
}
/* mit echtem 3D höchstens 2 Seiten gleichzeitig – sonst teilen sich zu viele Seiten die CPU */
const parallel = Number(opts.parallel) || (opts.zeichnen ? Math.min(2, PARALLEL) : PARALLEL);
console.log(`${visits.length} Seiten mit ${browserName}, ${Math.min(parallel, visits.length)} gleichzeitig.`);

await pool(visits, parallel, async (v) => {
  const { problems, warnings } = await visit(v);
  console.log([`${problems.length ? '✗' : '✓'} ${v.label}`, ...problems.map((p) => `    ${p}`), ...warnings.map((w) => `    ⚠ ${w}`)].join('\n'));
  if (problems.length) failed++;
});

/* Service Worker (public/sw.js): nach einem Besuch startet die App auch ohne Netz, und ein schon gespieltes
   Spiel lässt sich offline öffnen. In allen anderen Besuchen ist der Service Worker gesperrt. */
async function checkOffline() {
  const problems = [];
  const context = await browser.newContext({ serviceWorkers: 'allow', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  context.setDefaultTimeout(20000);
  await ohne3dZeichnen(context);
  await mockSupabase(context);
  /* ohne Netz antwortet auch Supabase nicht (später eingetragene Routen gehen vor) */
  let offline = false;
  await context.route((u) => u.hostname === 'test.supabase.co', (route) => (offline ? route.abort('internetdisconnected') : route.fallback()));
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`JavaScript-Fehler: ${e.message}`));
  const probe = all.find((g) => g.key === 'europaflug') || all.find((g) => g.type === 'html');
  try {
    await page.goto(`${url}#/`, { waitUntil: 'load' });
    await page.waitForSelector('.game-tile');
    const aktiv = await page.evaluate(async () => {
      await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 10000))]);
      for (let i = 0; i < 50 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
      return !!navigator.serviceWorker.controller;
    });
    if (!aktiv) problems.push('Service Worker (sw.js) ist nicht aktiv.');
    await page.goto(`${url}games/${probe.key}/index.html`, { waitUntil: 'load' });
    await page.waitForSelector('a[href="../../#/"]', { state: 'visible' });
    await context.setOffline(true);
    offline = true;
    await page.goto(`${url}#/`, { waitUntil: 'load' }).catch((e) => problems.push(`Übersicht offline: ${e.message.split('\n')[0]}`));
    if (!(await page.waitForSelector('.game-tile', { timeout: 15000 }).catch(() => null))) problems.push('Übersicht zeigt offline keine Kacheln.');
    await page.locator('.game-tile', { hasText: probe.title }).first().click();
    const frame = await gameFrame(page).catch(() => null);
    if (!frame || !(await frame.waitForSelector('a[href="../../#/"]', { state: 'visible', timeout: 20000 }).catch(() => null))) problems.push(`${probe.key} startet offline in der App nicht.`);
    await page.screenshot({ path: path.join(OUT, `offline-${probe.key}.png`) });
  } catch (e) {
    problems.push(`Offline-Prüfung: ${e.message.split('\n')[0]}`);
  }
  await context.close();
  console.log([`${problems.length ? '✗' : '✓'} Offline (Service Worker, ${probe.key})`, ...problems.map((p) => `    ${p}`)].join('\n'));
  if (problems.length) failed++;
}
if (withPages && browserName === 'chromium') await checkOffline();

await browser.close();
server.close();
console.log(`Dauer: ${Math.round((Date.now() - started) / 1000)} s`);
console.log(failed ? `✗ ${failed} Seiten mit Problemen.` : '✓ Alles in Ordnung. Screenshots: test-ergebnisse/');
process.exit(failed ? 1 : 0);
