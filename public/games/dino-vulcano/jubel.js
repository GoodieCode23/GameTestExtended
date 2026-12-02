/* Dino Vulcano – kleine Freude-Effekte über der Szene (nur DOM/CSS, keine Last für die 3D-Szene).

   konfetti(el | {x, y}, { n })   bunte Schnipsel springen aus einem Knopf (oder einem Punkt) heraus
   plus(text, ziel)               „+100“ steigt auf und fliegt zur Anzeige ziel (z. B. die Punkte-Pille)
   huepfen(el)                    Anzeige hüpft kurz (Punkte, Bernstein, Auftrag)
   banner(text, unter)            großes goldenes Banner in der Mitte, verschwindet nach ~2 s
   Bei „Bewegung reduzieren“ (prefers-reduced-motion) gibt es nur das Hüpfen und das Banner, ohne Flug. */

const FARBEN = ['#ffd23f', '#ff7ab8', '#5aa8ff', '#6fd46f', '#c58cff', '#ff8a3d'];
const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let ebene = null;
function lage() {
  if (!ebene) { ebene = document.createElement('div'); ebene.className = 'jubel-ebene'; ebene.setAttribute('aria-hidden', 'true'); document.body.appendChild(ebene); }
  return ebene;
}
const mitte = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

export function konfetti(wo, { n = 22, streu = 1 } = {}) {
  if (ruhig()) return;
  const { x, y } = wo instanceof Element ? mitte(wo) : wo;
  const e = lage();
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.className = `schnipsel${i % 3 === 0 ? ' rund' : ''}`;
    const a = Math.random() * Math.PI * 2, v = (60 + Math.random() * 110) * streu;
    s.style.cssText = `left:${x}px;top:${y}px;background:${FARBEN[i % FARBEN.length]};`
      + `--dx:${(Math.cos(a) * v).toFixed(0)}px;--dy:${(Math.sin(a) * v - 70 * streu).toFixed(0)}px;--fall:${(120 + Math.random() * 120).toFixed(0)}px;`
      + `--dreh:${(Math.random() * 720 - 360).toFixed(0)}deg;animation-delay:${(Math.random() * 0.08).toFixed(2)}s`;
    e.appendChild(s);
    setTimeout(() => s.remove(), 1500);
  }
}

export function plus(text, ziel, von = null) {
  const e = lage(), z = ziel && mitte(ziel);
  const start = von ? (von instanceof Element ? mitte(von) : von) : { x: innerWidth / 2, y: innerHeight * 0.42 };
  const p = document.createElement('div');
  p.className = 'plus'; p.textContent = text;
  p.style.left = `${start.x}px`; p.style.top = `${start.y}px`;
  if (z && !ruhig()) { p.style.setProperty('--zx', `${(z.x - start.x).toFixed(0)}px`); p.style.setProperty('--zy', `${(z.y - start.y).toFixed(0)}px`); p.classList.add('fliegt'); }
  e.appendChild(p);
  setTimeout(() => { p.remove(); if (ziel) huepfen(ziel); }, ruhig() ? 900 : 1100);
}

export function huepfen(el) {
  if (!el) return;
  el.classList.remove('huepft'); void el.offsetWidth; el.classList.add('huepft');
  setTimeout(() => el.classList.remove('huepft'), 600);
}

export function banner(text, unter = '') {
  const e = lage();
  e.querySelectorAll('.jubel-banner').forEach((b) => b.remove());
  const b = document.createElement('div');
  b.className = 'jubel-banner';
  b.innerHTML = '<b></b><small></small>';
  b.querySelector('b').textContent = text; b.querySelector('small').textContent = unter;
  e.appendChild(b);
  konfetti({ x: innerWidth / 2, y: innerHeight * 0.36 }, { n: 34, streu: 1.5 });
  setTimeout(() => b.remove(), 2400);
}
