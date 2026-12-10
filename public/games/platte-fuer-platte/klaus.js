/* Platte für Platte – Baumeister Klaus (SVG, ohne Bilddateien).
   Untersetzt und kräftig, kurze dunkle Haare, glatt rasiert. Latzhose mit Zollstock in der Brusttasche,
   Bleistift hinterm Ohr, Akkuschrauber in der Hand. Blick nach vorn.

   klausSvg(id)  id: Vorsilbe für die SVG-ids (mehrere Klause auf einer Seite) */

export function klausSvg(p = 'kl') {
  return `<svg viewBox="0 0 220 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="${p}-haut" cx="42%" cy="35%" r="70%"><stop offset="0" stop-color="#f7cfaa"/><stop offset=".6" stop-color="#e3a77f"/><stop offset="1" stop-color="#c0805c"/></radialGradient>
    <linearGradient id="${p}-hose" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b5b8c"/><stop offset="1" stop-color="#1f3456"/></linearGradient>
    <linearGradient id="${p}-shirt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b7480"/><stop offset="1" stop-color="#3d434c"/></linearGradient>
    <linearGradient id="${p}-haar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a22"/><stop offset="1" stop-color="#1c130f"/></linearGradient>
    <linearGradient id="${p}-schrauber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a2e"/><stop offset="1" stop-color="#d9620b"/></linearGradient>
    <radialGradient id="${p}-schatten" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="110" cy="310" rx="78" ry="10" fill="url(#${p}-schatten)"/>
  <!-- Stiefel -->
  <path d="M62,286 C60,276 66,270 78,270 L100,270 L102,300 C88,304 66,304 56,300 C54,294 56,290 62,286 Z" fill="#5a3a22"/>
  <path d="M158,286 C160,276 154,270 142,270 L120,270 L118,300 C132,304 154,304 164,300 C166,294 164,290 158,286 Z" fill="#5a3a22"/>
  <path d="M56,300 C66,304 88,304 102,300 L102,306 C88,309 66,309 56,306 Z M118,300 C132,304 154,304 164,300 L164,306 C154,309 132,309 118,306 Z" fill="#2b1c11"/>
  <!-- Beine der Latzhose mit Kniepolstern -->
  <path d="M60,196 L106,196 L104,276 L68,276 C64,250 60,224 60,196 Z" fill="url(#${p}-hose)"/>
  <path d="M114,196 L160,196 C160,224 156,250 152,276 L116,276 Z" fill="url(#${p}-hose)"/>
  <rect x="68" y="232" width="32" height="20" rx="6" fill="#23272e"/><rect x="120" y="232" width="32" height="20" rx="6" fill="#23272e"/>
  <path d="M70,276 L104,276 M116,276 L150,276" stroke="#ff9a2e" stroke-width="2" stroke-dasharray="4 3"/>
  <!-- Arme (kräftig, kurz) -->
  <path d="M46,128 C30,140 26,170 32,196 C36,206 50,206 52,194 C50,174 54,152 62,140 Z" fill="url(#${p}-shirt)"/>
  <path d="M174,128 C192,138 198,160 192,180 C188,190 176,188 176,178 C178,164 172,150 160,142 Z" fill="url(#${p}-shirt)"/>
  <!-- Körper: Shirt, dicker Bauch -->
  <path d="M60,118 C80,106 140,106 160,118 C178,130 180,170 172,200 C160,214 60,214 48,200 C40,170 42,130 60,118 Z" fill="url(#${p}-shirt)"/>
  <!-- Latz -->
  <path d="M74,140 L146,140 L150,200 C130,210 90,210 70,200 Z" fill="url(#${p}-hose)"/>
  <path d="M74,140 L64,114 M146,140 L156,114" stroke="#2a4470" stroke-width="9" stroke-linecap="round"/>
  <circle cx="76" cy="142" r="4" fill="#c9ccd2"/><circle cx="144" cy="142" r="4" fill="#c9ccd2"/>
  <path d="M78,146 L142,146 L144,198" stroke="#ff9a2e" stroke-width="1.6" fill="none" stroke-dasharray="4 3" opacity=".8"/>
  <!-- Brusttasche mit Zollstock und Logo -->
  <rect x="88" y="152" width="44" height="30" rx="4" fill="#2a4470"/>
  <rect x="94" y="138" width="8" height="22" rx="1.5" fill="#f2c230" transform="rotate(-8 98 150)"/>
  <path d="M95,142 l7,-1 M95,147 l7,-1 M96,152 l7,-1" stroke="#7a5d0a" stroke-width="1" transform="rotate(-8 98 150)"/>
  <text x="117" y="174" font-family="system-ui, sans-serif" font-weight="900" font-size="12" fill="#ff9a2e" text-anchor="middle">KO</text>
  <!-- Hände -->
  <circle cx="42" cy="198" r="11" fill="url(#${p}-haut)"/>
  <!-- Akkuschrauber in der rechten Hand (vom Betrachter rechts) -->
  <g transform="rotate(-14 184 182)">
    <rect x="170" y="160" width="46" height="18" rx="7" fill="url(#${p}-schrauber)"/>
    <rect x="214" y="166" width="12" height="6" rx="2" fill="#8a8f96"/>
    <path d="M178,176 L192,176 L196,204 L182,206 Z" fill="#2b2f36"/>
    <rect x="178" y="202" width="22" height="12" rx="3" fill="#2b2f36"/>
    <rect x="174" y="163" width="14" height="4" rx="2" fill="#fff" opacity=".35"/>
  </g>
  <circle cx="186" cy="182" r="11" fill="url(#${p}-haut)"/>
  <!-- Hals und Kopf: rund, breites Gesicht, glatt rasiert -->
  <path d="M92,96 L128,96 L130,116 C120,122 100,122 90,116 Z" fill="#d1936c"/>
  <ellipse cx="72" cy="70" rx="8" ry="12" fill="url(#${p}-haut)"/>
  <ellipse cx="148" cy="70" rx="8" ry="12" fill="url(#${p}-haut)"/>
  <ellipse cx="110" cy="64" rx="40" ry="44" fill="url(#${p}-haut)"/>
  <!-- leichte Kontur am Kinn (frisch rasiert) -->
  <path d="M82,84 C88,104 132,104 138,84 C134,102 124,110 110,110 C96,110 86,102 82,84 Z" fill="#c98d6a" opacity=".25"/>
  <!-- Haare: kurz, dunkel, Seitenscheitel -->
  <path d="M70,58 C66,30 86,16 110,16 C136,16 154,30 150,58 C146,46 140,40 132,38 C118,44 98,42 86,36 C80,42 74,48 70,58 Z" fill="url(#${p}-haar)"/>
  <path d="M86,36 C98,30 114,30 132,38" stroke="#5a4436" stroke-width="2" fill="none" opacity=".6"/>
  <!-- Bleistift hinterm Ohr -->
  <g transform="rotate(-28 152 58)"><rect x="140" y="55" width="26" height="5" rx="1" fill="#f2c230"/><path d="M166,55 L172,57.5 L166,60 Z" fill="#e8c9a0"/><rect x="138" y="55" width="4" height="5" fill="#e45f8a"/></g>
  <!-- Gesicht -->
  <path d="M86,52 q9,-6 18,-1 M116,51 q9,-5 18,1" stroke="#2a1d16" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g class="augen">
    <ellipse cx="96" cy="62" rx="4.2" ry="4.8" fill="#2a3b4c"/><ellipse cx="124" cy="62" rx="4.2" ry="4.8" fill="#2a3b4c"/>
    <circle cx="97.4" cy="60.4" r="1.4" fill="#fff"/><circle cx="125.4" cy="60.4" r="1.4" fill="#fff"/>
  </g>
  <path d="M108,64 C106,74 108,78 114,78" stroke="#b9774f" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="88" cy="78" rx="7" ry="4" fill="#ec8f7a" opacity=".35"/><ellipse cx="132" cy="78" rx="7" ry="4" fill="#ec8f7a" opacity=".35"/>
  <path d="M96,88 q14,10 28,0" stroke="#8a3d2c" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>`;
}
