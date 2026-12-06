/* Skat – Animationen und Effekte (Web Animations API und CSS, ohne Bilddateien).
   Alle Funktionen tun nichts, wenn an(): false ist (Test im Schnellmodus, „Bewegung reduzieren“ im System).

   setzeAn(fn)                         Schalter für Bewegung
   austeilen(geberEl, packen, ton)     Karten fliegen vom Geber zu den Spielern (Pakete 3 – Skat – 4 – 3); → Dauer in ms
   flug(slot, von, drehung)            gespielte Karte fliegt von „von“ (DOMRect) auf ihren Platz im Stich
   punkteFlug(el, text)                „+21“ steigt über einem Spieler auf
   ansage(html)                        großes Spiel-Symbol springt in die Tischmitte
   konfetti(menge)                     Kartensymbole und Goldstreifen regnen
   staub(tisch)                        Staub schwebt im Lampenlicht */

let an = () => true;
export const setzeAn = (fn) => { an = fn; };
export const bewegung = () => an() && !matchMedia('(prefers-reduced-motion: reduce)').matches;

const mitte = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/* packen: [[Elemente eines Pakets], …] in Ausgabe-Reihenfolge */
export function austeilen(geberEl, packen, ton) {
  if (!bewegung() || !geberEl) return 0;
  const g = mitte(geberEl.getBoundingClientRect());
  const takt = 42;
  let i = 0;
  for (const paket of packen) {
    for (const el of paket) {
      const z = mitte(el.getBoundingClientRect());
      const delay = i * takt;
      el.animate([
        { transform: `translate(${g.x - z.x}px, ${g.y - z.y}px) rotate(${(Math.random() * 120 - 60).toFixed(0)}deg) scale(.45)`, opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.15 },
      ], { duration: 360, delay, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'backwards' });
      if (ton && i % 2 === 0) setTimeout(ton, delay);
      i++;
    }
    i += 2;   // kleine Pause zwischen den Paketen
  }
  return i * takt + 360;
}

/* slot ist schon an seinem Platz; „von“ ist das Rechteck der Karte vorher (Hand oder Rückseite des Gegners) */
export function flug(slot, von, drehung = 0) {
  if (!bewegung() || !von) return;
  const nach = slot.getBoundingClientRect();
  const a = mitte(von), b = mitte(nach);
  const basis = getComputedStyle(slot).transform;
  const b0 = basis === 'none' ? '' : basis;
  const s = Math.max(0.3, von.width / Math.max(1, slot.firstChild.offsetWidth));
  slot.animate([
    { transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) ${b0} rotate(${drehung}deg) scale(${s.toFixed(2)})`, filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' },
    { transform: `translate(${((a.x - b.x) * 0.25).toFixed(1)}px, ${((a.y - b.y) * 0.25 - 18).toFixed(1)}px) ${b0} scale(1.12)`, filter: 'drop-shadow(0 18px 14px rgba(0,0,0,.45))', offset: 0.7 },
    { transform: basis, filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' },
  ], { duration: 430, easing: 'cubic-bezier(.25,.8,.3,1)' });
}

export function punkteFlug(el, text, klasse = '') {
  if (!bewegung() || !el) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = `flug-punkte ${klasse}`;
  d.textContent = text;
  d.style.left = `${r.left + r.width / 2}px`;
  d.style.top = `${r.top + r.height * 0.3}px`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1500);
}

export function ansage(html) {
  if (!bewegung()) return;
  const d = document.createElement('div');
  d.id = 'ansage';
  d.innerHTML = html;
  document.querySelectorAll('#ansage').forEach((x) => x.remove());
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1550);
}

const KONFETTI = [['♣', '#1c1c1c'], ['♠', '#12803a'], ['♥', '#d42330'], ['♦', '#ee8400'], ['', '#f7c948'], ['', '#fff4c9'], ['', '#e0a31a']];
let festlich = false;
export const setzeFestlich = (an) => { festlich = !!an; };
const FESTLICH = [['❄\uFE0E', '#e6f4ff'], ['★', '#f7c948'], ['❄\uFE0E', '#bfe3ff']];
export function konfetti(menge = 40) {
  if (!bewegung()) return;
  const arten = festlich ? [...KONFETTI, ...FESTLICH] : KONFETTI;
  const box = document.createElement('div');
  box.className = 'konfetti';
  for (let i = 0; i < menge; i++) {
    const [sym, farbe] = arten[Math.floor(Math.random() * arten.length)];
    const s = document.createElement('span');
    s.textContent = sym;
    if (!sym) s.className = 'streifen';
    s.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;color:${farbe};background:${sym ? 'none' : farbe};`
      + `--dx:${(Math.random() * 160 - 80).toFixed(0)}px;--dr:${(Math.random() * 900 - 450).toFixed(0)}deg;`
      + `font-size:${(16 + Math.random() * 22).toFixed(0)}px;animation-delay:${(Math.random() * 0.9).toFixed(2)}s;`
      + `animation-duration:${(2.2 + Math.random() * 1.6).toFixed(2)}s`;
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 5000);
}

export function staub(tisch, menge = 14) {
  for (let i = 0; i < menge; i++) {
    const s = document.createElement('i');
    s.className = 'staub';
    s.style.cssText = `left:${(20 + Math.random() * 60).toFixed(1)}%;top:${(10 + Math.random() * 55).toFixed(1)}%;`
      + `--dx:${(Math.random() * 60 - 30).toFixed(0)}px;--dy:${(-20 - Math.random() * 50).toFixed(0)}px;`
      + `animation-duration:${(9 + Math.random() * 9).toFixed(1)}s;animation-delay:-${(Math.random() * 12).toFixed(1)}s;`
      + `width:${(2 + Math.random() * 3).toFixed(1)}px`;
    tisch.appendChild(s);
  }
}
