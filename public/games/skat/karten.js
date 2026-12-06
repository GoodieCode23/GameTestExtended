/* Skat – Spielkarten als SVG (französisches Turnierblatt, Vierfarben: Kreuz schwarz, Pik grün, Herz rot, Karo orange).
   Keine Bilddateien. Gemeinsame Bausteine (Farbsymbole, Bildfiguren, Verläufe, Rückseiten-Muster) liegen einmal als
   unsichtbares SVG-Sprite im Dokument; jede Karte setzt sie mit <use> zusammen – das hält 32 Karten leicht.
   - 7–10: Augenbilder mit Vektor-Symbolen, untere Hälfte gedreht wie bei echten Karten
   - Ass: großes Symbol im goldenen Ornamentkranz
   - Bube, Dame, König: gezeichnete Figuren als Doppelbild, Kleidung in der Kartenfarbe, Goldbesatz
   - Rückseite: Rautenmuster mit goldenem Rahmen und Medaillon
   Das Aussehen der Karte als Ganzes (Größe, Schatten, Rundung) steht in index.html (.karte …).

   Thema 'weihnachten' (nur im Dezember, setzeThema): Rückseite weinrot mit Goldflocken und Tannenbaum im Medaillon,
   Ass im Tannenkranz mit roten Beeren, Stechpalmenzweig an den Bildkarten, zarte Schneeflocke auf 7–10.

   karteEl(k, { verdeckt })   → <button class="karte …"> (data-k = Karte)
   setzeThema('' | 'weihnachten')
   SYMBOL, WERTTEXT */
import { farbe, wert } from './regeln.js';

export const SYMBOL = { c: '♣', s: '♠', h: '♥', d: '♦' };
export const WERTTEXT = { 7: '7', 8: '8', 9: '9', Z: '10', B: 'B', D: 'D', K: 'K', A: 'A' };
const BILD = { B: 'Bube', D: 'Dame', K: 'König' };
let thema = '';
export const setzeThema = (t) => { thema = t || ''; };
const fest = () => thema === 'weihnachten';
/* Augenbilder 7–10: Positionen im Raster 3 × 7 (Spalte, Zeile) */
const AUGENBILD = {
  7: [[1, 1], [3, 1], [2, 2.5], [1, 4], [3, 4], [1, 7], [3, 7]],
  8: [[1, 1], [3, 1], [2, 2.5], [1, 4], [3, 4], [2, 5.5], [1, 7], [3, 7]],
  9: [[1, 1], [3, 1], [1, 3], [3, 3], [2, 4], [1, 5], [3, 5], [1, 7], [3, 7]],
  Z: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3], [1, 5], [3, 5], [2, 6], [1, 7], [3, 7]],
};

/* ---------- Sprite: einmal ins Dokument ---------- */
const GOLD = 'url(#k-gold)';
const HAUT = '#f4cba8';
export const SPRITE = `<svg id="karten-sprite" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="k-g-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#585858"/><stop offset="1" stop-color="#0d0d0d"/></linearGradient>
  <linearGradient id="k-g-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2cb25c"/><stop offset="1" stop-color="#0a5a26"/></linearGradient>
  <linearGradient id="k-g-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4505b"/><stop offset="1" stop-color="#a8101c"/></linearGradient>
  <linearGradient id="k-g-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb04a"/><stop offset="1" stop-color="#d66500"/></linearGradient>
  <linearGradient id="k-bg-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f2"/><stop offset="1" stop-color="#e2e2de"/></linearGradient>
  <linearGradient id="k-bg-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef8f0"/><stop offset="1" stop-color="#d9eedf"/></linearGradient>
  <linearGradient id="k-bg-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf0ef"/><stop offset="1" stop-color="#f6dcda"/></linearGradient>
  <linearGradient id="k-bg-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6ea"/><stop offset="1" stop-color="#fbe5c8"/></linearGradient>
  <linearGradient id="k-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8de7e"/><stop offset=".55" stop-color="#d9a92c"/><stop offset="1" stop-color="#a87a12"/></linearGradient>
  <radialGradient id="k-glanz" cx="35%" cy="25%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <pattern id="k-muster" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="10" height="10" fill="#22468f"/><rect width="5" height="5" fill="#1a3876"/><rect x="5" y="5" width="5" height="5" fill="#1a3876"/>
    <circle cx="5" cy="5" r="1.1" fill="#6f8fd6"/><circle cx="0" cy="0" r="1.1" fill="#6f8fd6"/>
  </pattern>

  <pattern id="k-muster-x" width="12" height="12" patternUnits="userSpaceOnUse">
    <rect width="12" height="12" fill="#8e1622"/><path d="M0,6 L6,0 L12,6 L6,12 Z" fill="#a51d2b"/>
    <g stroke="#f3cf6a" stroke-width=".5" stroke-linecap="round" opacity=".75"><path d="M6,3.6 L6,8.4 M3.9,4.8 L8.1,7.2 M3.9,7.2 L8.1,4.8"/></g>
  </pattern>
  <radialGradient id="k-tanne" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#3fa45a"/><stop offset="1" stop-color="#145a2c"/></radialGradient>
  <!-- Weihnachten: Schneeflocke, Stechpalme, Tannenbaum -->
  <symbol id="k-flocke" viewBox="0 0 100 100"><g stroke="currentColor" stroke-width="5" stroke-linecap="round" fill="none">
    ${[0, 60, 120].map((a) => `<g transform="rotate(${a} 50 50)"><path d="M50,8 L50,92"/><path d="M50,22 L40,12 M50,22 L60,12 M50,78 L40,88 M50,78 L60,88"/><path d="M50,36 L42,30 M50,36 L58,30 M50,64 L42,70 M50,64 L58,70"/></g>`).join('')}
  </g></symbol>
  <symbol id="k-stechpalme" viewBox="0 0 60 40">
    <path d="M30,22 C24,10 12,6 2,10 C6,12 6,16 3,18 C8,18 10,21 8,24 C14,22 17,25 16,29 C20,24 26,24 30,22 Z" fill="url(#k-tanne)" stroke="#0e4220" stroke-width=".8"/>
    <path d="M30,22 C36,10 48,6 58,10 C54,12 54,16 57,18 C52,18 50,21 52,24 C46,22 43,25 44,29 C40,24 34,24 30,22 Z" fill="url(#k-tanne)" stroke="#0e4220" stroke-width=".8"/>
    <path d="M30,22 C22,16 12,13 4,12 M30,22 C38,16 48,13 56,12" stroke="#0e4220" stroke-width=".7" fill="none" opacity=".6"/>
    <circle cx="26" cy="26" r="5" fill="#d42330"/><circle cx="34" cy="26" r="5" fill="#d42330"/><circle cx="30" cy="31" r="5" fill="#b8121e"/>
    <circle cx="24.5" cy="24.5" r="1.4" fill="#fff" opacity=".7"/><circle cx="32.5" cy="24.5" r="1.4" fill="#fff" opacity=".7"/>
  </symbol>
  <symbol id="k-baum" viewBox="0 0 60 80">
    <path d="M30,8 L44,30 L37,30 L50,50 L41,50 L54,70 L6,70 L19,50 L10,50 L23,30 L16,30 Z" fill="url(#k-tanne)" stroke="#f3cf6a" stroke-width="1.2" stroke-linejoin="round"/>
    <rect x="26" y="70" width="8" height="8" fill="#7a4b22"/>
    <path d="M30,0 L32.4,5.6 L38.4,6 L33.8,9.8 L35.3,15.6 L30,12.5 L24.7,15.6 L26.2,9.8 L21.6,6 L27.6,5.6 Z" fill="#f8de7e"/>
    <g fill="#f8de7e"><circle cx="24" cy="38" r="2"/><circle cx="36" cy="44" r="2"/><circle cx="20" cy="60" r="2"/><circle cx="40" cy="62" r="2"/></g>
    <g fill="#e8333f"><circle cx="33" cy="26" r="2"/><circle cx="27" cy="52" r="2"/><circle cx="31" cy="64" r="2"/></g>
  </symbol>

  <!-- Farbsymbole, je 100 × 100 -->
  <symbol id="k-c" viewBox="0 0 100 100"><circle cx="50" cy="29" r="19"/><circle cx="28" cy="58" r="19"/><circle cx="72" cy="58" r="19"/><circle cx="50" cy="52" r="12"/>
    <path d="M46,56 C46,76 40,88 30,96 L70,96 C60,88 54,76 54,56 Z"/></symbol>
  <symbol id="k-s" viewBox="0 0 100 100"><path d="M50,4 C62,24 94,38 90,62 C87,79 65,82 55,69 C57,81 61,89 68,96 L32,96 C39,89 43,81 45,69 C35,82 13,79 10,62 C6,38 38,24 50,4 Z"/></symbol>
  <symbol id="k-h" viewBox="0 0 100 100"><path d="M50,94 C22,70 4,52 6,32 C8,14 26,6 39,13 C45,16 48,21 50,26 C52,21 55,16 61,13 C74,6 92,14 94,32 C96,52 78,70 50,94 Z"/></symbol>
  <symbol id="k-d" viewBox="0 0 100 100"><path d="M50,3 Q66,28 88,50 Q66,72 50,97 Q34,72 12,50 Q34,28 50,3 Z"/></symbol>

  <!-- Bildfiguren: obere Hälfte, 60 × 52 (Unterkante = Kartenmitte); Kleidung in currentColor -->
  <symbol id="k-fig-K" viewBox="0 0 60 52" preserveAspectRatio="xMidYMax meet">
    <path d="M3,52 C5,40 14,33 24,31.5 L36,31.5 C46,33 55,40 57,52 Z" fill="currentColor"/>
    <path d="M3,52 C5,40 14,33 24,31.5 L30,31.5 L30,52 Z" fill="#000" opacity=".12"/>
    <path d="M10,52 L13,43 M50,52 L47,43" stroke="${GOLD}" stroke-width="1.6"/>
    <rect x="26" y="26" width="8" height="8" fill="#e2ad86"/>
    <path d="M14,37 C21,42 39,42 46,37 L48,43 C39,48 21,48 12,43 Z" fill="#fffdf6" stroke="#8b8b8b" stroke-width=".4"/>
    <g fill="#222"><circle cx="18" cy="42" r=".7"/><circle cx="25" cy="44.5" r=".7"/><circle cx="35" cy="44.5" r=".7"/><circle cx="42" cy="42" r=".7"/><circle cx="30" cy="45.2" r=".7"/></g>
    <path d="M22,47 Q30,52 38,47" stroke="${GOLD}" stroke-width="1.4" fill="none"/>
    <path d="M20.5,15 C19.5,21 20.5,25 22,27 L23,16 Z M39.5,15 C40.5,21 39.5,25 38,27 L37,16 Z" fill="#8a5a2b"/>
    <ellipse cx="30" cy="19.5" rx="8.6" ry="9.6" fill="${HAUT}"/>
    <path d="M21.4,20 C22,31 27,35.5 30,35.5 C33,35.5 38,31 38.6,20 C36.5,25.5 33,26.5 30,26.5 C27,26.5 23.5,25.5 21.4,20 Z" fill="#8a5a2b"/>
    <path d="M25,24.6 Q30,22 35,24.6" stroke="#6b4320" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M28.6,27 Q30,28 31.4,27" stroke="#9c3b2e" stroke-width=".9" fill="none"/>
    <circle cx="26.8" cy="18" r=".95" fill="#222"/><circle cx="33.2" cy="18" r=".95" fill="#222"/>
    <path d="M24.8,15.6 L28.4,15.2 M31.6,15.2 L35.2,15.6" stroke="#6b4320" stroke-width=".9" stroke-linecap="round"/>
    <path d="M30,18.5 L29.2,22 L30.8,22" stroke="#c78a62" stroke-width=".7" fill="none"/>
    <path d="M20,11.5 L20.6,2.5 L25.4,7.5 L30,1 L34.6,7.5 L39.4,2.5 L40,11.5 Z" fill="${GOLD}" stroke="#8a6410" stroke-width=".6" stroke-linejoin="round"/>
    <rect x="19.6" y="10.6" width="20.8" height="3" rx="1" fill="${GOLD}" stroke="#8a6410" stroke-width=".5"/>
    <circle cx="30" cy="7.6" r="1.5" fill="#d42330"/><circle cx="24.4" cy="12.1" r=".9" fill="#2f6fd6"/><circle cx="35.6" cy="12.1" r=".9" fill="#2f6fd6"/><circle cx="30" cy="12.1" r=".9" fill="#12803a"/>
    <path d="M51,13 L47,52" stroke="${GOLD}" stroke-width="2"/><circle cx="51.2" cy="11" r="2.8" fill="${GOLD}" stroke="#8a6410" stroke-width=".5"/>
    <path d="M51.2,7 L51.2,5 M50,6 L52.4,6" stroke="#8a6410" stroke-width=".7"/>
  </symbol>
  <symbol id="k-fig-D" viewBox="0 0 60 52" preserveAspectRatio="xMidYMax meet">
    <path d="M19,22 C18,9 24,4.5 30,4.5 C36,4.5 42,9 41,22 C42,31 41,37 38,40 L22,40 C19,37 18,31 19,22 Z" fill="#b5652a"/>
    <path d="M5,52 C7,41 16,35 25,34 L35,34 C44,35 53,41 55,52 Z" fill="currentColor"/>
    <path d="M5,52 C7,41 16,35 25,34 L30,34 L30,52 Z" fill="#000" opacity=".12"/>
    <path d="M18.5,37 Q30,49 41.5,37 L40,35 Q30,44 20,35 Z" fill="#fff4dc" stroke="${GOLD}" stroke-width=".7"/>
    <rect x="26.5" y="27" width="7" height="8" fill="#e7b392"/>
    <g fill="#fffaf0" stroke="#c9b48a" stroke-width=".3"><circle cx="24" cy="36.4" r="1"/><circle cx="27" cy="38" r="1"/><circle cx="30" cy="38.6" r="1"/><circle cx="33" cy="38" r="1"/><circle cx="36" cy="36.4" r="1"/></g>
    <ellipse cx="30" cy="20.5" rx="7.6" ry="9" fill="${HAUT}"/>
    <path d="M22.4,19 C22.5,12 26,10 30,10 C34,10 37.5,12 37.6,19 C35,15 32,14 30,14.5 C28,14 25,15 22.4,19 Z" fill="#b5652a"/>
    <circle cx="27.2" cy="20" r=".85" fill="#222"/><circle cx="32.8" cy="20" r=".85" fill="#222"/>
    <path d="M25.8,18.6 L26.6,18 M34.2,18.6 L33.4,18" stroke="#222" stroke-width=".5"/>
    <path d="M25.6,17.4 Q27.2,16.4 28.6,17.2 M31.4,17.2 Q32.8,16.4 34.4,17.4" stroke="#7a4220" stroke-width=".6" fill="none"/>
    <path d="M30,20.6 L29.4,23.4 L30.6,23.4" stroke="#c78a62" stroke-width=".6" fill="none"/>
    <path d="M28.2,25.6 Q30,27.2 31.8,25.6 Q30,26.2 28.2,25.6 Z" fill="#c8323c" stroke="#c8323c" stroke-width=".5"/>
    <ellipse cx="25.6" cy="23.6" rx="1.8" ry="1.1" fill="#f19a8e" opacity=".55"/><ellipse cx="34.4" cy="23.6" rx="1.8" ry="1.1" fill="#f19a8e" opacity=".55"/>
    <path d="M22.4,11.5 L24.8,6.8 L27.4,9.8 L30,4 L32.6,9.8 L35.2,6.8 L37.6,11.5 Q30,9.6 22.4,11.5 Z" fill="${GOLD}" stroke="#8a6410" stroke-width=".5" stroke-linejoin="round"/>
    <circle cx="30" cy="8.4" r="1.2" fill="#2f6fd6"/>
    <path d="M12,52 L14,40" stroke="#2f7d3a" stroke-width="1.1"/><path d="M13.2,45 C10,43 9,41 9.6,39.6 C11.6,40.4 13,42 13.2,45 Z" fill="#3a9a46"/>
    <g transform="translate(14.4,37.6)"><circle r="2.2" cx="0" cy="-2.2" fill="#e8475a"/><circle r="2.2" cx="2.1" cy="-.7" fill="#e8475a"/><circle r="2.2" cx="1.3" cy="1.8" fill="#e8475a"/><circle r="2.2" cx="-1.3" cy="1.8" fill="#e8475a"/><circle r="2.2" cx="-2.1" cy="-.7" fill="#e8475a"/><circle r="1.4" fill="${GOLD}"/></g>
  </symbol>
  <symbol id="k-fig-B" viewBox="0 0 60 52" preserveAspectRatio="xMidYMax meet">
    <path d="M10,5 L11.6,52" stroke="#7a4b22" stroke-width="1.7"/>
    <path d="M6.5,3.5 L14,1.5 L13,9.5 Z M10.2,1 L10,-2" fill="#cfd4da" stroke="#6b7078" stroke-width=".6" stroke-linejoin="round"/>
    <path d="M4,52 C6,40 15,33.5 24,32.5 L36,32.5 C45,33.5 54,40 56,52 Z" fill="currentColor"/>
    <path d="M4,52 C6,40 15,33.5 24,32.5 L30,32.5 L30,52 Z" fill="#000" opacity=".12"/>
    <path d="M30,38 L30,52" stroke="${GOLD}" stroke-width="1"/><g fill="${GOLD}"><circle cx="30" cy="41" r="1.1"/><circle cx="30" cy="45" r="1.1"/><circle cx="30" cy="49" r="1.1"/></g>
    <rect x="26.5" y="27" width="7" height="7" fill="#e2ad86"/>
    <path d="M19,33.5 L22,38 L25,34.2 L27.6,38.6 L30.2,34.4 L32.8,38.6 L35.4,34.2 L38.2,38 L41,33.5 Q30,30.5 19,33.5 Z" fill="#fffdf6" stroke="#8b8b8b" stroke-width=".4" stroke-linejoin="round"/>
    <path d="M21.6,16 C21,22 21.5,25 23,27 L24,17 Z M38.4,16 C39,22 38.5,25 37,27 L36,17 Z" fill="#6b4423"/>
    <ellipse cx="30" cy="20.5" rx="7.8" ry="9" fill="${HAUT}"/>
    <circle cx="27" cy="19.6" r=".9" fill="#222"/><circle cx="33" cy="19.6" r=".9" fill="#222"/>
    <path d="M25.4,17.2 Q27,16.4 28.4,17 M31.6,17 Q33,16.4 34.6,17.2" stroke="#6b4423" stroke-width=".7" fill="none"/>
    <path d="M30,20.2 L29.3,23.2 L30.7,23.2" stroke="#c78a62" stroke-width=".6" fill="none"/>
    <path d="M27.4,25.4 Q30,27.4 32.6,25.4" stroke="#9c3b2e" stroke-width=".9" fill="none" stroke-linecap="round"/>
    <path d="M17.6,15.2 C17,8 25,5.6 31,5.6 C39,5.6 44.4,9 43.4,14 C36,11.6 26,12 17.6,15.2 Z" fill="currentColor"/>
    <path d="M17.6,15.2 C17,8 25,5.6 31,5.6 C39,5.6 44.4,9 43.4,14 C36,11.6 26,12 17.6,15.2 Z" fill="#000" opacity=".22"/>
    <path d="M18,14.6 Q30,10.8 43.2,13.4 L43.4,15.6 Q30,13 17.8,16.8 Z" fill="${GOLD}" stroke="#8a6410" stroke-width=".4"/>
    <path d="M40,10 C46,1 54,3 58,0 C55,8 48,11 41.5,12.4 Z" fill="#fff" stroke="#b9b9b9" stroke-width=".5"/>
    <path d="M41,11.6 C47,8 52,5 57,1" stroke="#b9b9b9" stroke-width=".5" fill="none"/>
  </symbol>
</defs></svg>`;
if (typeof document !== 'undefined' && !document.getElementById('karten-sprite')) document.body.insertAdjacentHTML('afterbegin', SPRITE);

/* ---------- eine Karte ---------- */
const sym = (f, x, y, g, dreh = false) => `<use href="#k-${f}" x="${x - g / 2}" y="${y - g / 2}" width="${g}" height="${g}" fill="url(#k-g-${f})"${dreh ? ` transform="rotate(180 ${x} ${y})"` : ''}/>`;

function ecke(f, w) {
  const t = WERTTEXT[w];
  /* groß genug für den Fächer: dort ist von jeder Karte nur der linke Rand zu sehen */
  return `<text x="12.5" y="24" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${t.length > 1 ? 21 : 25}"
    letter-spacing="${t.length > 1 ? -2.5 : 0}" fill="currentColor">${t}</text>${sym(f, 12.5, 36.5, 16)}`;
}

function vorderseite(f, w) {
  let mitte;
  if (w === 'A') {
    mitte = `<g class="mitte">
      <circle cx="50" cy="72.5" r="31" fill="none" stroke="${GOLD}" stroke-width="1.2"/>
      <circle cx="50" cy="72.5" r="27.5" fill="url(#k-bg-${f})" stroke="${GOLD}" stroke-width=".6" stroke-dasharray="1.5 2"/>
      ${fest() ? tannenkranz() : [0, 90, 180, 270].map((a) => `<path d="M50,38 q3,-4 0,-7 q-3,3 0,7 Z" fill="${GOLD}" transform="rotate(${a + 45} 50 72.5)"/>`).join('')}
      ${sym(f, 50, 72.5, 42)}
      <use href="#k-${f}" x="29" y="51.5" width="42" height="42" fill="url(#k-glanz)"/>
    </g>`;
  } else if (BILD[w]) {
    mitte = `<g class="mitte">
      <rect x="24" y="16" width="52" height="113" rx="4" fill="url(#k-bg-${f})" stroke="currentColor" stroke-width="1.1"/>
      <rect x="26" y="18" width="48" height="109" rx="3" fill="none" stroke="${GOLD}" stroke-width=".8"/>
      <use href="#k-fig-${w}" x="25" y="18" width="50" height="54.5"/>
      <use href="#k-fig-${w}" x="25" y="18" width="50" height="54.5" transform="rotate(180 50 72.5)"/>
      <path d="M26,72.5 L74,72.5" stroke="${GOLD}" stroke-width="1"/>
      ${sym(f, 69, 24, 8)}${sym(f, 31, 121, 8, true)}
      ${fest() ? '<use href="#k-stechpalme" x="40" y="9" width="20" height="14"/><use href="#k-stechpalme" x="40" y="9" width="20" height="14" transform="rotate(180 50 72.5)"/>' : ''}
    </g>`;
  } else {
    mitte = `<g class="mitte">${fest() ? '<use href="#k-flocke" x="38" y="60.5" width="24" height="24" style="color:#7fb6e6" opacity=".22"/>' : ''}${AUGENBILD[w].map(([sx, sy]) => sym(f, 33 + (sx - 1) * 17, 30 + (sy - 1) * 14.2, 16, sy > 4)).join('')}</g>`;
  }
  return `<svg viewBox="0 0 100 145" aria-hidden="true" focusable="false">
    <rect x="3.5" y="3.5" width="93" height="138" rx="7" fill="none" stroke="#000" stroke-opacity=".07"/>
    ${mitte}
    <g>${ecke(f, w)}</g><g transform="rotate(180 50 72.5)">${ecke(f, w)}</g>
  </svg>`;
}

/* Tannenkranz mit Beeren und Schleife (Ass im Dezember) */
function tannenkranz() {
  let s = '<g>';
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, x = 50 + Math.cos(a) * 31, y = 72.5 + Math.sin(a) * 31;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5.2" ry="2.1" fill="${i % 2 ? '#1f7a3b' : '#2f9a50'}" transform="rotate(${((a * 180) / Math.PI + 90 + (i % 2 ? 25 : -25)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  for (const a of [0.3, 1.2, 2.1, 3.6, 4.4, 5.3]) s += `<circle cx="${(50 + Math.cos(a) * 31).toFixed(1)}" cy="${(72.5 + Math.sin(a) * 31).toFixed(1)}" r="2.2" fill="#d42330" stroke="#8e1622" stroke-width=".4"/>`;
  s += `<path d="M50,104 C44,98 38,100 39,105 C40,109 46,107 50,104 C54,107 60,109 61,105 C62,100 56,98 50,104 Z M50,104 L45,114 M50,104 L55,114" fill="#d42330" stroke="#8e1622" stroke-width=".8"/>`;
  return `${s}</g>`;
}

const RUECKSEITE_FEST = `<svg viewBox="0 0 100 145" aria-hidden="true" focusable="false">
  <rect x="5" y="5" width="90" height="135" rx="6" fill="url(#k-muster-x)"/>
  <rect x="5" y="5" width="90" height="135" rx="6" fill="none" stroke="#fff" stroke-width="2.4"/>
  <rect x="9.5" y="9.5" width="81" height="126" rx="4" fill="none" stroke="${GOLD}" stroke-width="1"/>
  <ellipse cx="50" cy="72.5" rx="20" ry="27" fill="#14412a" stroke="${GOLD}" stroke-width="1.6"/>
  <ellipse cx="50" cy="72.5" rx="16.5" ry="23.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".6"/>
  <use href="#k-baum" x="38" y="55" width="24" height="33"/>
  <g style="color:#fff" opacity=".85"><use href="#k-flocke" x="12" y="12" width="12" height="12"/><use href="#k-flocke" x="76" y="12" width="12" height="12"/>
    <use href="#k-flocke" x="12" y="121" width="12" height="12"/><use href="#k-flocke" x="76" y="121" width="12" height="12"/></g>
  <rect x="5" y="5" width="90" height="135" rx="6" fill="url(#k-glanz)" opacity=".5"/>
</svg>`;

const RUECKSEITE = `<svg viewBox="0 0 100 145" aria-hidden="true" focusable="false">
  <rect x="5" y="5" width="90" height="135" rx="6" fill="url(#k-muster)"/>
  <rect x="5" y="5" width="90" height="135" rx="6" fill="none" stroke="#fff" stroke-width="2.4"/>
  <rect x="9.5" y="9.5" width="81" height="126" rx="4" fill="none" stroke="${GOLD}" stroke-width="1"/>
  <ellipse cx="50" cy="72.5" rx="20" ry="27" fill="#163170" stroke="${GOLD}" stroke-width="1.6"/>
  <ellipse cx="50" cy="72.5" rx="16.5" ry="23.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".6"/>
  <use href="#k-c" x="44" y="54" width="12" height="12" fill="${GOLD}"/><use href="#k-h" x="44" y="79" width="12" height="12" fill="${GOLD}"/>
  <use href="#k-s" x="35" y="66.5" width="12" height="12" fill="${GOLD}"/><use href="#k-d" x="53" y="66.5" width="12" height="12" fill="${GOLD}"/>
  <rect x="5" y="5" width="90" height="135" rx="6" fill="url(#k-glanz)" opacity=".5"/>
</svg>`;

export function karteEl(k, { verdeckt = false } = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  if (verdeckt) { el.className = 'karte verdeckt'; el.setAttribute('aria-label', 'verdeckte Karte'); el.tabIndex = -1; el.innerHTML = fest() ? RUECKSEITE_FEST : RUECKSEITE; return el; }
  const f = farbe(k), w = wert(k);
  el.className = `karte f-${f} w-${w}`;
  el.dataset.k = k;
  const name = { c: 'Kreuz', s: 'Pik', h: 'Herz', d: 'Karo' }[f] + ' ' + (BILD[w] || (w === 'A' ? 'Ass' : WERTTEXT[w]));
  el.setAttribute('aria-label', name);
  el.innerHTML = vorderseite(f, w);
  return el;
}
