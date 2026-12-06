/* Skat – gezeichnete Figuren (SVG, ohne Bilddateien).
   thomasSvg(): Thomas von hinten (3rd person) – kräftiger Mann mit ovaler Glatze, Krone hinter das linke Ohr tätowiert, helles Langarm-Oberteil mit „Thomas“ im Tattoo-Stil auf dem Rücken.
   gesichtSvg('lisa' | 'max'): Brustbild der Computer-Spieler für die runden Plaketten. */

export function thomasSvg() {
  return `<svg viewBox="0 0 400 270" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="th-haut" cx="42%" cy="26%" r="80%">
      <stop offset="0" stop-color="#f6cfae"/><stop offset=".45" stop-color="#e2a985"/><stop offset=".85" stop-color="#b9785a"/><stop offset="1" stop-color="#94573f"/>
    </radialGradient>
    <linearGradient id="th-nacken" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9c5f44"/><stop offset=".35" stop-color="#d39a78"/><stop offset=".65" stop-color="#d39a78"/><stop offset="1" stop-color="#9c5f44"/>
    </linearGradient>
    <radialGradient id="th-ohr" cx="50%" cy="40%" r="70%">
      <stop offset="0" stop-color="#e8a888"/><stop offset="1" stop-color="#a5654a"/>
    </radialGradient>
    <!-- helles Langarm-Oberteil, Licht der Lampe von oben -->
    <linearGradient id="th-hemd" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f4f1ea"/><stop offset="1" stop-color="#c9c1b2"/>
    </linearGradient>
    <linearGradient id="th-aermel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#a99f8e"/><stop offset=".22" stop-color="#d8d1c4" stop-opacity="0"/><stop offset=".78" stop-color="#d8d1c4" stop-opacity="0"/><stop offset="1" stop-color="#a99f8e"/>
    </linearGradient>
    <radialGradient id="th-stoppeln" cx="50%" cy="20%" r="80%">
      <stop offset=".6" stop-color="#4a3428" stop-opacity="0"/><stop offset=".92" stop-color="#4a3428" stop-opacity=".2"/>
    </radialGradient>
    <clipPath id="th-kopf"><ellipse cx="200" cy="86" rx="62" ry="80"/></clipPath>
  </defs>
  <!-- Schultern, Rücken und Ärmel: kräftig -->
  <path d="M4,270 C4,230 28,198 98,183 C128,177 150,172 158,166 L242,166 C250,172 272,177 302,183 C372,198 396,230 396,270 Z" fill="url(#th-hemd)"/>
  <path d="M4,270 C4,230 28,198 98,183 C128,177 150,172 158,166 L242,166 C250,172 272,177 302,183 C372,198 396,230 396,270 Z" fill="url(#th-aermel)"/>
  <!-- Raglan-Nähte zu den Ärmeln, Falten -->
  <path d="M156,176 C128,200 104,232 96,270 M244,176 C272,200 296,232 304,270" stroke="#9e9483" stroke-width="2.4" fill="none" opacity=".7"/>
  <path d="M40,226 C52,236 62,250 66,268 M360,226 C348,236 338,250 334,268" stroke="#a89e8c" stroke-width="2" fill="none" opacity=".55"/>
  <!-- „Thomas“ auf dem Rücken, im Stil eines Tattoos -->
  <path id="th-ruecken" d="M130,240 Q200,220 270,240" fill="none"/>
  <g fill="#1f2c3d" stroke="#1f2c3d" opacity=".88">
    <text font-family="'Snell Roundhand','Brush Script MT','Segoe Script','URW Chancery L',cursive" font-style="italic" font-weight="700" font-size="35"
      text-anchor="middle" stroke-width=".6" letter-spacing="1"><textPath href="#th-ruecken" startOffset="50%">Thomas</textPath></text>
    <path d="M150,248 C174,257 226,257 250,248" fill="none" stroke-width="2.2"/>
    <path d="M196,255 l4,-6 l4,6 l-4,6 z M184,252 l2.5,-3.5 l2.5,3.5 l-2.5,3.5 z M211,252 l2.5,-3.5 l2.5,3.5 l-2.5,3.5 z" stroke="none"/>
    <path d="M122,228 l2.2,5 l5.3,.4 l-4.1,3.4 l1.3,5.2 l-4.7,-2.9 l-4.7,2.9 l1.3,-5.2 l-4.1,-3.4 l5.3,-.4 z M278,228 l2.2,5 l5.3,.4 l-4.1,3.4 l1.3,5.2 l-4.7,-2.9 l-4.7,2.9 l1.3,-5.2 l-4.1,-3.4 l5.3,-.4 z" stroke="none"/>
  </g>
  <!-- Nacken: breit -->
  <path d="M158,112 L242,112 L250,180 C232,192 168,192 150,180 Z" fill="url(#th-nacken)"/>
  <path d="M160,152 C182,161 218,161 240,152" stroke="#8d5038" stroke-width="3" fill="none" opacity=".4"/>
  <!-- Rippbündchen am Hals -->
  <path d="M146,176 C170,192 230,192 254,176 L260,188 C234,206 166,206 140,188 Z" fill="#ddd6c8" stroke="#b3a996" stroke-width="1.5"/>
  <path d="M152,184 C176,198 224,198 248,184" stroke="#b3a996" stroke-width="1" fill="none" stroke-dasharray="2 3"/>
  <!-- Ohren -->
  <ellipse cx="139" cy="98" rx="13" ry="24" fill="url(#th-ohr)"/>
  <ellipse cx="261" cy="98" rx="13" ry="24" fill="url(#th-ohr)"/>
  <path d="M137,84 C132,95 133,108 138,116 M263,84 C268,95 267,108 262,116" stroke="#8a4f38" stroke-width="2.6" fill="none" opacity=".6"/>
  <!-- Kopf: oval, Glatze -->
  <ellipse cx="200" cy="86" rx="62" ry="80" fill="url(#th-haut)"/>
  <g clip-path="url(#th-kopf)">
    <ellipse cx="200" cy="86" rx="62" ry="80" fill="url(#th-stoppeln)"/>
    <ellipse cx="182" cy="30" rx="24" ry="15" fill="#fff" opacity=".38" transform="rotate(-20 182 30)"/>
    <ellipse cx="176" cy="26" rx="9" ry="5" fill="#fff" opacity=".55" transform="rotate(-20 176 26)"/>
    <path d="M168,150 C186,158 214,158 232,150" stroke="#8d5038" stroke-width="2.5" fill="none" opacity=".35"/>
  </g>
  <!-- Tattoo: Krone hinter dem linken Ohr -->
  <g transform="rotate(-10 160 116)" fill="#1f2c3d" stroke="#1f2c3d" stroke-linejoin="round" opacity=".88">
    <path d="M149,126 L147,108 L154,116 L160,104 L166,116 L173,108 L171,126 Z" fill="none" stroke-width="2.4"/>
    <path d="M149,126 L171,126" stroke-width="3.2"/>
    <circle cx="147" cy="106.5" r="2" stroke="none"/><circle cx="160" cy="102" r="2.3" stroke="none"/><circle cx="173" cy="106.5" r="2" stroke="none"/>
    <path d="M160,113 l2.5,4 l-2.5,4 l-2.5,-4 z" stroke="none"/>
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
<g class="augen">
  <ellipse cx="43" cy="49" rx="2.3" ry="2.8" fill="#2a3b4c"/><ellipse cx="57" cy="49" rx="2.3" ry="2.8" fill="#2a3b4c"/>
  <circle cx="43.8" cy="48" r=".8" fill="#fff"/><circle cx="57.8" cy="48" r=".8" fill="#fff"/>
  </g>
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
<g class="augen">
  <ellipse cx="42.5" cy="47" rx="2.2" ry="2.6" fill="#2a3b4c"/><ellipse cx="57.5" cy="47" rx="2.2" ry="2.6" fill="#2a3b4c"/>
  <circle cx="43.3" cy="46" r=".8" fill="#fff"/><circle cx="58.3" cy="46" r=".8" fill="#fff"/>
  </g>
  <path d="M38,41.5 q4.5,-2.5 9,0 M53,41.5 q4.5,-2.5 9,0" stroke="#9a6f22" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <path d="M48,50 q2,4 4,0" stroke="#b9774f" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M45,58 q5,3 10,0" stroke="#7a3a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
</svg>`;
}
