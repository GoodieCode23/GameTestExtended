/* Platte für Platte – by Klaus Oster. Baumeister Klaus verkleidet Wände mit Gipsplatten.

   Ablauf eines Auftrags (erster Auftrag: Flur in Klaus' Haus in der Eifel, eine Wand mit Tür):
     Platte vom Stapel auf die Wand ziehen → passt sie nicht ganz (Wandende, Tür), Maße mit dem Maßband
     nachmessen und eintragen → entlang der Linien sägen → Platte sitzt → an jedem Ständer schrauben
     (Drehmoment-Nadel im grünen Bereich treffen) → … → zwischendurch eine Überraschung (Schaf vom Nachbarn oder
     eine angebohrte Leitung: Strom, Wasser, Abfluss) → Fugen spachteln → Abnahme mit Punkten und Sternen.
   Eine Wand hat Öffnungen (Tür, Fenster, Durchreiche: x, b, unten, h) und optional eine Dachschräge (ab x fällt die
   Oberkante bis zur Höhe hoehe2 am rechten Ende).

   Maße in cm. Die Wand liegt in Wand-Koordinaten (x von links, y von oben, 0 … hoehe); layout() rechnet sie in
   Bildschirm-Pixel um. Gezeichnet wird mit Canvas 2D (fitCanvas, scharf auf Retina), Bewegungen mit dt. */
import { startKit, createLoop, fitCanvas } from '../shared/kit/kit.js';
import { klausSvg } from './klaus.js';

const $ = (id) => document.getElementById(id);
const TEST = () => window.SPIEL || {};
const schnell = () => !!TEST().schnell;
const canvas = $('szene');
const ctx = canvas.getContext('2d');

/* ---------- Aufträge ---------- */
const AUFTRAEGE = [
  {
    id: 'flur', name: 'Flur', ort: 'Klaus’ Haus in der Eifel', sym: '🏠', text: 'Eine Wand mit Tür – zum Warmwerden.',
    start: 'Moin! Heute machen wir den Flur. Erst messen, dann sägen – nicht andersrum.',
    wand: { breite: 410, hoehe: 250, oeffnungen: [{ art: 'tuer', x: 150, b: 88, unten: 0, h: 201 }] }, ueberraschung: 'schaf',
  },
  {
    id: 'wohnzimmer', name: 'Wohnzimmer', ort: 'Klaus’ Haus in der Eifel', sym: '🛋️', text: 'Ein Fenster über zwei Platten.',
    start: 'Das Wohnzimmer! Das Fenster geht über zwei Platten – sauber messen.',
    wand: { breite: 470, hoehe: 250, oeffnungen: [{ art: 'fenster', x: 160, b: 110, unten: 90, h: 120 }] },
    ueberraschung: 'strom', leitung: { x: 312.5, y: 125, pfad: [[272, 125], [452, 125], [452, 0]] },
  },
  {
    id: 'partykeller', name: 'Partykeller', ort: 'Schützenverein im Dorf', sym: '🎯', text: 'Lange Wand, Durchreiche und Tür.',
    start: 'Der Schützenverein will feiern. Durchreiche zur Theke, Tür, lange Wand – auf geht’s!',
    wand: {
      breite: 560, hoehe: 240,
      oeffnungen: [{ art: 'durchreiche', x: 150, b: 80, unten: 100, h: 60 }, { art: 'tuer', x: 400, b: 88, unten: 0, h: 201 }],
    },
    ueberraschung: 'abfluss', leitung: { x: 312.5, y: 180, pfad: [[253, 177], [372, 183], [372, 240]] },
  },
  {
    id: 'ferienwohnung', name: 'Ferienwohnung', ort: 'Frau Weber im Dorf', sym: '🏡', text: 'Dachschräge – schräg sägen!',
    start: 'Frau Webers Ferienwohnung. Dachschräge! Da wird schräg gesägt.',
    wand: { breite: 375, hoehe: 250, schraege: { ab: 125, hoehe2: 130 }, oeffnungen: [] },
    ueberraschung: 'wasser', leitung: { x: 187.5, y: 180, pfad: [[128, 180], [247, 180], [247, 250]] },
  },
];
const DEMNAECHST = [
  ['🚒', 'Umkleide', 'Feuerwehrhaus'],
];
const OEFFNUNG = {
  tuer: { sym: '🚪', name: 'Tür', titel: '🚪 Türausschnitt anzeichnen' },
  fenster: { sym: '🪟', name: 'Fenster', titel: '🪟 Fensterausschnitt anzeichnen' },
  durchreiche: { sym: '🍺', name: 'Durchreiche', titel: '🍺 Durchreiche anzeichnen' },
};
/* Leitung angebohrt: was zu tun ist, wie oft, und was in der Abnahme steht */
const PANNE = {
  strom: { schritte: 1, hilfe: '⚡ Licht aus! Schnell die Sicherung rein', knopf: '<span class="sym">⚡</span>Sicherung', abnahme: '⚡ Sicherung wieder drin' },
  wasser: {
    schritte: 4, hilfe: '🚰 Wasser marsch! Haupthahn zudrehen (4×)', abnahme: '🚰 Haupthahn zugedreht',
    knopf: '<svg class="rad" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="#d63a2f" stroke-width="5"/><path d="M20 5v30M5 20h30" stroke="#d63a2f" stroke-width="4"/><circle cx="20" cy="20" r="5" fill="#9e2418"/></svg>Haupthahn',
  },
  abfluss: { schritte: 5, hilfe: '💨 Puh! Die Stinkwolken wegwedeln – antippen', abnahme: '💨 Gestank weggewedelt' },
  schaf: { abnahme: '🐑 Schaf verscheucht' },
};
const PLATTE = 125;      // Plattenbreite in cm (Höhe = Raumhöhe)
const RASTER = 62.5;     // Abstand der Ständer
const SCHRAUB_Y = [20, 70, 125, 180, 230];

const SPRUCH = {
  falsch: ['Das wird so nix.', 'Einmal messen, zweimal fluchen.', 'Stimmt nicht. Nochmal mit dem Maßband ran!', 'Nee. Da klemmt’s oder klafft’s.'],
  vomRand: ['Vom Plattenrand messen, nicht vom Anfang der Wand!'],
  richtig: ['Passt!', 'Genau so.', 'Maß stimmt – ab an die Säge.'],
  sitzt: ['Passt, wackelt und hat Luft. Nee, Spaß – sitzt!', 'Sitzt wie angegossen.', 'Schön bündig.'],
  schief: ['Bisschen schief – sieht nachher eh keiner.', 'Sägen kannste auch noch üben.'],
  sauber: ['Sauberer Schnitt!', 'Wie mit dem Lineal.'],
  perfekt: ['Sauber!', 'Sitzt.', 'Genau richtig.'],
  gut: ['Geht klar.', 'Hält.'],
  durch: ['Die ist durch. Hält trotzdem. Irgendwie.', 'Zu fest! Das Papier ist hin.', 'Locker lassen, nicht würgen!'],
  schafKommt: ['Wo kommst DU denn her?!', 'Nachbars Schaf. Schon wieder.'],
  schafGeht: ['Ab, zurück auf die Weide!', 'Und tschüss, Wolle!'],
  spachteln: ['Jetzt noch spachteln. Schön glatt, wie ’n Kinderpopo.'],
  strom: ['Zack – Licht aus! Da war ’n Kabel.', 'Funkt’s? Es funkt.'],
  stromWeg: ['Licht an! Hat keiner gesehen, oder?', 'Wer hat DA ’n Kabel verlegt? Ach so – ich.'],
  wasser: ['Wasser marsch! Schnell, der Haupthahn!', 'Frau Weber kriegt ’nen Springbrunnen. Gratis.'],
  wasserWeg: ['Zu! Frau Weber erzählen wir nix.', 'Trocken. Fast.'],
  abfluss: ['Oben hat einer gespült … puh!', 'Wer war DAS?!'],
  abflussWeg: ['Lüften hilft. Weiter geht’s.', 'Wieder Luft. Die Schützen merken nix.'],
};
const zufall = (liste) => liste[Math.floor(Math.random() * liste.length)];

/* ---------- Kit ---------- */
const kit = startKit({
  key: 'platte-fuer-platte', orientation: 'any', saveKey: 'platte_fuer_platte_v1',
  pause: () => { S.pausiertSeit = performance.now(); loop.pause(); },
  resume: () => { S.start += performance.now() - S.pausiertSeit; loop.resume(); },
});
const { sound, storage, input } = kit;

/* ---------- Spielstand: Bestwerte je Auftrag ---------- */
const stand = (() => {
  const s = storage.loadProgress();
  return s && typeof s.auftraege === 'object' && s.auftraege ? s : { auftraege: {} };
})();

/* ---------- Zustand ---------- */
const S = {
  phase: 'menu', auftrag: AUFTRAEGE[0], wand: AUFTRAEGE[0].wand,
  schritt: 'setzen',      // setzen | zuschnitt | saegen | fliegen | schrauben | schaf | panne | spachteln | fertig
  platten: [], x0: 0, aktuell: null, felder: [], saege: null, fugen: [], schaf: null, schafGewesen: false,
  panne: null, panneGewesen: false,
  punkte: { zuschnitt: 0, saegen: 0, schrauben: 0, spachteln: 0, extra: 0, zeit: 0 }, fehler: 0,
  start: 0, pausiertSeit: 0, zeit: 0, nadel: 0.5,
  massband: { an: false, a: null, b: null, wert: null, zieht: false },
  ziehen: null, flug: null, partikel: [], saegeTon: 0,
};
let view = { width: 1, height: 1, dpr: 1 };
let L = { s: 1, ox: 0, oy: 0 };   // Wand: Pixel je cm und linke obere Ecke

const oeff = (w = S.wand) => w.oeffnungen || [];
const oeffOben = (o, w = S.wand) => w.hoehe - o.unten - o.h;   // y der Oberkante einer Öffnung
/* Oberkante der Wand bei x (y von oben); unter der Dachschräge tiefer */
function oben(x, w = S.wand) {
  const sc = w.schraege;
  if (!sc || x <= sc.ab) return 0;
  return ((Math.min(x, w.breite) - sc.ab) / (w.breite - sc.ab)) * (w.hoehe - sc.hoehe2);
}

/* Ständer: alle 62,5 cm, am Wandende und an den Kanten der Öffnungen; im Türloch keiner (unter und über Fenstern schon) */
function staender(w) {
  const xs = new Set();
  for (let x = 0; x <= w.breite + 0.01; x += RASTER) xs.add(+x.toFixed(2));
  xs.add(w.breite);
  for (const o of oeff(w)) { xs.add(o.x); xs.add(o.x + o.b); }
  return [...xs].filter((x) => !oeff(w).some((o) => o.unten === 0 && x > o.x + 0.01 && x < o.x + o.b - 0.01)).sort((a, b) => a - b);
}

/* Plan aller Platten einer Wand: Lage, Ausschnitte (relativ zur Platte), Schräge */
function plattenPlan(w = S.wand) {
  const plan = [];
  for (let x0 = 0; x0 < w.breite - 0.5; x0 += PLATTE) {
    const breite = Math.min(PLATTE, w.breite - x0), x1 = x0 + breite;
    const schnitte = oeff(w).filter((o) => o.x < x1 - 0.01 && o.x + o.b > x0 + 0.01).map((o) => ({
      art: o.art, wandX: o.x, l: Math.max(0, o.x - x0), b: Math.min(x1, o.x + o.b) - Math.max(x0, o.x), unten: o.unten, h: o.h,
    }));
    const hl = Math.round(w.hoehe - oben(x0, w)), hr = Math.round(w.hoehe - oben(x1, w));
    plan.push({ x0, x1, breite, schnitte, schraeg: hl < w.hoehe || hr < w.hoehe ? { hl, hr } : null });
  }
  return plan;
}
/* Maße, die beim Zuschnitt eingetragen werden */
function felderFuer(a) {
  const f = [];
  if (a.breite < PLATTE) f.push({ key: 'breite', label: '↔ Breite der Platte', soll: a.breite });
  if (a.schraeg) {
    if (a.schraeg.hl < S.wand.hoehe) f.push({ key: 'hl', label: '↕ Höhe links', soll: a.schraeg.hl });
    f.push({ key: 'hr', label: '↕ Höhe rechts', soll: a.schraeg.hr });
  }
  a.schnitte.forEach((sn, i) => {
    const n = i ? String(i + 1) : '', o = OEFFNUNG[sn.art], vor = a.schnitte.length > 1 ? `${o.sym} ` : '';
    if (sn.l > 0) f.push({ key: `l${n}`, label: `${vor}↔ Plattenrand bis ${o.name}`, soll: sn.l, wandX: sn.wandX });
    f.push({ key: `b${n}`, label: `${vor}↔ Breite`, soll: sn.b });
    if (sn.unten > 0) f.push({ key: `u${n}`, label: `${vor}↕ Boden bis ${o.name}`, soll: sn.unten });
    f.push({ key: `h${n}`, label: `${vor}↕ Höhe`, soll: sn.h });
  });
  return f;
}
/* Sägelinien in Platten-Koordinaten (0 … 125 breit, 0 … hoehe von oben); Ausschnitte als zusammenhängender Zug */
function linienFuer(a) {
  const H = S.wand.hoehe, li = [];
  const linie = (ax, ay, bx, by) => li.push({ a: { x: ax, y: ay }, b: { x: bx, y: by } });
  if (a.schraeg) linie(0, H - a.schraeg.hl, a.breite, H - a.schraeg.hr);
  for (const sn of a.schnitte) {
    const yo = H - sn.unten - sn.h, yu = H - sn.unten, r = sn.l + sn.b;
    if (sn.l > 0) linie(sn.l, yu, sn.l, yo);
    linie(sn.l, yo, r, yo);
    if (r < a.breite - 0.01) linie(r, yo, r, yu);
    if (sn.unten > 0) linie(r, yu, sn.l, yu);
  }
  if (a.breite < PLATTE) linie(a.breite, 0, a.breite, H);
  return li;
}

/* ---------- Layout: Wand möglichst groß, frei von Anzeigen, Klaus und Werkzeug ---------- */
/* Breite der Werkzeugleiste (Maßband + Stapel) – hängt von der Schrift ab, darum gemessen */
let wzBreite = 0;
function werkzeugBreite() {
  if (!wzBreite) wzBreite = $('werkzeug').offsetWidth;
  return Math.max(170, wzBreite);
}
function layout() {
  const { width: W, height: H } = view;
  const quer = W > H;
  const flach = quer && H < 520;
  const oben = flach ? 62 : 112;
  const unten = flach ? 70 : Math.max(150, H * 0.27);
  const links = flach ? Math.min(150, H * 0.4) : 16;
  /* quer liegt das Zuschnitt-Fenster rechts neben der Wand – sonst verdeckt es Maße, die man nehmen muss */
  const rechts = S.schritt === 'zuschnitt' && quer ? (flach ? 350 : 410) : flach ? werkzeugBreite() + 12 : 16;
  const w = S.wand;
  const s = Math.max(0.2, Math.min((W - links - rechts) / w.breite, (H - oben - unten) / w.hoehe));
  const ox = links + (W - links - rechts - w.breite * s) / 2;
  const oy = oben + (H - oben - unten - w.hoehe * s) * (flach ? 0.5 : quer ? 0.45 : 0.62);
  L = { s, ox, oy, quer, flach };
}
const px = (x) => L.ox + x * L.s;
const py = (y) => L.oy + y * L.s;
const zuWand = (cx, cy) => ({ x: (cx - L.ox) / L.s, y: (cy - L.oy) / L.s });
const inWand = (p) => p.x >= -2 && p.x <= S.wand.breite + 2 && p.y >= -2 && p.y <= S.wand.hoehe + 2;

/* Säge-Ansicht: die Platte groß in der Mitte */
function saegeLayout() {
  const { width: W, height: H } = view;
  const quer = W > H;
  const oben = L.flach ? 60 : 124, unten = L.flach ? 40 : quer ? 70 : Math.max(150, H * 0.24);
  const links = L.flach ? 150 : 20;
  const s = Math.min((W - links - 20) / PLATTE, (H - oben - unten) / S.wand.hoehe);
  return { s, ox: links + (W - links - 20 - PLATTE * s) / 2, oy: oben + (H - oben - unten - S.wand.hoehe * s) / 2 };
}

/* ---------- Texturen (einmal erzeugt) ---------- */
function zufallsZahl(seed) { let t = seed; return () => { t = (t * 1664525 + 1013904223) % 4294967296; return t / 4294967296; }; }
function textur(w, h, malen) { const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h); return c; }
const TEX = {
  stein: textur(264, 264, (g, w, h) => {
    const r = zufallsZahl(7);
    g.fillStyle = '#9a9081'; g.fillRect(0, 0, w, h);   // Mörtel
    const farben = ['#7d7263', '#8c8070', '#6f665a', '#9b8e7b', '#857867', '#a09380', '#76695a'];
    const reihen = 8, rh = h / reihen;
    for (let j = 0; j < reihen; j++) {
      let x = -r() * 40;
      while (x < w) {
        const sw = 34 + r() * 36, y = j * rh;
        const pts = [[x + 2 + r() * 4, y + 2 + r() * 4], [x + sw * 0.5, y + 1 + r() * 3], [x + sw - 2 - r() * 4, y + 2 + r() * 5],
          [x + sw - 1 - r() * 3, y + rh * 0.55], [x + sw - 3 - r() * 4, y + rh - 2 - r() * 3], [x + sw * 0.45, y + rh - 1 - r() * 3], [x + 2 + r() * 4, y + rh - 3 - r() * 3], [x + 1 + r() * 3, y + rh * 0.5]];
        const f = farben[Math.floor(r() * farben.length)];
        for (const dx of [0, -w, w]) {
          g.save(); g.translate(dx, 0);
          const gr = g.createLinearGradient(x, y, x + sw, y + rh);
          gr.addColorStop(0, '#b5a994'); gr.addColorStop(0.3, f); gr.addColorStop(1, '#584f44');
          g.fillStyle = gr; g.beginPath(); pts.forEach(([px2, py2], i) => (i ? g.lineTo(px2, py2) : g.moveTo(px2, py2))); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(60,52,44,.45)'; g.lineWidth = 1.2; g.stroke();
          g.restore();
        }
        x += sw;
      }
    }
  }),
  wolle: textur(120, 120, (g, w, h) => {
    const r = zufallsZahl(3);
    g.fillStyle = '#e8bf5c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      g.strokeStyle = r() < 0.5 ? 'rgba(190,140,40,.5)' : 'rgba(255,230,150,.6)';
      g.lineWidth = 1 + r() * 1.5;
      const x = r() * w, y = r() * h;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 10, y - 8 + r() * 16, x + 20, y - 8 + r() * 16, x + 30, y); g.stroke();
    }
  }),
  platte: textur(160, 160, (g, w, h) => {
    const r = zufallsZahl(11);
    g.fillStyle = '#ebe7df'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.5)'; g.fillRect(r() * w, r() * h, 1.2, 1.2); }
  }),
  holz: textur(200, 60, (g, w, h) => {
    const r = zufallsZahl(5);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7a5332'); gr.addColorStop(1, '#4e321c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(40,22,10,${0.15 + r() * 0.25})`; g.lineWidth = 1;
      const y = r() * h; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x / 30 + i) * 2);
      g.stroke();
    }
  }),
};
const MUSTER = {};
function muster(name) { return MUSTER[name] || (MUSTER[name] = ctx.createPattern(TEX[name], 'repeat')); }

/* ---------- Zeichnen ---------- */
const loop = createLoop({ update, render });

function render() {
  const { width: W, height: H } = view;
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  layout();
  const w = S.wand;
  const x0 = px(0), x1 = px(w.breite), y0 = py(0), y1 = py(w.hoehe);

  /* Bruchsteinwände der Eifel ringsum */
  ctx.fillStyle = muster('stein'); ctx.fillRect(0, 0, W, H);
  /* Holzbalken-Decke über der Wand */
  ctx.save(); ctx.fillStyle = muster('holz'); ctx.fillRect(0, 0, W, y0); ctx.restore();
  const deckeSchatten = ctx.createLinearGradient(0, y0 - 30, 0, y0);
  deckeSchatten.addColorStop(0, 'rgba(0,0,0,0)'); deckeSchatten.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = deckeSchatten; ctx.fillRect(0, y0 - 30, W, 30);
  decke(W, y0);
  if (w.schraege) {
    /* Dachschräge: holzverkleidete Schräge über der Wand, nach rechts tiefer */
    const ax = px(w.schraege.ab), ex = px(w.breite), ey = py(oben(w.breite)), steig = (ey - y0) / Math.max(1, ex - ax);
    ctx.save(); ctx.beginPath(); ctx.moveTo(ax, y0); ctx.lineTo(W, y0 + (W - ax) * steig); ctx.lineTo(W, y0); ctx.closePath();
    ctx.fillStyle = muster('holz'); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax, y0); ctx.lineTo(W, y0 + (W - ax) * steig); ctx.stroke();
    ctx.restore();
  }
  /* Estrich-Boden */
  const boden = ctx.createLinearGradient(0, y1, 0, H);
  boden.addColorStop(0, '#8f8a82'); boden.addColorStop(1, '#5e5a54');
  ctx.fillStyle = boden; ctx.fillRect(0, y1, W, H - y1);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, y1, W, 4);

  requisiten(W, H, x0, x1, y1);
  aufgabePlatzieren(x0, x1, y1);

  /* Ständerwerk: Dämmwolle, Öffnungen, Leitungen, Profile */
  wandPfad(); ctx.fillStyle = muster('wolle'); ctx.fill();
  for (const o of oeff(w)) oeffnungZeichnen(o);
  if (S.auftrag.leitung) leitungZeichnen(S.auftrag.ueberraschung, S.auftrag.leitung);
  for (const x of staender(w)) {
    /* Ständer, an Fenstern und Durchreichen unterbrochen */
    let von = oben(x);
    const loecher = oeff(w).filter((o) => o.unten > 0 && x > o.x + 0.01 && x < o.x + o.b - 0.01).sort((a, b) => oeffOben(a) - oeffOben(b));
    for (const o of loecher) { if (oeffOben(o) > von) profil(px(x) - 2.5 * L.s, py(von), 5 * L.s, (oeffOben(o) - von) * L.s); von = w.hoehe - o.unten; }
    profil(px(x) - 2.5 * L.s, py(von), 5 * L.s, (w.hoehe - von) * L.s);
  }
  for (const o of oeff(w)) {
    profil(px(o.x) - 2 * L.s, py(oeffOben(o)) - 5 * L.s, (o.b + 4) * L.s, 5 * L.s);            // Sturz
    if (o.unten > 0) profil(px(o.x) - 2 * L.s, py(w.hoehe - o.unten), (o.b + 4) * L.s, 5 * L.s);   // Brüstung
  }
  /* Rahmen oben (mit Schräge) und unten */
  const ab = w.schraege ? w.schraege.ab : w.breite;
  profil(x0, y0, px(ab) - x0, 5 * L.s);
  if (w.schraege) {
    const ax = px(ab), ex = x1, ey = py(oben(w.breite));
    ctx.save(); ctx.translate(ax, y0); ctx.rotate(Math.atan2(ey - y0, ex - ax));
    profil(0, 0, Math.hypot(ex - ax, ey - y0), 5 * L.s); ctx.restore();
  }
  profil(x0, y1 - 5 * L.s, x1 - x0, 5 * L.s);

  /* Maß der Wand oben */
  if (S.phase !== 'menu') massLinie(x0, x1, y0 - Math.max(14, 9 * L.s), `${(w.breite / 100).toFixed(2).replace('.', ',')} m`);

  /* Platten */
  for (const p of S.platten) plattenZeichnen(p);
  /* Spuren der angebohrten Leitung */
  if (S.panne) panneSpur(S.panne);
  /* Ziel der nächsten Platte */
  if (S.schritt === 'setzen' && !S.schaf && S.x0 < w.breite - 0.5) {
    const ziel = plattenPlan()[S.platten.length];
    const a = 0.45 + 0.25 * Math.sin(S.zeit * 4);
    ctx.save(); ctx.setLineDash([8, 6]); ctx.lineDashOffset = -S.zeit * 20;
    ctx.strokeStyle = `rgba(255,154,46,${a + 0.3})`; ctx.lineWidth = 3;
    ctx.fillStyle = `rgba(255,154,46,${a * 0.25})`;
    plattenPfad(ziel); ctx.fill('evenodd'); ctx.stroke();
    ctx.restore();
  }
  /* Platte im Flug */
  if (S.flug) {
    const f = S.flug, t = Math.min(1, f.t / f.dauer), e = 1 - (1 - t) ** 3;
    const ziel = { x: px(f.platte.x0), y: y0, w: (f.platte.x1 - f.platte.x0) * L.s, h: y1 - y0 };
    const r = { x: f.von.x + (ziel.x - f.von.x) * e, y: f.von.y + (ziel.y - f.von.y) * e, w: f.von.w + (ziel.w - f.von.w) * e, h: f.von.h + (ziel.h - f.von.h) * e };
    ctx.save(); ctx.translate(r.x, r.y); ctx.scale(r.w / ziel.w, r.h / ziel.h); ctx.translate(-ziel.x, -ziel.y);
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24 * (1 - e); ctx.shadowOffsetY = 14 * (1 - e);
    plattenZeichnen(f.platte, true);
    ctx.restore();
  }
  /* Lampenlicht und Vignette */
  const lampe = ctx.createRadialGradient(W * 0.3, H * 0.05, 10, W * 0.3, H * 0.05, Math.max(W, H) * 0.9);
  lampe.addColorStop(0, 'rgba(255,226,170,.22)'); lampe.addColorStop(0.5, 'rgba(255,226,170,0)'); lampe.addColorStop(1, 'rgba(0,0,0,.35)');
  ctx.fillStyle = lampe; ctx.fillRect(0, 0, W, H);

  if (S.schaf) schafZeichnen(S.schaf);
  if (S.panne) panneZeichnen(S.panne);
  massbandZeichnen();
  if (S.ziehen) {
    const b = PLATTE * L.s * 0.55, h = w.hoehe * L.s * 0.55;
    ctx.save(); ctx.globalAlpha = 0.9; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
    ctx.translate(S.ziehen.x - b / 2, S.ziehen.y - h * 0.3); ctx.rotate(-0.04);
    ctx.fillStyle = muster('platte'); ctx.fillRect(0, 0, b, h);
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#bdb6aa'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, b, h);
    ctx.fillStyle = '#2f63b0'; ctx.font = `700 ${Math.max(8, b * 0.08)}px system-ui`; ctx.fillText('GKB 12,5', b * 0.08, h * 0.08);
    ctx.restore();
  }
  if (S.schritt === 'saegen' && S.saege) saegeZeichnen();
  for (const t of S.partikel) {
    ctx.globalAlpha = Math.max(0, t.leben); ctx.fillStyle = t.farbe;
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* Querbalken in Perspektive und eine nackte Glühbirne – die Decke ist hoch, wenn das Handy hochkant ist */
function decke(W, y0) {
  if (y0 < 90) return;
  ctx.save();
  const tiefe = ctx.createLinearGradient(0, 0, 0, y0);
  tiefe.addColorStop(0, 'rgba(0,0,0,0)'); tiefe.addColorStop(1, 'rgba(0,0,0,.3)');
  ctx.fillStyle = tiefe; ctx.fillRect(0, 0, W, y0);
  for (const f of [0.12, 0.45, 0.78]) {
    const y = y0 * f, d = Math.max(10, y0 * 0.11 * (1.25 - f));
    const g = ctx.createLinearGradient(0, y, 0, y + d);
    g.addColorStop(0, '#6e4a2a'); g.addColorStop(0.5, '#4f331c'); g.addColorStop(1, '#2e1d10');
    ctx.fillStyle = g; ctx.fillRect(0, y, W, d);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(0, y + d, W, 4);
  }
  if (y0 > 180) {
    const bx = W * 0.5, by = y0 * 0.62, schw = Math.sin(performance.now() / 1400) * 4;
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + schw, by); ctx.stroke();
    const licht = ctx.createRadialGradient(bx + schw, by + 14, 2, bx + schw, by + 14, y0 * 0.55);
    licht.addColorStop(0, 'rgba(255,226,150,.55)'); licht.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = licht; ctx.beginPath(); ctx.arc(bx + schw, by + 14, y0 * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(bx + schw - 6, by, 12, 9);
    ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.arc(bx + schw, by + 18, 11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* Aufgabe direkt unter der Wand (in der Säge-Ansicht oben) */
let aufgabeStil = '';
function aufgabePlatzieren(x0, x1, y1) {
  const el = $('aufgabe');
  let stil;
  if (S.schritt === 'saegen') stil = `top:${L.flach ? 58 : 66}px;left:50%;max-width:min(92vw,520px)`;
  else {
    const breite = Math.max(220, x1 - x0);
    stil = `top:${Math.round(y1 + 10)}px;left:${Math.round((x0 + x1) / 2)}px;max-width:${Math.round(breite)}px`;
  }
  if (stil !== aufgabeStil) { aufgabeStil = stil; el.style.cssText = stil; }
}

/* Baustrahler, Spachteleimer, Werkzeugkiste auf dem Estrich */
function requisiten(W, H, x0, x1, y1) {
  const frei = H - y1;
  if (frei < 50) return;
  ctx.save();
  /* Fugen im Estrich, nach vorn weiter auseinander */
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) { const y = y1 + frei * (i * i) / 36; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const k = Math.min(1.4, Math.max(0.6, frei / 260));
  /* Spachteleimer */
  const ex = L.flach ? x1 - 40 : W * 0.6, ey = y1 + Math.min(frei * 0.32, 90);
  ctx.translate(ex, ey); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 42, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  const eg = ctx.createLinearGradient(-24, 0, 24, 0); eg.addColorStop(0, '#d9dde2'); eg.addColorStop(0.4, '#ffffff'); eg.addColorStop(1, '#b4bac2');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.lineTo(22, 42); ctx.lineTo(-22, 42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff9a2e'; ctx.fillRect(-23, 12, 46, 14);
  ctx.fillStyle = '#fff'; ctx.font = '900 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('SPACHTEL', 0, 22);
  ctx.strokeStyle = '#8a9098'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 26, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -2, 22, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  /* Werkzeugkiste */
  if (!L.flach) {
    const kx = W * 0.82, ky = y1 + Math.min(frei * 0.42, 120);
    ctx.translate(kx, ky); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 30, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
    const kg = ctx.createLinearGradient(0, -6, 0, 30); kg.addColorStop(0, '#e2483a'); kg.addColorStop(1, '#9e2418');
    ctx.fillStyle = kg; ctx.fillRect(-36, 0, 72, 30); ctx.fillStyle = '#c23a2c'; ctx.fillRect(-38, -6, 76, 9);
    ctx.strokeStyle = '#3a3f46'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-14, -16); ctx.lineTo(14, -16); ctx.lineTo(14, -6); ctx.stroke();
    ctx.fillStyle = '#d9dde2'; ctx.fillRect(-6, 8, 12, 6);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  }
  /* Baustrahler auf dem Stativ, rechts neben der Wand */
  const bx = Math.min(W - 30, x1 + 30), by = y1 + Math.min(frei * 0.2, 40);
  if (bx < W - 10 && bx - x1 > 10) {
    ctx.strokeStyle = '#2b2f36'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx, by - 70); ctx.lineTo(bx, by); ctx.moveTo(bx, by - 10); ctx.lineTo(bx - 16, by + 10); ctx.moveTo(bx, by - 10); ctx.lineTo(bx + 16, by + 10); ctx.stroke();
    ctx.fillStyle = '#f2c230'; ctx.fillRect(bx - 16, by - 92, 32, 24);
    ctx.fillStyle = '#fff6d6'; ctx.fillRect(bx - 13, by - 89, 26, 18);
    const strahl = ctx.createRadialGradient(bx, by - 80, 4, bx, by - 80, 120);
    strahl.addColorStop(0, 'rgba(255,240,190,.55)'); strahl.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = strahl; ctx.beginPath(); ctx.arc(bx, by - 80, 120, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* Umriss der Wand (mit Dachschräge) */
function wandPfad() {
  const w = S.wand;
  ctx.beginPath(); ctx.moveTo(px(0), py(0));
  if (w.schraege) ctx.lineTo(px(w.schraege.ab), py(0));
  ctx.lineTo(px(w.breite), py(oben(w.breite))); ctx.lineTo(px(w.breite), py(w.hoehe)); ctx.lineTo(px(0), py(w.hoehe)); ctx.closePath();
}

/* Blick durch eine Öffnung: Tür in den dunklen Flur, Fenster auf die Eifel, Durchreiche zur Theke */
function oeffnungZeichnen(o) {
  const x0 = px(o.x), x1 = px(o.x + o.b), y0 = py(oeffOben(o)), y1 = py(S.wand.hoehe - o.unten), bw = x1 - x0, bh = y1 - y0;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, bw, bh); ctx.clip();
  if (o.art === 'tuer') {
    const flur = ctx.createLinearGradient(x0, y0, x1, y1);
    flur.addColorStop(0, '#2c2722'); flur.addColorStop(1, '#14110f');
    ctx.fillStyle = flur; ctx.fillRect(x0, y0, bw, bh);
    const licht = ctx.createRadialGradient(x0 + bw * 0.7, y0 + bh * 0.35, 2, x0 + bw * 0.7, y0 + bh * 0.35, bw);
    licht.addColorStop(0, 'rgba(255,220,160,.35)'); licht.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = licht; ctx.fillRect(x0, y0, bw, bh);
  } else if (o.art === 'fenster') {
    const himmel = ctx.createLinearGradient(0, y0, 0, y1);
    himmel.addColorStop(0, '#6fb2e8'); himmel.addColorStop(1, '#d8ecf7');
    ctx.fillStyle = himmel; ctx.fillRect(x0, y0, bw, bh);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [cx, cy, r] of [[0.25, 0.22, 0.07], [0.33, 0.2, 0.09], [0.42, 0.23, 0.06]]) { ctx.beginPath(); ctx.arc(x0 + bw * cx, y0 + bh * cy, bw * r, 0, Math.PI * 2); ctx.fill(); }
    /* Eifel-Hügel und ein Maar */
    const huegel = (hoehe, farbe, phase) => {
      ctx.fillStyle = farbe; ctx.beginPath(); ctx.moveTo(x0, y1);
      for (let i = 0; i <= 20; i++) ctx.lineTo(x0 + (bw * i) / 20, y0 + bh * (hoehe - 0.1 * Math.sin(i / 3 + phase)));
      ctx.lineTo(x1, y1); ctx.closePath(); ctx.fill();
    };
    huegel(0.58, '#7fa86a', 0.5); huegel(0.72, '#5d8b4c', 2.2);
    ctx.fillStyle = '#4f86b8'; ctx.beginPath(); ctx.ellipse(x0 + bw * 0.62, y0 + bh * 0.86, bw * 0.16, bh * 0.04, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    const raum = ctx.createLinearGradient(0, y0, 0, y1);
    raum.addColorStop(0, '#3a2414'); raum.addColorStop(1, '#1d120a');
    ctx.fillStyle = raum; ctx.fillRect(x0, y0, bw, bh);
    const licht = ctx.createRadialGradient(x0 + bw * 0.5, y0, 2, x0 + bw * 0.5, y0, bw * 0.8);
    licht.addColorStop(0, 'rgba(255,190,90,.55)'); licht.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = licht; ctx.fillRect(x0, y0, bw, bh);
    /* Flaschenregal hinter der Theke */
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(x0, y0 + bh * 0.62, bw, bh * 0.06);
    const farben = ['#2f6b3a', '#7a4a1c', '#2f6b3a', '#a33a2a', '#7a4a1c', '#2f6b3a'];
    farben.forEach((f, i) => {
      const fx = x0 + bw * (0.1 + i * 0.15), fb = bw * 0.07, fh = bh * 0.32;
      ctx.fillStyle = f; rundRect(fx, y0 + bh * 0.62 - fh, fb, fh, fb * 0.3); ctx.fill();
      ctx.fillRect(fx + fb * 0.32, y0 + bh * 0.62 - fh - fh * 0.3, fb * 0.36, fh * 0.32);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(fx + fb * 0.2, y0 + bh * 0.62 - fh * 0.85, fb * 0.15, fh * 0.6);
    });
  }
  ctx.restore();
}

/* Leitung im offenen Ständerwerk – wer aufpasst, sieht sie, bevor die Platte drauf ist */
function leitungZeichnen(art, l) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pfad = () => { ctx.beginPath(); l.pfad.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y)))); };
  if (art === 'strom') {
    pfad(); ctx.strokeStyle = '#4b4f56'; ctx.lineWidth = Math.max(3, 1.6 * L.s); ctx.stroke();
    pfad(); ctx.strokeStyle = '#9aa0a8'; ctx.lineWidth = Math.max(1, 0.5 * L.s); ctx.stroke();
    const [ex, ey] = l.pfad[0];
    ctx.fillStyle = '#e9e5dc'; rundRect(px(ex) - 4 * L.s, py(ey) - 4 * L.s, 8 * L.s, 8 * L.s, 4 * L.s); ctx.fill();   // Dose
  } else if (art === 'wasser') {
    pfad(); ctx.strokeStyle = '#8a4b22'; ctx.lineWidth = Math.max(4, 2.4 * L.s); ctx.stroke();
    pfad(); ctx.strokeStyle = '#e0955a'; ctx.lineWidth = Math.max(1.5, 0.9 * L.s); ctx.stroke();
  } else {
    pfad(); ctx.strokeStyle = '#6f767e'; ctx.lineWidth = Math.max(7, 5.5 * L.s); ctx.stroke();
    pfad(); ctx.strokeStyle = '#a9b0b8'; ctx.lineWidth = Math.max(3, 2.6 * L.s); ctx.stroke();
  }
  ctx.restore();
}

function profil(x, y, w, h) {
  const g = w > h ? ctx.createLinearGradient(x, y, x, y + h) : ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#d9dde2'); g.addColorStop(0.45, '#f3f5f7'); g.addColorStop(0.55, '#aeb4bb'); g.addColorStop(1, '#8a9098');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}

function massLinie(a, b, y, text) {
  ctx.save();
  ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(b, y); ctx.moveTo(a, y - 6); ctx.lineTo(a, y + 6); ctx.moveTo(b, y - 6); ctx.lineTo(b, y + 6); ctx.stroke();
  ctx.font = '800 13px system-ui, sans-serif';
  const tw = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(20,24,30,.85)'; rundRect((a + b) / 2 - tw / 2, y - 10, tw, 20, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, (a + b) / 2, y + 0.5);
  ctx.restore();
}
function rundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }

/* Umriss einer Platte (mit Ausschnitt) in Wand-Pixeln */
function plattenPfad(p) {
  const w = S.wand;
  ctx.beginPath();
  ctx.moveTo(px(p.x0), py(oben(p.x0)));
  if (w.schraege && w.schraege.ab > p.x0 + 0.01 && w.schraege.ab < p.x1 - 0.01) ctx.lineTo(px(w.schraege.ab), py(0));
  ctx.lineTo(px(p.x1), py(oben(p.x1))); ctx.lineTo(px(p.x1), py(w.hoehe)); ctx.lineTo(px(p.x0), py(w.hoehe)); ctx.closePath();
  for (const a of p.schnitte) ctx.rect(px(p.x0 + a.l), py(w.hoehe - a.unten - a.h), a.b * L.s, a.h * L.s + (a.unten ? 0 : 1));
}
function plattenZeichnen(p, fliegt = false) {
  const w = S.wand;
  ctx.save();
  plattenPfad(p);
  ctx.fillStyle = muster('platte'); ctx.fill('evenodd');
  ctx.shadowColor = 'transparent';
  /* leichtes Licht von oben links */
  const g = ctx.createLinearGradient(px(p.x0), py(0), px(p.x1), py(w.hoehe));
  g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(0,0,0,.08)');
  ctx.fillStyle = g; ctx.fill('evenodd');
  /* Kontur nur innerhalb der Platte – sonst liefe die Plattenkante als Strich durch ein Fenster */
  ctx.clip('evenodd');
  ctx.strokeStyle = '#b9b2a6'; ctx.lineWidth = 2.4; ctx.stroke();
  /* Aufdruck */
  ctx.fillStyle = 'rgba(47,99,176,.75)'; ctx.font = `700 ${Math.max(7, 5 * L.s)}px system-ui, sans-serif`; ctx.textBaseline = 'top';
  ctx.fillText('GKB · 12,5 mm', px(p.x0) + 5 * L.s, py(oben(p.x0 + 40) + 6));
  /* Schrauben */
  if (!fliegt) {
    for (const sp of p.spalten) {
      if (!sp.q) continue;
      const gesetzt = Math.min(sp.ys.length, Math.floor(sp.fortschritt));
      for (let i = 0; i < gesetzt; i++) schraube(px(sp.xr), py(sp.ys[i]), sp.q);
    }
  }
  ctx.restore();
  /* gespachtelte Fugen */
  if (!fliegt) for (const f of S.fugen) if (Math.abs(f.x - p.x1) < 0.1) fugeZeichnen(f);
}
function schraube(x, y, q) {
  const r = Math.max(1.8, 1.3 * L.s);
  ctx.fillStyle = q === 'durch' ? '#7a2b2b' : '#3a3f46';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(x - r * 0.6, y); ctx.lineTo(x + r * 0.6, y); ctx.moveTo(x, y - r * 0.6); ctx.lineTo(x, y + r * 0.6); ctx.stroke();
  if (q === 'durch') { ctx.strokeStyle = 'rgba(120,40,40,.6)'; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, Math.PI * 2); ctx.stroke(); }
}
function fugeZeichnen(f) {
  const n = f.bins.length, h = (S.wand.hoehe - f.y0) / n;
  ctx.fillStyle = '#f7f5f0';
  for (let i = 0; i < n; i++) {
    if (!f.bins[i] || f.leer[i]) continue;
    rundRect(px(f.x - 4), py(f.y0 + i * h) - 0.5, 8 * L.s, h * L.s + 1, 3 * L.s); ctx.fill();
  }
}

/* Schaf vom Nachbarn: wolliger Körper, schwarzer Kopf und schwarze Beine */
function schafZeichnen(sf) {
  const s = L.s, x = px(sf.x), boden = py(S.wand.hoehe);
  const hops = Math.abs(Math.sin(S.zeit * (sf.zustand === 'steht' ? 2 : 10))) * (sf.zustand === 'steht' ? 1.5 : 6) * s + sf.sprung * 18 * s;
  const y = boden - 32 * s - hops;
  const dir = sf.richtung;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 32 * s + hops, 40 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d1a18';
  const bein = Math.sin(S.zeit * 12) * (sf.zustand === 'steht' ? 0 : 6) * s;
  for (const bx of [-24, -10, 12, 24]) ctx.fillRect(bx * s + (bx % 2 ? bein : -bein) * 0.3, 8 * s, 5 * s, 24 * s);
  const wolle = (cx, cy, r) => {
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.2, cx, cy, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9d4cb'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  };
  for (const [cx, cy, r] of [[-28, 0, 15], [-14, -10, 16], [2, -12, 16], [18, -8, 15], [26, 4, 13], [-20, 10, 14], [0, 8, 16], [16, 10, 14]]) wolle(cx * s, cy * s, r * s);
  /* Kopf */
  ctx.fillStyle = '#1d1a18';
  ctx.beginPath(); ctx.ellipse(40 * s, -6 * s, 11 * s, 14 * s, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(32 * s, -16 * s, 9 * s, 4 * s, -0.8, 0, Math.PI * 2); ctx.fill();
  wolle(36 * s, -18 * s, 7 * s);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(44 * s, -10 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(45 * s, -10 * s, 1.3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (sf.zustand === 'steht' && Math.sin(S.zeit * 1.6) > 0.3) {
    ctx.save(); ctx.font = `900 ${Math.max(14, 10 * s)}px system-ui`; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3;
    ctx.textAlign = 'center'; ctx.strokeText('Mäh!', x + 30 * s * dir, y - 30 * s); ctx.fillText('Mäh!', x + 30 * s * dir, y - 30 * s); ctx.restore();
  }
}

/* Maßband: gelbes Band mit Strichen und Anzeige */
function massbandZeichnen() {
  const m = S.massband;
  if (!m.a || !m.b) return;
  const a = { x: px(m.a.x), y: py(m.a.y) }, b = { x: px(m.b.x), y: py(m.b.y) };
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 2) return;
  ctx.save();
  ctx.translate(a.x, a.y); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  ctx.fillStyle = '#f2c230'; ctx.strokeStyle = '#a07c10'; ctx.lineWidth = 1;
  ctx.fillRect(0, -7, len, 14); ctx.strokeRect(0, -7, len, 14);
  ctx.strokeStyle = '#3a2f10';
  const schritt = 10 * L.s;
  for (let d = 0, i = 0; d <= len; d += schritt, i++) { ctx.beginPath(); ctx.moveTo(d, -7); ctx.lineTo(d, i % 5 === 0 ? 2 : -2); ctx.stroke(); }
  ctx.fillStyle = '#3a3f46'; ctx.fillRect(-10, -12, 12, 24);
  ctx.restore();
  for (const p of [a, b]) { ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill(); }
  const text = `${m.wert} cm`;
  ctx.save(); ctx.font = '900 16px system-ui, sans-serif';
  const tw = ctx.measureText(text).width + 18, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 22;
  ctx.fillStyle = '#1f2a36'; rundRect(mx - tw / 2, my - 14, tw, 28, 14); ctx.fill();
  ctx.fillStyle = '#ffd43b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, mx, my + 1);
  ctx.restore();
}

/* Säge-Ansicht: dunkler Hintergrund, Platte groß, Schnittlinien */
function saegeZeichnen() {
  const { width: W, height: H } = view;
  const g = saegeLayout(), sg = S.saege, w = S.wand;
  const X = (x) => g.ox + x * g.s, Y = (y) => g.oy + y * g.s;
  ctx.fillStyle = 'rgba(16,18,22,.72)'; ctx.fillRect(0, 0, W, H);
  /* Sägeböcke */
  ctx.fillStyle = '#6b4a2b';
  for (const yy of [0.25, 0.8]) ctx.fillRect(X(-8), Y(w.hoehe * yy), (PLATTE + 16) * g.s, 6 * g.s);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
  ctx.fillStyle = muster('platte'); ctx.fillRect(X(0), Y(0), PLATTE * g.s, w.hoehe * g.s);
  ctx.restore();
  ctx.strokeStyle = '#b9b2a6'; ctx.lineWidth = 1.5; ctx.strokeRect(X(0), Y(0), PLATTE * g.s, w.hoehe * g.s);
  /* Abfall schraffiert */
  const a = S.aktuell;
  ctx.save(); ctx.fillStyle = 'rgba(228,90,90,.18)';
  if (a.breite < PLATTE) ctx.fillRect(X(a.breite), Y(0), (PLATTE - a.breite) * g.s, w.hoehe * g.s);
  for (const sn of a.schnitte) ctx.fillRect(X(sn.l), Y(w.hoehe - sn.unten - sn.h), sn.b * g.s, sn.h * g.s);
  if (a.schraeg) {
    ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(a.breite), Y(0));
    ctx.lineTo(X(a.breite), Y(w.hoehe - a.schraeg.hr)); ctx.lineTo(X(0), Y(w.hoehe - a.schraeg.hl)); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  /* Linien */
  sg.linien.forEach((li, i) => {
    const fertig = i < sg.i, aktiv = i === sg.i;
    ctx.save();
    ctx.lineCap = 'round';
    if (fertig) { ctx.strokeStyle = '#3a3029'; ctx.lineWidth = 3; ctx.setLineDash([]); }
    else if (aktiv) { ctx.strokeStyle = '#ff9a2e'; ctx.lineWidth = 3.5; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -S.zeit * 30; }
    else { ctx.strokeStyle = 'rgba(60,60,60,.5)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); }
    ctx.beginPath(); ctx.moveTo(X(li.a.x), Y(li.a.y)); ctx.lineTo(X(li.b.x), Y(li.b.y)); ctx.stroke();
    if (aktiv) {
      /* bereits gesägte Stücke */
      ctx.setLineDash([]); ctx.strokeStyle = '#3a3029'; ctx.lineWidth = 3.5;
      const n = li.bins.length;
      for (let k = 0; k < n; k++) {
        if (!li.bins[k]) continue;
        const t0 = k / n, t1 = (k + 1) / n;
        ctx.beginPath();
        ctx.moveTo(X(li.a.x + (li.b.x - li.a.x) * t0), Y(li.a.y + (li.b.y - li.a.y) * t0));
        ctx.lineTo(X(li.a.x + (li.b.x - li.a.x) * t1), Y(li.a.y + (li.b.y - li.a.y) * t1)); ctx.stroke();
      }
      /* Start-Markierung */
      const p = Math.sin(S.zeit * 5) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(255,154,46,${0.5 + p * 0.5})`;
      for (const e of [li.a, li.b]) { ctx.beginPath(); ctx.arc(X(e.x), Y(e.y), 7 + p * 3, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  });
  /* Säge am Finger */
  if (sg.finger) {
    const { x, y } = sg.finger;
    ctx.save(); ctx.translate(x, y); ctx.rotate(S.zeit * 30);
    ctx.fillStyle = '#c9ced6'; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 13 : 17, w2 = (i * Math.PI) / 8; ctx.lineTo(Math.cos(w2) * r, Math.sin(w2) * r); }
    ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

/* ---------- Bewegung ---------- */
function update(dt) {
  S.zeit += dt;
  S.nadel = TEST().nadel != null ? TEST().nadel : 0.5 + 0.5 * Math.sin(S.zeit * (Math.PI * 2) / 1.6);
  if (S.schritt === 'schrauben') $('nadel').style.left = `${(S.nadel * 100).toFixed(1)}%`;
  /* Platte fliegt an ihren Platz */
  if (S.flug) {
    S.flug.t += dt;
    if (S.flug.t >= S.flug.dauer || schnell()) { const p = S.flug.platte; S.flug = null; platteSitzt(p); }
  }
  /* Schrauben laufen nacheinander rein */
  for (const p of S.platten) for (const sp of p.spalten) if (sp.q && sp.fortschritt < sp.ys.length) sp.fortschritt = schnell() ? sp.ys.length : sp.fortschritt + dt * 14;
  /* Schaf */
  const sf = S.schaf;
  if (sf) {
    sf.sprung = Math.max(0, sf.sprung - dt * 3);
    const tempo = schnell() ? 1e5 : 160;
    if (sf.zustand === 'kommt') {
      sf.x -= tempo * dt; sf.richtung = -1;
      if (sf.x <= sf.ziel) { sf.x = sf.ziel; sf.zustand = 'steht'; maeh(); }
    } else if (sf.zustand === 'geht') {
      sf.x += tempo * 1.6 * dt; sf.richtung = 1;
      if (sf.x > S.wand.breite + 140) { S.schaf = null; schafWeg(); }
    }
  }
  /* Angebohrte Leitung */
  const pn = S.panne;
  if (pn) {
    pn.t += dt;
    const hx = px(pn.x), hy = py(pn.y);
    if (!schnell()) {
      if (pn.art === 'strom' && !pn.fertig && pn.t < 1.6 && Math.random() < 0.6) {
        for (let i = 0; i < 4; i++) S.partikel.push({ x: hx, y: hy, vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 300, r: 1 + Math.random() * 1.8, leben: 0.4 + Math.random() * 0.4, farbe: Math.random() < 0.5 ? '#ffd43b' : '#fff6c0' });
      }
      if (pn.art === 'wasser' && pn.rest > 0) {
        const st = pn.rest / PANNE.wasser.schritte;
        for (let i = 0; i < 4; i++) if (Math.random() < st) S.partikel.push({ x: hx, y: hy, vx: (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 180) * st, vy: -(120 + Math.random() * 220) * st, r: 1.6 + Math.random() * 2, leben: 0.7 + Math.random() * 0.4, farbe: Math.random() < 0.5 ? '#6fb6ff' : '#cfe8ff' });
        if (S.zeit - S.saegeTon > 0.07) { S.saegeTon = S.zeit; sound.beep(1400 + Math.random() * 600, 0.04, 'square', 0.015); }
      }
    }
    if (pn.art === 'wasser') pn.pfuetze = Math.min(1, pn.pfuetze + dt * 0.18 * (pn.rest / PANNE.wasser.schritte));
    if (pn.art === 'strom') pn.dunkel = pn.fertig ? Math.max(0, pn.dunkel - dt * 2) : Math.min(1, pn.dunkel + dt * 6);
    for (const wo of pn.wolken) wo.t += dt;
    if (pn.fertig) { pn.ende -= dt; if (pn.ende <= 0 || schnell()) panneVorbei(); }
  }
  /* Partikel: Sägestaub, Gipsstaub */
  for (const t of S.partikel) { t.x += t.vx * dt; t.y += t.vy * dt; t.vy += 260 * dt; t.leben -= dt * 1.4; }
  S.partikel = S.partikel.filter((t) => t.leben > 0);
}
function staub(x, y, n = 10, farbe = '#efe9dc') {
  if (schnell()) return;
  for (let i = 0; i < n; i++) S.partikel.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 140, r: 1 + Math.random() * 2.5, leben: 0.6 + Math.random() * 0.5, farbe });
}

/* ---------- Ablauf ---------- */
function setPhase(phase) {
  S.phase = phase;
  kit.setState(phase === 'menu' ? 'menu' : phase === 'ende' ? 'end' : 'play');
  loop.setMaxFps(phase === 'play' ? 0 : 15);
  $('hud').hidden = $('werkzeug').hidden = phase !== 'play';
  if (phase !== 'play') { $('aufgabe').textContent = ''; $('drehmoment').hidden = true; $('zuschnitt').hidden = true; $('panne-knopf').hidden = true; }
}

function starten(auftrag = S.auftrag) {
  Object.assign(S, {
    auftrag, wand: auftrag.wand, schritt: 'setzen', platten: [], x0: 0, aktuell: null, felder: [], saege: null,
    fugen: [], schaf: null, schafGewesen: false, panne: null, panneGewesen: false,
    punkte: { zuschnitt: 0, saegen: 0, schrauben: 0, spachteln: 0, extra: 0, zeit: 0 },
    fehler: 0, start: performance.now(), flug: null, ziehen: null, partikel: [],
  });
  S.massband = { an: false, a: null, b: null, wert: null, zieht: false };
  $('massband').classList.remove('an'); $('massband').setAttribute('aria-pressed', 'false');
  kit.show(null);
  setPhase('play');
  schritt('setzen');
  $('panne-knopf').hidden = true;
  sage(auftrag.start, 4200);
  anzeigen();
}

const ANZAHL = () => plattenPlan().length;
function anzeigen() {
  $('status').innerHTML = `${S.auftrag.sym} ${S.auftrag.name} · <b>${summe()} P</b> · 🧱 ${S.platten.length}/${ANZAHL()}`;
}
const summe = () => Object.values(S.punkte).reduce((a, b) => a + b, 0);

function schritt(neu) {
  S.schritt = neu;
  $('stapel').classList.toggle('lockt', neu === 'setzen' && !S.schaf);
  $('stapel').disabled = neu !== 'setzen';
  $('drehmoment').hidden = neu !== 'schrauben';
  $('zuschnitt').hidden = neu !== 'zuschnitt';
  $('aufgabe').hidden = neu === 'zuschnitt';
  $('werkzeug').hidden = S.phase !== 'play' || neu === 'zuschnitt' || neu === 'panne' || neu === 'saegen' || neu === 'spachteln' || neu === 'fertig';
  const text = {
    setzen: '🧱 Platte vom Stapel auf die Wand ziehen',
    zuschnitt: '📏 Messen: auf der Wand von Kante zu Kante ziehen',
    saegen: '🪚 Die orange Linie entlang sägen',
    fliegen: '',
    schrauben: '🔩 Ständer antippen, wenn die Nadel im Grünen steht',
    schaf: '🐑 Das Schaf muss raus – antippen!',
    panne: S.panne ? PANNE[S.panne.art].hilfe : '',
    spachteln: '🧽 Mit dem Finger die Fugen entlang spachteln',
    fertig: '',
  }[neu];
  $('aufgabe').textContent = text || '';
}

/* Platte nehmen: passt sie ganz, fliegt sie direkt an die Wand, sonst erst Zuschnitt */
function platteNehmen(von) {
  if (S.schritt !== 'setzen' || S.schaf) return;
  const a = plattenPlan()[S.platten.length];
  if (!a) return;
  S.aktuell = { ...a, von };
  if (felderFuer(a).length) zuschnittOeffnen();
  else platteFliegt();
}

/* ---------- Zuschnitt: Maße eintragen ---------- */
function zuschnittOeffnen() {
  const a = S.aktuell;
  S.felder = felderFuer(a);
  S.felder.forEach((f) => { f.versuche = 0; f.ok = false; f.verraten = false; });
  $('zuschnitt-titel').textContent = a.schnitte.length ? OEFFNUNG[a.schnitte[0].art].titel : a.schraeg ? '📐 Schräge anzeichnen' : '✏️ Letzte Platte zuschneiden';
  $('zuschnitt-hilfe').textContent = '📏 Messen: auf der Wand von Kante zu Kante ziehen';
  $('felder').innerHTML = S.felder.map((f) => `<div class="feld" data-feld="${f.key}"><label for="f-${f.key}">${f.label}</label>
    <span class="eingabe"><button type="button" class="pm" data-pm="-1" aria-label="weniger">−</button>
    <input id="f-${f.key}" type="number" inputmode="numeric" min="0" max="${PLATTE * 3}" step="1" placeholder="?">
    <button type="button" class="pm" data-pm="1" aria-label="mehr">+</button><span class="einheit">cm</span></span></div>`).join('');
  $('zuschnitt-meldung').textContent = '';
  massbandSchalten(true);
  schritt('zuschnitt');
}
$('felder').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-pm]');
  if (!b) return;
  const input = b.closest('.feld').querySelector('input');
  input.value = Math.max(0, (parseInt(input.value, 10) || 0) + Number(b.dataset.pm));
  b.closest('.feld').classList.remove('falsch');
});
$('felder').addEventListener('input', (ev) => ev.target.closest('.feld')?.classList.remove('falsch'));
$('zuschnitt').addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (S.schritt !== 'zuschnitt') return;
  let alleOk = true, vomRand = false;
  for (const f of S.felder) {
    const feld = document.querySelector(`[data-feld="${f.key}"]`);
    if (f.ok) continue;
    const wert = Number(feld.querySelector('input').value);
    if (Math.abs(wert - f.soll) < 0.5) {
      f.ok = true; feld.classList.add('richtig'); feld.classList.remove('falsch');
      if (!f.verraten) S.punkte.zuschnitt += f.versuche === 0 ? 25 : f.versuche === 1 ? 10 : 0;
    } else {
      alleOk = false; f.versuche++; feld.classList.add('falsch');
      if (f.wandX != null && Math.abs(wert - f.wandX) < 0.5) vomRand = true;
      if (f.versuche >= 3) {
        f.verraten = true; feld.querySelector('input').value = f.soll;
        sage(`Komm, ich sag’s dir: ${f.soll} cm.`, 3500);
      }
    }
  }
  anzeigen();
  if (alleOk) {
    $('zuschnitt-meldung').textContent = '✅ Alles richtig angezeichnet!';
    sound.richtig(); klausFreut(); sage(zufall(SPRUCH.richtig));
    massbandSchalten(false);
    setTimeout(saegenStarten, schnell() ? 0 : 650);
  } else {
    S.fehler++;
    sound.falsch(); klausAergert();
    $('zuschnitt-meldung').textContent = '❌ Da stimmt noch was nicht – nachmessen!';
    if (!S.felder.some((f) => f.verraten && !f.gesagt)) sage(vomRand ? SPRUCH.vomRand[0] : zufall(SPRUCH.falsch));
    S.felder.forEach((f) => { if (f.verraten) f.gesagt = true; });
  }
});

/* ---------- Sägen: Finger an der Linie entlang ---------- */
function saegenStarten() {
  const linien = linienFuer(S.aktuell).map((li) => ({ ...li, bins: Array(20).fill(false), abw: [] }));
  S.saege = { linien, i: 0, finger: null, zieht: false };
  schritt('saegen');
}
function saegenBewegen(cx, cy) {
  const sg = S.saege, li = sg.linien[sg.i];
  if (!li) return;
  const g = saegeLayout();
  const p = { x: (cx - g.ox) / g.s, y: (cy - g.oy) / g.s };
  sg.finger = { x: cx, y: cy };
  const dx = li.b.x - li.a.x, dy = li.b.y - li.a.y, len2 = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((p.x - li.a.x) * dx + (p.y - li.a.y) * dy) / len2));
  const abstand = Math.hypot(li.a.x + dx * t - p.x, li.a.y + dy * t - p.y);
  if (abstand > 14) return;
  const k = Math.min(li.bins.length - 1, Math.floor(t * li.bins.length));
  li.bins[k] = true; li.abw.push(abstand);
  staub(cx, cy, 2, '#d8d0c0');
  if (S.zeit - S.saegeTon > 0.09) { S.saegeTon = S.zeit; sound.beep(110 + Math.random() * 30, 0.06, 'sawtooth', 0.05); }
  if (li.bins.filter(Boolean).length >= li.bins.length - 1) linieFertig();
}
function linieFertig() {
  const sg = S.saege, li = sg.linien[sg.i];
  const mittel = li.abw.reduce((a, b) => a + b, 0) / Math.max(1, li.abw.length);
  const p = Math.max(0, Math.round(30 - mittel * 5));
  li.punkte = p; S.punkte.saegen += p;
  anzeigen();
  sound.beep(520, 0.08, 'triangle', 0.08);
  sg.i++;
  if (sg.i >= sg.linien.length) {
    const gesamt = sg.linien.reduce((a, l) => a + l.punkte, 0) / sg.linien.length;
    sage(gesamt >= 24 ? zufall(SPRUCH.sauber) : gesamt < 15 ? zufall(SPRUCH.schief) : zufall(SPRUCH.richtig));
    sg.finger = null;
    const g = saegeLayout();
    platteFliegt({ x: g.ox, y: g.oy, w: S.aktuell.breite * g.s, h: S.wand.hoehe * g.s });
  }
}

/* ---------- Platte an die Wand ---------- */
function plattenDaten(a) {
  const w = S.wand;
  const spalten = staender(w).filter((x) => x >= a.x0 - 0.01 && x <= a.x1 + 0.01).map((x) => {
    const xr = Math.min(a.x1 - 1.5, Math.max(a.x0 + 1.5, x));   // an der Plattenkante etwas nach innen
    const ys = SCHRAUB_Y.filter((y) => y > oben(xr) + 8 && y < w.hoehe - 5 && !a.schnitte.some((sn) => xr > a.x0 + sn.l - 0.5 && xr < a.x0 + sn.l + sn.b + 0.5
      && y > w.hoehe - sn.unten - sn.h - 4 && y < w.hoehe - sn.unten + 4));
    return { x, xr, ys, q: null, fortschritt: 0 };
  }).filter((sp) => sp.ys.length);
  return { x0: a.x0, x1: a.x1, schnitte: a.schnitte, spalten };
}
function platteFliegt(von) {
  const a = S.aktuell, p = plattenDaten(a);
  let start = von || a.von;
  if (!start) { const r = $('stapel').getBoundingClientRect(); start = { x: r.left, y: r.top, w: r.width, h: r.height }; }
  S.flug = { t: 0, dauer: 0.45, platte: p, von: start };
  schritt('fliegen');
}
function platteSitzt(p) {
  S.platten.push(p);
  S.x0 = p.x1;
  sound.beep(90, 0.12, 'square', 0.12); setTimeout(() => sound.beep(70, 0.1, 'sine', 0.1), 40);
  staub(px(p.x0) + (p.x1 - p.x0) * L.s / 2, py(S.wand.hoehe) - 4, 26);
  if (S.platten.length === 1) sage(SPRUCH.sitzt[0]);
  anzeigen();
  schritt('schrauben');
}

/* ---------- Schrauben ---------- */
function schraubeSpalte(sp) {
  if (S.schritt !== 'schrauben' || sp.q) return;
  const d = Math.abs((TEST().nadel != null ? TEST().nadel : S.nadel) - 0.5);
  sp.q = d < 0.12 ? 'perfekt' : d < 0.28 ? 'gut' : 'durch';
  S.punkte.schrauben += sp.q === 'perfekt' ? 15 : sp.q === 'gut' ? 8 : 0;
  anzeigen();
  for (let i = 0; i < sp.ys.length; i++) setTimeout(() => sound.beep(sp.q === 'durch' ? 180 : 240 + i * 8, 0.05, 'sawtooth', 0.05), schnell() ? 0 : i * 70);
  const l = S.auftrag.leitung;
  if (l && !S.panneGewesen && Math.abs(sp.x - l.x) < 0.1) return panneStarten();
  if (sp.q === 'durch') { klausAergert(); sage(zufall(SPRUCH.durch), 2600); }
  else if (Math.random() < 0.35) sage(zufall(sp.q === 'perfekt' ? SPRUCH.perfekt : SPRUCH.gut), 1800);
  const p = S.platten[S.platten.length - 1];
  if (p.spalten.every((s) => s.q)) setTimeout(platteFertig, schnell() ? 0 : 500);
}
function platteFertig() {
  if (S.schritt !== 'schrauben') return;
  if (S.auftrag.ueberraschung === 'schaf' && !S.schafGewesen && S.platten.length === 2) return schafKommt();
  if (S.x0 < S.wand.breite - 0.5) return schritt('setzen');
  spachtelnStarten();
}

/* ---------- Überraschung: das Schaf ---------- */
function schafKommt() {
  S.schafGewesen = true;
  S.schaf = { x: S.wand.breite + 120, ziel: S.wand.breite * 0.62, zustand: 'kommt', klicks: 0, sprung: 0, richtung: -1 };
  schritt('schaf');
  sage(SPRUCH.schafKommt[0], 3000);
}
function maeh() { sound.melody([[392, 0.12], [370, 0.12], [349, 0.26]]); }
function schafTippen() {
  const sf = S.schaf;
  if (!sf || sf.zustand !== 'steht') return;
  sf.klicks++; sf.sprung = 1;
  sound.beep(300 + sf.klicks * 80, 0.08, 'triangle', 0.08);
  if (sf.klicks >= 3) {
    sf.zustand = 'geht';
    S.punkte.extra += 50; anzeigen();
    sage(zufall(SPRUCH.schafGeht), 2600);
    klausFreut();
  } else maeh();
}
function schafWeg() { if (S.x0 < S.wand.breite - 0.5) schritt('setzen'); else spachtelnStarten(); }

/* ---------- Überraschung: Leitung angebohrt ---------- */
function panneStarten() {
  const l = S.auftrag.leitung, art = S.auftrag.ueberraschung;
  S.panneGewesen = true;
  S.panne = { art, x: l.x, y: l.y, rest: PANNE[art].schritte, t: 0, fertig: false, ende: 0, dunkel: 0, pfuetze: 0, wolken: [] };
  if (art === 'abfluss') {
    S.panne.wolken = [[-50, -45], [-15, -80], [25, -50], [55, -95], [5, -125]].map(([dx, dy], i) => ({ x: l.x + dx, y: Math.max(25, l.y + dy), t: i * 1.3, weg: false }));
  }
  const k = $('panne-knopf');
  k.hidden = !PANNE[art].knopf;
  if (!k.hidden) { k.innerHTML = PANNE[art].knopf; k.className = `wz ${art}`; }
  schritt('panne');
  klausAergert(); sage(zufall(SPRUCH[art]), 3200);
  if (art === 'strom') for (let i = 0; i < 6; i++) setTimeout(() => sound.beep(60 + Math.random() * 240, 0.06, 'sawtooth', 0.12), schnell() ? 0 : i * 45);
  else if (art === 'abfluss') sound.melody([[130, 0.1], [95, 0.12], [150, 0.08], [80, 0.22], [110, 0.12]]);
}
function panneSchritt(wolke) {
  const pn = S.panne;
  if (!pn || pn.fertig) return;
  if (pn.art === 'abfluss') {
    const wo = wolke || pn.wolken.find((v) => !v.weg);
    if (!wo || wo.weg) return;
    wo.weg = true; staub(px(wo.x), py(wo.y), 10, '#b7c47a');
    sound.beep(380 + (PANNE.abfluss.schritte - pn.rest) * 70, 0.08, 'triangle', 0.08);
  } else if (pn.art === 'wasser') {
    const rad = $('panne-knopf').querySelector('.rad');
    if (rad) rad.style.transform = `rotate(${(PANNE.wasser.schritte - pn.rest + 1) * 90}deg)`;
    sound.beep(220, 0.08, 'triangle', 0.1);
  } else {
    sound.beep(150, 0.05, 'square', 0.12); setTimeout(() => sound.beep(880, 0.08, 'sine', 0.08), 60);
  }
  pn.rest--;
  if (pn.rest > 0) return;
  pn.fertig = true; pn.ende = 1.2;
  S.punkte.extra += 50; anzeigen();
  $('panne-knopf').hidden = true;
  sound.richtig(); klausFreut(); sage(zufall(SPRUCH[`${pn.art}Weg`]), 2800);
  $('aufgabe').textContent = '';
}
function panneVorbei() {
  S.panne = null;
  schritt('schrauben');
  const p = S.platten[S.platten.length - 1];
  if (p.spalten.every((sp) => sp.q)) platteFertig();
}
const wolkePos = (wo) => ({ x: wo.x + Math.sin(wo.t * 1.3) * 5, y: wo.y + Math.cos(wo.t) * 4 - Math.min(10, wo.t * 2) });
/* Schaden an der Platte: Brandfleck, nasser Fleck, Pfütze */
function panneSpur(pn) {
  const hx = px(pn.x), hy = py(pn.y), s = L.s;
  ctx.save();
  if (pn.art === 'strom') {
    const g = ctx.createRadialGradient(hx, hy, 1, hx, hy, 9 * s);
    g.addColorStop(0, 'rgba(20,14,8,.85)'); g.addColorStop(1, 'rgba(20,14,8,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 9 * s, 0, Math.PI * 2); ctx.fill();
  } else if (pn.art === 'wasser') {
    ctx.fillStyle = 'rgba(70,90,110,.25)';
    ctx.beginPath(); ctx.ellipse(hx, hy + 14 * s, 9 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
    const boden = py(S.wand.hoehe) + 6;
    ctx.fillStyle = 'rgba(111,182,255,.45)';
    ctx.beginPath(); ctx.ellipse(hx, boden, 70 * s * pn.pfuetze + 4, 7 * s * pn.pfuetze + 2, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(90,100,40,.25)'; ctx.beginPath(); ctx.arc(hx, hy, 7 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
/* über allem: Dunkelheit (Strom) oder Stinkwolken (Abfluss) */
function panneZeichnen(pn) {
  const { width: W, height: H } = view;
  if (pn.art === 'strom' && pn.dunkel > 0) {
    ctx.fillStyle = `rgba(4,6,14,${0.84 * pn.dunkel})`; ctx.fillRect(0, 0, W, H);
  }
  if (pn.art === 'abfluss') {
    const s = Math.max(0.6, L.s);
    for (const wo of pn.wolken) {
      if (wo.weg) continue;
      const q = wolkePos(wo), x = px(q.x), y = py(q.y);
      ctx.save(); ctx.globalAlpha = 0.85;
      for (const [dx, dy, r] of [[-12, 2, 12], [0, -6, 14], [13, 1, 11], [2, 8, 12]]) {
        const g = ctx.createRadialGradient(x + dx * s, y + dy * s, 2, x + dx * s, y + dy * s, r * s);
        g.addColorStop(0, '#c9d27a'); g.addColorStop(1, 'rgba(120,140,50,.1)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#5e6b1f'; ctx.lineWidth = 2;
      for (const dx of [-8, 2, 12]) {
        ctx.beginPath();
        for (let i = 0; i <= 8; i++) ctx.lineTo(x + dx * s + Math.sin(i + wo.t * 6) * 2.5, y - 16 * s - i * 2.2 * s);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

/* ---------- Spachteln ---------- */
function spachtelnStarten() {
  const H = S.wand.hoehe, n = 12;
  S.fugen = S.platten.slice(0, -1).map((p) => {
    const x = p.x1, y0 = oben(x), h = (H - y0) / n;
    /* Stücke im Fenster oder in der Durchreiche gibt es nicht */
    const leer = Array.from({ length: n }, (_, k) => oeff().some((o) => x > o.x && x < o.x + o.b && y0 + (k + 0.5) * h > oeffOben(o) && y0 + (k + 0.5) * h < H - o.unten));
    return { x, y0, leer, bins: leer.slice(), fertig: false };
  });
  schritt('spachteln');
  sage(SPRUCH.spachteln[0], 3200);
}
function spachteln(p) {
  let neu = false;
  for (const f of S.fugen) {
    if (f.fertig || Math.abs(p.x - f.x) > 9) continue;
    const k = Math.floor(((p.y - f.y0) / (S.wand.hoehe - f.y0)) * f.bins.length);
    if (k < 0 || k >= f.bins.length || f.bins[k]) continue;
    f.bins[k] = true; neu = true;
    if (f.bins.filter(Boolean).length >= f.bins.length - 1) {
      f.fertig = true; f.bins.fill(true); S.punkte.spachteln += 20; anzeigen();
      sound.beep(660, 0.08, 'triangle', 0.08);
    }
  }
  if (neu && S.zeit - S.saegeTon > 0.12) { S.saegeTon = S.zeit; sound.beep(900 + Math.random() * 200, 0.03, 'sine', 0.02); }
  if (S.fugen.every((f) => f.fertig)) fertig();
}

/* ---------- Abnahme ---------- */
const MAX = () => {
  /* größte erreichbare Punktzahl ohne Zeitbonus – für die Sterne */
  let felder = 0, linien = 0, spalten = 0;
  for (const a of plattenPlan()) { felder += felderFuer(a).length; linien += linienFuer(a).length; spalten += plattenDaten(a).spalten.length; }
  return felder * 25 + linien * 30 + spalten * 15 + (ANZAHL() - 1) * 20 + (S.auftrag.ueberraschung ? 50 : 0);
};
function fertig() {
  if (S.schritt === 'fertig') return;
  schritt('fertig');
  const sekunden = Math.round((performance.now() - S.start) / 1000);
  S.punkte.zeit = Math.max(0, Math.min(100, Math.round((420 - sekunden) / 3)));
  const punkte = summe();
  const anteil = (punkte - S.punkte.zeit) / MAX();
  const sterne = anteil >= 0.8 ? 3 : anteil >= 0.55 ? 2 : 1;
  storage.saveScore({ points: punkte, seconds: sekunden, variant: S.auftrag.id });
  const alt = stand.auftraege[S.auftrag.id] || { punkte: 0, sterne: 0 };
  const neuerRekord = punkte > alt.punkte;
  stand.auftraege[S.auftrag.id] = { punkte: Math.max(alt.punkte, punkte), sterne: Math.max(alt.sterne, sterne) };
  storage.saveProgress(stand);
  sound.gewonnen(); klausFreut();
  $('ende-titel').textContent = `Abnahme: ${S.auftrag.name}`;
  $('ende-sterne').innerHTML = [1, 2, 3].map((i) => `<span class="${i <= sterne ? '' : 'aus'}">⭐</span>`).join('');
  $('ende-urteil').textContent = `„${['', 'Hält. Und mehr sag ich dazu nicht.', 'Ordentlich. Da kann man drauf aufbauen.', 'Meisterlich! Da würd ich selbst drin wohnen. Tu ich ja auch.'][sterne]}“ – Klaus`;
  const zeilen = [
    ['✏️ Zuschnitt (Maße)', S.punkte.zuschnitt], ['🪚 Sägen', S.punkte.saegen], ['🔩 Schrauben', S.punkte.schrauben],
    ['🧽 Spachteln', S.punkte.spachteln], [PANNE[S.auftrag.ueberraschung].abnahme, S.punkte.extra], [`⏱️ Zeitbonus (${zeitText(sekunden)})`, S.punkte.zeit],
  ];
  $('abrechnung').innerHTML = zeilen.map(([t, p]) => `<tr><td>${t}</td><td>${p}</td></tr>`).join('')
    + `<tr><td>❌ Fehlversuche beim Messen</td><td>${S.fehler}</td></tr><tr class="summe"><td>Gesamt</td><td>${punkte} P</td></tr>`;
  $('ende-rekord').textContent = neuerRekord ? '🏆 Neuer Rekord für diesen Auftrag!' : `🏆 Dein Rekord: ${alt.punkte} P`;
  setTimeout(() => { setPhase('ende'); kit.show('ende'); }, schnell() ? 0 : 900);
}
const zeitText = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`;

/* ---------- Klaus ---------- */
$('klaus').innerHTML = klausSvg('kl');
$('start-klaus').innerHTML = klausSvg('ks');
let blaseTimer = 0;
function sage(text, ms = 2600) {
  const b = $('blase');
  b.textContent = text; b.classList.add('an');
  clearTimeout(blaseTimer);
  blaseTimer = setTimeout(() => b.classList.remove('an'), schnell() ? 50 : ms);
}
function klausAnim(k) { const el = $('klaus'); el.classList.remove('freut', 'aergert'); void el.offsetWidth; el.classList.add(k); }
const klausFreut = () => klausAnim('freut');
const klausAergert = () => klausAnim('aergert');

/* ---------- Maßband ---------- */
function massbandSchalten(an) {
  S.massband.an = an;
  $('massband').classList.toggle('an', an); $('massband').setAttribute('aria-pressed', String(an));
}
function kanten() {
  const w = S.wand, xs = [0, w.breite, ...staender(w)], ys = [0, w.hoehe];
  for (const o of oeff(w)) { xs.push(o.x, o.x + o.b); ys.push(oeffOben(o)); if (o.unten > 0) ys.push(w.hoehe - o.unten); }
  if (w.schraege) xs.push(w.schraege.ab);
  for (const p of S.platten) xs.push(p.x0, p.x1);
  return { xs, ys };
}
function einrasten(p) {
  const { xs, ys } = kanten();
  ys.push(oben(p.x));   // Dachschräge an dieser Stelle
  const nah = (v, liste) => liste.reduce((best, k) => (Math.abs(k - v) < Math.abs(best - v) ? k : best), Infinity);
  const x = nah(p.x, xs), y = nah(p.y, ys);
  return { x: Math.abs(x - p.x) < 7 ? x : Math.round(p.x), y: Math.abs(y - p.y) < 7 ? y : Math.round(p.y) };
}
function messen(a, b) {
  const m = S.massband;
  const quer = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
  const e = einrasten(quer ? b : { x: a.x, y: b.y });
  m.a = a; m.b = quer ? { x: Math.max(0, Math.min(S.wand.breite, e.x)), y: a.y } : { x: a.x, y: Math.max(0, Math.min(S.wand.hoehe, e.y)) };
  m.wert = Math.round(quer ? Math.abs(m.b.x - a.x) : Math.abs(m.b.y - a.y));
}

/* ---------- Eingaben ---------- */
function punktAus(ev) { const r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
canvas.addEventListener('pointerdown', (ev) => {
  if (S.phase !== 'play') return;
  const c = punktAus(ev), p = zuWand(c.x, c.y);
  canvas.setPointerCapture(ev.pointerId);
  if (S.schaf) {
    const sf = S.schaf;
    if (Math.abs(p.x - sf.x) < 60 && p.y > S.wand.hoehe - 110) schafTippen();
    return;
  }
  if (S.panne) {
    if (S.panne.art === 'abfluss') {
      const r = Math.max(22, 34 / L.s);
      const wo = S.panne.wolken.filter((v) => !v.weg).map((v) => ({ v, d: Math.hypot(wolkePos(v).x - p.x, wolkePos(v).y - p.y) })).sort((a, b) => a.d - b.d)[0];
      if (wo && wo.d < r) panneSchritt(wo.v);
    }
    return;
  }
  if (S.schritt === 'saegen') { S.saege.zieht = true; saegenBewegen(c.x, c.y); return; }
  if (S.schritt === 'schrauben') {
    const pl = S.platten[S.platten.length - 1];
    if (!pl || p.y < -5 || p.y > S.wand.hoehe + 5) return;
    const sp = pl.spalten.filter((s) => !s.q).sort((a, b) => Math.abs(a.xr - p.x) - Math.abs(b.xr - p.x))[0];
    if (sp && Math.abs(sp.xr - p.x) < Math.max(14, 26 / L.s)) schraubeSpalte(sp);
    return;
  }
  if (S.schritt === 'spachteln') { S.spachtelt = true; spachteln(p); return; }
  if (S.massband.an && inWand(p) && (S.schritt === 'setzen' || S.schritt === 'zuschnitt')) {
    const a = einrasten(p);
    S.massband.zieht = true; S.massband.a = a; S.massband.b = a; S.massband.wert = 0;
  }
});
canvas.addEventListener('pointermove', (ev) => {
  if (S.phase !== 'play') return;
  const c = punktAus(ev);
  if (S.schritt === 'saegen' && S.saege && S.saege.zieht) {
    /* zwischen zwei Meldungen liegende Punkte mitnehmen, damit schnelles Ziehen nichts auslässt */
    const ev2 = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
    for (const e of ev2.length ? ev2 : [ev]) { const q = punktAus(e); saegenBewegen(q.x, q.y); }
    return;
  }
  if (S.schritt === 'spachteln' && S.spachtelt) {
    const ev2 = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
    for (const e of ev2.length ? ev2 : [ev]) { const q = punktAus(e); spachteln(zuWand(q.x, q.y)); }
    return;
  }
  if (S.massband.zieht) messen(S.massband.a, zuWand(c.x, c.y));
});
const loslassen = () => {
  if (S.saege) { S.saege.zieht = false; S.saege.finger = null; }
  S.spachtelt = false;
  if (S.massband.zieht) {
    S.massband.zieht = false;
    if (S.massband.wert > 0) sound.beep(880, 0.05, 'sine', 0.05);
  }
};
canvas.addEventListener('pointerup', loslassen);
canvas.addEventListener('pointercancel', loslassen);

/* Plattenstapel: auf die Wand ziehen oder antippen */
const stapel = $('stapel');
stapel.addEventListener('pointerdown', (ev) => {
  if (S.schritt !== 'setzen' || S.schaf || S.phase !== 'play') return;
  ev.preventDefault();
  stapel.setPointerCapture(ev.pointerId);
  const c = punktAus(ev);
  S.ziehen = { x: c.x, y: c.y, sx: c.x, sy: c.y, id: ev.pointerId };
});
stapel.addEventListener('pointermove', (ev) => {
  if (!S.ziehen) return;
  const c = punktAus(ev); S.ziehen.x = c.x; S.ziehen.y = c.y;
});
stapel.addEventListener('pointerup', (ev) => {
  const z = S.ziehen;
  if (!z) return;
  S.ziehen = null;
  const c = punktAus(ev), p = zuWand(c.x, c.y);
  const getippt = Math.hypot(c.x - z.sx, c.y - z.sy) < 12;
  if (getippt || inWand(p)) {
    const b = PLATTE * L.s * 0.55, h = S.wand.hoehe * L.s * 0.55;
    platteNehmen(getippt ? null : { x: c.x - b / 2, y: c.y - h * 0.3, w: b, h });
  }
});
stapel.addEventListener('pointercancel', () => { S.ziehen = null; });
stapel.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); platteNehmen(null); } });
$('massband').addEventListener('click', () => massbandSchalten(!S.massband.an));

/* Tastatur: Leertaste/Enter = nächster Schritt (Schraube, Schaf, Linie, Fuge) */
input.on('aktion', () => {
  if (S.phase !== 'play') return;
  if (S.schritt === 'schrauben') { const pl = S.platten[S.platten.length - 1]; const sp = pl && pl.spalten.find((s) => !s.q); if (sp) schraubeSpalte(sp); }
  else if (S.schaf) schafTippen();
  else if (S.panne) panneSchritt();
});
$('panne-knopf').addEventListener('click', () => panneSchritt());

/* ---------- Start-Bildschirm ---------- */
function zeigeMenue() {
  setPhase('menu');
  const knopf = (a) => {
    const r = stand.auftraege[a.id];
    return `<button type="button" class="auftrag" data-auftrag="${a.id}"><span class="sym">${a.sym}</span><span><b>${a.name}</b><span>${a.ort} · ${a.text}</span></span>`
      + `<span class="rekord">${r ? `${'⭐'.repeat(r.sterne)}<br>${r.punkte} P` : '▶'}</span></button>`;
  };
  $('auftraege').innerHTML = AUFTRAEGE.map(knopf).join('')
    + DEMNAECHST.map(([sym, name, text]) => `<button type="button" class="auftrag" disabled><span class="sym">${sym}</span><span><b>${name}</b><span>${text}</span></span><span class="rekord">bald</span></button>`).join('');
  kit.show('start');
}
$('auftraege').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-auftrag]');
  if (b) starten(AUFTRAEGE.find((a) => a.id === b.dataset.auftrag));
});
document.querySelector('[data-action="nochmal"]').addEventListener('click', () => starten(S.auftrag));
document.querySelector('[data-action="menue"]').addEventListener('click', zeigeMenue);

kit.viewport.onResize(() => { wzBreite = 0; view = fitCanvas(canvas); layout(); loop.renderOnce(); });

/* ---------- Zugang für den Durchspiel-Test (tools/spieltests/platte-fuer-platte.js) ---------- */
const client = (x, y) => { const r = canvas.getBoundingClientRect(); return { x: r.left + x, y: r.top + y }; };
window.SPIEL = {
  schnell: false, nadel: null,
  state: () => ({
    phase: S.phase, schritt: S.schritt, x0: S.x0, platten: S.platten.length, punkte: summe(), teil: { ...S.punkte }, fehler: S.fehler,
    felder: S.felder.map((f) => ({ key: f.key, soll: f.soll, ok: f.ok })), linie: S.saege ? S.saege.i : -1, linien: S.saege ? S.saege.linien.length : 0,
    schaf: S.schaf ? S.schaf.zustand : null, panne: S.panne ? { art: S.panne.art, rest: S.panne.rest, fertig: S.panne.fertig } : null, fugen: S.fugen.map((f) => f.fertig), massband: S.massband.wert,
    spalten: S.platten.length ? S.platten[S.platten.length - 1].spalten.map((s) => s.q) : [],
  }),
  wandPunkt: (x, y) => { layout(); return client(px(x), py(y)); },
  /* Punkte der aktiven Sägelinie (Anfang, Ende) */
  linie: () => { const g = saegeLayout(), li = S.saege.linien[S.saege.i]; return [client(g.ox + li.a.x * g.s, g.oy + li.a.y * g.s), client(g.ox + li.b.x * g.s, g.oy + li.b.y * g.s)]; },
  spalte: (i) => { const sp = S.platten[S.platten.length - 1].spalten[i]; return client(px(sp.xr), py(S.wand.hoehe / 2)); },
  schaf: () => client(px(S.schaf.x), py(S.wand.hoehe - 30)),
  wolke: () => { const v = S.panne.wolken.find((w) => !w.weg); const q = wolkePos(v); return client(px(q.x), py(q.y)); },
  /* Ständer der Platte, an denen die Leitung liegt (Index in spalten) */
  leitungSpalte: () => { const l = S.auftrag.leitung, pl = S.platten[S.platten.length - 1]; return l && pl ? pl.spalten.findIndex((sp) => Math.abs(sp.x - l.x) < 0.1) : -1; },
};

zeigeMenue();
loop.start();
