/* Skat – gezeichnete Figuren (SVG, ohne Bilddateien).
   rueckenSvg({ figur, farbe, name }, id): der eigene Spieler von hinten (3rd person), name (optional) im Tattoo-Stil auf dem Rücken.
     figur: 'glatze' (Thomas: ovale Glatze, Krone hinter das linke Ohr tätowiert) · 'opa' (Glatze nur oben, kurze graue Haare rundherum, Brille, gebeugter Rücken, Hemd mit Kragen)
            · 'frau' (junge Asiatin: schmale Schultern, schwarzer Zopf, Spange) · 'kind' (Junge, kleiner, mit Cappy); farbe: Schlüssel aus OBERTEIL; id: Vorsilbe für die SVG-ids (mehrere Figuren auf einer Seite).
   gesichtSvg('lisa' | 'max'): Brustbild der Computer-Spieler für die runden Plaketten. */

export const FIGUREN = [
  { id: 'glatze', name: 'Glatze mit Krone' },
  { id: 'opa', name: 'Opa' },
  { id: 'frau', name: 'Junge Frau mit langen schwarzen Haaren' },
  { id: 'kind', name: 'Kind' },
];
/* Oberteil: oben, unten, Schatten, Naht, Bündchen, Bündchen-Rand, Tattoo-Farbe */
export const OBERTEIL = {
  hell: { name: 'Hell', farben: ['#f4f1ea', '#c9c1b2', '#a99f8e', '#9e9483', '#ddd6c8', '#b3a996', '#1f2c3d'] },
  blau: { name: 'Blau', farben: ['#5b8bd0', '#2b4f86', '#1f3a66', '#1d3560', '#4875b4', '#24457a', '#f6ecd2'] },
  gruen: { name: 'Grün', farben: ['#56a37c', '#2a6448', '#1f4c36', '#1d4532', '#468a66', '#245a40', '#f6ecd2'] },
  xmas: { name: 'Weihnachtspulli', muster: true, farben: ['#c8343b', '#8a1d22', '#6a1418', '#6a1418', '#1f6b3a', '#154d29', '#fff6df'] },
  rot: { name: 'Rot', farben: ['#d6574f', '#8e2723', '#6e1d1a', '#6a1c19', '#bd4740', '#7c221e', '#fbeed2'] },
  schwarz: { name: 'Schwarz', farben: ['#54575f', '#23252b', '#17181c', '#15161a', '#43464e', '#1c1d22', '#e8c66a'] },
};
export const NAME_MAX = 12;

const XML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const xml = (s) => String(s).replace(/[&<>"']/g, (c) => XML[c]);

/* Weihnachtspulli: gestrickte Borten (Zickzack, Punkte) und Schneeflocken auf den Ärmeln – die Rückenmitte bleibt frei für den Namen */
function strickmuster(p, form) {
  const flocke = (x, y, r) => `<g transform="translate(${x} ${y})" stroke="#fff6df" stroke-width="2.2" stroke-linecap="round">
    <path d="M0,-${r} V${r} M-${(r * 0.87).toFixed(1)},-${r / 2} L${(r * 0.87).toFixed(1)},${r / 2} M-${(r * 0.87).toFixed(1)},${r / 2} L${(r * 0.87).toFixed(1)},-${r / 2}"/></g>`;
  let zack = 'M0,205', punkte = '', rauten = '';
  for (let x = 0; x <= 400; x += 12) {
    zack += ` L${x + 6},199 L${x + 12},205`;
    punkte += `<circle cx="${x + 6}" cy="194" r="1.8"/><circle cx="${x}" cy="211" r="1.8"/>`;
    rauten += `<path d="M${x + 6},258 l4,5 l-4,5 l-4,-5 z"/>`;
  }
  return `<clipPath id="${p}-rumpf"><path d="${form}"/></clipPath>
  <g clip-path="url(#${p}-rumpf)">
    <rect x="0" y="188" width="400" height="28" fill="#1f6b3a"/>
    <path d="${zack}" stroke="#fff6df" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
    <g fill="#fff6df">${punkte}</g>
    <rect x="0" y="254" width="400" height="16" fill="#1f6b3a"/>
    <g fill="#fff6df">${rauten}</g>
    ${flocke(52, 236, 7)}${flocke(348, 236, 7)}${flocke(96, 232, 5)}${flocke(304, 232, 5)}
    <g fill="#f7c948"><circle cx="74" cy="226" r="2"/><circle cx="326" cy="226" r="2"/></g>
  </g>`;
}

const OHREN = (p, dx = 0, dy = 0, gross = 1) => `<g transform="translate(0 ${dy})${gross !== 1 ? ` translate(200 98) scale(1 ${gross}) translate(-200 -98)` : ''}">
  <ellipse cx="${139 + dx}" cy="98" rx="13" ry="24" fill="url(#${p}-ohr)"/>
  <ellipse cx="${261 - dx}" cy="98" rx="13" ry="24" fill="url(#${p}-ohr)"/>
  <path d="M${137 + dx},84 C${132 + dx},95 ${133 + dx},108 ${138 + dx},116 M${263 - dx},84 C${268 - dx},95 ${267 - dx},108 ${262 - dx},116" stroke="#8a4f38" stroke-width="2.6" fill="none" opacity=".6"/></g>`;

function kopf(figur, p) {
  if (figur === 'opa') {
    /* kurze graue Haare: Reihen feiner Striche, die nach unten zur Mitte wachsen */
    let dunkel = '', hell = '';
    for (let y = 70, r = 0; y <= 142; y += 6, r++) {
      for (let x = 136 + (r % 2) * 5; x <= 264; x += 10) {
        const k = ((x * 7 + y * 13) % 5) - 2;
        const dx = ((200 - x) / 22).toFixed(1);
        dunkel += `M${x + k},${y} l${dx},6 `;
        if ((x + y) % 3 === 0) hell += `M${x + k + 3},${y + 2} l${dx},5 `;
      }
    }
    return `${OHREN(p)}
  <ellipse cx="200" cy="86" rx="62" ry="80" fill="url(#${p}-haut)"/>
  <!-- kurze graue Haare rundherum, im Nacken ein sauberer Haaransatz -->
  <g clip-path="url(#${p}-kopf)">
    <path d="M120,0 L280,0 L280,122 C266,134 250,144 236,148 C222,142 212,146 200,148 C188,146 178,142 164,148 C150,144 134,134 120,122 Z" fill="url(#${p}-graukurz)"/>
    <path d="${dunkel}" stroke="#7a808a" stroke-width="1" stroke-linecap="round" opacity=".4"/>
    <path d="${hell}" stroke="#f4f5f7" stroke-width="1" stroke-linecap="round" opacity=".55"/>
    <path d="M164,148 C178,142 188,146 200,148 C212,146 222,142 236,148" stroke="#7d838c" stroke-width="1.5" fill="none" opacity=".5"/>
  </g>
  <!-- Glatze nur oben auf dem Kopf -->
  <g clip-path="url(#${p}-kopf)">
    <ellipse cx="200" cy="38" rx="50" ry="42" fill="url(#${p}-glatze)" filter="url(#${p}-glatt)"/>
    <ellipse cx="186" cy="24" rx="20" ry="11" fill="#fff" opacity=".34" transform="rotate(-20 186 24)"/>
    <ellipse cx="181" cy="21" rx="8" ry="4.5" fill="#fff" opacity=".5" transform="rotate(-20 181 21)"/>
    <g fill="#8a5a3c" opacity=".22"><circle cx="216" cy="32" r="3.6"/><circle cx="224" cy="46" r="2.4"/><circle cx="196" cy="54" r="2"/></g>
  </g>
  <!-- Brillenbügel: oben über den Ohransatz, dann hinter dem Ohr am Kopf entlang nach unten -->
  <g stroke="#3e3226" stroke-width="2.6" fill="none" stroke-linecap="round">
    <path d="M129,74 C133,72 137,73 140,76 C143,84 143,96 141,106 C140,110 138,112 136,113"/>
    <path d="M271,74 C267,72 263,73 260,76 C257,84 257,96 259,106 C260,110 262,112 264,113"/>
  </g>
  <path d="M138,78 C140,86 140,96 139,104 M262,78 C260,86 260,96 261,104" stroke="#a08870" stroke-width=".9" fill="none" opacity=".6"/>
  <!-- Falten im Nacken -->
  <path d="M172,166 C188,172 212,172 228,166 M176,174 C190,179 210,179 224,174" stroke="#8d5038" stroke-width="2" fill="none" opacity=".35"/>`;
  }
  if (figur === 'frau') {
    return `${OHREN(p, 8, 2)}
  <ellipse cx="200" cy="88" rx="56" ry="74" fill="url(#${p}-haut2)"/>
  <!-- glatte schwarze Haare, im Nacken zum langen Zopf gebunden -->
  <path d="M142,96 C138,36 166,12 200,12 C234,12 262,36 258,96 C256,118 244,134 228,140 C218,138 210,136 200,136 C190,136 182,138 172,140 C156,134 144,118 142,96 Z" fill="url(#${p}-schwarz)"/>
  <g stroke="#5a6070" stroke-width="1.5" fill="none" opacity=".5" stroke-linecap="round">
    <path d="M156,52 C160,90 176,120 196,134 M172,26 C176,70 186,110 198,132 M200,16 L200,132 M228,26 C224,70 214,110 202,132 M244,52 C240,90 224,120 204,134"/>
  </g>
  <path d="M158,50 C176,36 224,36 242,50" stroke="#9aa3b6" stroke-width="8" fill="none" opacity=".35" stroke-linecap="round"/>
  <path d="M170,44 C184,37 202,36 214,38" stroke="#d6dce6" stroke-width="2.6" fill="none" opacity=".5" stroke-linecap="round"/>
  <!-- Zopf über den Rücken -->
  <path d="M188,140 C182,158 184,178 192,200 C196,208 204,208 208,200 C216,178 218,158 212,140 Z" fill="url(#${p}-schwarz)"/>
  <path d="M196,150 C194,168 196,184 200,202 M204,150 C206,168 205,184 202,200" stroke="#5a6070" stroke-width="1.4" fill="none" opacity=".55"/>
  <path d="M192,154 C196,174 198,188 200,198" stroke="#9aa3b6" stroke-width="3" fill="none" opacity=".3" stroke-linecap="round"/>
  <ellipse cx="200" cy="141" rx="15" ry="7" fill="#e45f8a"/><ellipse cx="200" cy="139" rx="11" ry="3" fill="#ff9dbb" opacity=".7"/>
  <!-- Haarspange -->
  <g transform="rotate(-24 234 70)">
    <rect x="220" y="65" width="28" height="8" rx="4" fill="#f7d36a"/>
    <circle cx="226" cy="69" r="2.2" fill="#fff" opacity=".9"/><circle cx="234" cy="69" r="2.2" fill="#fff" opacity=".9"/><circle cx="242" cy="69" r="2.2" fill="#fff" opacity=".9"/>
  </g>`;
  }
  if (figur === 'kind') {
    return `${OHREN(p, 6, 14)}
  <ellipse cx="200" cy="102" rx="58" ry="64" fill="url(#${p}-haut2)"/>
  <!-- braune Haare unter dem Cappy, im Nacken weiche Spitzen -->
  <path d="M144,96 C144,80 160,70 200,70 C240,70 256,80 256,96 C255,124 248,140 238,148 C234,140 230,142 226,150 C222,142 216,144 212,152 C208,144 204,144 200,153 C196,144 192,144 188,152 C184,144 178,142 174,150 C170,142 166,140 162,148 C152,140 145,124 144,96 Z" fill="url(#${p}-braun)"/>
  <g stroke="#4a2a12" stroke-width="1.8" fill="none" opacity=".4" stroke-linecap="round">
    <path d="M168,100 C164,116 164,130 166,144 M186,104 C184,120 186,134 188,148 M214,104 C216,120 214,134 212,148 M232,100 C236,116 236,130 234,144"/>
  </g>
  <!-- Cappy (von hinten): Kappe mit Öffnung und Verschluss, Haare schauen heraus -->
  <path d="M138,98 C134,52 162,30 200,30 C238,30 266,52 262,98 C250,104 236,106 224,104 C224,90 214,82 200,82 C186,82 176,90 176,104 C164,106 150,104 138,98 Z" fill="url(#${p}-cappy)"/>
  <path d="M200,32 L200,82 M168,38 C160,56 158,78 160,102 M232,38 C240,56 242,78 240,102" stroke="#00000030" stroke-width="2" fill="none"/>
  <circle cx="200" cy="32" r="5.5" fill="url(#${p}-cappy)" stroke="#00000030" stroke-width="1.5"/>
  <path d="M180,90 C182,84 190,80 200,80 C210,80 218,84 220,90 C214,88 186,88 180,90 Z" fill="url(#${p}-braun)"/>
  <path d="M176,100 C186,96 214,96 224,100 L224,108 C214,104 186,104 176,108 Z" fill="#23262c"/>
  <rect x="193" y="98" width="14" height="9" rx="2" fill="#d4d7dc"/>
  <ellipse cx="176" cy="48" rx="18" ry="8" fill="#fff" opacity=".28" transform="rotate(-25 176 48)"/>`;
  }
  /* Glatze mit Krone */
  return `${OHREN(p)}
  <ellipse cx="200" cy="86" rx="62" ry="80" fill="url(#${p}-haut)"/>
  <g clip-path="url(#${p}-kopf)">
    <ellipse cx="200" cy="86" rx="62" ry="80" fill="url(#${p}-stoppeln)"/>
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
  </g>`;
}

export function rueckenSvg({ figur = 'glatze', farbe = 'hell', name = '' } = {}, p = 'th') {
  const art = OBERTEIL[farbe] || OBERTEIL.hell;
  const [oben, unten, schatten, naht, buendchen, buendRand, tinte] = art.farben;
  const text = String(name).trim().slice(0, NAME_MAX);
  const groesse = text.length <= 6 ? 35 : Math.max(20, Math.round((35 * 6.5) / text.length));
  /* Opa: runde, abfallende Schultern, leicht gebeugter Rücken */
  const KOERPER = figur === 'opa'
    ? 'M48,270 C50,236 68,214 108,200 C136,190 150,178 160,162 L240,162 C250,178 264,190 292,200 C332,214 350,236 352,270 Z'
    : 'M4,270 C4,230 28,198 98,183 C128,177 150,172 158,166 L242,166 C250,172 272,177 302,183 C372,198 396,230 396,270 Z';
  const buckel = figur === 'opa' ? '<path d="M114,214 C160,188 240,188 286,214" stroke="#fff" stroke-width="16" fill="none" opacity=".045" stroke-linecap="round"/>' : '';
  const dy = 0;
  /* Körperbau: junge Frau schmaler, Kind kleiner (von unten Mitte aus skaliert) */
  const tattoo = text ? `
  <path id="${p}-ruecken" d="M130,${240 + dy} Q200,${220 + dy} 270,${240 + dy}" fill="none"/>
  <g fill="${tinte}" stroke="${tinte}" opacity=".9">
    <text font-family="'Snell Roundhand','Brush Script MT','Segoe Script','URW Chancery L',cursive" font-style="italic" font-weight="700" font-size="${groesse}"
      text-anchor="middle" stroke-width=".6" letter-spacing="1"><textPath href="#${p}-ruecken" startOffset="50%">${xml(text)}</textPath></text>
    <path d="M150,${248 + dy} C174,${257 + dy} 226,${257 + dy} 250,${248 + dy}" fill="none" stroke-width="2.2"/>
    <path d="M196,${255 + dy} l4,-6 l4,6 l-4,6 z M184,${252 + dy} l2.5,-3.5 l2.5,3.5 l-2.5,3.5 z M211,${252 + dy} l2.5,-3.5 l2.5,3.5 l-2.5,3.5 z" stroke="none"/>
    <path d="M122,${228 + dy} l2.2,5 l5.3,.4 l-4.1,3.4 l1.3,5.2 l-4.7,-2.9 l-4.7,2.9 l1.3,-5.2 l-4.1,-3.4 l5.3,-.4 z M278,${228 + dy} l2.2,5 l5.3,.4 l-4.1,3.4 l1.3,5.2 l-4.7,-2.9 l-4.7,2.9 l1.3,-5.2 l-4.1,-3.4 l5.3,-.4 z" stroke="none"/>
  </g>` : '';
  const bau = figur === 'kind' ? 'translate(200 270) scale(.66 .8) translate(-200 -270)' : '';
  const koerper = `  <g transform="${bau}">
  <!-- Schultern, Rücken und Ärmel -->
  <path d="${KOERPER}" fill="url(#${p}-hemd)"/>
  <path d="${KOERPER}" fill="url(#${p}-aermel)"/>
  ${buckel}
  ${art.muster ? strickmuster(p, KOERPER) : ''}
  ${figur === 'opa'
    ? `<!-- Hemd: eingesetzte Ärmel, Passe über den Schultern, kleine Rückenfalte -->
  <path d="M104,206 C98,226 94,248 94,270 M296,206 C302,226 306,248 306,270" stroke="${naht}" stroke-width="2" fill="none" opacity=".6"/>
  <path d="M84,212 C140,198 260,198 316,212" stroke="${naht}" stroke-width="2" fill="none" opacity=".7"/>
  <path d="M84,215 C140,201 260,201 316,215" stroke="${naht}" stroke-width="1" fill="none" opacity=".4" stroke-dasharray="2 3"/>
  <path d="M194,204 L192,222 M206,204 L208,222" stroke="${naht}" stroke-width="1.6" fill="none" opacity=".55"/>`
    : `<path d="M156,176 C128,200 104,232 96,270 M244,176 C272,200 296,232 304,270" stroke="${naht}" stroke-width="2.4" fill="none" opacity=".7"/>`}
  ${figur === 'opa' ? '' : `<path d="M40,226 C52,236 62,250 66,268 M360,226 C348,236 338,250 334,268" stroke="${naht}" stroke-width="2" fill="none" opacity=".55"/>`}
  ${tattoo}
  <!-- Nacken -->
  <path d="M158,112 L242,112 L250,180 C232,192 168,192 150,180 Z" fill="url(#${p}-nacken)"/>
  <path d="M160,152 C182,161 218,161 240,152" stroke="#8d5038" stroke-width="3" fill="none" opacity=".4"/>
  ${figur === 'opa'
    ? `<!-- Hemdkragen: Steg um den Hals, umgelegter Kragen darüber -->
  <path d="M152,160 C172,172 228,172 248,160 L252,174 C230,188 170,188 148,174 Z" fill="${oben}" stroke="${naht}" stroke-width="1.4"/>
  <path d="M144,172 C168,188 232,188 256,172 L266,192 C238,210 162,210 134,192 Z" fill="${oben}" stroke="${naht}" stroke-width="1.6"/>
  <path d="M144,172 C168,188 232,188 256,172 L266,192 C238,210 162,210 134,192 Z" fill="url(#${p}-aermel)" opacity=".5"/>
  <path d="M140,190 C166,204 234,204 260,190" stroke="${naht}" stroke-width="1" fill="none" opacity=".5" stroke-dasharray="2 3"/>`
    : `<!-- Rippbündchen am Hals -->
  <path d="M146,176 C170,192 230,192 254,176 L260,188 C234,206 166,206 140,188 Z" fill="${buendchen}" stroke="${buendRand}" stroke-width="1.5"/>
  <path d="M152,184 C176,198 224,198 248,184" stroke="${buendRand}" stroke-width="1" fill="none" stroke-dasharray="2 3"/>`}
  </g>
`;
  /* junge Frau: schmale, abfallende Schultern, schlanker Hals, runder Ausschnitt */
  const FRAU = 'M72,270 C74,240 92,218 130,206 C156,198 170,190 178,176 L222,176 C230,190 244,198 270,206 C308,218 326,240 328,270 Z';
  const frauKoerper = `
  <path d="${FRAU}" fill="url(#${p}-hemd)"/>
  <path d="${FRAU}" fill="url(#${p}-aermel)"/>
  ${art.muster ? strickmuster(p, FRAU) : ''}
  <path d="M150,204 C140,222 134,246 132,270 M250,204 C260,222 266,246 268,270" stroke="${naht}" stroke-width="2" fill="none" opacity=".5"/>
  ${tattoo}
  <path d="M180,120 L220,120 L226,188 C214,196 186,196 174,188 Z" fill="url(#${p}-nacken)"/>
  <path d="M166,182 C180,200 220,200 234,182 L238,188 C222,208 178,208 162,188 Z" fill="${buendchen}" stroke="${buendRand}" stroke-width="1.2"/>`;
  return `<svg viewBox="0 0 400 270" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" data-ruecken="${figur}">
  <defs>
    <radialGradient id="${p}-haut" cx="42%" cy="26%" r="80%">
      <stop offset="0" stop-color="#f6cfae"/><stop offset=".45" stop-color="#e2a985"/><stop offset=".85" stop-color="#b9785a"/><stop offset="1" stop-color="#94573f"/>
    </radialGradient>
    <linearGradient id="${p}-nacken" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9c5f44"/><stop offset=".35" stop-color="#d39a78"/><stop offset=".65" stop-color="#d39a78"/><stop offset="1" stop-color="#9c5f44"/>
    </linearGradient>
    <radialGradient id="${p}-ohr" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#e8a888"/><stop offset="1" stop-color="#a5654a"/></radialGradient>
    <linearGradient id="${p}-hemd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/></linearGradient>
    <linearGradient id="${p}-aermel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${schatten}"/><stop offset=".22" stop-color="${oben}" stop-opacity="0"/><stop offset=".78" stop-color="${oben}" stop-opacity="0"/><stop offset="1" stop-color="${schatten}"/>
    </linearGradient>
    <radialGradient id="${p}-stoppeln" cx="50%" cy="20%" r="80%"><stop offset=".6" stop-color="#4a3428" stop-opacity="0"/><stop offset=".92" stop-color="#4a3428" stop-opacity=".2"/></radialGradient>
    <radialGradient id="${p}-haut2" cx="42%" cy="30%" r="80%"><stop offset="0" stop-color="#f8dcc0"/><stop offset=".5" stop-color="#ebbb98"/><stop offset="1" stop-color="#b98262"/></radialGradient>
    <linearGradient id="${p}-grau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f7"/><stop offset=".6" stop-color="#d4d8de"/><stop offset="1" stop-color="#aab0b9"/></linearGradient>
    <linearGradient id="${p}-schwarz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2f3a"/><stop offset=".5" stop-color="#161921"/><stop offset="1" stop-color="#0b0c11"/></linearGradient>
    <radialGradient id="${p}-braun" cx="40%" cy="25%" r="85%"><stop offset="0" stop-color="#b07438"/><stop offset=".6" stop-color="#7a4a1e"/><stop offset="1" stop-color="#4a2a10"/></radialGradient>
    <clipPath id="${p}-kopf"><ellipse cx="200" cy="86" rx="62" ry="80"/></clipPath>
    <linearGradient id="${p}-graukurz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dce0"/><stop offset="1" stop-color="#a3a9b1"/></linearGradient>
    <filter id="${p}-weich" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.6"/></filter>
    <filter id="${p}-glatt" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
    <radialGradient id="${p}-glatze" cx="42%" cy="30%" r="75%"><stop offset="0" stop-color="#f6cfae"/><stop offset=".7" stop-color="#e3ad8b"/><stop offset="1" stop-color="#d89f80"/></radialGradient>
    <radialGradient id="${p}-cappy" cx="40%" cy="20%" r="90%"><stop offset="0" stop-color="#ff7a59"/><stop offset=".7" stop-color="#e2452b"/><stop offset="1" stop-color="#a82a18"/></radialGradient>
  </defs>
${figur === 'frau' ? frauKoerper : koerper}
  ${figur === 'opa' ? `<g transform="translate(0 8)">${kopf(figur, p)}</g>` : kopf(figur, p)}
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
