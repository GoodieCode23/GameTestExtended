/* Skat – Weihnachts-Thema, nur im Dezember (leicht, stört das Spiel nicht):
   Weihnachtsmützen für Lisa und Max, Eiskristalle in den Ecken, zarte Schneeflocken hinter den Karten,
   eine Lichterkette am Tischrand. Die Karten bekommen ihr Thema über setzeThema() in karten.js.

   istDezember()          → true im Dezember
   weihnachtAn(tisch)     schaltet alles ein (Klasse body.weihnachten)
   weihnachtAus()         schaltet alles aus (für den Test) */

export const istDezember = (d = new Date()) => d.getMonth() === 11;

/* Weihnachtsmütze, Spitze nach rechts (für Max gespiegelt) */
const MUETZE = `<svg viewBox="0 0 100 80" aria-hidden="true">
  <defs>
    <linearGradient id="mz-rot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8333f"/><stop offset="1" stop-color="#9e121d"/></linearGradient>
    <radialGradient id="mz-fell" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6ee"/></radialGradient>
  </defs>
  <path d="M12,58 C14,30 34,10 58,8 C74,7 86,16 90,30 C84,24 76,22 70,26 C66,36 70,48 76,56 Z" fill="url(#mz-rot)"/>
  <path d="M40,14 C52,10 66,10 74,16" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="6" y="52" width="76" height="17" rx="8.5" fill="url(#mz-fell)"/>
  <g fill="#c9d3de" opacity=".7"><circle cx="16" cy="60" r="2"/><circle cx="30" cy="63" r="1.6"/><circle cx="46" cy="59" r="2"/><circle cx="62" cy="63" r="1.6"/><circle cx="74" cy="59" r="1.8"/></g>
  <circle cx="88" cy="32" r="9" fill="url(#mz-fell)"/>
</svg>`;

/* Eiskristall für eine Ecke (Äste aus der Ecke heraus) */
function eiskristall() {
  const ast = (x, y, laenge, winkel, tiefe) => {
    if (tiefe < 0 || laenge < 6) return '';
    const r = (winkel * Math.PI) / 180;
    const x2 = x + Math.cos(r) * laenge, y2 = y + Math.sin(r) * laenge;
    let s = `<path d="M${x.toFixed(1)},${y.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}" stroke-width="${(0.6 + tiefe * 0.55).toFixed(2)}"/>`;
    for (let i = 1; i <= 3; i++) {
      const t = i / 4;
      const px = x + (x2 - x) * t, py = y + (y2 - y) * t;
      s += ast(px, py, laenge * (0.42 - i * 0.06), winkel + 60, tiefe - 1) + ast(px, py, laenge * (0.42 - i * 0.06), winkel - 60, tiefe - 1);
    }
    return s;
  };
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><g stroke="#fff" stroke-linecap="round" fill="none">
    ${ast(0, 0, 150, 45, 2)}${ast(0, 0, 95, 15, 1)}${ast(0, 0, 95, 75, 1)}${ast(0, 0, 55, 3, 1)}${ast(0, 0, 55, 87, 1)}
  </g></svg>`;
}

let teile = [];
export function weihnachtAn(tisch) {
  if (document.body.classList.contains('weihnachten')) return;
  document.body.classList.add('weihnachten');
  /* Mützen */
  document.querySelectorAll('.avatar').forEach((a) => {
    const m = document.createElement('div');
    m.className = 'muetze';
    m.innerHTML = MUETZE;
    a.appendChild(m);
    teile.push(m);
  });
  /* Eiskristalle in den vier Ecken, dazu ein frostiger Rand */
  const frost = document.createElement('div');
  frost.className = 'frost';
  frost.setAttribute('aria-hidden', 'true');
  frost.innerHTML = ['lo', 'ro', 'lu', 'ru'].map((e) => `<div class="kristall ${e}">${eiskristall()}</div>`).join('');
  tisch.appendChild(frost);
  teile.push(frost);
  /* Schnee: zarte Flocken, fallen langsam hinter den Karten */
  const schnee = document.createElement('div');
  schnee.className = 'schnee';
  schnee.setAttribute('aria-hidden', 'true');
  const n = Math.round(Math.min(34, Math.max(18, (innerWidth * innerHeight) / 26000)));
  for (let i = 0; i < n; i++) {
    const f = document.createElement('i');
    const kristall = Math.random() < 0.35;
    f.className = kristall ? 'flocke kristall' : 'flocke';
    if (kristall) f.textContent = '❄︎';
    const groesse = kristall ? 9 + Math.random() * 10 : 3 + Math.random() * 5;
    f.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;--g:${groesse.toFixed(1)}px;--o:${(0.18 + Math.random() * 0.3).toFixed(2)};`
      + `--sway:${(10 + Math.random() * 30).toFixed(0)}px;animation-duration:${(14 + Math.random() * 14).toFixed(1)}s,${(3 + Math.random() * 3).toFixed(1)}s;`
      + `animation-delay:-${(Math.random() * 28).toFixed(1)}s,-${(Math.random() * 6).toFixed(1)}s`;
    schnee.appendChild(f);
  }
  tisch.appendChild(schnee);
  teile.push(schnee);
  /* Lichterkette am oberen Tischrand (auf der Ellipse der Tischplatte) */
  const platte = tisch.querySelector('.platte');
  if (platte) {
    const kette = document.createElement('div');
    kette.className = 'lichterkette';
    const farben = ['#ffd75e', '#ff5a5a', '#7fd4ff', '#8dff9a', '#ffd75e', '#ff9ef0'];
    const anzahl = 22;
    for (let i = 0; i < anzahl; i++) {
      const w = Math.PI * (1.06 + (0.88 * i) / (anzahl - 1));
      const b = document.createElement('i');
      b.style.cssText = `left:${(50 + 49.2 * Math.cos(w)).toFixed(2)}%;top:${(46 + 45.2 * Math.sin(w)).toFixed(2)}%;--farbe:${farben[i % farben.length]};animation-delay:-${(Math.random() * 3).toFixed(2)}s`;
      kette.appendChild(b);
    }
    platte.appendChild(kette);
    teile.push(kette);
  }
}
export function weihnachtAus() {
  document.body.classList.remove('weihnachten');
  teile.forEach((t) => t.remove());
  teile = [];
}
