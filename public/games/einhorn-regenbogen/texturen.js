/* Einhorn Regenbogen – alle Texturen werden beim Start auf <canvas> gemalt (keine Bilddateien, schnell geladen). */
import { REGENBOGEN } from './bau.js';

const THREE = window.THREE;
let saat = 11;
const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;

function leinwand(w, h, male) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  male(c.getContext('2d'), w, h);
  return c;
}
const textur = (c, wiederholen = false) => {
  const t = new THREE.CanvasTexture(c);
  if (wiederholen) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

function herzPfad(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.42);
  g.bezierCurveTo(x - s * 0.08, y + s * 0.32, x - s * 0.5, y + s * 0.06, x - s * 0.5, y - s * 0.16);
  g.bezierCurveTo(x - s * 0.5, y - s * 0.36, x - s * 0.36, y - s * 0.48, x - s * 0.22, y - s * 0.48);
  g.bezierCurveTo(x - s * 0.1, y - s * 0.48, x - s * 0.02, y - s * 0.4, x, y - s * 0.32);
  g.bezierCurveTo(x + s * 0.02, y - s * 0.4, x + s * 0.1, y - s * 0.48, x + s * 0.22, y - s * 0.48);
  g.bezierCurveTo(x + s * 0.36, y - s * 0.48, x + s * 0.5, y - s * 0.36, x + s * 0.5, y - s * 0.16);
  g.bezierCurveTo(x + s * 0.5, y + s * 0.06, x + s * 0.08, y + s * 0.32, x, y + s * 0.42);
  g.closePath();
}

/* Straße: 9 Einheiten breit, eine Kachel = 9 Einheiten lang. Drei Spuren, Regenbogen-Ränder, Glitzer, blasse Herzen */
export function strasse() {
  return textur(leinwand(512, 512, (g, w, h) => {
    const E = w / 9, rand = 0.7 * E, spur = (w - 2 * rand) / 3;
    const farben = ['#ffc9ec', '#ead2ff', '#ffc9ec'];
    for (let i = 0; i < 3; i++) {
      const x = rand + i * spur;
      g.fillStyle = farben[i]; g.fillRect(x, 0, spur, h);
      const gl = g.createLinearGradient(x, 0, x + spur, 0);
      gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(0.5, 'rgba(255,255,255,.42)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gl; g.fillRect(x, 0, spur, h);
      /* blasse Herzen in der Spurmitte */
      g.fillStyle = i === 1 ? 'rgba(200,140,255,.28)' : 'rgba(255,120,200,.25)';
      herzPfad(g, x + spur / 2, h * 0.25, 46); g.fill();
      herzPfad(g, x + spur / 2, h * 0.75, 46); g.fill();
    }
    /* Glitzer */
    for (let i = 0; i < 360; i++) {
      const x = rand + zufall() * (w - 2 * rand), y = zufall() * h, r = 0.7 + zufall() * 1.8;
      g.fillStyle = zufall() < 0.3 ? `rgba(255,236,150,${0.5 + zufall() * 0.5})` : `rgba(255,255,255,${0.4 + zufall() * 0.6})`;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    /* gestrichelte Trennlinien (Muster 64 px, passt 8× in die Kachel) */
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 8; g.lineCap = 'round';
    g.setLineDash([36, 28]);
    for (const x of [rand + spur, rand + 2 * spur]) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x, h + 6); g.stroke(); }
    g.setLineDash([]);
    /* Regenbogen-Rand: außen Rot, innen Lila */
    const sb = rand / 7;
    for (let i = 0; i < 7; i++) {
      g.fillStyle = REGENBOGEN[i];
      g.fillRect(i * sb, 0, sb + 0.6, h);
      g.fillRect(w - (i + 1) * sb - 0.6, 0, sb + 0.6, h);
    }
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.fillRect(rand - 2, 0, 5, h); g.fillRect(w - rand - 3, 0, 5, h);
  }), true);
}

/* Seite der Straße: Zuckerguss mit Tropfen über einer Erdbeer-Biskuit-Schicht (Kachel 2,8 × 0,7 Einheiten) */
export function seite() {
  return textur(leinwand(512, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ff8cc6'); gr.addColorStop(1, '#e45d9f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff3d6'; g.fillRect(0, h * 0.62, w, h * 0.12);
    g.fillStyle = '#ffb0d8'; g.fillRect(0, h * 0.74, w, h * 0.26);
    g.fillStyle = '#fff6fb';
    g.fillRect(0, 0, w, h * 0.22);
    for (let x = 0; x < w; x += 32) {
      const l = h * (0.25 + zufall() * 0.3), b = 14 + zufall() * 10;
      g.beginPath();
      g.moveTo(x + 16 - b / 2, h * 0.2);
      g.lineTo(x + 16 - b / 2, l);
      g.arc(x + 16, l, b / 2, Math.PI, 0, true);
      g.lineTo(x + 16 + b / 2, h * 0.2);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.7)';
    for (let x = 4; x < w; x += 32) g.fillRect(x, 4, 10, 4);
  }), true);
}

/* Boden: rosa Zuckerguss mit bunten Streuseln (nahtlos) */
export function boden() {
  return textur(leinwand(512, 512, (g, w, h) => {
    g.fillStyle = '#ffd0ee'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = zufall() * w, y = zufall() * h, r = 20 + zufall() * 50;
      for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        const hell = zufall() < 0.5;
        gr.addColorStop(0, hell ? 'rgba(255,255,255,.28)' : 'rgba(240,150,220,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
      }
    }
    const farben = ['#ff4f8f', '#ffd23f', '#5fd98a', '#43b6ff', '#b36bff', '#ffffff', '#ff9a3c'];
    g.lineCap = 'round'; g.lineWidth = 6;
    for (let i = 0; i < 190; i++) {
      const x = zufall() * w, y = zufall() * h, a = zufall() * Math.PI, l = 7 + zufall() * 6;
      g.strokeStyle = farben[i % farben.length];
      for (const dx of [0, -w]) for (const dy of [0, -h]) {
        g.beginPath(); g.moveTo(x + dx - Math.cos(a) * l, y + dy - Math.sin(a) * l); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke();
      }
    }
  }), true);
}

/* Lolli-Spirale (rund, für Zylinder-Deckel) */
export function spirale(farbeA = '#ff4fa3', farbeB = '#b77bff') {
  return textur(leinwand(256, 256, (g, w) => {
    const m = w / 2;
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(m, m, m, 0, Math.PI * 2); g.fill();
    const arme = 6;
    for (let a = 0; a < arme; a++) {
      g.fillStyle = a % 2 ? farbeA : farbeB;
      if (a % 3 === 2) g.fillStyle = '#ffd6f0';
      for (let t = 0; t <= 1; t += 0.004) {
        const w0 = t * Math.PI * 3.2 + (a * Math.PI * 2) / arme, r = t * (m - 6);
        g.beginPath(); g.arc(m + Math.cos(w0) * r, m + Math.sin(w0) * r, 3 + t * 13, 0, Math.PI * 2); g.fill();
      }
    }
    const gl = g.createRadialGradient(m * 0.7, m * 0.6, 0, m * 0.7, m * 0.6, m * 0.9);
    gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(0, 0, w, w);
  }));
}

/* schräge Streifen (Zuckerstange, Baumstamm, Horn) */
export function streifen(a = '#ff4f9a', b = '#ffffff', n = 4) {
  return textur(leinwand(64, 64, (g, w, h) => {
    g.fillStyle = b; g.fillRect(0, 0, w, h);
    g.fillStyle = a;
    const p = w / n;
    for (let k = -w; k < w * 2; k += p * 2) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + p, 0); g.lineTo(k + p - h, h); g.lineTo(k - h, h); g.closePath(); g.fill();
    }
  }), true);
}

export function waffel() {
  return textur(leinwand(128, 128, (g, w, h) => {
    g.fillStyle = '#f2c27c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c98a45'; g.lineWidth = 5;
    for (let k = -w; k < w * 2; k += 24) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke();
      g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke();
    }
  }), true);
}

/* Pilzhut: rosa mit weißen Tupfen (Kugel-Abbildung) */
export function tupfen() {
  return textur(leinwand(256, 128, (g, w, h) => {
    g.fillStyle = '#ff7ab8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6fb';
    for (let i = 0; i < 22; i++) {
      const x = zufall() * w, y = zufall() * h * 0.45, r = 6 + zufall() * 9;
      g.beginPath(); g.ellipse(x, y, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); g.fill();
    }
  }));
}

/* Schlammloch von oben: unregelmäßiger Fleck, dunkle Mitte, nasse Glanzpunkte, Spritzer am Rand */
export function schlamm() {
  return textur(leinwand(256, 256, (g, w, h) => {
    const m = w / 2;
    const blob = (cx, cy, r, farbe) => {
      g.fillStyle = farbe; g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2, rr = r * (0.86 + 0.14 * Math.sin(a * 5 + cx) + 0.06 * Math.sin(a * 11));
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.fill();
    };
    for (let i = 0; i < 10; i++) {
      const a = zufall() * Math.PI * 2, r = m * (0.78 + zufall() * 0.15);
      blob(m + Math.cos(a) * r, m + Math.sin(a) * r, 6 + zufall() * 9, '#8a5a3b');
    }
    blob(m, m, m * 0.8, '#8f5e3e');
    const gr = g.createRadialGradient(m, m, 0, m, m, m * 0.7);
    gr.addColorStop(0, '#3e2416'); gr.addColorStop(0.7, '#5c3822'); gr.addColorStop(1, 'rgba(110,70,45,0)');
    g.fillStyle = gr; blob(m, m, m * 0.7, gr);
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.ellipse(m - 30, m - 34, 26, 9, -0.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(m + 34, m + 20, 12, 5, -0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.ellipse(m + 10, m - 52, 10, 4, -0.3, 0, Math.PI * 2); g.fill();
  }));
}

/* weicher runder Fleck (Schatten, Leuchten, Glitzer) */
export function weich(innen = 'rgba(255,255,255,1)') {
  return textur(leinwand(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, innen); gr.addColorStop(0.45, innen.replace(/[\d.]+\)$/, '0.45)')); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }));
}

export function ring() {
  return textur(leinwand(256, 256, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, w * 0.28, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }));
}

export function wolke() {
  return textur(leinwand(256, 128, (g, w, h) => {
    const puff = (x, y, r) => {
      const gr = g.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(255,244,252,.95)'); gr.addColorStop(1, 'rgba(255,230,248,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    };
    puff(70, 78, 42); puff(120, 58, 52); puff(176, 74, 44); puff(210, 88, 30); puff(40, 92, 28); puff(130, 92, 40);
  }));
}

export function schrift(text) {
  return textur(leinwand(512, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    REGENBOGEN.forEach((f, i) => gr.addColorStop(i / 6, f));
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(6, 6, w - 12, h - 12, 50) : g.rect(6, 6, w - 12, h - 12); g.fill();
    g.lineWidth = 8; g.strokeStyle = gr; g.stroke();
    g.font = '900 74px "Trebuchet MS", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.strokeText(text, w / 2, h / 2 + 4);
    g.fillStyle = '#e0409a'; g.fillText(text, w / 2, h / 2 + 4);
  }));
}
