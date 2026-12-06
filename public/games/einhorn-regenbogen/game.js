/* Einhorn Regenbogen – ein Einhorn galoppiert 90 Sekunden über eine Zuckerwatte-Strecke mit drei Spuren,
   sammelt Regenbogen-Portale und Süßes und weicht Schlammlöchern aus (oder springt drüber).
   Regeln: docs/GAME_STANDARD.md · Briefing und Entscheidungen: readme.md

   Bausteine in ../shared/einhorn/ (auch für Einhorn Zauberschule): welt.js (Himmel, Straße, Kulissen, Schloss) ·
            einhorn.js (Modell und Galopp) · dinge.js (Sachen auf der Strecke) · funken.js (Glitzer, Schlammspritzer,
            Regenbogen-Band) · ton.js (Klänge, Spieluhr) · jubel.js (Effekte im DOM) · bau.js, texturen.js · einhorn.css

   Ablauf: Start (Stufe wählen) → 3-2-1-Los → 90 s laufen → Zielbogen → Ende mit Sternen und Punkten.
     Jedes Portal füllt einen Streifen der Regenbogen-Leiste; 7 Streifen = Regenbogen-Turbo (fliegen, doppelte Punkte).
     Schlammloch: ausrutschen, langsamer, −50 Punkte, ein Herz weg. Keine Herzen mehr = Ende, die Punkte zählen trotzdem.
   Bestenliste: Punkte (mehr ist besser), je Stufe eine eigene Liste. Spielstand (saveKey einhorn_regenbogen_v1):
     gewählte Stufe, Runden, gesammelte Glitzersteine (für einen späteren Einhorn-Stall). */
import { startKit, createLoop, createQuality } from '../shared/kit/kit.js';
import { baueWelt, SPUR } from '../shared/einhorn/welt.js';
import { baueEinhorn } from '../shared/einhorn/einhorn.js';
import { ARTEN, baueDinge } from '../shared/einhorn/dinge.js';
import { baueBand, baueFunken } from '../shared/einhorn/funken.js';
import { REGENBOGEN, blasenMaterial } from '../shared/einhorn/bau.js';
import { weich } from '../shared/einhorn/texturen.js';
import { createTon } from '../shared/einhorn/ton.js';
import { banner, flieg, huepfen, konfetti, platsch, plus } from '../shared/einhorn/jubel.js';

const THREE = window.THREE;
const $ = (id) => document.getElementById(id);
const DAUER = 90, SPAWN_Z = -120, TURBO_DAUER = 6, MAGNET_DAUER = 7;
/* v0 → v1: Tempo am Anfang und am Ende der Runde (Einheiten/s, eine Spur = 2,4) */
const STUFEN = {
  einfach: { name: 'Einfach', herzen: 5, v0: 10, v1: 13.5, faktor: 1, luecke: [9, 14], portalAbstand: 85,
    muster: { reihe: 3, bogen: 2, schlamm: 2.2, sprung: 0.6, leckerei: 2, schatz: 0.7, kraft: 0.5 } },
  mittel: { name: 'Mittel', herzen: 3, v0: 13, v1: 18, faktor: 1.5, luecke: [7, 11], portalAbstand: 100,
    muster: { reihe: 2.5, bogen: 2, schlamm: 2.5, doppel: 1.2, sprung: 1.2, leckerei: 1.5, schatz: 0.6, kraft: 0.45, slalom: 0.8 } },
  schwer: { name: 'Schwer', herzen: 3, v0: 16, v1: 23, faktor: 2, luecke: [5, 9], portalAbstand: 115,
    muster: { reihe: 2, bogen: 1.5, schlamm: 2.5, doppel: 2, sprung: 1.5, leckerei: 1.2, schatz: 0.7, kraft: 0.4, slalom: 1.5, gasse: 1 } },
};
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const mobil = matchMedia('(pointer: coarse)').matches;
const TEST_SCHNELL = () => !!(window.SPIEL && window.SPIEL.schnell);   // nur der Durchspiel-Test setzt das

/* ---------- Kit ---------- */
const ton = createTon();
const kit = startKit({
  key: 'einhorn-regenbogen', orientation: 'any', saveKey: 'einhorn_regenbogen_v1',
  pause: () => { loop.pause(); ton.suspend(); },
  resume: () => { loop.resume(); ton.resume(); },
  sound: { setMuted: (m) => ton.setMuted(m) },
  pauseButtons: [{ label: '🌸 Andere Stufe', action: () => zeigeStart() }],
});
const { input, storage } = kit;

/* ---------- Spielstand ---------- */
let stand = { stufe: 'einfach', runden: 0, diamanten: 0 };
{
  const s = storage.loadProgress();
  if (s && typeof s === 'object') stand = { stufe: STUFEN[s.stufe] ? s.stufe : 'einfach', runden: s.runden || 0, diamanten: s.diamanten || 0 };
}

/* ---------- Zustand ---------- */
const S = {
  phase: 'laden',          // laden | menu | zaehlen | lauf | ziel | aus | ende
  stufe: stand.stufe, ausgang: null,
  t: 0, uhr: 0, punkte: 0, anzeige: 0, herzen: 5, max: 5, bonus: 0, maxMoeglich: 0,
  v: 3, bremse: 1, abstand: 0, seitPortal: 0,
  turbo: 0, magnet: 0, schild: false, bogen: 0, serie: 0, portale: 0, schlammTreffer: 0,
  sammelSerie: 0, letztesSammeln: -9, unverwundbar: 0, rutsch: 0, dreck: 0, sitzen: 0, wackeln: 0,
  gesammelt: {}, zaehler: 0, zielZeit: 0, ausZeit: 0, kam: 0, rekord: 0, glitzer: 0, huf: 0, horn: 0, versatz: 0,
};
const E = { spur: 0, x: 0, y: 0, vy: 0, kipp: 0, flug: 0, puffer: 0, dreh: 0 };

let renderer, scene, camera, welt, einhorn, dinge, funken, matsch, band, quality, schatten;
let basisFov = 58, KAM = { y: 3.7, z: 6.9, blickY: 1.15, blickZ: -10, front: 4.6 };

function baueSzene() {
  renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(58, 1, 0.3, 900);
  welt = baueWelt(scene, renderer, { mobil });
  einhorn = baueEinhorn({ blase: blasenMaterial({ staerke: 1.3 }) });
  scene.add(einhorn.group);
  schatten = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: weich('rgba(110,30,90,1)'), transparent: true, opacity: 0.38, depthWrite: false }));
  schatten.renderOrder = 1;
  scene.add(schatten);
  dinge = baueDinge(scene, { blase: blasenMaterial() });
  funken = baueFunken(scene, { max: mobil ? 520 : 800 });
  matsch = baueFunken(scene, { max: 160, additiv: false, stern: 0 });
  band = baueBand(scene);
  quality = createQuality({ renderer, onChange: (st) => { welt.detail(st); funken.menge = st >= 2 ? 0.45 : st >= 1 ? 0.7 : 1; groesse(); } });
  if (ruhig.matches) funken.menge = 0.5;
  addEventListener('resize', groesse);
  groesse();
}

function groesse() {
  const w = innerWidth, h = innerHeight, a = w / h;
  renderer.setSize(w, h, false);
  camera.aspect = a;
  if (a < 0.85) {
    /* hochkant: alle drei Spuren sichtbar – Blickwinkel aus der Breite berechnen */
    basisFov = THREE.MathUtils.clamp((2 * Math.atan(3.5 / 9.6 / a) * 180) / Math.PI, 50, 80);
    KAM = { y: 4.7, z: 8.4, blickY: 0.7, blickZ: -9, front: 6.4 };
  } else {
    basisFov = a < 1.3 ? 60 : 54;
    KAM = a > 1.9 ? { y: 4.1, z: 7.8, blickY: 1.0, blickZ: -10, front: 4.9 } : { y: 3.8, z: 7.2, blickY: 1.1, blickZ: -10, front: 4.7 };
  }
  camera.fov = basisFov;
  camera.updateProjectionMatrix();
  const ph = h * renderer.getPixelRatio();
  funken.skalieren(ph, basisFov); matsch.skalieren(ph, basisFov);
  if (loop) loop.renderOnce();
}

/* ---------- Muster auf der Strecke ---------- */
const zufall = (a, b) => a + Math.random() * (b - a);
const spurZufall = () => Math.floor(Math.random() * 3) - 1;
function setze(art, spur, dz = 0, y) {
  const o = dinge.neu(art, spur * SPUR, SPAWN_Z - dz, y);
  if (o && ARTEN[art].punkte > 0) S.maxMoeglich += ARTEN[art].punkte * STUFEN[S.stufe].faktor;
  return o;
}
const andere = (spur) => [-1, 0, 1].filter((s) => s !== spur);

const MUSTER = {
  reihe() { const s = spurZufall(), n = 5 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) setze(i === n - 1 && Math.random() < 0.4 ? 'stern' : 'herz', s, i * 2.6); return n * 2.6; },
  bogen() { const a = spurZufall(), b = a === 0 ? (Math.random() < 0.5 ? -1 : 1) : -a; const m = Math.round((a + b) / 2); [a, a, a, m, m, m, b, b, b].forEach((s, i) => setze('herz', s, i * 2.4)); return 9 * 2.4; },
  portal() { const s = spurZufall(); setze('stern', s, 0); setze('stern', s, 2.6); setze('stern', s, 5.2); setze('portal', s, 10); S.seitPortal = 0; return 11; },
  schlamm() { const s = spurZufall(), [a, b] = andere(s); setze('schlamm', s, 0); const frei = Math.random() < 0.5 ? a : b; setze('herz', frei, -2.6); setze('herz', frei, 0); setze('herz', frei, 2.6); return 4; },
  doppel() { const frei = spurZufall(); for (const s of andere(frei)) setze('schlamm', s, 0); setze(Math.random() < 0.5 ? 'cupcake' : 'lolli', frei, 0); return 4; },
  sprung() { const s = spurZufall(); setze('schlamm', s, 0); for (let i = 0; i < 5; i++) { const d = -4 + i * 2; setze('stern', s, d + 0.5, 1.0 + 1.5 * (1 - (d / 4.5) ** 2)); } return 6; },
  leckerei() { const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) setze(['cupcake', 'lolli', 'stern'][Math.floor(Math.random() * 3)], spurZufall(), i * 4.5); return n * 4.5; },
  schatz() {
    const s = spurZufall();
    if (Math.random() < 0.25) { for (let i = 0; i < 4; i++) setze('herz', s, i * 2.6); setze('krone', s, 4 * 2.6); return 12; }
    if (S.stufe !== 'einfach' && Math.random() < 0.5) { setze('schlamm', s, 0); setze('diamant', s, 0.5, 2.3); return 4; }
    setze('diamant', s, 0); return 3;
  },
  kraft() { if (S.magnet > 0 || S.schild || S.turbo > 0) return MUSTER.leckerei(); setze(Math.random() < 0.5 ? 'magnet' : 'blase', spurZufall(), 0); return 3; },
  slalom() { let s = spurZufall(); for (let i = 0; i < 3; i++) { setze('schlamm', s, i * 8); const f = andere(s)[Math.floor(Math.random() * 2)]; setze('herz', f, i * 8); s = f === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0; } return 20; },
  gasse() { setze('schlamm', -1, 0); setze('schlamm', 1, 0); setze('stern', 0, -3); setze('portal', 0, 2); S.seitPortal = 0; return 6; },
  regen() { for (let i = 0; i < 4; i++) for (const s of [-1, 0, 1]) setze(i % 2 ? 'stern' : 'herz', s, i * 2.4, 2.3); return 10; },
};

function muster() {
  const st = STUFEN[S.stufe];
  if (S.turbo > 1) return MUSTER.regen();
  if (S.t < 3) return MUSTER.reihe();
  if (S.seitPortal > st.portalAbstand) return MUSTER.portal();
  const w = st.muster;
  let summe = 0;
  for (const k in w) summe += w[k];
  let r = Math.random() * summe;
  for (const k in w) { r -= w[k]; if (r <= 0) return MUSTER[k](); }
  return MUSTER.reihe();
}

/* ---------- Steuerung ---------- */
const laeuft = () => S.phase === 'lauf' || S.phase === 'ziel';
function wechsle(r) {
  if (!laeuft() || kit.paused) return;
  const neu = Math.max(-1, Math.min(1, E.spur + r));
  if (neu !== E.spur) { E.spur = neu; ton.spur(); }
}
function springen() {
  if (!laeuft() || kit.paused) return;
  if (E.y < 0.05 && E.flug < 0.1) {
    E.vy = 9.6; E.y = 0.001; ton.sprung();
    funken.spruehen(E.x, 0.2, 0.2, { n: 8, farben: ['#ffffff', '#ffd6f0'], tempo: 2, hoch: 0.5, groesse: 0.3, leben: 0.5, schwere: 2 });
  } else E.puffer = 0.16;
}
function stampfen() { if (laeuft() && E.y > 0.3 && E.flug < 0.1) E.vy = Math.min(E.vy, -15); }

input.on('links', () => wechsle(-1));
input.on('rechts', () => wechsle(1));
input.on('hoch', springen);
input.on('runter', stampfen);
input.on('aktion', () => { if (laeuft()) springen(); else if (S.phase === 'menu' && !document.querySelector('[data-screen="start"]').hidden) starten(); });
input.touchButtons($('steuerung-links'), [{ action: 'links', label: '◀', title: 'Spur nach links' }, { action: 'rechts', label: '▶', title: 'Spur nach rechts' }]);
input.touchButtons($('steuerung-rechts'), [{ action: 'hoch', label: '▲', title: 'Springen' }]);

/* Wischen und Tippen auf der Szene: links/rechts wischen = Spur, hoch = springen, runter = schnell landen,
   kurz tippen = Spur zur getippten Seite */
const zeiger = { id: null, x: 0, y: 0, t: 0, fertig: false };
const gl = $('gl');
gl.addEventListener('pointerdown', (e) => { Object.assign(zeiger, { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), fertig: false }); });
gl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== zeiger.id || zeiger.fertig) return;
  const dx = e.clientX - zeiger.x, dy = e.clientY - zeiger.y;
  if (Math.hypot(dx, dy) < 26) return;
  zeiger.fertig = true;
  if (Math.abs(dx) > Math.abs(dy)) wechsle(dx > 0 ? 1 : -1); else if (dy < 0) springen(); else stampfen();
});
gl.addEventListener('pointerup', (e) => {
  if (e.pointerId === zeiger.id && !zeiger.fertig && performance.now() - zeiger.t < 400) wechsle(e.clientX < innerWidth / 2 ? -1 : 1);
  zeiger.id = null;
});
gl.addEventListener('pointercancel', () => { zeiger.id = null; });

/* ---------- Ereignisse ---------- */
const v3 = new THREE.Vector3();
function bildschirm(x, y, z) { v3.set(x, y, z).project(camera); return { x: (v3.x * 0.5 + 0.5) * innerWidth, y: (-v3.y * 0.5 + 0.5) * innerHeight }; }
function punkte(basis) { const n = Math.round(basis * STUFEN[S.stufe].faktor * (S.turbo > 0 ? 2 : 1)); S.punkte += n; return n; }

const FUNKEN_FARBEN = {
  herz: ['#ff4fa8', '#ff9ad5', '#ffffff'], stern: ['#ffd23f', '#fff3a8', '#ffffff'], cupcake: ['#ff9ad5', '#ffffff', '#c79bff'],
  lolli: REGENBOGEN, diamant: ['#8ff0ff', '#ffffff', '#c6a8ff'], krone: ['#ffd23f', '#ff4fa8', '#ffffff'],
  magnet: ['#ff4fa8', '#ffffff'], blase: ['#bfe8ff', '#ffffff', '#ffc6ef'],
};

function nimm(o) {
  dinge.weg(o);
  S.sammelSerie = S.uhr - S.letztesSammeln < 0.75 ? S.sammelSerie + 1 : 0;
  S.letztesSammeln = S.uhr;
  ton.sammeln(o.art, S.sammelSerie);
  S.gesammelt[o.art] = (S.gesammelt[o.art] || 0) + 1;
  const gross = o.art === 'diamant' || o.art === 'krone';
  funken.spruehen(o.x, o.y, o.z, { n: gross ? 30 : 14, farben: FUNKEN_FARBEN[o.art], tempo: gross ? 5 : 3.5, hoch: 1.2, groesse: gross ? 0.5 : 0.38, leben: 0.8 });
  const p = bildschirm(o.x, o.y + 0.6, o.z);
  const a = ARTEN[o.art];
  if (a.punkte) { const n = punkte(a.punkte); plus(`+${n}`, p.x, p.y, n >= 100 ? 'gross' : ''); }
  if (o.art === 'diamant') { stand.diamanten++; flieg('💎', p.x, p.y, $('punkte-pill')); }
  if (o.art === 'krone') { banner('👑 Krönchen gefunden!', `+${Math.round(100 * STUFEN[S.stufe].faktor * (S.turbo > 0 ? 2 : 1))} Punkte`); }
  if (o.art === 'magnet') { S.magnet = MAGNET_DAUER; banner('🧲 Glitzer-Magnet!', 'Alles fliegt zu dir'); }
  if (o.art === 'blase') { S.schild = true; banner('🫧 Seifenblase!', 'Sie schützt dich vor Schlamm'); }
}

function portal(o) {
  S.serie++; S.portale++;
  const n = punkte(Math.min(300, 100 + 50 * (S.serie - 1)));
  ton.portal(S.serie - 1);
  funken.spruehen(o.x, 1.5, o.z, { n: 56, farben: REGENBOGEN, tempo: 6.5, hoch: 1, groesse: 0.5, leben: 1.1, schwere: 2.5, streu: 2 });
  const p = bildschirm(o.x, 2.6, 0);
  plus(`+${n}`, p.x, p.y, 'gross');
  if (S.turbo <= 0) {
    flieg('🌈', p.x, p.y + 30, $('bogen'));
    S.bogen = Math.min(7, S.bogen + 1);
    if (S.bogen >= 7) setTimeout(turboStart, TEST_SCHNELL() ? 0 : 450);
  }
  if (S.serie >= 2) zeigeSerie(`🌈 Serie ×${S.serie}!`);
}
let serieTimer = 0;
function zeigeSerie(text) {
  const el = $('serie');
  el.textContent = text; el.classList.remove('zeigen'); void el.offsetWidth; el.classList.add('zeigen');
  clearTimeout(serieTimer); serieTimer = setTimeout(() => el.classList.remove('zeigen'), 1400);
}

function turboStart() {
  if (S.phase !== 'lauf' || S.turbo > 0) return;
  S.turbo = TURBO_DAUER; S.bogen = 7;
  banner('🌈 Regenbogen-Turbo!', 'Flieg und sammle doppelte Punkte!');
  ton.turbo(); ton.musik(true, { turbo: true });
  $('turbo-rand').classList.add('an'); $('bogen').classList.add('turbo');
  funken.spruehen(E.x, 1.5, 0, { n: 70, farben: REGENBOGEN, tempo: 7, hoch: 2, groesse: 0.55, leben: 1.3, schwere: 2, streu: 1.5 });
}
function turboEnde() {
  S.turbo = 0; S.bogen = 0; S.unverwundbar = Math.max(S.unverwundbar, 1.3);
  ton.musik(laeuft(), { turbo: false });
  $('turbo-rand').classList.remove('an'); $('bogen').classList.remove('turbo');
}

function schlammTreffer() {
  if (S.unverwundbar > 0 || S.turbo > 0) return;
  const p = bildschirm(E.x, E.y + 2.4, 0);
  if (S.schild) {
    S.schild = false; S.unverwundbar = 1;
    ton.blasePlatzt();
    funken.spruehen(E.x, 1.3, 0, { n: 40, farben: ['#bfe8ff', '#ffffff', '#ffc6ef', '#d9c8ff'], tempo: 5, hoch: 0.6, groesse: 0.45, leben: 0.9, schwere: 1, streu: 2 });
    plus('🫧 Puh!', p.x, p.y, 'gross');
    return;
  }
  S.herzen--; S.schlammTreffer++; S.serie = 0;
  const abzug = Math.min(S.punkte, 50);
  S.punkte -= abzug;
  S.bremse = 0.4; S.v *= 0.55; S.rutsch = 0.9; S.unverwundbar = 2.2; S.dreck = 1; S.wackeln = ruhig.matches ? 0 : 0.6;
  ton.schlamm(); platsch();
  matsch.spruehen(E.x, 0.3, 0.2, { n: 40, farben: ['#6b4128', '#8a5a3b', '#4a2a18', '#a77450'], tempo: 5.5, hoch: 4.5, groesse: 0.5, leben: 1.1, schwere: 13, streu: 1 });
  plus(abzug ? `Platsch! −${abzug}` : 'Platsch!', p.x, p.y, 'minus');
  const leer = $('herzen').children[S.herzen];
  if (leer) { leer.classList.add('leer', 'bricht'); }
  if (S.herzen <= 0) ausgeschieden();
}

function ausgeschieden() {
  S.phase = 'aus'; S.ausgang = 'aus'; S.ausZeit = 0;
  if (S.turbo > 0) turboEnde();
  ton.musik(false);
  setTimeout(() => ton.schade(), 500);
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = true;
}

function zielErreicht() {
  S.phase = 'ziel'; S.ausgang = 'ziel'; S.zielZeit = 0; S.zielDurch = false;
  if (S.turbo > 0) turboEnde();
  welt.ziel.visible = true;
  welt.ziel.position.set(0, 0, -Math.max(18, S.v * 1.6));
}
function durchsZiel() {
  S.zielDurch = true;
  S.bonus = Math.round(S.herzen * 100 * STUFEN[S.stufe].faktor);
  S.punkte += S.bonus;
  ton.ziel(); ton.musik(false);
  banner('🏁 Geschafft!', S.bonus ? `Herz-Bonus +${S.bonus}` : '');
  for (let i = 0; i < 4; i++) setTimeout(() => funken.spruehen(E.x + zufall(-3, 3), 3 + Math.random() * 2, -4 - Math.random() * 4, { n: 40, farben: REGENBOGEN, tempo: 6, hoch: 2, groesse: 0.6, leben: 1.4, schwere: 3, welt: false }), i * 280);
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = true;
}

/* ---------- Spielschleife ---------- */
const loop = createLoop({ update, render: () => { if (renderer) renderer.render(scene, camera); } });
const camPos = new THREE.Vector3(), camBlick = new THREE.Vector3(), zielPos = new THREE.Vector3(), zielBlick = new THREE.Vector3(), tmp = new THREE.Vector3();
const glatt = (u) => u * u * (3 - 2 * u);

function update(dt) {
  if (!renderer) return;
  S.uhr += dt;
  const t = S.uhr, st = STUFEN[S.stufe];
  if (S.phase === 'lauf' && quality) quality.frame(dt);

  /* Countdown */
  if (S.phase === 'zaehlen') {
    const vorher = Math.ceil(S.zaehler - 0.4);
    S.zaehler -= dt;
    const jetzt = Math.ceil(S.zaehler - 0.4);
    if (jetzt !== vorher && jetzt >= 0) zeigeZahl(jetzt);
    if (S.zaehler <= 0) { S.phase = 'lauf'; }
  }
  /* Uhr der Runde */
  if (S.phase === 'lauf') { S.t += dt; if (S.t >= DAUER) { S.t = DAUER; zielErreicht(); } }

  /* Tempo */
  let vZiel = 3;
  if (S.phase === 'lauf') vZiel = (st.v0 + (st.v1 - st.v0) * (S.t / DAUER)) * (S.turbo > 0 ? 1.3 : 1) * S.bremse;
  else if (S.phase === 'zaehlen') vZiel = S.zaehler < 0.9 ? st.v0 * 0.7 : 0;
  else if (S.phase === 'ziel') vZiel = S.zielDurch ? 3.5 : st.v1;
  else if (S.phase === 'aus') vZiel = 0;
  else if (S.phase === 'ende') vZiel = 0;
  else if (S.phase === 'menu') vZiel = 0;
  S.v += (vZiel - S.v) * Math.min(1, dt * (S.phase === 'aus' ? 2.5 : 1.6));
  S.bremse = Math.min(1, S.bremse + dt * 0.3);
  const weg = S.v * dt;

  /* neue Muster */
  if (S.phase === 'lauf' && !(window.SPIEL && window.SPIEL.ruhe) && S.t < DAUER - 2.5) {
    S.abstand -= weg; S.seitPortal += weg;
    if (S.abstand <= 0) S.abstand = muster() + zufall(st.luecke[0], st.luecke[1]);
  }

  /* Timer */
  if (S.phase === 'lauf') {
    if (S.turbo > 0) { S.turbo -= dt; if (S.turbo <= 0) turboEnde(); }
    if (S.magnet > 0) S.magnet = Math.max(0, S.magnet - dt);
  }
  S.unverwundbar = Math.max(0, S.unverwundbar - dt);
  S.rutsch = Math.max(0, S.rutsch - dt);
  S.dreck = Math.max(0, S.dreck - dt / 7);
  S.wackeln = Math.max(0, S.wackeln - dt * 1.5);

  /* Einhorn: Spur, Sprung, Flug */
  const altX = E.x;
  E.x += (E.spur * SPUR - E.x) * (1 - Math.exp(-dt * 13));
  const vx = (E.x - altX) / Math.max(dt, 1e-4);
  E.kipp += (-vx * 0.03 - E.kipp) * Math.min(1, dt * 12);
  const fliegt = S.turbo > 0 && S.phase === 'lauf';
  E.flug += ((fliegt ? 1 : 0) - E.flug) * Math.min(1, dt * 3);
  if (E.flug > 0.05) {
    const zielY = 2.3 * E.flug + Math.sin(t * 3) * 0.15 * E.flug;
    E.y += (zielY - E.y) * Math.min(1, dt * 4); E.vy = 0;
  } else if (E.y > 0 || E.vy > 0) {
    E.vy -= 27 * dt; E.y += E.vy * dt;
    if (E.y <= 0) {
      E.y = 0; E.vy = 0;
      ton.landen();
      funken.spruehen(E.x, 0.1, 0.2, { n: 10, farben: ['#ffffff', '#ffd6f0', '#e8d6ff'], tempo: 2.5, hoch: 0.4, groesse: 0.32, leben: 0.5, schwere: 1 });
      if (E.puffer > 0) { E.puffer = 0; springen(); }
    }
  }
  if (E.puffer > 0) E.puffer -= dt;
  /* Freudensprung im Ziel */
  if (S.phase === 'ziel' && S.zielDurch && E.y === 0 && S.zielZeit > 0.3 && S.zielZeit < 2.2) { E.vy = 8; E.y = 0.001; }
  if (S.phase === 'aus') { S.sitzen = Math.min(1, S.sitzen + dt * 2); } else S.sitzen = Math.max(0, S.sitzen - dt * 2);

  const rutschDreh = S.rutsch > 0 ? glatt(1 - S.rutsch / 0.9) * Math.PI * 2 : 0;
  einhorn.group.position.set(E.x + (S.rutsch > 0 ? Math.sin(S.rutsch * 18) * 0.12 : 0), E.y, 0);
  einhorn.group.rotation.set(0, rutschDreh - vx * 0.015, E.kipp);
  einhorn.group.visible = !(S.unverwundbar > 0 && S.rutsch <= 0 && Math.floor(t * 10) % 2 === 0 && S.phase === 'lauf');
  einhorn.update(dt, { tempo: S.v, luft: E.flug < 0.5 ? Math.min(1, E.y * 3) : 0, flug: E.flug, sitzen: S.sitzen, t });
  einhorn.schild(S.schild);
  if (S.schild) einhorn.schildMesh.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
  einhorn.dreck(S.dreck);
  schatten.position.set(E.x, 0.03, 0.05);
  const hoch = Math.min(1, E.y * 0.35);
  schatten.scale.set(1.9 * (1 - hoch * 0.4), 1, 3 * (1 - hoch * 0.4));
  schatten.material.opacity = 0.38 * (1 - hoch * 0.6);

  /* Welt und Dinge */
  welt.update(dt, weg, t);
  welt.fortschritt(S.t / DAUER);
  welt.turbo(Math.min(1, Math.max(0, S.turbo) * 2) * (S.phase === 'lauf' ? 1 : 0));
  dinge.update(dt, weg, t);
  if (laeuft()) pruefe(dt, weg);

  /* Glitzer: Schweif, Horn, Turbo */
  if (S.phase !== 'ende' && S.v > 1) {
    S.glitzer += dt * (S.turbo > 0 ? 55 : 14);
    if (S.glitzer >= 1) {
      const n = Math.floor(S.glitzer); S.glitzer -= n;
      einhorn.schweifEnde(tmp);
      funken.spruehen(tmp.x, tmp.y, tmp.z, { n, farben: S.turbo > 0 ? REGENBOGEN : ['#ff9ad5', '#d8b4ff', '#fff2a8', '#9fd8ff'], tempo: 0.8, hoch: 0.7, groesse: S.turbo > 0 ? 0.36 : 0.22, leben: S.turbo > 0 ? 0.6 : 0.4, schwere: 0.4, streu: 0.5 });
    }
  }
  S.horn -= dt;
  if (S.horn <= 0) {
    S.horn = S.magnet > 0 ? 0.05 : 0.3;
    einhorn.hornSpitze(tmp);
    funken.spruehen(tmp.x, tmp.y, tmp.z, { n: 1, farben: S.magnet > 0 ? ['#ff4fa8', '#ffffff'] : ['#fff2a8', '#ffffff'], tempo: 0.6, hoch: 0.8, groesse: 0.35, leben: 0.7, schwere: 0, streu: 0.05 });
  }
  if (S.phase === 'lauf' || S.phase === 'zaehlen') {
    S.huf += dt * S.v / 5;
    if (S.huf > 0.5 && E.y === 0) { S.huf = 0; ton.huf(); }
  }
  einhorn.schweifEnde(tmp);
  band.update(dt, weg, tmp, E.flug > 0.3);
  funken.update(dt, weg);
  matsch.update(dt, weg);

  /* Ziel und Ende */
  if (S.phase === 'ziel') {
    S.zielZeit += dt;
    if (!S.zielDurch && welt.ziel.position.z > -0.5) { durchsZiel(); S.zielZeit = 0; }
    if (S.zielDurch) S.kam = Math.max(0, S.kam - dt * 0.6);
    if (S.zielDurch && (S.zielZeit > 3.2 || TEST_SCHNELL())) zeigeEnde();
  }
  if (S.phase === 'aus') {
    S.ausZeit += dt;
    if (S.ausZeit > 0.8) S.kam = Math.max(0, S.kam - dt * 0.7);
    if (S.ausZeit > 2.6 || (TEST_SCHNELL() && S.ausZeit > 0.1)) zeigeEnde();
  }
  if (S.phase === 'zaehlen' || S.phase === 'lauf') S.kam = Math.min(1, S.kam + dt / 1.3);

  kamera(dt, t);
  anzeigen(dt);
}

function pruefe(dt, weg) {
  const ziehen = S.magnet > 0 || S.turbo > 0;
  const koerperY = E.y + 1.0, k = 1 - Math.exp(-dt * 8);
  for (let i = dinge.liste.length - 1; i >= 0; i--) {
    const o = dinge.liste[i];
    if (!o) continue;
    const zAlt = o.z - weg;
    if (o.art === 'schlamm') {
      if (!o.getroffen && S.phase === 'lauf' && zAlt < 1.2 && o.z > -1.2 && Math.abs(o.x - E.x) < 1.15 && E.y < 0.4 && E.flug < 0.3) { o.getroffen = true; schlammTreffer(); }
      continue;
    }
    if (o.art === 'portal') {
      if (!o.durch && o.z > -0.3) { o.durch = true; if (Math.abs(o.x - E.x) < 1.3) portal(o); else S.serie = 0; }
      continue;
    }
    if (ziehen && o.z > -16 && o.z < 1.5 && (S.turbo > 0 || Math.abs(o.x - E.x) < SPUR * 1.6)) {
      o.gezogen = true;
      o.x += (E.x - o.x) * k; o.y += (koerperY - o.y) * k; o.z += (0 - o.z) * k * 0.5;
    }
    const nah = o.gezogen ? Math.hypot(o.x - E.x, o.y - koerperY, o.z) < 1.0 : false;
    if (nah || (zAlt < 0.95 && o.z > -0.95 && Math.abs(o.x - E.x) < 1.05 && Math.abs(o.y - koerperY) < 1.35)) nimm(o);
  }
}

const wack = new THREE.Vector3();
function kamera(dt, t) {
  const m = glatt(S.kam);
  /* vorne: Blick aufs Gesicht (Start, Ende) – hinten: Lauf-Kamera */
  const a = 0.6 + Math.sin(t * 0.25) * 0.28;
  const fx = E.x + Math.sin(a) * KAM.front, fz = -Math.cos(a) * KAM.front - 0.4;
  zielPos.set(fx + (E.x * 0.55 - fx) * m, 1.9 + (KAM.y + E.y * 0.35 + E.flug * 0.9 - 1.9) * m, fz + (KAM.z - fz) * m);
  zielBlick.set(E.x + (E.x * 0.7 - E.x) * m, 1.5 + E.y * 0.5 + (KAM.blickY + E.y * 0.4 + E.flug * 0.8 - 1.5 - E.y * 0.5) * m, -0.6 + (KAM.blickZ + 0.6) * m);
  const k = 1 - Math.exp(-dt * 7);
  camPos.lerp(zielPos, k); camBlick.lerp(zielBlick, k);
  camera.position.copy(camPos);
  if (S.wackeln > 0) { wack.set(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(S.wackeln * 0.35); camera.position.add(wack); }
  camera.lookAt(camBlick);
  const fov = basisFov + E.flug * 7;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  /* breiter Bildschirm im Start-Fenster: Bild nach rechts schieben, links steht das Fenster */
  const breit = innerWidth / innerHeight > 1.25 && innerWidth >= 800;
  const ziel = breit && S.phase === 'menu' && !document.querySelector('[data-screen="start"]').hidden ? 0.2 : 0;
  S.versatz += (ziel - S.versatz) * Math.min(1, dt * 4);
  if (S.versatz > 0.002) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * S.versatz, 0, innerWidth, innerHeight);
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();
}

/* ---------- Anzeigen ---------- */
const alt = {};
function setze_(id, wert, fn) { if (alt[id] === wert) return; alt[id] = wert; fn(wert); }
function anzeigen(dt) {
  if ($('hud').hidden) return;
  S.anzeige += (S.punkte - S.anzeige) * Math.min(1, dt * 9);
  if (Math.abs(S.punkte - S.anzeige) < 1) S.anzeige = S.punkte;
  setze_('punkte', Math.round(S.anzeige), (v) => { $('punkte').textContent = v; });
  setze_('mal', S.turbo > 0, (an) => {
    const pill = $('punkte-pill'), m = pill.querySelector('.mal');
    if (an && !m) pill.insertAdjacentHTML('beforeend', '<span class="mal">×2</span>'); else if (!an && m) m.remove();
  });
  setze_('sek', Math.ceil(DAUER - S.t), (v) => { $('sek').textContent = `⏱ ${v}`; });
  $('zeit-balken').style.width = `${(S.t / DAUER) * 100}%`;
  const an = S.turbo > 0 ? Math.ceil((S.turbo / TURBO_DAUER) * 7) : S.bogen;
  setze_('bogen', an, (v) => {
    [...$('bogen').children].forEach((el, i) => { el.classList.toggle('an', i < v); el.style.background = i < v ? REGENBOGEN[i] : ''; });
    if (S.turbo <= 0 && v > 0) huepfen($('bogen'));
  });
  setze_('kraefte', `${S.magnet > 0 ? '🧲' : ''}${S.schild ? '🫧' : ''}`, (v) => { $('kraefte').textContent = v; });
}
function zeichneHerzen() {
  $('herzen').innerHTML = Array.from({ length: S.max }, (_, i) => `<span class="${i < S.herzen ? '' : 'leer'}">💖</span>`).join('');
}

let zahlTimer = 0;
function zeigeZahl(n) {
  const el = $('zaehler');
  el.innerHTML = n > 0 ? `<b>${n}</b>` : '<b class="los">Los!</b>';
  ton.zaehlen(n === 0);
  clearTimeout(zahlTimer);
  zahlTimer = setTimeout(() => { el.innerHTML = ''; }, 900);
}

/* ---------- Bildschirme ---------- */
function markiereStufe() {
  document.querySelectorAll('[data-stufe]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stufe === S.stufe)));
}
async function zeigeRekord() {
  const stufe = S.stufe;
  let best = 0;
  try { best = (await storage.getScores({ variant: stufe })).reduce((m, s) => Math.max(m, s.points || 0), 0); } catch { best = 0; }
  if (stufe !== S.stufe) return;
  S.rekord = best;
  $('rekord').textContent = best ? `🏆 Dein Rekord (${STUFEN[stufe].name}): ${best}` : `Noch kein Rekord bei ${STUFEN[stufe].name} – leg los!`;
}

function zeigeStart() {
  S.phase = 'menu';
  kit.setState('menu');
  kit.show('start');
  $('hud').hidden = true;
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = true;
  $('turbo-rand').classList.remove('an');
  ton.musik(false);
  dinge.leeren();
  welt.ziel.visible = false;
  E.spur = 0; E.y = 0; E.vy = 0; S.turbo = 0; S.schild = false; S.magnet = 0;
  /* im Menü steht das Einhorn und bewegt sich nur sanft – wenige Bilder/s schonen den Akku */
  loop.setMaxFps(12);
  markiereStufe();
  zeigeRekord();
}

function starten() {
  if (!['menu', 'ende'].includes(S.phase)) return;
  const st = STUFEN[S.stufe];
  Object.assign(S, {
    phase: 'zaehlen', ausgang: null, t: 0, punkte: 0, anzeige: 0, herzen: st.herzen, max: st.herzen, bonus: 0, maxMoeglich: 0,
    bremse: 1, abstand: 22, seitPortal: st.portalAbstand * 0.55, turbo: 0, magnet: 0, schild: false, bogen: 0, serie: 0, portale: 0,
    schlammTreffer: 0, sammelSerie: 0, unverwundbar: 0, rutsch: 0, dreck: 0, sitzen: 0, gesammelt: {}, zaehler: TEST_SCHNELL() ? 0.001 : 3.4,
    zielZeit: 0, ausZeit: 0, zielDurch: false,
  });
  Object.assign(E, { spur: 0, y: 0, vy: 0, flug: 0, puffer: 0 });
  dinge.leeren(); funken.leeren(); matsch.leeren();
  welt.ziel.visible = false;
  for (const k in alt) delete alt[k];
  zeichneHerzen();
  $('turbo-rand').classList.remove('an'); $('bogen').classList.remove('turbo');
  kit.show(null);
  kit.setState('play');
  $('hud').hidden = false;
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = false;
  loop.setMaxFps(0);
  ton.musik(true);
  if (S.zaehler > 1) zeigeZahl(3);
}

function zeigeEnde() {
  if (S.phase === 'ende') return;
  const gewonnen = S.ausgang === 'ziel';
  S.phase = 'ende';
  kit.setState('end');
  $('hud').hidden = true;
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = true;
  $('turbo-rand').classList.remove('an');
  ton.musik(false);
  storage.saveScore({ points: S.punkte, seconds: Math.max(1, Math.round(S.t)), variant: S.stufe });
  stand.runden++; stand.stufe = S.stufe;
  storage.saveProgress(stand);

  const anteil = (S.punkte - S.bonus) / Math.max(1, S.maxMoeglich);
  const sterne = gewonnen ? (anteil >= 0.75 ? 3 : anteil >= 0.5 ? 2 : 1) : 0;
  $('ende-bild').textContent = gewonnen ? (sterne === 3 ? '🏆🦄' : '🦄🌈') : '🙈🦄';
  $('ende-titel').textContent = gewonnen ? 'Geschafft!' : 'Oh nein, Schlamm!';
  $('ende-text').textContent = gewonnen
    ? ['', 'Toll gelaufen! Sammle mehr Portale für noch mehr Sterne.', 'Super! Fast alles eingesammelt.', 'Wunderbar! Du bist ein echter Regenbogen-Profi!'][sterne]
    : `Dein Einhorn ist ${S.max}-mal in den Schlamm gerutscht. Weich aus oder spring drüber – deine Punkte zählen trotzdem!`;
  $('ende-punkte').textContent = `🌈 ${S.punkte}`;
  const sEl = $('ende-sterne');
  sEl.innerHTML = gewonnen ? [0, 1, 2].map((i) => `<span class="stern${i < sterne ? '' : ' leer'}" style="animation-delay:${0.3 + i * 0.35}s">⭐</span>`).join('') : '';
  if (gewonnen) for (let i = 0; i < sterne; i++) setTimeout(() => ton.stern(i), 300 + i * 350);
  const beute = Object.entries(S.gesammelt).filter(([, n]) => n > 0).map(([art, n]) => `<span>${ARTEN[art].emoji} ${n}</span>`);
  if (S.portale) beute.unshift(`<span>🌈 ${S.portale} Portale</span>`);
  $('ende-beute').innerHTML = beute.join('');
  $('ende-bonus').textContent = S.bonus ? `💖 Herz-Bonus: +${S.bonus}` : '';
  const neu = S.punkte > S.rekord && S.punkte > 0;
  $('ende-rekord').innerHTML = neu ? `<span class="neu-rekord">🎉 Neuer Rekord bei ${STUFEN[S.stufe].name}!</span>` : (S.rekord ? `Dein Rekord: ${S.rekord}` : '');
  if (neu) { S.rekord = S.punkte; setTimeout(() => ton.rekord(), 1500); }
  kit.show('ende');
  loop.setMaxFps(15);
  if (gewonnen || neu) { konfetti(innerWidth / 2, innerHeight * 0.3, { n: 40, streu: 1.6 }); setTimeout(() => konfetti(innerWidth * 0.3, innerHeight * 0.4, { n: 24 }), 400); setTimeout(() => konfetti(innerWidth * 0.7, innerHeight * 0.4, { n: 24 }), 700); }
}

/* ---------- Knöpfe ---------- */
const knopf = (sel, fn) => document.querySelectorAll(sel).forEach((b) => b.addEventListener('click', fn));
knopf('[data-action="start"]', starten);
knopf('[data-action="nochmal"]', starten);
knopf('[data-action="stufe"]', zeigeStart);
document.querySelectorAll('[data-stufe]').forEach((b) => b.addEventListener('click', () => {
  S.stufe = b.dataset.stufe; stand.stufe = S.stufe;
  storage.saveProgress(stand);
  markiereStufe(); zeigeRekord();
  ton.sammeln('herz', ['einfach', 'mittel', 'schwer'].indexOf(S.stufe) * 2);
}));

/* ---------- Zugang für den Durchspiel-Test (tools/spieltests/einhorn-regenbogen.js) ---------- */
window.SPIEL = {
  loop, schnell: false, ruhe: false,
  state: () => ({
    phase: S.phase, stufe: S.stufe, t: S.t, punkte: S.punkte, herzen: S.herzen, max: S.max, spur: E.spur, x: E.x, y: E.y, v: S.v,
    turbo: S.turbo, bogen: S.bogen, serie: S.serie, magnet: S.magnet, schild: S.schild, gesammelt: { ...S.gesammelt },
    portale: S.portale, schlamm: S.schlammTreffer, dinge: dinge ? dinge.liste.length : 0,
    vorne: dinge ? dinge.liste.reduce((m, o) => (o.z < 0 ? Math.min(m, -o.z) : m), 999) : 999, ausgang: S.ausgang, unverwundbar: S.unverwundbar,
  }),
  /* etwas in eine Spur legen, abstand Einheiten vor dem Einhorn */
  setze(art, spur, abstand = 14, y) { const o = dinge.neu(art, spur * SPUR, -abstand, y); if (o && ARTEN[art].punkte > 0) S.maxMoeglich += ARTEN[art].punkte * STUFEN[S.stufe].faktor; return !!o; },
  leeren() { dinge.leeren(); },
  zeitVor(s) { S.t = Math.min(DAUER - 0.05, S.t + s); },
  bogen(n) { S.bogen = n; },
  verwundbar() { S.unverwundbar = 0; S.rutsch = 0; },
  stand: () => ({ ...stand }),
  quality: () => quality && quality.stufe,
};

/* ---------- Start ---------- */
if (!THREE) $('laden').textContent = 'Das Spiel konnte nicht geladen werden. Bitte lade die Seite neu.';
else {
  try { baueSzene(); } catch (e) {
    $('laden').textContent = 'Dein Browser kann leider kein 3D (WebGL). Bitte probiere einen anderen Browser.';
    throw e;
  }
  camPos.set(3, 1.9, -4); camBlick.set(0, 1.5, -0.6);
  $('laden').hidden = true;
  zeigeStart();
  loop.start();
}
