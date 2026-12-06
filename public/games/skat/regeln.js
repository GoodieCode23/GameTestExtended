/* Skat – Regeln nach der Internationalen Skatordnung (ISkO), ohne Darstellung (prüfbar im Durchspiel-Test).

   Karten: Zeichenketten aus Farbe + Wert, z. B. 'cB' (Kreuz-Bube), 'hZ' (Herz-Zehn), 'd7' (Karo-Sieben).
     Farben  c Kreuz · s Pik · h Herz · d Karo      Werte  7 8 9 Z(10) B D K A
   Spiel:  { art: 'farbe'|'grand'|'null'|'ramsch', trumpf: 'c'|'s'|'h'|'d' (nur Farbspiel),
             hand, ouvert, schneiderAngesagt, schwarzAngesagt }

   Exporte: neuesBlatt, mischen, AUGEN, augen, istTrumpf, bedienfarbe, erlaubt, stichGewinner, sortiere,
            REIZWERTE, naechsterReizwert, spitzen, grundwert, spielwert, abrechnen, abrechnenRamsch, listenPunkte */

export const FARBEN = ['c', 's', 'h', 'd'];
export const WERTE = ['7', '8', '9', 'Z', 'B', 'D', 'K', 'A'];
export const FARBNAME = { c: 'Kreuz', s: 'Pik', h: 'Herz', d: 'Karo' };
export const WERTNAME = { 7: 'Sieben', 8: 'Acht', 9: 'Neun', Z: 'Zehn', B: 'Bube', D: 'Dame', K: 'König', A: 'Ass' };
export const AUGEN = { A: 11, Z: 10, K: 4, D: 3, B: 2, 9: 0, 8: 0, 7: 0 };
export const GRUNDWERT = { c: 12, s: 11, h: 10, d: 9, grand: 24 };
export const NULLWERT = { null: 23, hand: 35, ouvert: 46, ouvertHand: 59 };

export const farbe = (k) => k[0];
export const wert = (k) => k[1];
export const augen = (karten) => karten.reduce((s, k) => s + AUGEN[wert(k)], 0);

export function neuesBlatt() {
  const b = [];
  for (const f of FARBEN) for (const w of WERTE) b.push(f + w);
  return b;
}
/* reproduzierbarer Zufall (für Tests): mulberry32 */
export function zufallsquelle(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function mischen(karten, rnd = Math.random) {
  const a = [...karten];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- Trumpf, Bedienen, Stich ---------- */
export function istTrumpf(k, spiel) {
  if (spiel.art === 'null') return false;
  if (wert(k) === 'B') return true;
  return spiel.art === 'farbe' && farbe(k) === spiel.trumpf;
}
/* Farbe, die bedient werden muss: 'T' für Trumpf, sonst die Kartenfarbe */
export const bedienfarbe = (k, spiel) => (istTrumpf(k, spiel) ? 'T' : farbe(k));

const FOLGE = ['7', '8', '9', 'D', 'K', 'Z', 'A'];              // Farbe ohne Buben: 7 < 8 < 9 < D < K < 10 < A
const FOLGE_NULL = ['7', '8', '9', 'Z', 'B', 'D', 'K', 'A'];     // Null: 7 8 9 10 B D K A
/* Stärke einer Karte innerhalb ihrer Bedienfarbe (höher = stärker) */
export function staerke(k, spiel) {
  if (spiel.art === 'null') return FOLGE_NULL.indexOf(wert(k));
  if (wert(k) === 'B') return 100 + (3 - FARBEN.indexOf(farbe(k)));   // Kreuz-Bube 103 … Karo-Bube 100
  return FOLGE.indexOf(wert(k));
}
export function erlaubt(hand, stich, spiel) {
  if (!stich.length) return [...hand];
  const fb = bedienfarbe(stich[0].karte, spiel);
  const gleich = hand.filter((k) => bedienfarbe(k, spiel) === fb);
  return gleich.length ? gleich : [...hand];
}
/* stich: [{ spieler, karte }] – gibt den Eintrag des Gewinners zurück */
export function stichGewinner(stich, spiel) {
  const trumpf = stich.filter((s) => bedienfarbe(s.karte, spiel) === 'T');
  const fb = bedienfarbe(stich[0].karte, spiel);
  const kandidaten = trumpf.length ? trumpf : stich.filter((s) => bedienfarbe(s.karte, spiel) === fb);
  return kandidaten.reduce((best, s) => (staerke(s.karte, spiel) > staerke(best.karte, spiel) ? s : best));
}

/* Hand sortieren: Buben, dann Trumpf, dann Farben (abwechselnd schwarz/rot), jeweils absteigend */
export function sortiere(hand, spiel = { art: 'grand' }) {
  const reihenfolge = spiel.art === 'farbe' ? [spiel.trumpf, ...['c', 'h', 's', 'd'].filter((f) => f !== spiel.trumpf)] : ['c', 'h', 's', 'd'];
  const rang = (k) => {
    if (spiel.art !== 'null' && wert(k) === 'B') return 1000 + staerke(k, spiel);
    return (4 - reihenfolge.indexOf(farbe(k))) * 100 + staerke(k, spiel);
  };
  return [...hand].sort((a, b) => rang(b) - rang(a));
}

/* ---------- Reizen und Spielwert ---------- */
export const REIZWERTE = (() => {
  const w = new Set(Object.values(NULLWERT));
  for (const g of [9, 10, 11, 12]) for (let m = 2; m <= 18; m++) w.add(g * m);
  for (let m = 2; m <= 11; m++) w.add(24 * m);
  return [...w].filter((x) => x >= 18).sort((a, b) => a - b);
})();
export const naechsterReizwert = (w) => REIZWERTE.find((x) => x > w);

/* Spitzen („mit“/„ohne“): zählt mit den Skatkarten; karten = alle 12 Karten des Alleinspielers */
export function spitzen(karten, spiel) {
  const folge = ['cB', 'sB', 'hB', 'dB'];
  if (spiel.art === 'farbe') for (const w of ['A', 'Z', 'K', 'D', '9', '8', '7']) folge.push(spiel.trumpf + w);
  const hat = (k) => karten.includes(k);
  const mit = hat(folge[0]);
  let n = 0;
  while (n < folge.length && hat(folge[n]) === mit) n++;
  return { mit, n };
}
export const grundwert = (spiel) => (spiel.art === 'grand' ? GRUNDWERT.grand : GRUNDWERT[spiel.trumpf]);
export function nullwert(spiel) {
  return spiel.ouvert ? (spiel.hand ? NULLWERT.ouvertHand : NULLWERT.ouvert) : (spiel.hand ? NULLWERT.hand : NULLWERT.null);
}
/* Ansagen gehören zusammen: Ouvert (Farbe/Grand) verlangt Hand und Schwarz, Schwarz schließt Schneider ein */
export function ansagenErgaenzen(spiel) {
  const s = { ...spiel };
  if (s.art === 'farbe' || s.art === 'grand') {
    if (s.ouvert) { s.hand = true; s.schwarzAngesagt = true; }
    if (s.schwarzAngesagt) s.schneiderAngesagt = true;
    if (!s.hand) { s.schneiderAngesagt = false; s.schwarzAngesagt = false; s.ouvert = false; }
  }
  return s;
}
/* Spielwert: Faktor = Spitzen + Spiel + Hand + Schneider + angesagt + Schwarz + angesagt + Ouvert */
export function spielwert(spiel, spitzenN, { schneider = false, schwarz = false } = {}) {
  if (spiel.art === 'null') return nullwert(spiel);
  const s = ansagenErgaenzen(spiel);
  const faktor = spitzenN + 1 + (s.hand ? 1 : 0) + (schneider || s.schneiderAngesagt ? 1 : 0) + (s.schneiderAngesagt ? 1 : 0)
    + (schwarz || s.schwarzAngesagt ? 1 : 0) + (s.schwarzAngesagt ? 1 : 0) + (s.ouvert ? 1 : 0);
  return grundwert(s) * faktor;
}
/* der kleinste mögliche Wert des Spiels, ohne Gewinnstufen (für „überreizt?“ vor dem Spiel) */
export const mindestwert = (spiel, karten12) => spielwert(spiel, spitzen(karten12, spiel).n);

/* Abrechnung eines Spiels.
   karten12 = Hand des Alleinspielers am Anfang + Skat (für Spitzen) · augenAllein = Augen inkl. Skat · sticheAllein = Anzahl
   Rückgabe: { gewonnen, wert (positiv), punkte (Liste: + Wert oder −2 × Wert), ueberreizt, schneider, schwarz, faktorText } */
export function abrechnen({ spiel, reizwert, karten12, augenAllein, sticheAllein }) {
  const s = ansagenErgaenzen(spiel);
  if (s.art === 'null') {
    let gewonnen = sticheAllein === 0;
    let w = nullwert(s);
    const ueberreizt = w < reizwert;
    if (ueberreizt) { gewonnen = false; w = Object.values(NULLWERT).sort((a, b) => a - b).find((x) => x >= reizwert) || reizwert; }
    return { gewonnen, wert: w, punkte: gewonnen ? w : -2 * w, ueberreizt, schneider: false, schwarz: false, faktorText: '' };
  }
  const sp = spitzen(karten12, s);
  const schneider = augenAllein >= 90 || augenAllein <= 30;
  const schwarz = sticheAllein === 10 || sticheAllein === 0;
  let gewonnen = augenAllein >= 61;
  if (s.schneiderAngesagt && augenAllein < 90) gewonnen = false;
  if (s.schwarzAngesagt && sticheAllein < 10) gewonnen = false;
  let w = spielwert(s, sp.n, { schneider, schwarz });
  const ueberreizt = w < reizwert;
  if (ueberreizt) { gewonnen = false; const g = grundwert(s); w = Math.ceil(reizwert / g) * g; }
  /* so, wie Skatspieler zählen: „mit 2, Spiel 3, Hand 4, Schneider 5 → 5 × 12 = 60“ */
  let z = sp.n;
  const teile = [`${sp.mit ? 'mit' : 'ohne'} ${sp.n}`, `Spiel ${++z}`];
  if (s.hand) teile.push(`Hand ${++z}`);
  if (schneider || s.schneiderAngesagt) teile.push(`Schneider ${++z}`);
  if (s.schneiderAngesagt) teile.push(`angesagt ${++z}`);
  if (schwarz || s.schwarzAngesagt) teile.push(`Schwarz ${++z}`);
  if (s.schwarzAngesagt) teile.push(`angesagt ${++z}`);
  if (s.ouvert) teile.push(`Ouvert ${++z}`);
  return { gewonnen, wert: w, punkte: gewonnen ? w : -2 * w, ueberreizt, schneider, schwarz, spitzen: sp, faktorText: `${teile.join(', ')} → ${z} × ${grundwert(s)}` };
}

/* Kontra, Re und Bock (Stammtisch-Regeln, im Spiel abschaltbar): jede Stufe verdoppelt den Spielwert.
   kontra: 0 = nichts, 1 = Kontra, 2 = Kontra und Re · bock: 1 = Spiel in einer Bockrunde */
export function verdoppeln(ergebnis, { kontra = 0, bock = 0 } = {}) {
  const f = 2 ** (kontra + bock);
  if (f === 1) return { ...ergebnis, faktor: 1 };
  const zusatz = [kontra >= 1 ? 'Kontra' : '', kontra >= 2 ? 'Re' : '', bock ? 'Bock' : ''].filter(Boolean).join(', ');
  const wert = ergebnis.wert * f;
  return { ...ergebnis, wert, punkte: ergebnis.gewonnen ? wert : -2 * wert, faktor: f, grundwertSpiel: ergebnis.wert,
    faktorText: `${ergebnis.faktorText ? `${ergebnis.faktorText} = ${ergebnis.wert} · ` : ''}${zusatz} × ${f}` };
}
/* Bockrunde: die nächsten 3 Spiele zählen doppelt – ausgelöst durch Kontra/Re, 60:60 oder Grand Hand */
export function bockAusloeser({ spiel, kontra = 0, augenAllein = -1 }) {
  const g = [];
  if (kontra >= 1) g.push(kontra >= 2 ? 'Re' : 'Kontra');
  if (spiel.art !== 'null' && spiel.art !== 'ramsch' && augenAllein === 60) g.push('60:60');
  if (spiel.art === 'grand' && spiel.hand) g.push('Grand Hand');
  return g;
}
export const BOCKSPIELE = 3;

/* Ramsch (alle haben gepasst): jeder für sich, nur Buben sind Trumpf, der Skat geht an den letzten Stich.
   Verlierer: die meisten Augen (bei Gleichstand alle mit den meisten), Minuspunkte = Augen; je „Jungfrau“
   (ein Spieler ohne Stich) verdoppelt. Durchmarsch (einer macht alle Stiche): +120 für ihn.
   augenJe/sticheJe: Arrays je Spieler (Skat schon beim Gewinner des letzten Stichs) */
export function abrechnenRamsch({ augenJe, sticheJe }) {
  const punkte = [0, 0, 0];
  const durch = sticheJe.findIndex((n) => n === 10);
  if (durch >= 0) { punkte[durch] = 120; return { punkte, durchmarsch: durch, verlierer: [], jungfrauen: 2 }; }
  const max = Math.max(...augenJe);
  const verlierer = augenJe.map((a, i) => (a === max ? i : -1)).filter((i) => i >= 0);
  const jungfrauen = sticheJe.filter((n) => n === 0).length;
  for (const v of verlierer) punkte[v] = -max * 2 ** jungfrauen;
  return { punkte, durchmarsch: -1, verlierer, jungfrauen };
}

/* Liste nach Seeger-Fabian (3 Spieler): Alleinspieler + Wert + 50 bzw. −2 × Wert − 50; verliert er,
   bekommen beide Gegenspieler je 40. Ramsch: nur die Minus- bzw. Pluspunkte. */
export function listenPunkte({ alleinspieler, ergebnis, ramsch }) {
  if (ramsch) return [...ramsch.punkte];
  const p = [0, 0, 0];
  p[alleinspieler] = ergebnis.gewonnen ? ergebnis.wert + 50 : -2 * ergebnis.wert - 50;
  if (!ergebnis.gewonnen) for (let i = 0; i < 3; i++) if (i !== alleinspieler) p[i] = 40;
  return p;
}

export function spielname(spiel) {
  if (!spiel) return '';
  if (spiel.art === 'ramsch') return 'Ramsch';
  const s = ansagenErgaenzen(spiel);
  let n = s.art === 'null' ? 'Null' : s.art === 'grand' ? 'Grand' : FARBNAME[s.trumpf];
  if (s.art === 'null') { if (s.ouvert) n += ' Ouvert'; if (s.hand) n += ' Hand'; return n; }
  if (s.hand) n += ' Hand';
  if (s.ouvert) n += ' Ouvert';
  else if (s.schwarzAngesagt) n += ', Schwarz angesagt';
  else if (s.schneiderAngesagt) n += ', Schneider angesagt';
  return n;
}
export const kartenname = (k) => `${FARBNAME[farbe(k)]}-${WERTNAME[wert(k)]}`;
