/* Einhorn Zauberschule – die Lerninhalte (1. Klasse, 1. Halbjahr) und das Zeichnen der Tafeln auf den Zauber-Toren.

   Mathe „Zahlen“ (Zahlenraum bis 5 oder bis 10):
     menge   „Wo sind 4?“        oben die Ziffer, auf den Tafeln Punktbilder (Zehnerfeld, Würfelbild, Herzen)
     anzahl  „Wie viele sind das?“ oben ein Punktbild, auf den Tafeln Ziffern
   Deutsch „Buchstaben“ (nur Buchstaben, die das Kind schon kennt – auf dem Start-Bildschirm wählbar):
     anlaut  „M wie Mond. Was fängt auch mit M an?“  oben M m und ein Beispielbild, auf den Tafeln Bilder
     laut    „Womit fängt Maus an?“                   oben das Bild, auf den Tafeln Buchstaben
   Falsche Antworten liegen nah an der richtigen (Nachbarzahlen, andere bekannte Buchstaben).

   Wiederholung (wie eine Lernkartei): jede Zahl und jeder Buchstabe hat ein Fach 0 … 4. Gleich richtig → ein Fach
   weiter, falsch → zurück auf 0. Was in niedrigen Fächern liegt, kommt öfter dran. Gespeichert im Spielstand.

   const a = neueAufgabe(fach, { raum, buchstaben, wissen, zuletzt })
     → { id, art, sprich, text, oben, tafeln: [inhalt, inhalt, inhalt], richtig, loesung }
   maleTafel(ctx, w, h, inhalt, rahmen)   inhalt: { art: 'zahl'|'punkte'|'bild'|'buchstabe', … } */

/* Wörter mit klar hörbarem Anlaut (keine Sch-, St-, Sp-, Au-, Ei-Anfänge), Bild als Emoji */
export const WOERTER = [
  { w: 'Maus', e: '🐭', b: 'M' }, { w: 'Mond', e: '🌙', b: 'M' }, { w: 'Melone', e: '🍉', b: 'M' }, { w: 'Möhre', e: '🥕', b: 'M' },
  { w: 'Apfel', e: '🍎', b: 'A' }, { w: 'Affe', e: '🐒', b: 'A' }, { w: 'Ananas', e: '🍍', b: 'A' }, { w: 'Anker', e: '⚓', b: 'A' },
  { w: 'Löwe', e: '🦁', b: 'L' }, { w: 'Lolli', e: '🍭', b: 'L' }, { w: 'Lamm', e: '🐑', b: 'L' }, { w: 'Laub', e: '🍂', b: 'L' },
  { w: 'Igel', e: '🦔', b: 'I' }, { w: 'Insel', e: '🏝️', b: 'I' }, { w: 'Iglu', e: '🛖', b: 'I' },
  { w: 'Ohr', e: '👂', b: 'O' }, { w: 'Orange', e: '🍊', b: 'O' }, { w: 'Opa', e: '👴', b: 'O' }, { w: 'Oktopus', e: '🐙', b: 'O' },
  { w: 'Elefant', e: '🐘', b: 'E' }, { w: 'Ente', e: '🦆', b: 'E' }, { w: 'Erdbeere', e: '🍓', b: 'E' }, { w: 'Erde', e: '🌍', b: 'E' },
  { w: 'Sonne', e: '☀️', b: 'S' }, { w: 'Socke', e: '🧦', b: 'S' }, { w: 'Seife', e: '🧼', b: 'S' }, { w: 'Sofa', e: '🛋️', b: 'S' },
  { w: 'Rakete', e: '🚀', b: 'R' }, { w: 'Rose', e: '🌹', b: 'R' }, { w: 'Roboter', e: '🤖', b: 'R' }, { w: 'Regenbogen', e: '🌈', b: 'R' },
  { w: 'Nase', e: '👃', b: 'N' }, { w: 'Nudeln', e: '🍝', b: 'N' }, { w: 'Nuss', e: '🌰', b: 'N' },
  { w: 'Tomate', e: '🍅', b: 'T' }, { w: 'Tiger', e: '🐯', b: 'T' }, { w: 'Tulpe', e: '🌷', b: 'T' }, { w: 'Tasse', e: '☕', b: 'T' },
  { w: 'Uhr', e: '⏰', b: 'U' }, { w: 'Ufo', e: '🛸', b: 'U' },
  { w: 'Haus', e: '🏠', b: 'H' }, { w: 'Hund', e: '🐶', b: 'H' }, { w: 'Hase', e: '🐰', b: 'H' }, { w: 'Hut', e: '🎩', b: 'H' },
  { w: 'Banane', e: '🍌', b: 'B' }, { w: 'Ball', e: '⚽', b: 'B' }, { w: 'Bär', e: '🐻', b: 'B' }, { w: 'Baum', e: '🌳', b: 'B' },
  { w: 'Fisch', e: '🐟', b: 'F' }, { w: 'Frosch', e: '🐸', b: 'F' }, { w: 'Fuß', e: '🦶', b: 'F' }, { w: 'Feder', e: '🪶', b: 'F' },
  { w: 'Kuh', e: '🐮', b: 'K' }, { w: 'Katze', e: '🐱', b: 'K' }, { w: 'Kirsche', e: '🍒', b: 'K' }, { w: 'Krone', e: '👑', b: 'K' },
  { w: 'Dino', e: '🦕', b: 'D' }, { w: 'Delfin', e: '🐬', b: 'D' }, { w: 'Donut', e: '🍩', b: 'D' },
  { w: 'Wal', e: '🐳', b: 'W' }, { w: 'Wolke', e: '☁️', b: 'W' }, { w: 'Wolf', e: '🐺', b: 'W' },
  { w: 'Gurke', e: '🥒', b: 'G' }, { w: 'Geschenk', e: '🎁', b: 'G' }, { w: 'Gitarre', e: '🎸', b: 'G' },
  { w: 'Pinguin', e: '🐧', b: 'P' }, { w: 'Pilz', e: '🍄', b: 'P' }, { w: 'Panda', e: '🐼', b: 'P' }, { w: 'Pizza', e: '🍕', b: 'P' },
  { w: 'Zebra', e: '🦓', b: 'Z' }, { w: 'Zitrone', e: '🍋', b: 'Z' }, { w: 'Zelt', e: '⛺', b: 'Z' }, { w: 'Zahn', e: '🦷', b: 'Z' },
];
/* Reihenfolge wie in vielen Fibeln – Vorauswahl: die ersten sechs */
export const ALLE_BUCHSTABEN = ['M', 'A', 'L', 'I', 'O', 'E', 'S', 'R', 'N', 'T', 'U', 'H', 'B', 'F', 'K', 'D', 'W', 'G', 'P', 'Z'];
export const START_BUCHSTABEN = ['M', 'A', 'L', 'I', 'O', 'E'];
export const ZAHLWORT = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];

const zufall = (n) => Math.floor(Math.random() * n);
const waehle = (liste) => liste[zufall(liste.length)];
const mischen = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = zufall(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Was kommt dran? Niedrige Fächer öfter, das zuletzt Gefragte nicht gleich wieder */
function auswaehlen(kandidaten, wissen, zuletzt) {
  const liste = kandidaten.filter((k) => String(k) !== String(zuletzt));
  const gewicht = (k) => [8, 5, 3, 2, 1][Math.min(4, wissen[k] || 0)];
  let summe = 0;
  for (const k of liste) summe += gewicht(k);
  let r = Math.random() * summe;
  for (const k of liste) { r -= gewicht(k); if (r <= 0) return k; }
  return liste[0];
}

/* zwei falsche Zahlen nah an n (Nachbarzahlen), alle im Zahlenraum 1 … raum */
function nachbarn(n, raum) {
  const nah = [n - 1, n + 1, n - 2, n + 2].filter((x) => x >= 1 && x <= raum);
  const gewaehlt = mischen(nah.slice(0, 2)).concat(mischen(nah.slice(2)));
  const out = [];
  for (const x of gewaehlt) if (out.length < 2 && !out.includes(x)) out.push(x);
  for (let x = 1; out.length < 2; x++) if (x !== n && !out.includes(x)) out.push(x);
  return out;
}

/* Darstellung einer Menge: Zehnerfeld (immer), Würfelbild (bis 6), Herzen (bis 6) – die Tafeln eines Tors gleich */
function darstellung(maxN) {
  const arten = ['zehner'];
  if (maxN <= 6) arten.push('wuerfel', 'herzen');
  return waehle(arten);
}

export function neueAufgabe(fach, { raum = 5, buchstaben = START_BUCHSTABEN, wissen = {}, zuletzt = null } = {}) {
  if (fach === 'mathe') {
    const zahlen = Array.from({ length: raum }, (_, i) => i + 1);
    const n = Number(auswaehlen(zahlen, wissen, zuletzt));
    const werte = mischen([n, ...nachbarn(n, raum)]);
    const richtig = werte.indexOf(n);
    if (Math.random() < 0.55) {
      const d = darstellung(Math.max(...werte));
      return {
        id: n, art: 'menge', richtig, loesung: `${n}`,
        text: `Wo sind ${n}?`, sprich: `Wo sind ${ZAHLWORT[n]}?`,
        oben: { art: 'zahl', n },
        tafeln: werte.map((w) => ({ art: 'punkte', n: w, d })),
        lob: `Super! Das sind ${ZAHLWORT[n]}.`,
        zeigen: (gewaehlt) => `Das waren ${ZAHLWORT[werte[gewaehlt]]}.`,
      };
    }
    const d = darstellung(n);
    return {
      id: n, art: 'anzahl', richtig, loesung: `${n}`,
      text: 'Wie viele sind das?', sprich: 'Wie viele sind das? Zähl mal!',
      oben: { art: 'punkte', n, d },
      tafeln: werte.map((w) => ({ art: 'zahl', n: w })),
      lob: `Super! Das sind ${ZAHLWORT[n]}.`,
      zeigen: () => `Zähl nochmal genau!`,
    };
  }
  /* Deutsch */
  const bekannt = buchstaben.filter((b) => WOERTER.some((w) => w.b === b));
  const pool = bekannt.length >= 3 ? bekannt : START_BUCHSTABEN;
  const b = auswaehlen(pool, wissen, zuletzt);
  const andere = mischen(pool.filter((x) => x !== b)).slice(0, 2);
  const woerterVon = (x) => WOERTER.filter((w) => w.b === x);
  if (Math.random() < 0.55) {
    /* Anlaut: welches Bild fängt mit b an? Beispielwort oben, Antwort ein anderes Wort */
    const [beispiel, ziel] = mischen(woerterVon(b));
    const falsch = andere.map((x) => waehle(woerterVon(x)));
    const bilder = mischen([ziel, ...falsch]);
    const richtig = bilder.indexOf(ziel);
    return {
      id: b, art: 'anlaut', richtig, loesung: `${ziel.e} ${ziel.w}`,
      text: `${b} wie ${beispiel.w}. Was fängt auch mit ${b} an?`, sprich: `${b} wie ${beispiel.w}. Was fängt auch mit ${b} an?`,
      oben: { art: 'buchstabe', b, bild: beispiel.e },
      tafeln: bilder.map((w) => ({ art: 'bild', e: w.e, w: w.w })),
      lob: `Super! ${ziel.w} fängt mit ${b} an.`,
      zeigen: (gewaehlt) => `${bilder[gewaehlt].w} fängt mit ${bilder[gewaehlt].b} an.`,
    };
  }
  /* Laut: womit fängt das Wort an? */
  const wort = waehle(woerterVon(b));
  const zeichen = mischen([b, ...andere]);
  return {
    id: b, art: 'laut', richtig: zeichen.indexOf(b), loesung: b,
    text: `Womit fängt ${wort.w} an?`, sprich: `Womit fängt ${wort.w} an?`,
    oben: { art: 'bild', e: wort.e, w: wort.w },
    tafeln: zeichen.map((x) => ({ art: 'buchstabe', b: x })),
    lob: `Super! ${wort.w} fängt mit ${b} an.`,
    zeigen: () => `Hör genau hin: ${wort.w}.`,
  };
}

/* ---------- Tafeln zeichnen (Canvas) ---------- */
function rund(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function kugel(c, x, y, r, farbe) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, farbe); g.addColorStop(1, dunkler(farbe));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
const dunkler = (hex) => {
  const n = parseInt(hex.slice(1), 16), f = 0.62;
  return `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`;
};
function herz(c, x, y, s, farbe) {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100);
  c.beginPath();
  c.moveTo(0, 35); c.bezierCurveTo(-55, -5, -50, -50, -22, -50); c.bezierCurveTo(-8, -50, 0, -38, 0, -28);
  c.bezierCurveTo(0, -38, 8, -50, 22, -50); c.bezierCurveTo(50, -50, 55, -5, 0, 35); c.closePath();
  const g = c.createLinearGradient(0, -50, 0, 35); g.addColorStop(0, '#ff9ad5'); g.addColorStop(1, farbe);
  c.fillStyle = g; c.fill();
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-20, -30, 9, 6, -0.6, 0, Math.PI * 2); c.fill();
  c.restore();
}
const WUERFEL = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
/* Herzen ohne Muster, aber ohne Überlappung (feste Plätze, gemischt) */
const HERZ_PLAETZE = [[-0.62, -0.5], [0.05, -0.62], [0.66, -0.42], [-0.3, 0.05], [0.38, 0.12], [-0.7, 0.55], [0.02, 0.6], [0.7, 0.62]];

/* Menge zeichnen: in das Rechteck (x, y, w, h) */
export function malePunkte(c, x, y, w, h, n, d) {
  const mx = x + w / 2, my = y + h / 2;
  if (d === 'wuerfel' && n <= 6) {
    const s = Math.min(w, h) * 0.86;
    c.fillStyle = '#ffffff'; c.strokeStyle = '#e7c9f5'; c.lineWidth = s * 0.03;
    rund(c, mx - s / 2, my - s / 2, s, s, s * 0.16); c.fill(); c.stroke();
    for (const [a, b] of WUERFEL[n]) kugel(c, mx + a * s * 0.28, my + b * s * 0.28, s * 0.095, '#b04fd6');
    return;
  }
  if (d === 'herzen' && n <= 8) {
    const s = Math.min(w, h);
    const gewaehlt = HERZ_PLAETZE.map((p, i) => ({ p, k: (i * 7 + n * 3) % 11 })).sort((a, b) => a.k - b.k).slice(0, n);
    for (const { p } of gewaehlt) herz(c, mx + p[0] * s * 0.62, my + p[1] * s * 0.5, s * 0.28, '#e0207a');
    return;
  }
  /* Zehnerfeld: 2 Reihen à 5, erst die obere Reihe füllen (Kraft der Fünf) */
  const zw = Math.min(w / 5.3, h / 2.5), fx = mx - zw * 2.5, fy = my - zw;
  c.fillStyle = '#ffffff'; rund(c, fx - zw * 0.12, fy - zw * 0.12, zw * 5.24, zw * 2.24, zw * 0.2); c.fill();
  c.strokeStyle = '#d7b5ea'; c.lineWidth = Math.max(2, zw * 0.06);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) {
    c.strokeRect(fx + k * zw, fy + r * zw, zw, zw);
    const i = r * 5 + k;
    if (i < n) kugel(c, fx + k * zw + zw / 2, fy + r * zw + zw / 2, zw * 0.36, '#ff3d8f');
  }
  c.lineWidth = Math.max(3, zw * 0.1); c.strokeStyle = '#b07fd0';
  c.beginPath(); c.moveTo(fx, fy + zw); c.lineTo(fx + 5 * zw, fy + zw); c.stroke();
}

function maleText(c, text, x, y, groesse, { farbe = '#7a2fb0', rand = '#ffffff' } = {}) {
  c.font = `900 ${groesse}px "Nunito", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = groesse * 0.1; c.strokeStyle = rand; c.strokeText(text, x, y);
  const g = c.createLinearGradient(0, y - groesse / 2, 0, y + groesse / 2);
  g.addColorStop(0, farbe === '#7a2fb0' ? '#b04fe8' : farbe); g.addColorStop(1, farbe);
  c.fillStyle = g; c.fillText(text, x, y);
}
export function maleEmoji(c, e, x, y, groesse) {
  c.font = `${groesse}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(e, x, y + groesse * 0.06);
}

/* Inhalt einer Tafel ins Rechteck zeichnen (auch für die Frage oben) */
export function maleInhalt(c, x, y, w, h, inhalt) {
  const mx = x + w / 2, my = y + h / 2, s = Math.min(w, h);
  if (inhalt.art === 'punkte') malePunkte(c, x, y, w, h, inhalt.n, inhalt.d);
  else if (inhalt.art === 'zahl') maleText(c, String(inhalt.n), mx, my + s * 0.03, s * 0.78);
  else if (inhalt.art === 'buchstabe') maleText(c, `${inhalt.b}${inhalt.b.toLowerCase()}`, mx, my + s * 0.02, s * 0.62, { farbe: '#d42a8c' });
  else if (inhalt.art === 'bild') maleEmoji(c, inhalt.e, mx, my, s * 0.9);
}

/* ganze Tafel: weißes Schild mit buntem Rahmen */
export function maleTafel(c, w, h, inhalt, rahmen = '#ff7ad1') {
  c.clearRect(0, 0, w, h);
  const r = h * 0.16, b = h * 0.055;
  c.fillStyle = rahmen; rund(c, 0, 0, w, h, r); c.fill();
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fff1fb');
  c.fillStyle = g; rund(c, b, b, w - 2 * b, h - 2 * b, r * 0.75); c.fill();
  c.fillStyle = 'rgba(255,255,255,.45)'; rund(c, b * 1.6, b * 1.3, w - 3.2 * b, h * 0.2, r * 0.5); c.fill();
  maleInhalt(c, b * 2, b * 2, w - 4 * b, h - 4 * b, inhalt);
}
