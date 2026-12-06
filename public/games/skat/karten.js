/* Skat – Spielkarten als HTML (französisches Turnierblatt, Vierfarben: Kreuz schwarz, Pik grün, Herz rot, Karo orange).
   Keine Bilddateien: Ecken mit Wert und Symbol, Mitte mit Augenbild (7–10), großem Symbol (Ass) oder Bildkarte (B, D, K).
   Das Aussehen steht in index.html (.karte …).

   karteEl(k, { verdeckt })   → <button class="karte …"> (data-k = Karte)
   SYMBOL, WERTTEXT */
import { farbe, wert } from './regeln.js';

export const SYMBOL = { c: '♣', s: '♠', h: '♥', d: '♦' };
export const WERTTEXT = { 7: '7', 8: '8', 9: '9', Z: '10', B: 'B', D: 'D', K: 'K', A: 'A' };
const BILD = { B: 'Bube', D: 'Dame', K: 'König' };
/* Augenbilder 7–10: Positionen im Raster 3 × 7 (Spalte, Zeile) */
const AUGENBILD = {
  7: [[1, 1], [3, 1], [2, 2.5], [1, 4], [3, 4], [1, 7], [3, 7]],
  8: [[1, 1], [3, 1], [2, 2.5], [1, 4], [3, 4], [2, 5.5], [1, 7], [3, 7]],
  9: [[1, 1], [3, 1], [1, 3], [3, 3], [2, 4], [1, 5], [3, 5], [1, 7], [3, 7]],
  Z: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3], [1, 5], [3, 5], [2, 6], [1, 7], [3, 7]],
};

export function karteEl(k, { verdeckt = false } = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  if (verdeckt) { el.className = 'karte verdeckt'; el.setAttribute('aria-label', 'verdeckte Karte'); el.tabIndex = -1; return el; }
  const f = farbe(k), w = wert(k), sym = SYMBOL[f];
  el.className = `karte f-${f} w-${w}`;
  el.dataset.k = k;
  const name = { c: 'Kreuz', s: 'Pik', h: 'Herz', d: 'Karo' }[f] + ' ' + (BILD[w] || (w === 'A' ? 'Ass' : WERTTEXT[w]));
  el.setAttribute('aria-label', name);
  const ecke = (cls) => `<span class="ecke ${cls}"><b>${WERTTEXT[w]}</b><i>${sym}</i></span>`;
  let mitte;
  if (w === 'A') mitte = `<span class="mitte ass">${sym}</span>`;
  else if (BILD[w]) mitte = `<span class="mitte bild"><span class="rahmen"><b>${w}</b><i>${sym}</i><small>${w === 'K' ? '♛' : w === 'D' ? '❀' : '⚜'}</small></span></span>`;
  else mitte = `<span class="mitte augen">${AUGENBILD[w].map(([x, y]) => `<i style="--x:${x};--y:${y}"${y > 4 ? ' class="kopf"' : ''}>${sym}</i>`).join('')}</span>`;
  el.innerHTML = ecke('o') + mitte + ecke('u');
  return el;
}
