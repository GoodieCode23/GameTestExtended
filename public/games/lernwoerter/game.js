/* Lernwörter-Blasen – Spiellogik (Regeln: docs/GAME_STANDARD.md).

   Krake Klecks pustet Blasen unter Wasser. Vier Übungen mit den Lernwörtern aus woerter.js:
     🫧 Wort-Blasen         Wort anschauen und merken, dann aus Buchstaben-Blasen bauen (mit Groß/klein)
     🔍 Richtig geschrieben? die richtig geschriebene Wort-Blase antippen
     🧩 Lücken-Wort         die fehlende Merkstelle (h, ss, ä, ch …) antippen
     🔤 ABC-Ordnung         vier Wörter nach dem ABC antippen (wie auf dem Blatt nummerieren)
   Eine Runde: 8 Wörter (ABC: 5 Mal 4 Wörter). Bestenliste je Übung: Fehlversuche, bei Gleichstand die Zeit.
   Spielstand pro Spieler (saveKey): Sterne je Wort – Wörter mit wenig Sternen kommen öfter dran. */
import { startKit, createLoop, fitCanvas } from '../shared/kit/kit.js';
import { LISTEN } from './woerter.js';

const RUNDE = 8;            // Wörter je Runde
const ABC_RUNDE = 5;        // ABC: so viele Gruppen …
const ABC_GRUPPE = 4;       // … mit so vielen Wörtern
const SAVE_KEY = 'lernwoerter_v1';

const UEBUNGEN = [
  { id: 'blasen', emoji: '🫧', name: 'Wort-Blasen', info: 'Wort merken und aus Buchstaben bauen' },
  { id: 'richtig', emoji: '🔍', name: 'Richtig geschrieben?', info: 'Finde das richtige Wort' },
  { id: 'luecke', emoji: '🧩', name: 'Lücken-Wort', info: 'Was fehlt in der Lücke?' },
  { id: 'abc', emoji: '🔤', name: 'ABC-Ordnung', info: 'Wörter nach dem ABC ordnen' },
];

const $ = (id) => document.getElementById(id);
const btn = (a) => document.querySelector(`[data-action="${a}"]`);
const canvas = $('szene');
const ctx = canvas.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mischen = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const abcVergleich = (a, b) => a.localeCompare(b, 'de', { sensitivity: 'base' });
const feineMaus = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Kit: Leiste, Pause, Ton, Drehen-Hinweis, Speicher ---------- */
const kit = startKit({
  key: 'lernwoerter',
  orientation: 'any',
  saveKey: 'lernwoerter_v1',
  pause: () => loop.pause(),
  resume: () => loop.resume(),
  pauseButtons: [{ label: '↩ Andere Übung', action: () => zumMenue() }],
});
const { input, sound, storage } = kit;

/* ---------- Spielstand: Sterne je Wort ---------- */
let stand = storage.loadProgress();
if (!stand || typeof stand !== 'object' || !stand.woerter) stand = { v: 1, woerter: {}, liste: null };
const sterne = (w) => Math.min(3, stand.woerter[w]?.gut || 0);
function merkeWort(w, ohneFehler) {
  const e = stand.woerter[w] || (stand.woerter[w] = { gut: 0, mal: 0 });
  e.mal++;
  if (ohneFehler) e.gut++;
}
const speichern = () => storage.saveProgress(stand);

/* ---------- Wörter ---------- */
function liste() {
  if (S.liste === 'alle') return LISTEN.flatMap((l) => l.woerter);
  return (LISTEN.find((l) => l.id === S.liste) || LISTEN[LISTEN.length - 1]).woerter;
}
/* Merkstellen eines Wortes (Zeichen-Positionen) aus den Lückenwörtern */
function merkstellen(wort) {
  const set = new Set();
  for (const [muster] of wort.luecken || []) {
    const a = muster.indexOf('[');
    const b = muster.indexOf(']');
    for (let i = a; i < b - 1; i++) set.add(i);
  }
  return set;
}
/* Wörter für eine Runde: die mit wenig Sternen zuerst, etwas Zufall dabei */
function ziehen(n) {
  const pool = liste();
  return mischen(pool.map((w) => ({ w, k: sterne(w.w) + Math.random() * 1.6 })).sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.w));
}
/* Ablenk-Buchstaben für Wort-Blasen: typische Verwechslungen, dazu der erste Buchstabe in der anderen Schreibung */
function ablenker(w) {
  const raus = new Set();
  const erster = w[0];
  raus.add(erster === erster.toUpperCase() ? erster.toLowerCase() : erster.toUpperCase());
  const paare = [['ä', 'e'], ['ü', 'u'], ['ö', 'o'], ['v', 'f'], ['ss', 'ß'], ['h', 'e'], ['z', 's'], ['ch', 'g'], ['eu', 'ä'], ['ie', 'i'], ['d', 't'], ['b', 'p'], ['g', 'k']];
  for (const [a, b] of mischen(paare)) if (w.includes(a) && raus.size < 3) raus.add(b.length === 1 ? b : b[0]);
  for (const f of mischen(['e', 'n', 'r', 's', 't', 'i', 'a'])) if (raus.size < 3) raus.add(f);
  return [...raus].slice(0, 3);
}

function aufgabenBauen(modus) {
  if (modus === 'abc') {
    const pool = liste();
    const gruppen = [];
    for (let g = 0; g < ABC_RUNDE; g++) {
      let woerter;
      for (let versuch = 0; versuch < 30; versuch++) {
        woerter = mischen(pool).slice(0, Math.min(ABC_GRUPPE, pool.length)).map((x) => x.w);
        /* Zwei gleiche Anfänge machen es spannender – manchmal erzwingen, wenn möglich */
        const anfaenge = new Set(woerter.map((w) => w[0].toLowerCase()));
        if (g % 2 === 0 || anfaenge.size < woerter.length || versuch > 20) break;
      }
      gruppen.push({ typ: 'abc', woerter, loesung: [...woerter].sort(abcVergleich) });
    }
    return gruppen;
  }
  return ziehen(RUNDE).map((wort) => {
    if (modus === 'blasen') return { typ: 'blasen', wort, loesung: [...wort.w].filter((c) => c !== ' ') };
    if (modus === 'richtig') return { typ: 'richtig', wort, optionen: mischen([wort.w, ...mischen(wort.falsch).slice(0, 2)]), loesung: [wort.w] };
    const [muster, ...optionen] = wort.luecken[Math.floor(Math.random() * wort.luecken.length)];
    const a = muster.indexOf('[');
    const b = muster.indexOf(']');
    return { typ: 'luecke', wort, vorne: muster.slice(0, a), hinten: muster.slice(b + 1), optionen: mischen(optionen), loesung: [optionen[0]] };
  });
}

/* ---------- Zustand ---------- */
const S = {
  phase: 'menu',        // menu | merken | bauen | geloest | ende
  modus: 'blasen',
  liste: stand.liste && (stand.liste === 'alle' || LISTEN.some((l) => l.id === stand.liste)) ? stand.liste : LISTEN[LISTEN.length - 1].id,
  aufgaben: [],
  idx: 0,
  pos: 0,               // nächster Buchstabe / nächstes Wort
  fehler: 0,            // Fehlversuche der Runde
  fehlerHier: 0,        // Fehlversuche an dieser Stelle (ab 2: Tipp)
  fehlerWort: 0,        // Fehlversuche bei diesem Wort
  schwer: [],           // Wörter mit Fehlern (Ende: „Übe noch“)
  sekunden: 0,
  spicken: 0,           // Restzeit „Spicken“
  zeit: 0,
  laune: 'ruhig', launeZeit: 0,
};
let blasen = [];        // Spiel-Blasen
let partikel = [];
let flieger = [];
let deko = null;        // Hintergrund: Fische, Seegras, kleine Blasen
let view = { width: 1, height: 1, dpr: 1 };
let hinter = null;      // vorgezeichneter Hintergrund (Verlauf, Felsen, Sand)
const aufgabe = () => S.aufgaben[S.idx];

/* ---------- Schleife ---------- */
const loop = createLoop({ update, render });

function update(dt) {
  S.zeit += dt;
  if (S.phase === 'merken' || S.phase === 'bauen' || S.phase === 'geloest') S.sekunden += dt;
  if (S.launeZeit > 0 && (S.launeZeit -= dt) <= 0) S.laune = 'ruhig';
  if (S.spicken > 0 && (S.spicken -= dt) <= 0 && S.phase === 'bauen') zeigeWort();
  for (const b of blasen) {
    b.alter += dt;
    const t = clamp((b.alter - b.verz) / 0.7, 0, 1);
    const e = 1 - (1 - t) ** 3;
    b.x = b.sx + (b.zx - b.sx) * e;
    b.y = b.sy + (b.zy - b.sy) * e + Math.sin(S.zeit * 1.6 + b.phase) * b.r * 0.07 * e;
    b.wackeln = Math.max(0, b.wackeln - dt * 2.2);
    if (b.weg) b.weg += dt;
  }
  blasen = blasen.filter((b) => !b.weg || b.weg < 0.25);
  for (const p of partikel) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 40 * dt; }
  partikel = partikel.filter((p) => p.t < p.dauer);
  for (const f of flieger) f.t += dt;
  flieger = flieger.filter((f) => f.t < f.dauer);
  if (deko) {
    for (const f of deko.fische) { f.x += f.v * dt; if (f.v > 0 ? f.x > 1.15 : f.x < -0.15) { f.x = f.v > 0 ? -0.15 : 1.15; f.y = rnd(0.2, 0.7); } }
    for (const k of deko.blaeschen) { k.y -= k.v * dt; k.x += Math.sin(S.zeit * 2 + k.p) * 0.0006; if (k.y < -0.02) { k.y = 1.02; k.x = rnd(0, 1); } }
  }
}

/* ---------- Zeichnen ---------- */
function neuerHintergrund() {
  const { width: W, height: H, dpr } = view;
  hinter = document.createElement('canvas');
  hinter.width = Math.round(W * dpr);
  hinter.height = Math.round(H * dpr);
  const c = hinter.getContext('2d');
  c.scale(dpr, dpr);
  const wasser = c.createLinearGradient(0, 0, 0, H);
  wasser.addColorStop(0, '#8fdcf7');
  wasser.addColorStop(0.35, '#3fa4dd');
  wasser.addColorStop(1, '#155a9e');
  c.fillStyle = wasser;
  c.fillRect(0, 0, W, H);
  /* Felsen weit hinten */
  for (const [farbe, hoehe, phase] of [['rgba(16,70,130,.45)', 0.78, 0.3], ['rgba(12,58,112,.55)', 0.84, 2.1]]) {
    c.fillStyle = farbe;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W + 10; x += W / 30) c.lineTo(x, H * hoehe - Math.abs(Math.sin(x / W * 7 + phase)) * H * 0.07 - Math.sin(x / W * 3 + phase) * H * 0.03);
    c.lineTo(W, H);
    c.fill();
  }
  /* Sand mit Licht */
  const sandY = H * 0.9;
  const sand = c.createLinearGradient(0, sandY - H * 0.04, 0, H);
  sand.addColorStop(0, '#f7e3a8');
  sand.addColorStop(1, '#d6ac5e');
  c.fillStyle = sand;
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W + 10; x += W / 40) c.lineTo(x, sandY - Math.sin(x / W * 5) * H * 0.018);
  c.lineTo(W, H);
  c.fill();
  /* Muscheln und Steine im Sand */
  const s = Math.min(W, H);
  const zufall = (i) => (Math.sin(i * 91.7) * 43758.5) % 1;
  for (let i = 0; i < 9; i++) {
    const x = Math.abs(zufall(i + 1)) * W;
    const y = sandY + H * 0.03 + Math.abs(zufall(i + 7)) * (H - sandY - H * 0.04);
    if (i % 3 === 0) seestern(c, x, y, s * 0.022, i);
    else { c.fillStyle = i % 2 ? 'rgba(150,110,60,.5)' : 'rgba(255,240,220,.8)'; c.beginPath(); c.ellipse(x, y, s * 0.014, s * 0.008, 0, 0, Math.PI * 2); c.fill(); }
  }
}

function seestern(c, x, y, r, dreh) {
  c.save();
  c.translate(x, y);
  c.rotate(dreh);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
  const g = c.createRadialGradient(-r * 0.2, -r * 0.2, 0, 0, 0, r);
  g.addColorStop(0, '#ffb38a');
  g.addColorStop(1, '#f2603f');
  c.fillStyle = g;
  c.fill();
  c.restore();
}

function neueDeko() {
  deko = {
    fische: Array.from({ length: 4 }, (_, i) => ({ x: rnd(0, 1), y: rnd(0.2, 0.72), v: (i % 2 ? -1 : 1) * rnd(0.015, 0.035), g: rnd(0.6, 1.1), farbe: ['#ffd166', '#ff8fab', '#80ed99', '#ffb05c'][i] })),
    blaeschen: Array.from({ length: 22 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), r: rnd(1.5, 4), v: rnd(0.03, 0.08), p: rnd(0, 6) })),
    gras: Array.from({ length: 9 }, (_, i) => ({ x: (i + rnd(0.1, 0.9)) / 9, h: rnd(0.12, 0.26), p: rnd(0, 6), farbe: i % 2 ? '#2fb47a' : '#4cc38a' })),
  };
}

function render() {
  const { width: W, height: H } = view;
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  if (hinter) ctx.drawImage(hinter, 0, 0, W, H);
  const s = Math.min(W, H);

  /* Lichtstrahlen von oben */
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = W * (0.1 + i * 0.22) + Math.sin(S.zeit * 0.3 + i) * W * 0.04;
    const breite = W * (0.05 + (i % 2) * 0.03);
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.85);
    g.addColorStop(0, 'rgba(255,255,255,.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - breite * 0.3, 0);
    ctx.lineTo(x + breite * 0.3, 0);
    ctx.lineTo(x + breite * 1.6 + W * 0.05, H * 0.85);
    ctx.lineTo(x + breite * 0.2 + W * 0.05, H * 0.85);
    ctx.fill();
  }
  ctx.restore();

  if (deko) {
    /* Fische im Hintergrund */
    for (const f of deko.fische) fisch(f.x * W, f.y * H, s * 0.035 * f.g, f.v > 0 ? 1 : -1, f.farbe);
    /* Seegras wiegt sich */
    for (const g of deko.gras) {
      const x = g.x * W;
      const y0 = H * 0.92;
      const h = g.h * H;
      const wind = Math.sin(S.zeit * 0.9 + g.p) * s * 0.03;
      ctx.strokeStyle = g.farbe;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(5, s * 0.016);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.quadraticCurveTo(x - wind, y0 - h * 0.5, x + wind, y0 - h);
      ctx.stroke();
    }
    /* kleine Blasen */
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    for (const k of deko.blaeschen) { ctx.beginPath(); ctx.arc(k.x * W, k.y * H, k.r, 0, Math.PI * 2); ctx.fill(); }
  }

  krake();

  /* Spiel-Blasen */
  const tipp = S.fehlerHier >= 2 && S.phase === 'bauen' ? erwartet() : null;
  blasen.forEach((b, i) => blase(b, tipp != null && b.text === tipp && !b.weg && !b.aus, i));

  for (const p of partikel) {
    const a = 1 - p.t / p.dauer;
    ctx.fillStyle = p.farbe.replace('A', a.toFixed(2));
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + a * 0.4), 0, Math.PI * 2); ctx.fill();
  }
  /* Buchstaben fliegen zur Tafel */
  for (const f of flieger) {
    const t = f.t / f.dauer;
    const e = t * t * (3 - 2 * t);
    const x = f.x0 + (f.x1 - f.x0) * e;
    const y = f.y0 + (f.y1 - f.y0) * e - Math.sin(t * Math.PI) * 40;
    ctx.globalAlpha = 1 - t * 0.6;
    ctx.fillStyle = '#16324f';
    ctx.font = `900 ${f.gr * (1 - t * 0.3)}px ${schrift}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.text, x, y);
    ctx.globalAlpha = 1;
  }
}
const schrift = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function fisch(x, y, s, dir, farbe) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = farbe;
  ctx.beginPath();
  ctx.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2);
  ctx.moveTo(-s * 0.8, 0);
  ctx.lineTo(-s * 1.5, -s * 0.5 + Math.sin(S.zeit * 8 + x) * s * 0.1);
  ctx.lineTo(-s * 1.5, s * 0.5 + Math.sin(S.zeit * 8 + x) * s * 0.1);
  ctx.fill();
  ctx.fillStyle = '#16324f';
  ctx.beginPath(); ctx.arc(s * 0.5, -s * 0.12, s * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* Krake Klecks: unten links, pustet die Blasen, freut sich und wundert sich */
function krakePos() {
  const { width: W, height: H } = view;
  const s = clamp(Math.min(W, H) * 0.2, 70, 150);
  return { x: Math.max(s * 0.75, W * 0.1), y: H - s * 0.75, s };
}
function krake() {
  const { x, y: y0, s } = krakePos();
  const froh = S.laune === 'froh';
  const hmm = S.laune === 'hmm';
  const hopp = froh ? Math.abs(Math.sin(S.launeZeit * 9)) * s * 0.12 : 0;
  const y = y0 - hopp + Math.sin(S.zeit * 1.5) * s * 0.03;
  ctx.save();
  ctx.translate(x, y);
  if (hmm) ctx.rotate(Math.sin(S.launeZeit * 14) * 0.06 - 0.08);
  /* Schatten */
  ctx.fillStyle = 'rgba(40,40,80,.22)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.62 + hopp, s * 0.55, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  /* Arme */
  for (let i = 0; i < 6; i++) {
    const ax = (-0.42 + i * 0.17) * s;
    const w = Math.sin(S.zeit * 3 + i * 1.1) * s * 0.08;
    ctx.strokeStyle = '#c457b8';
    ctx.lineWidth = s * 0.13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, s * 0.1);
    ctx.quadraticCurveTo(ax * 1.3 + w, s * 0.4, ax * 1.5 - w, s * 0.58);
    ctx.stroke();
  }
  /* Kopf mit Licht von oben links */
  const g = ctx.createRadialGradient(-s * 0.18, -s * 0.3, s * 0.05, 0, -s * 0.05, s * 0.6);
  g.addColorStop(0, '#f7a8ec');
  g.addColorStop(1, '#b0469f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.08, s * 0.48, s * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.32, s * 0.12, s * 0.07, -0.5, 0, Math.PI * 2); ctx.fill();
  /* Augen, blinzeln ab und zu */
  const zu = (S.zeit % 4) < 0.12;
  for (const ex of [-0.17, 0.17]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(ex * s, -s * 0.08, s * 0.11, zu ? s * 0.015 : s * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    if (!zu) {
      ctx.fillStyle = '#16324f';
      const blick = hmm ? -0.03 : 0.02;
      ctx.beginPath(); ctx.arc(ex * s + s * 0.03, -s * 0.06 + blick * s, s * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex * s + s * 0.05, -s * 0.09, s * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  }
  /* Bäckchen */
  ctx.fillStyle = 'rgba(255,120,150,.45)';
  ctx.beginPath(); ctx.ellipse(-s * 0.3, s * 0.07, s * 0.07, s * 0.04, 0, 0, Math.PI * 2); ctx.ellipse(s * 0.3, s * 0.07, s * 0.07, s * 0.04, 0, 0, Math.PI * 2); ctx.fill();
  /* Mund */
  ctx.strokeStyle = '#5a1f52';
  ctx.lineWidth = s * 0.035;
  ctx.beginPath();
  if (hmm) ctx.arc(0, s * 0.13, s * 0.045, 0, Math.PI * 2);
  else if (froh) ctx.arc(0, s * 0.06, s * 0.12, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(0, s * 0.08, s * 0.08, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function blase(b, leuchten, i) {
  const wack = b.wackeln > 0 ? Math.sin(b.wackeln * 40) * b.wackeln * 8 : 0;
  const x = b.x + wack;
  const y = b.y;
  const auf = b.weg ? 1 + b.weg * 2 : 1;
  ctx.save();
  ctx.globalAlpha = (b.weg ? 1 - b.weg / 0.25 : 1) * (b.aus ? 0.4 : 1) * clamp((b.alter - b.verz) * 4, 0, 1);
  ctx.translate(x, y);
  ctx.scale(auf, auf);
  const w = b.form === 'kapsel' ? b.w / 2 : b.r;
  const h = b.form === 'kapsel' ? b.h / 2 : b.r;
  if (leuchten) {
    const p = 0.6 + Math.sin(S.zeit * 6) * 0.4;
    const glow = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.5, 0, 0, Math.max(w, h) * 1.5);
    glow.addColorStop(0, `rgba(255,214,102,${0.75 * p})`);
    glow.addColorStop(1, 'rgba(255,214,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(0, 0, w * 1.5, h * 1.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  form(b, w, h);
  const g = ctx.createRadialGradient(-w * 0.35, -h * 0.4, Math.min(w, h) * 0.1, 0, 0, Math.max(w, h) * 1.05);
  g.addColorStop(0, 'rgba(255,255,255,.98)');
  g.addColorStop(0.55, b.falsch > 0 ? `rgba(255,${200 - b.falsch * 60},${200 - b.falsch * 60},.92)` : 'rgba(225,245,255,.9)');
  g.addColorStop(1, 'rgba(120,200,240,.85)');
  ctx.fillStyle = g;
  ctx.shadowColor = 'rgba(8,40,80,.35)';
  ctx.shadowBlur = h * 0.35;
  ctx.shadowOffsetY = h * 0.12;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(2.5, h * 0.07);
  ctx.strokeStyle = 'rgba(255,255,255,.95)';
  ctx.stroke();
  /* Glanzpunkt */
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.ellipse(-w * 0.55 + Math.min(w, h) * 0.2, -h * 0.5, Math.min(w, h) * 0.2, h * 0.11, -0.6, 0, Math.PI * 2); ctx.fill();
  /* Text */
  ctx.fillStyle = '#16324f';
  ctx.font = `900 ${b.gr}px ${schrift}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.text, 0, h * 0.06);
  if (feineMaus && b.nummer) {
    ctx.font = `900 ${Math.round(b.gr * 0.5)}px ${schrift}`;
    ctx.fillStyle = 'rgba(22,50,79,.55)';
    ctx.fillText(String(b.nummer), -w + h * 0.45, -h * 0.55);
  }
  ctx.restore();
}
function form(b, w, h) {
  ctx.beginPath();
  if (b.form === 'kapsel') {
    const r = h;
    ctx.moveTo(-w + r, -h);
    ctx.lineTo(w - r, -h);
    ctx.arc(w - r, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(-w + r, h);
    ctx.arc(-w + r, 0, r, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
  } else ctx.arc(0, 0, w, 0, Math.PI * 2);
}

/* ---------- Blasen anordnen ---------- */
function flaeche() {
  const { width: W, height: H } = view;
  const tafel = $('tafel').getBoundingClientRect();
  const oben = (tafel.height ? tafel.bottom : H * 0.25) + 12;
  const unten = H - Math.max(14, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gt-bottom')) || 14);
  /* quer: Platz für Krake Klecks unten links lassen */
  const k = krakePos();
  const links = W > H * 1.3 ? k.x + k.s * 0.55 : 12;
  return { x: links, y: oben, w: W - links - 12, h: Math.max(80, unten - oben) };
}

function blasenSetzen(texte, art) {
  const A = flaeche();
  const k = krakePos();
  const items = texte.map((text, i) => ({ text, i }));
  blasen = [];
  if (art === 'kreis') {
    const n = items.length;
    let d = 96;
    let cols = 1;
    let rows = 1;
    for (; d >= 40; d -= 2) {
      const gap = d * 0.2;
      cols = Math.floor((A.w + gap) / (d + gap));
      rows = Math.floor((A.h + gap) / (d + gap));
      if (cols * rows >= n) break;
    }
    cols = Math.min(cols, n);
    rows = Math.ceil(n / cols);
    const cw = A.w / cols;
    const ch = Math.min(A.h / rows, d * 1.7);
    const y0 = A.y + (A.h - ch * rows) / 2;
    const zellen = mischen(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n);
    items.forEach((it, j) => {
      const z = zellen[j];
      const cx = A.x + (z % cols + 0.5) * cw + rnd(-1, 1) * Math.max(0, cw - d) * 0.3;
      const cy = y0 + (Math.floor(z / cols) + 0.5) * ch + rnd(-1, 1) * Math.max(0, ch - d) * 0.3;
      blasen.push(neueBlase(it.text, 'kreis', cx, cy, { r: d / 2, gr: Math.round(d * 0.5) }, k, j));
    });
    return;
  }
  /* Kapseln für Wörter: in Reihen, so groß wie möglich */
  let gr = clamp(Math.min(view.width, view.height) * 0.06, 20, 34);
  let reihen;
  for (; gr >= 15; gr -= 1) {
    ctx.font = `900 ${gr}px ${schrift}`;
    const ws = items.map((it) => ctx.measureText(it.text).width + gr * 1.9);
    const h = gr * 2.3;
    const gap = gr * 0.8;
    reihen = [[]];
    let breite = 0;
    ws.forEach((w, i) => {
      if (breite + w > A.w && reihen[reihen.length - 1].length) { reihen.push([]); breite = 0; }
      reihen[reihen.length - 1].push({ ...items[i], w, h });
      breite += w + gap;
    });
    if (reihen.length * (h + gap) <= A.h && Math.max(...ws) <= A.w) break;
  }
  const h = gr * 2.3;
  const gapY = Math.min(gr * 1.6, (A.h - reihen.length * h) / (reihen.length + 1));
  const y0 = A.y + (A.h - (reihen.length * h + (reihen.length - 1) * gapY)) / 2;
  let j = 0;
  reihen.forEach((reihe, ri) => {
    const summe = reihe.reduce((a, r) => a + r.w, 0);
    const gapX = Math.min(gr * 2, (A.w - summe) / (reihe.length + 1));
    let x = A.x + (A.w - summe - gapX * (reihe.length - 1)) / 2;
    for (const it of reihe) {
      const cy = y0 + ri * (h + gapY) + h / 2 + rnd(-1, 1) * gr * 0.2;
      blasen.push(neueBlase(it.text, 'kapsel', x + it.w / 2, cy, { w: it.w, h: it.h, r: it.h / 2, gr: Math.round(gr) }, k, j++));
      x += it.w + gapX;
    }
  });
  blasen.forEach((b, n) => { b.nummer = n + 1; });
}

function neueBlase(text, art, zx, zy, mass, k, j) {
  return { text, form: art, ...mass, zx, zy, sx: k.x + k.s * 0.1, sy: k.y - k.s * 0.2, x: k.x, y: k.y, alter: 0, verz: j * 0.05, phase: rnd(0, 6), wackeln: 0, falsch: 0, weg: 0, aus: false };
}

function blaseBei(px, py) {
  let beste = null;
  let abst = Infinity;
  for (const b of blasen) {
    if (b.weg || b.aus) continue;
    let d;
    if (b.form === 'kapsel') {
      const dx = Math.max(0, Math.abs(px - b.x) - b.w / 2 + b.h / 2);
      const dy = Math.abs(py - b.y);
      d = Math.hypot(dx, dy) - b.h / 2;
    } else d = Math.hypot(px - b.x, py - b.y) - b.r;
    if (d < Math.max(8, 30 - (b.r || 20)) && d < abst) { abst = d; beste = b; }
  }
  return beste;
}

function platzen(b, farbe = 'rgba(255,255,255,A)') {
  b.weg = 0.0001;
  const n = 12;
  const rad = b.form === 'kapsel' ? b.h / 2 : b.r;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    partikel.push({ x: b.x + Math.cos(a) * rad, y: b.y + Math.sin(a) * rad, vx: Math.cos(a) * rnd(60, 140), vy: Math.sin(a) * rnd(60, 140), r: rnd(2, 5), t: 0, dauer: rnd(0.35, 0.6), farbe });
  }
}

/* ---------- Tafel ---------- */
function tafelKnoepfe({ gemerkt = false, spicken = false, weiter = false, vorlesen = false } = {}) {
  btn('gemerkt').hidden = !gemerkt;
  btn('spicken').hidden = !spicken;
  btn('weiter').hidden = !weiter;
  btn('vorlesen').hidden = !(vorlesen && 'speechSynthesis' in window);
}
function wortGroesse(laenge) {
  const breite = $('tafel').clientWidth - 30;
  const max = innerHeight < 500 ? 32 : 44;
  return Math.max(18, Math.min(max, breite / (laenge * 0.68)));
}
function wortHtml(text, marks) {
  return [...text].map((c, i) => (c === ' ' ? '<span class="lw-gap"></span>' : `<span${marks.has(i) ? ' class="lw-mark"' : ''}>${esc(c)}</span>`)).join('');
}
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* Wort-Anzeige für die aktuelle Aufgabe */
function zeigeWort() {
  const a = aufgabe();
  const el = $('wort');
  el.className = 'lw-wort';
  $('abc').hidden = true;
  el.hidden = false;
  if (a.typ === 'abc') {
    el.hidden = true;
    const abc = $('abc');
    abc.hidden = false;
    abc.innerHTML = a.loesung.map((w, i) => `<span class="${i < S.pos ? 'lw-voll' : ''}">${i + 1}. ${i < S.pos ? esc(w) : ''}</span>`).join('');
    return;
  }
  const w = a.wort.w;
  el.style.fontSize = `${wortGroesse(w.length + (a.typ === 'luecke' ? 1 : 0))}px`;
  if (S.phase === 'merken' || S.spicken > 0 || S.phase === 'geloest') {
    el.innerHTML = wortHtml(w, S.phase === 'geloest' && a.typ === 'richtig' ? new Set() : merkstellen(a.wort));
    if (S.phase === 'geloest') el.classList.add('lw-geloest');
    if (S.spicken > 0) el.classList.add('lw-spicken');
    return;
  }
  if (a.typ === 'blasen') {
    let n = 0;
    el.innerHTML = [...w].map((c) => {
      if (c === ' ') return '<span class="lw-gap"></span>';
      const i = n++;
      const cls = i < S.pos ? 'lw-slot lw-voll' : i === S.pos ? 'lw-slot lw-jetzt' : 'lw-slot';
      return `<span class="${cls}">${i < S.pos ? esc(c) : '&nbsp;'}</span>`;
    }).join('');
  } else if (a.typ === 'luecke') {
    el.innerHTML = `${wortHtml(a.vorne, new Set())}<span class="lw-luecke">?</span>${wortHtml(a.hinten, new Set())}`;
  } else {
    el.innerHTML = '<span>❓</span>';
  }
}

function rueckmeldung(text) { $('rueckmeldung').textContent = text; }

/* ---------- Ablauf ---------- */
function setPhase(phase) {
  S.phase = phase;
  const spiel = phase === 'merken' || phase === 'bauen' || phase === 'geloest';
  kit.setState(phase === 'menu' ? 'menu' : phase === 'ende' ? 'end' : 'play');
  loop.setMaxFps(spiel ? 0 : 15);
  $('hud').hidden = !spiel;
  $('tafel').hidden = !spiel;
}

function laune(art, t = 1.1) { S.laune = art; S.launeZeit = t; }

function starten(modus = S.modus) {
  S.modus = modus;
  Object.assign(S, { aufgaben: aufgabenBauen(modus), idx: 0, fehler: 0, sekunden: 0, schwer: [] });
  kit.show(null);
  naechsteAufgabe();
}

function naechsteAufgabe() {
  const a = aufgabe();
  Object.assign(S, { pos: 0, fehlerHier: 0, fehlerWort: 0, spicken: 0 });
  blasen = [];
  flieger = [];
  const u = UEBUNGEN.find((x) => x.id === S.modus);
  $('fortschritt').textContent = `${u.emoji} ${S.idx + 1} / ${S.aufgaben.length}`;
  rueckmeldung('');
  if (a.typ === 'blasen') {
    setPhase('merken');
    $('auftrag').textContent = 'Schau dir das Wort genau an. Merk es dir!';
    tafelKnoepfe({ gemerkt: true, vorlesen: true });
    zeigeWort();
    btn('gemerkt').focus({ preventScroll: true, focusVisible: false });
    return;
  }
  setPhase('bauen');
  $('auftrag').textContent = a.typ === 'richtig' ? 'Welches Wort ist richtig geschrieben?'
    : a.typ === 'luecke' ? 'Was gehört in die Lücke?' : 'Tippe die Wörter nach dem ABC an.';
  tafelKnoepfe({ vorlesen: a.typ !== 'abc' });
  zeigeWort();
  requestAnimationFrame(() => blasenSetzen(a.typ === 'abc' ? mischen(a.woerter) : a.optionen, 'kapsel'));
}

function gemerkt() {
  if (S.phase !== 'merken') return;
  const a = aufgabe();
  setPhase('bauen');
  $('auftrag').textContent = 'Baue das Wort aus den Blasen!';
  tafelKnoepfe({ spicken: true, vorlesen: true });
  zeigeWort();
  const texte = mischen([...a.loesung, ...ablenker(a.wort.w)]);
  requestAnimationFrame(() => blasenSetzen(texte, 'kreis'));
}

function spicken() {
  if (S.phase !== 'bauen' || aufgabe().typ !== 'blasen' || S.spicken > 0) return;
  S.fehler++;
  S.fehlerWort++;
  S.spicken = 1.6;
  rueckmeldung('👀 Kurz spicken – das zählt als ein Fehlversuch.');
  zeigeWort();
}

/* richtiger Text für die nächste Stelle */
function erwartet() {
  const a = aufgabe();
  return a ? a.loesung[S.pos] : null;
}

function tippen(b) {
  if (S.phase !== 'bauen' || !b || b.weg || b.aus) return;
  const a = aufgabe();
  const soll = erwartet();
  if (b.text === soll) {
    sound.beep(520 + S.pos * 40, 0.09, 'sine', 0.16);
    platzen(b);
    if (a.typ === 'blasen') {
      const slot = $('wort').querySelectorAll('.lw-slot')[S.pos];
      if (slot) {
        const r = slot.getBoundingClientRect();
        flieger.push({ text: b.text, x0: b.x, y0: b.y, x1: r.left + r.width / 2, y1: r.top + r.height / 2, gr: b.gr, t: 0, dauer: 0.3 });
      }
    }
    S.pos++;
    S.fehlerHier = 0;
    if (S.pos < a.loesung.length) {
      if (a.typ === 'abc') rueckmeldung(S.pos === 1 ? '👍 Gut! Und welches Wort kommt danach?' : '👍 Weiter so!');
      else if (S.spicken <= 0) rueckmeldung('');
      zeigeWort();
      return;
    }
    return geloest();
  }
  /* falsch: freundlich, neuer Versuch */
  S.fehler++;
  S.fehlerWort++;
  S.fehlerHier++;
  b.wackeln = 1;
  b.falsch = Math.min(2, b.falsch + 1);
  sound.falsch();
  laune('hmm');
  if (a.typ === 'richtig' || a.typ === 'luecke') { b.aus = true; }
  rueckmeldung(hinweis(a, b.text, soll));
}

function hinweis(a, ist, soll) {
  const tipp = S.fehlerHier >= 2 ? ' Die leuchtende Blase hilft dir.' : '';
  if (a.typ === 'blasen') {
    if (ist.toLowerCase() === soll.toLowerCase()) {
      return soll === soll.toUpperCase() ? '🤔 Fast! Dieses Wort schreibt man groß.' : '🤔 Fast! Dieses Wort schreibt man klein.';
    }
    return `🤔 Noch nicht. Welcher Buchstabe kommt jetzt?${tipp}`;
  }
  if (a.typ === 'abc') {
    const naechstes = a.loesung[S.pos];
    const gleich = ist[0].toLowerCase() === naechstes[0].toLowerCase();
    return gleich ? `🤔 Gleicher Anfang! Schau auf den nächsten Buchstaben.${tipp}` : `🤔 Noch nicht. Welcher Anfangsbuchstabe kommt im ABC zuerst?${tipp}`;
  }
  if (a.typ === 'luecke') return '🤔 Noch nicht. Sprich das Wort ganz langsam. Versuch es noch einmal!';
  return '🤔 Noch nicht ganz. Schau genau hin und versuch es noch einmal!';
}

function geloest() {
  const a = aufgabe();
  setPhase('geloest');
  laune('froh', 1.4);
  sound.richtig();
  for (const b of blasen) if (!b.weg) platzen(b, 'rgba(180,240,255,A)');
  if (a.typ === 'abc') {
    S.pos = a.loesung.length;
    zeigeWort();
    rueckmeldung(S.fehlerWort ? '✅ Richtig sortiert!' : '✅ Super! Alles richtig sortiert!');
  } else {
    merkeWort(a.wort.w, S.fehlerWort === 0);
    if (S.fehlerWort) S.schwer.push(a.wort.w);
    zeigeWort();
    rueckmeldung(`✅ ${S.fehlerWort ? 'Richtig!' : 'Super!'} ${a.wort.tipp}`);
  }
  tafelKnoepfe({ weiter: true });
  btn('weiter').focus({ preventScroll: true, focusVisible: false });
}

function weiter() {
  if (S.phase !== 'geloest') return;
  if (S.idx + 1 < S.aufgaben.length) { S.idx++; naechsteAufgabe(); return; }
  beenden();
}

async function beenden() {
  const sekunden = Math.round(S.sekunden);
  const variante = S.modus;
  blasen = [];
  setPhase('ende');
  speichern();
  const zahl = S.fehler === 0 ? 3 : S.fehler <= 3 ? 2 : 1;
  $('ende-sterne').textContent = '⭐'.repeat(zahl) + '☆'.repeat(3 - zahl);
  const u = UEBUNGEN.find((x) => x.id === variante);
  $('ende-text').textContent = S.fehler === 0 ? `${u.name}: alles ohne Fehler. Klasse!` : `${u.name}: Du hast alle Aufgaben geschafft. Super gemacht!`;
  $('ergebnis').textContent = `Fehlversuche: ${S.fehler} · Zeit: ${sekunden} s`;
  $('ueben').textContent = S.schwer.length ? `Übe noch einmal: ${[...new Set(S.schwer)].join(', ')}` : '';
  $('rekord').textContent = '';
  sound.gewonnen();
  kit.show('ende');
  let alt = [];
  try { alt = await storage.getScores({ variant: variante }); } catch { /* ohne Rekord weiter */ }
  /* Ergebnis für die Bestenliste (weniger Fehlversuche sind besser, bei Gleichstand zählt die Zeit) */
  storage.saveScore({ points: S.fehler, seconds: sekunden, variant: variante });
  const besser = (x, y) => x.points < y.points || (x.points === y.points && (x.seconds ?? 1e9) < (y.seconds ?? 1e9));
  const bester = alt.reduce((b, s) => (!b || besser(s, b) ? s : b), null);
  if (!bester) $('rekord').textContent = '🏅 Dein erstes Ergebnis in dieser Übung!';
  else if (besser({ points: S.fehler, seconds: sekunden }, bester)) $('rekord').textContent = `🏅 Neuer Rekord! Vorher: ${bester.points} Fehlversuche`;
  else $('rekord').textContent = `Dein Rekord: ${bester.points} Fehlversuche${bester.seconds != null ? ` in ${bester.seconds} s` : ''}`;
}

function zumMenue() {
  blasen = [];
  setPhase('menu');
  menueAufbauen();
  kit.show('start');
}

/* ---------- Start-Bildschirm ---------- */
function menueAufbauen() {
  const listen = $('listen');
  listen.hidden = LISTEN.length < 2;
  if (LISTEN.length > 1) {
    const wahl = [...LISTEN.map((l) => ({ id: l.id, text: `${l.emoji || '📄'} ${l.titel}` })), { id: 'alle', text: '🌈 Alle Wörter' }];
    listen.innerHTML = wahl.map((l) => `<button type="button" class="gt-option" data-liste="${l.id}" aria-pressed="${l.id === S.liste}">${esc(l.text)}</button>`).join('');
  }
  const woerter = liste();
  const gekonnt = woerter.filter((w) => sterne(w.w) >= 3).length;
  const titel = S.liste === 'alle' ? 'Alle Wörter' : `Liste „${(LISTEN.find((l) => l.id === S.liste) || {}).titel}“`;
  $('listen-info').textContent = `${titel}: ${woerter.length} Wörter · ⭐ ${gekonnt} davon kannst du schon`;
  $('uebungen').innerHTML = UEBUNGEN.map((u) => `<button type="button" class="gt-option" data-uebung="${u.id}"><b aria-hidden="true">${u.emoji}</b><span>${u.name}<small>${u.info}</small></span></button>`).join('');
}

function meineWoerter() {
  const html = (S.liste === 'alle' ? LISTEN : LISTEN.filter((l) => l.id === S.liste)).map((l) => `
    ${LISTEN.length > 1 ? `<h3>${esc(`${l.emoji || '📄'} ${l.titel}`)}</h3>` : ''}
    <ul class="lw-liste">${l.woerter.map((w) => `<li><span>${esc(w.w)}</span><span aria-label="${sterne(w.w)} Sterne">${'★'.repeat(sterne(w.w))}${'☆'.repeat(3 - sterne(w.w))}</span></li>`).join('')}</ul>`).join('');
  $('woerter-liste').innerHTML = html;
  kit.show('woerter');
}

function vorlesen() {
  const a = aufgabe();
  if (!a?.wort || !('speechSynthesis' in window)) return;
  const stimmen = speechSynthesis.getVoices();
  const de = stimmen.find((v) => v.lang && v.lang.toLowerCase().startsWith('de'));
  if (!de && stimmen.length) { kit.toast('Vorlesen geht auf diesem Gerät leider nicht.'); return; }
  const u = new SpeechSynthesisUtterance(a.wort.w);
  u.lang = 'de-DE';
  if (de) u.voice = de;
  u.rate = 0.8;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

/* ---------- Eingaben ---------- */
canvas.addEventListener('pointerdown', (e) => {
  if (S.phase !== 'bauen') return;
  const r = canvas.getBoundingClientRect();
  tippen(blaseBei(e.clientX - r.left, e.clientY - r.top));
});
/* Tastatur: Buchstaben tippen (Wort-Blasen) oder Zahl der Blase (andere Übungen).
   Läuft vor den Tasten des Kits, damit z. B. „m“ und „p“ Buchstaben sind und nicht Ton/Pause. */
addEventListener('keydown', (e) => {
  if (S.phase !== 'bauen' || kit.paused || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.key === ' ') return;
  const a = aufgabe();
  let b = null;
  if (a.typ === 'blasen') {
    b = blasen.find((x) => !x.weg && x.text === e.key) || null;
    if (!b) { kit.toast(`Den Buchstaben „${e.key}“ gibt es hier nicht.`); }
  } else if (/^[1-9]$/.test(e.key)) b = blasen.find((x) => x.nummer === Number(e.key) && !x.weg && !x.aus) || null;
  e.stopImmediatePropagation();
  e.preventDefault();
  if (b) tippen(b);
}, true);
input.on('aktion', () => {
  if (S.phase === 'merken') gemerkt();
  else if (S.phase === 'geloest') weiter();
});
btn('gemerkt').addEventListener('click', gemerkt);
btn('spicken').addEventListener('click', spicken);
btn('weiter').addEventListener('click', weiter);
btn('vorlesen').addEventListener('click', vorlesen);
btn('nochmal').addEventListener('click', () => starten());
btn('menue').addEventListener('click', zumMenue);
btn('meine').addEventListener('click', meineWoerter);
btn('zurueck').addEventListener('click', () => { menueAufbauen(); kit.show('start'); });
$('uebungen').addEventListener('click', (e) => { const b = e.target.closest('[data-uebung]'); if (b) starten(b.dataset.uebung); });
$('listen').addEventListener('click', (e) => {
  const b = e.target.closest('[data-liste]');
  if (!b) return;
  S.liste = b.dataset.liste;
  stand.liste = S.liste;
  speichern();
  menueAufbauen();
});

/* Größe und Drehung: Canvas scharf halten, Hintergrund und Blasen neu anordnen */
kit.viewport.onResize(() => {
  view = fitCanvas(canvas);
  neuerHintergrund();
  if (S.phase === 'bauen' && blasen.length) {
    const a = aufgabe();
    const uebrig = blasen.filter((b) => !b.weg);
    const aus = new Set(uebrig.filter((b) => b.aus).map((b) => b.text));
    if (a.typ !== 'blasen') zeigeWort();
    blasenSetzen(uebrig.map((b) => b.text), a.typ === 'blasen' ? 'kreis' : 'kapsel');
    for (const b of blasen) { b.alter = 1; b.aus = aus.has(b.text); }
  }
  if (S.phase !== 'menu' && S.phase !== 'ende' && aufgabe()) zeigeWort();
  loop.renderOnce();
});

/* Zugang für den Durchspiel-Test (tools/spieltests/lernwoerter.js) – ändert nichts am Spiel */
window.SPIEL = {
  listen: LISTEN,
  uebungen: UEBUNGEN.map((u) => u.id),
  loop,
  state: () => ({ phase: S.phase, modus: S.modus, idx: S.idx, anzahl: S.aufgaben.length, pos: S.pos, fehler: S.fehler }),
  aufgabe: () => { const a = aufgabe(); return a && { typ: a.typ, wort: a.wort?.w, loesung: a.loesung }; },
  /* Blasen, die man antippen kann – Mitte in CSS-Pixeln des Spiels */
  blasen: () => blasen.filter((b) => !b.weg && !b.aus && b.alter - b.verz > 0.7).map((b) => ({ text: b.text, x: b.x, y: b.y, r: b.form === 'kapsel' ? b.h / 2 : b.r })),
  stand: () => stand,
};

neueDeko();
menueAufbauen();
setPhase('menu');
kit.show('start');
loop.start();
