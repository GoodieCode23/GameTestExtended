/* Skat – gezeichnete Figuren (SVG, ohne Bilddateien).
   thomasSvg(): Thomas von hinten (3rd person) – kräftiger Mann mit Glatze, „Thomas“ auf den Hinterkopf tätowiert.
   gesichtSvg('lisa' | 'max'): Brustbild der Computer-Spieler für die runden Plaketten. */

export function thomasSvg() {
  return `<svg viewBox="0 0 400 270" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="th-haut" cx="42%" cy="26%" r="78%">
      <stop offset="0" stop-color="#f6cfae"/><stop offset=".45" stop-color="#e2a985"/><stop offset=".85" stop-color="#b9785a"/><stop offset="1" stop-color="#94573f"/>
    </radialGradient>
    <linearGradient id="th-nacken" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9c5f44"/><stop offset=".35" stop-color="#d39a78"/><stop offset=".65" stop-color="#d39a78"/><stop offset="1" stop-color="#9c5f44"/>
    </linearGradient>
    <radialGradient id="th-ohr" cx="50%" cy="40%" r="70%">
      <stop offset="0" stop-color="#e8a888"/><stop offset="1" stop-color="#a5654a"/>
    </radialGradient>
    <linearGradient id="th-hemd" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3d4652"/><stop offset="1" stop-color="#1b2027"/>
    </linearGradient>
    <radialGradient id="th-hemdlicht" cx="50%" cy="0%" r="75%">
      <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="th-stoppeln" cx="50%" cy="20%" r="80%">
      <stop offset=".55" stop-color="#4a3428" stop-opacity="0"/><stop offset=".9" stop-color="#4a3428" stop-opacity=".22"/>
    </radialGradient>
    <clipPath id="th-kopf"><ellipse cx="200" cy="86" rx="78" ry="82"/></clipPath>
    <path id="th-bogen" d="M138,116 Q200,138 262,116"/>
  </defs>
  <!-- Schultern und Rücken: kräftig, dunkles T-Shirt -->
  <path d="M4,270 C4,232 26,198 96,183 C126,177 146,172 152,164 L248,164 C254,172 274,177 304,183 C374,198 396,232 396,270 Z" fill="url(#th-hemd)"/>
  <path d="M4,270 C4,232 26,198 96,183 C126,177 146,172 152,164 L248,164 C254,172 274,177 304,183 C374,198 396,232 396,270 Z" fill="url(#th-hemdlicht)"/>
  <path d="M200,206 L200,270" stroke="#11151a" stroke-width="3" opacity=".35"/>
  <path d="M60,214 C90,226 120,232 150,234 M340,214 C310,226 280,232 250,234" stroke="#0f1318" stroke-width="3" fill="none" opacity=".35"/>
  <!-- Nacken: breit, mit Speckfalte -->
  <path d="M146,110 L254,110 L262,184 C240,196 160,196 138,184 Z" fill="url(#th-nacken)"/>
  <path d="M150,150 C175,160 225,160 250,150 M146,166 C172,177 228,177 254,166" stroke="#8d5038" stroke-width="3" fill="none" opacity=".45"/>
  <path d="M136,180 C164,194 236,194 264,180 L270,192 C240,210 160,210 130,192 Z" fill="#2a3139"/>
  <!-- Ohren -->
  <ellipse cx="123" cy="96" rx="15" ry="27" fill="url(#th-ohr)"/>
  <ellipse cx="277" cy="96" rx="15" ry="27" fill="url(#th-ohr)"/>
  <path d="M120,80 C114,92 116,106 122,114 M280,80 C286,92 284,106 278,114" stroke="#8a4f38" stroke-width="3" fill="none" opacity=".6"/>
  <!-- Kopf (Glatze) -->
  <ellipse cx="200" cy="86" rx="78" ry="82" fill="url(#th-haut)"/>
  <g clip-path="url(#th-kopf)">
    <ellipse cx="200" cy="86" rx="78" ry="82" fill="url(#th-stoppeln)"/>
    <!-- Nackenfalten -->
    <!-- Glanz der Lampe -->
    <ellipse cx="176" cy="30" rx="32" ry="17" fill="#fff" opacity=".38" transform="rotate(-18 176 30)"/>
    <ellipse cx="168" cy="26" rx="12" ry="6" fill="#fff" opacity=".55" transform="rotate(-18 168 26)"/>
  </g>
  <!-- Tattoo auf dem Hinterkopf -->
  <g fill="#1f2c3d" opacity=".86">
    <text font-family="'Brush Script MT','Segoe Script','Snell Roundhand',Georgia,serif" font-style="italic" font-weight="700" font-size="40" text-anchor="middle" letter-spacing="1">
      <textPath href="#th-bogen" startOffset="50%">Thomas</textPath>
    </text>
    <path d="M152,138 C176,151 224,151 248,138" stroke="#1f2c3d" stroke-width="2.2" fill="none"/>
    <path d="M196,154 l4,-7 l4,7 l-4,7 z M184,150 l2.5,-4 l2.5,4 l-2.5,4 z M211,150 l2.5,-4 l2.5,4 l-2.5,4 z"/>
    <path d="M134,106 l3,-6 l3,6 l-3,6 z M260,106 l3,-6 l3,6 l-3,6 z"/>
  </g>
</svg>`;
}

/* Brustbilder der Computer-Spieler, Blick nach vorn */
export function gesichtSvg(wer) {
  if (wer === 'lisa') {
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="li-bg" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#fff6e0"/><stop offset="1" stop-color="#e9c99a"/></radialGradient>
    <radialGradient id="li-haut" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#fde0c8"/><stop offset="1" stop-color="#e6a988"/></radialGradient>
    <linearGradient id="li-haar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2622a"/><stop offset="1" stop-color="#a8381a"/></linearGradient>
  </defs>
  <rect width="100" height="100" fill="url(#li-bg)"/>
  <path d="M22,100 C22,60 30,30 50,22 C70,30 78,60 78,100 Z" fill="url(#li-haar)"/>
  <path d="M14,100 C16,84 30,76 50,76 C70,76 84,84 86,100 Z" fill="#2f8f6b"/>
  <path d="M40,76 L50,90 L60,76 Z" fill="#fde0c8"/>
  <rect x="43" y="62" width="14" height="16" rx="6" fill="#e3a283"/>
  <ellipse cx="50" cy="48" rx="18" ry="21" fill="url(#li-haut)"/>
  <path d="M31,46 C30,26 44,20 52,22 C64,22 72,32 69,48 C64,36 56,32 46,34 C40,35 34,40 31,46 Z" fill="url(#li-haar)"/>
  <ellipse cx="43" cy="49" rx="2.3" ry="2.8" fill="#2a3b4c"/><ellipse cx="57" cy="49" rx="2.3" ry="2.8" fill="#2a3b4c"/>
  <circle cx="43.8" cy="48" r=".8" fill="#fff"/><circle cx="57.8" cy="48" r=".8" fill="#fff"/>
  <path d="M39,44 q4,-2.5 8,0 M53,44 q4,-2.5 8,0" stroke="#8a3a1c" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <ellipse cx="38" cy="56" rx="4" ry="2.4" fill="#f29a8a" opacity=".5"/><ellipse cx="62" cy="56" rx="4" ry="2.4" fill="#f29a8a" opacity=".5"/>
  <path d="M44,58 q6,5 12,0" stroke="#b5413a" stroke-width="2" fill="none" stroke-linecap="round"/>
  <circle cx="32.5" cy="54" r="1.8" fill="#f7c948"/><circle cx="67.5" cy="54" r="1.8" fill="#f7c948"/>
</svg>`;
  }
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="mx-bg" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#eef6ff"/><stop offset="1" stop-color="#a9c3df"/></radialGradient>
    <radialGradient id="mx-haut" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#f9d6b8"/><stop offset="1" stop-color="#d9976f"/></radialGradient>
    <linearGradient id="mx-haar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7c068"/><stop offset="1" stop-color="#b98a2e"/></linearGradient>
  </defs>
  <rect width="100" height="100" fill="url(#mx-bg)"/>
  <path d="M10,100 C12,82 28,74 50,74 C72,74 88,82 90,100 Z" fill="#c0392b"/>
  <path d="M10,100 C12,82 28,74 50,74 C72,74 88,82 90,100 Z" fill="none" stroke="#8e2a20" stroke-width="1"/>
  <path d="M30,84 L30,100 M70,84 L70,100 M10,92 L90,92" stroke="#8e2a20" stroke-width="1.2" opacity=".6"/>
  <rect x="42" y="62" width="16" height="14" rx="5" fill="#d38f68"/>
  <ellipse cx="50" cy="47" rx="19" ry="21" fill="url(#mx-haut)"/>
  <path d="M31,52 C32,72 44,76 50,76 C56,76 68,72 69,52 C66,60 60,62 50,62 C40,62 34,60 31,52 Z" fill="url(#mx-haar)"/>
  <path d="M42,62 q8,-4 16,0" stroke="#9a6f22" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M30,44 C28,26 40,20 50,20 C62,20 72,26 70,44 C66,34 58,30 50,31 C42,30 34,34 30,44 Z" fill="url(#mx-haar)"/>
  <ellipse cx="42.5" cy="47" rx="2.2" ry="2.6" fill="#2a3b4c"/><ellipse cx="57.5" cy="47" rx="2.2" ry="2.6" fill="#2a3b4c"/>
  <circle cx="43.3" cy="46" r=".8" fill="#fff"/><circle cx="58.3" cy="46" r=".8" fill="#fff"/>
  <path d="M38,41.5 q4.5,-2.5 9,0 M53,41.5 q4.5,-2.5 9,0" stroke="#9a6f22" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <path d="M48,50 q2,4 4,0" stroke="#b9774f" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M45,58 q5,3 10,0" stroke="#7a3a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
</svg>`;
}
