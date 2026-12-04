/* Einhorn Regenbogen – Freude-Effekte über der Szene (nur DOM/CSS, belastet die 3D-Szene nicht).

   plus(text, x, y, art)        „+10“ steigt am Einhorn auf (art: '' | 'gross' | 'minus')
   flieg(text, x, y, ziel)      Symbol fliegt in eine Anzeige (z. B. 🌈 in die Regenbogen-Leiste)
   huepfen(el)                  Anzeige hüpft kurz
   konfetti(x, y, { n, streu }) Herzchen- und Sternchen-Konfetti
   banner(text, unter)          großes Banner in der Mitte (2,2 s)
   platsch()                    Schlammspritzer am Bildschirmrand
   Bei „Bewegung reduzieren“ gibt es keine fliegenden Teile. */

const FARBEN = ['#ff4fa8', '#ffd23f', '#b36bff', '#5fd0ff', '#7be3a0', '#ff9a3c'];
const FORMEN = ['💖', '⭐', '✨', '💜', '🌸'];
const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let ebene = null;
function lage() {
  if (!ebene) { ebene = document.createElement('div'); ebene.className = 'jubel-ebene'; ebene.setAttribute('aria-hidden', 'true'); document.body.appendChild(ebene); }
  return ebene;
}
const mitte = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

export function plus(text, x, y, art = '') {
  const p = document.createElement('div');
  p.className = `plus ${art}`; p.textContent = text;
  p.style.left = `${x}px`; p.style.top = `${y}px`;
  lage().appendChild(p);
  setTimeout(() => p.remove(), 1000);
}

export function flieg(text, x, y, ziel) {
  if (!ziel) return;
  const z = mitte(ziel);
  const p = document.createElement('div');
  p.className = 'flieg'; p.textContent = text;
  p.style.left = `${x}px`; p.style.top = `${y}px`;
  p.style.setProperty('--zx', `${(z.x - x).toFixed(0)}px`); p.style.setProperty('--zy', `${(z.y - y).toFixed(0)}px`);
  if (ruhig()) p.classList.add('still');
  lage().appendChild(p);
  setTimeout(() => { p.remove(); huepfen(ziel); }, 750);
}

export function huepfen(el) {
  if (!el) return;
  el.classList.remove('huepft'); void el.offsetWidth; el.classList.add('huepft');
  setTimeout(() => el.classList.remove('huepft'), 500);
}

export function konfetti(x, y, { n = 24, streu = 1 } = {}) {
  if (ruhig()) return;
  const e = lage();
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    const form = i % 4 === 0;
    s.className = form ? 'schnipsel form' : `schnipsel${i % 3 === 0 ? ' rund' : ''}`;
    if (form) s.textContent = FORMEN[i % FORMEN.length]; else s.style.background = FARBEN[i % FARBEN.length];
    const a = Math.random() * Math.PI * 2, v = (70 + Math.random() * 130) * streu;
    s.style.left = `${x}px`; s.style.top = `${y}px`;
    s.style.setProperty('--dx', `${(Math.cos(a) * v).toFixed(0)}px`);
    s.style.setProperty('--dy', `${(Math.sin(a) * v - 80 * streu).toFixed(0)}px`);
    s.style.setProperty('--fall', `${(140 + Math.random() * 140).toFixed(0)}px`);
    s.style.setProperty('--dreh', `${(Math.random() * 720 - 360).toFixed(0)}deg`);
    s.style.animationDelay = `${(Math.random() * 0.1).toFixed(2)}s`;
    e.appendChild(s);
    setTimeout(() => s.remove(), 1700);
  }
}

export function banner(text, unter = '') {
  const e = lage();
  e.querySelectorAll('.jubel-banner').forEach((b) => b.remove());
  const b = document.createElement('div');
  b.className = 'jubel-banner';
  b.innerHTML = '<b></b><small></small>';
  b.querySelector('b').textContent = text;
  b.querySelector('small').textContent = unter;
  e.appendChild(b);
  konfetti(innerWidth / 2, innerHeight * 0.34, { n: 30, streu: 1.4 });
  setTimeout(() => b.remove(), 2200);
}

export function platsch() {
  const e = lage();
  for (let i = 0; i < 4; i++) {
    const p = document.createElement('i');
    p.className = 'klecks';
    const links = i % 2 === 0;
    p.style.left = links ? `${2 + Math.random() * 14}%` : `${76 + Math.random() * 14}%`;
    p.style.top = `${22 + Math.random() * 50}%`;
    p.style.setProperty('--g', `${44 + Math.random() * 36}px`);
    p.style.setProperty('--dreh', `${Math.round(Math.random() * 360)}deg`);
    p.style.animationDelay = `${(i * 0.05).toFixed(2)}s`;
    e.appendChild(p);
    setTimeout(() => p.remove(), 1300);
  }
}
