/* Dino Vulcano – auf einem Flugsaurier über die Urzeitinsel fliegen, Dinos entdecken, ihre Quizze lösen.
   Regeln: docs/GAME_STANDARD.md. Baut auf den Flugspielen auf: Darstellung, Anzeigen und Minikarte aus
   ../shared/flug/ (flug.css, Beschriftungen aus karte.js, isMobile aus flug.js). Der Ablauf ist eigen, weil er
   anders ist als bei den Flugspielen: Runde mit Vulkan-Uhr, Quiz beim Überfliegen, Album über die Runden.

   Dateien: dinos.js (Steckbriefe) · fragen.js (Quizfragen) · modelle.js (3D-Modelle) · insel.js (Welt) · ton.js (Klänge)
            abenteuer.js (Wasserfall, Höhle, Ringflug, Aufwind) · sammeln.js (Bernstein, Dino-Ei, Fossilien)
            auftrag.js (Auftrag pro Runde) · laden.js (Bernstein ausgeben) · nest.js (Nest-Deko) · himmel.js · ueberraschungen.js

   Ablauf einer Runde:
     Start → fliegen (Vulkan-Uhr läuft nur im Flug: 4 Stufen à 37,5 s, Ausbruch nach 2:30)
     → über einen Dino fliegen = Quiz mit 3 Fragen (100 Punkte je richtige Antwort, +300 für ein Quiz ohne Fehler)
     → Steckbrief → weiterfliegen.  5 Quizze ohne Fehler = Vulkane erlöschen (gewonnen).
     Sonst sanfter Ausbruch mit Ascheregen, der Flugsaurier fliegt ins Nest – die Punkte zählen trotzdem.
   Bestenliste: Punkte (mehr ist besser), bei Gleichstand die kürzere Flugzeit. Album (saveKey dino_vulcano_v1). */
import { startKit, createLoop, createQuality } from '../shared/kit/kit.js';
import { isMobile } from '../shared/flug/flug.js';
import { makeLabel } from '../shared/flug/karte.js';
import { DINOS, MEGALODON, FLUGSAURIER, ZEITALTER } from './dinos.js';
import { baueQuiz, kartenFrage, shuffle, verfuegbareTypen, STUFEN } from './fragen.js';
import { baueDino, baueFlugsaurier, baueMegalodon } from './modelle.js';
import { baueHimmel } from './himmel.js';
import { baueUeberraschungen } from './ueberraschungen.js';
import { baueAbenteuer } from './abenteuer.js';
import { baueSammeln, FOSSIL_TEILE, SKELETT_DINOS } from './sammeln.js';
import { baueAuftrag, fortschritt, passt, zielText } from './auftrag.js';
import { ARTIKEL, farbeVon, guthaben, hat, stilVon, waehle } from './laden.js';
import { baueNestDeko } from './nest.js';
import { baueInsel } from './insel.js';
import { createTon } from './ton.js';
import { banner, huepfen, konfetti, plus } from './jubel.js';

const THREE = window.THREE;
const $ = (id) => document.getElementById(id);
const FINALE_GEWONNEN = 14;   // Sekunden Sternschnuppen-Finale mit Feuerwerk, bevor das Ende-Fenster kommt
const RUNDE = 150, STUFE = RUNDE / 4, BONUS = 500;      // Sekunden je Runde, je Vulkanstufe; Punkte für den erfüllten Auftrag

/* ---------- Kit ---------- */
const ton = createTon();
const kit = startKit({
  key: 'dino-vulcano', orientation: 'portrait', saveKey: 'dino_vulcano_v1', look: 'ios',
  pause: () => { loop.pause(); ton.suspend(); },
  resume: () => { loop.resume(); ton.resume(); },
  sound: { setMuted: (m) => ton.setMuted(m) },
});
const { input, storage } = kit;

/* ---------- Zustand ---------- */
const S = {
  phase: 'laden',        // laden | menu | album | flug | quiz | steckbrief | graben | finale | ende
  zeit: 0,               // Flugzeit der Runde (s) – die Vulkan-Uhr
  punkte: 0, perfekt: 0, erledigt: new Set(), mega: false,
  bernstein: 0,          // Bernstein in dieser Runde (zählt nicht für die Bestenliste)
  auftrag: null,         // { ziele } aus auftrag.js – alle erfüllt → Sternschnuppen-Finale
  stand: null,           // was in dieser Runde geschafft ist (auftrag.js fortschritt)
  ausgang: null,         // 'gewonnen' | 'ausbruch'
  finale: 0,             // Sekunden seit Beginn des Finales (Flug zum Nest)
  letzteTypen: [],
  t: 0,
};
const P = { x: 0, z: 70, y: 9, yaw: Math.PI, turn: 0, tempo: 1 };
/* Album (Spielstand): dinos = bestes Quiz je Dino, typen = richtig beantwortete Fragearten, babys, fossilien (0–3), bernstein (gesamt) */
/* stufe = gewählte Stufe (fragen.js STUFEN), wiederholen = Fragearten je Dino, die zuletzt falsch waren */
let album = { dinos: {}, megalodon: 0, megalodonEntdeckt: false, runden: 0, typen: {}, babys: {}, fossilien: {}, bernstein: 0, muecke: false, stufe: null, wiederholen: {}, ausgegeben: 0, gekauft: [], stil: {} };
let renderer, scene, camera, insel, ptero, mega, quality, himmel, extra, abenteuer, sammeln, nestDeko, kameraArt = null;
const dinos = [];            // { d, m (Modell), g (Gruppe), x, z, ziel, warten, heading, groesse, label, frage }
let fertig = false;

function ladeAlbum() {
  const s = storage.loadProgress();
  if (s && typeof s === 'object') album = { dinos: s.dinos || {}, megalodon: s.megalodon || 0, megalodonEntdeckt: !!s.megalodonEntdeckt, runden: s.runden || 0, typen: s.typen || {}, babys: s.babys || {}, fossilien: s.fossilien || {}, bernstein: s.bernstein || 0, muecke: !!s.muecke, stufe: STUFEN[s.stufe] ? s.stufe : null, wiederholen: s.wiederholen || {}, ausgegeben: s.ausgegeben || 0, gekauft: s.gekauft || [], stil: s.stil || {} };
}
const speichereAlbum = () => storage.saveProgress(album);

/* ---------- Szene ---------- */
function baueSzene() {
  renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  /* Detailstufe: erst weniger Pixel, ab Stufe 2 ohne echte Schatten (dann wieder der weiche Fleck unter dem Flugsaurier) */
  quality = createQuality({ renderer, onChange: (st) => { if (himmel && st >= 2) himmel.schatten(false); } });
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffe2bf, 70, 175);
  camera = new THREE.PerspectiveCamera(62, 1, 0.3, 420);
  himmel = baueHimmel(scene, renderer, { mobil: isMobile });
  insel = baueInsel(scene, { mobil: isMobile, windZeit: himmel.windZeit, wind: himmel.WIND });

  /* Flugsaurier mit Schatten */
  /* Flugsaurier: äußere Gruppe bleibt, das Modell darin wird beim Umstylen (Laden) ausgetauscht */
  ptero = { group: new THREE.Group(), model: null, schlagen(t, s) { this.model.schlagen(t, s); } };
  ptero.group.scale.setScalar(0.9); ptero.group.rotation.order = 'YXZ';
  scene.add(ptero.group);
  setzeStil();
  const schattenMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false });
  ptero.schatten = new THREE.Mesh(new THREE.CircleGeometry(1, 16), schattenMat);
  ptero.schatten.rotation.x = -Math.PI / 2; ptero.schatten.scale.set(2.2, 1.1, 1); scene.add(ptero.schatten);

  /* Dinos auf ihren festen Plätzen (weicher Kontaktschatten unter den Füßen, dazu der echte Schatten der Sonne) */
  const kontaktMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.13, depthWrite: false });
  const kreis = new THREE.CircleGeometry(1, 16);
  DINOS.forEach((d, i) => {
    const m = baueDino(d), platz = insel.plaetze[i % insel.plaetze.length];
    const groesse = 3.4 + Math.sqrt(d.laenge) * 1.45;          // 1,8 m → 5,3 · 26 m → 10,8 Einheiten
    m.group.scale.setScalar(groesse);
    const g = new THREE.Group(); g.add(m.group);
    const sch = new THREE.Mesh(kreis, kontaktMat); sch.rotation.x = -Math.PI / 2; sch.position.y = 0.06; sch.scale.set(groesse * 0.22, groesse * 0.4, 1); g.add(sch);
    scene.add(g);
    dinos.push({ d, m, g, x: platz.x, z: platz.z, hx: platz.x, hz: platz.z, ziel: null, warten: Math.random() * 3, heading: Math.random() * 6.28, groesse, label: null, labelArt: '', blase: null, bruell: 4 + Math.random() * 8 });
  });
  /* Megalodon im Meer */
  mega = baueMegalodon(); mega.group.scale.setScalar(9); scene.add(mega.group);
  /* Überraschungen: Geysir, Dino-Babys, Flugsaurier-Schwarm, Felsbogen, Plesiosaurier, springende Fische */
  extra = baueUeberraschungen(scene, insel, { mobil: isMobile, dinos });
  /* Wasserfall, Höhle, Ringflug, Aufwind */
  abenteuer = baueAbenteuer(scene, insel, { mobil: isMobile, ton });
  nestDeko = baueNestDeko(scene, insel); nestDeko.setze(stilVon(album).deko);
  /* Bernstein, Dino-Ei, Fossilien */
  sammeln = baueSammeln(scene, insel, { mobil: isMobile, ton, abenteuer, dinos: DINOS, baueDino });
  himmel.vorbereiten(camera);

  addEventListener('resize', groesse); groesse();
}
function groesse() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 74 : 60;
  camera.updateProjectionMatrix();
}

/* Beschriftung über einem Dino: „?“ (noch nicht im Album), Name (im Album), grün (in dieser Runde gelöst) */
const blasenTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#ff8a1f'; x.strokeStyle = '#fff'; x.lineWidth = 10;
  x.beginPath(); x.arc(64, 58, 46, 0, 6.283); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(50, 98); x.lineTo(64, 124); x.lineTo(78, 98); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 70px "Trebuchet MS",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 62);
  return c;
})();
function setzeLabel(z) {
  const art = S.erledigt.has(z.d.id) ? 'fertig' : (album.dinos[z.d.id] != null ? 'name' : 'frage');
  if (z.labelArt === art) return;
  if (z.label) { scene.remove(z.label); z.label.material.map.dispose(); z.label.material.dispose(); }
  if (art === 'frage') {
    const tex = new THREE.CanvasTexture(blasenTex);
    z.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    z.label.scale.setScalar(3.2);
  } else {
    z.label = makeLabel(art === 'fertig' ? `✓ ${z.d.name}` : z.d.name, 1.1, { fs: 56, color: art === 'fertig' ? '#1f8a45' : '#16324f' });
  }
  z.labelArt = art; scene.add(z.label);
}

/* ---------- Bilder der Dinos für Quiz, Steckbrief und Album (eigener kleiner Renderer, Ergebnis wird gemerkt) ---------- */
const bildCache = new Map();
/* Stil aus dem Laden: Farbe und Hut des Flugsauriers, Deko am Nest */
const flugStil = () => { const st = stilVon(album); return { farbe: farbeVon(st), hut: st.hut }; };
function setzeStil() {
  if (ptero.model) ptero.group.remove(ptero.model.group);
  ptero.model = baueFlugsaurier(flugStil());
  ptero.group.add(ptero.model.group);
  if (nestDeko) nestDeko.setze(stilVon(album).deko);
}
let bildR = null, bildSzene = null, bildKamera = null, schattenMat = null;
function bildVon(id, schatten = false) {
  const key = `${id}|${schatten}${id === 'pteranodon' ? JSON.stringify(stilVon(album)) : ''}`;
  if (bildCache.has(key)) return bildCache.get(key);
  let url = '';
  try {
    if (!bildR) {
      const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240;
      bildR = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
      bildR.setClearColor(0x000000, 0);
      bildSzene = new THREE.Scene();
      bildSzene.add(new THREE.HemisphereLight(0xffffff, 0x887766, 1.0));
      const l = new THREE.DirectionalLight(0xffffff, 0.6); l.position.set(3, 5, 4); bildSzene.add(l);
      bildKamera = new THREE.PerspectiveCamera(30, 4 / 3, 0.1, 100);
      schattenMat = new THREE.MeshBasicMaterial({ color: 0x3a3346 });
    }
    const obj = id === 'megalodon' ? baueMegalodon().group : (id === 'pteranodon' ? baueFlugsaurier(flugStil()).group : baueDino(DINOS.find((x) => x.id === id)).group);
    if (id === 'pteranodon') obj.rotation.set(0.35, Math.PI * 0.8, 0);
    else obj.rotation.y = schatten ? Math.PI / 2 : Math.PI / 2 - 0.55;
    bildSzene.add(obj);
    bildSzene.overrideMaterial = schatten ? schattenMat : null;
    const box = new THREE.Box3().setFromObject(obj), mitte = box.getCenter(new THREE.Vector3()), gr = box.getSize(new THREE.Vector3());
    const r = Math.max(gr.x, gr.y * 1.33, gr.z) * 0.5;
    bildKamera.position.set(mitte.x, mitte.y + r * 0.35, mitte.z + r / Math.tan(15 * Math.PI / 180));
    bildKamera.lookAt(mitte);
    bildR.render(bildSzene, bildKamera);
    url = bildR.domElement.toDataURL('image/png');
    bildSzene.remove(obj);
  } catch { url = ''; }
  bildCache.set(key, url);
  return url;
}

/* ---------- Steuerung: Tasten (Kit), Steuerkreuz, Finger ziehen ---------- */
input.touchButtons($('kreuz'), [
  { action: 'hoch', label: '▲', title: 'schneller' }, { action: 'links', label: '◀', title: 'nach links' },
  { action: 'rechts', label: '▶', title: 'nach rechts' }, { action: 'runter', label: '▼', title: 'langsamer' },
]);
const ziehen = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
$('gl').addEventListener('pointerdown', (e) => { if (S.phase !== 'flug') return; ziehen.id = e.pointerId; ziehen.x0 = e.clientX; ziehen.y0 = e.clientY; ziehen.dx = ziehen.dy = 0; try { $('gl').setPointerCapture(e.pointerId); } catch { /* egal */ } });
$('gl').addEventListener('pointermove', (e) => { if (e.pointerId !== ziehen.id) return; ziehen.dx = e.clientX - ziehen.x0; ziehen.dy = e.clientY - ziehen.y0; });
const loslassen = (e) => { if (e.pointerId === ziehen.id) { ziehen.id = null; ziehen.dx = ziehen.dy = 0; } };
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => $('gl').addEventListener(n, loslassen));

/* ---------- Spielschleife ---------- */
const loop = createLoop({ update, render: () => { if (renderer) renderer.render(scene, camera); } });
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), zp = new THREE.Vector3(), zl = new THREE.Vector3(), tmp = new THREE.Vector3();
let fluegelUhr = 0, wandToast = -10, megaGesehen = false, hudUhr = 0;

function stufe() { return Math.min(4, Math.floor(S.zeit / STUFE)); }

function update(dt) {
  if (!fertig) return;
  S.t += dt;
  const t = S.t;
  const fliegt = S.phase === 'flug', menu = S.phase === 'menu' || S.phase === 'album' || S.phase === 'laden';
  if (fliegt && quality) quality.frame(dt);

  /* Vulkan-Uhr läuft nur im Flug (beim Lesen der Fragen hat niemand Zeitdruck) */
  if (fliegt) {
    S.zeit += dt;
    if (S.zeit >= RUNDE) { S.zeit = RUNDE; starteFinale('ausbruch'); }
  }

  /* Flugsaurier steuern */
  let lenk = 0, tempo = 1;
  if (fliegt) {
    lenk = (input.down('rechts') ? 1 : 0) - (input.down('links') ? 1 : 0);
    if (ziehen.id != null) lenk += Math.max(-1, Math.min(1, ziehen.dx / 70));
    lenk = Math.max(-1, Math.min(1, lenk));
    if (input.down('hoch') || ziehen.dy < -50) tempo = 1.45; else if (input.down('runter') || ziehen.dy > 50) tempo = 0.6;
    /* zu weit draußen: sanft zurück zur Insel lenken (die Nachbarinsel liegt noch innerhalb) */
    const dm = Math.hypot(P.x, P.z);
    if (dm > insel.R * 1.5) {
      const zurueck = Math.atan2(-P.x, P.z) - P.yaw, w = Math.atan2(Math.sin(zurueck), Math.cos(zurueck));
      lenk = Math.max(-1, Math.min(1, w * 2));
      if (t - wandToast > 4) { kit.toast('Da ist nur Meer – zurück zur Insel! 🏝️'); wandToast = t; }
    }
  } else if (menu) { lenk = 0.35; tempo = 0.8; }

  /* Abenteuer: Höhle, Ringe, Aufwind führen den Flug ein wenig */
  let hilfe = null;
  if (fliegt && !FOTO()) {
    hilfe = abenteuer.steuern(P, { lenk, tempo, dt });
    lenk = hilfe.lenk; tempo = hilfe.tempo;
    if (hilfe.hinweis) kit.toast(hilfe.hinweis, 2600);
  }
  if (fliegt || menu) {
    P.turn += (lenk - P.turn) * Math.min(1, dt * 5);
    P.yaw += P.turn * 1.2 * dt;
    P.tempo += (tempo - P.tempo) * Math.min(1, dt * 2);
    const sp = FOTO() ? 0 : 10 * P.tempo, fx = Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    P.x += fx * sp * dt; P.z += fz * sp * dt;
    /* Höhe automatisch: über den Boden voraus, nie in einen Vulkan */
    let boden = 0;
    for (const a of [0, 6, 12, 20]) boden = Math.max(boden, insel.hoehe(P.x + fx * a, P.z + fz * a));
    let zielY = Math.max(8, boden + 6.5), rate = zielY > P.y ? 2.2 : 0.8;
    if (hilfe && hilfe.zielY != null) { zielY = hilfe.zielY; rate = hilfe.rate; }
    else if (hilfe && hilfe.rate != null && zielY < P.y) rate = hilfe.rate;   // nach dem Aufwind langsam sinken
    P.y += (zielY - P.y) * Math.min(1, dt * rate);
  } else if (S.phase === 'finale') {
    /* zum Nest fliegen und landen */
    S.finale += dt;
    const nx = insel.NEST.x - P.x, nz = insel.NEST.z - P.z, nd = Math.hypot(nx, nz);
    const w = Math.atan2(nx, -nz) - P.yaw;
    P.turn += (Math.max(-1, Math.min(1, Math.atan2(Math.sin(w), Math.cos(w)) * 2)) - P.turn) * Math.min(1, dt * 4);
    P.yaw += P.turn * 1.6 * dt;
    const sp = Math.min(14, nd * 0.9);
    P.x += Math.sin(P.yaw) * sp * dt; P.z += -Math.cos(P.yaw) * sp * dt;
    const zielY = nd > 12 ? Math.max(9, insel.hoehe(P.x, P.z) + 7) : insel.NEST.y + 0.7;
    P.y += (zielY - P.y) * Math.min(1, dt * 1.6);
    /* Auftrag erfüllt: lange genug zum Genießen (Sternschnuppen, Feuerwerk), nach ein paar Sekunden mit Tippen überspringbar */
    if (S.ausgang === 'gewonnen') {
      if (S.finale > 4 && $('finale-weiter').hidden) $('finale-weiter').hidden = false;
      if (S.finale > FINALE_GEWONNEN || TEST_SCHNELL()) zeigeEnde();
    } else if ((S.finale > 6 || (nd < 1.5 && S.finale > 2.5)) || TEST_SCHNELL()) zeigeEnde();
  }

  ptero.group.position.set(P.x, P.y, P.z);
  const steigen = Math.max(-0.3, Math.min(0.3, (insel.hoehe(P.x, P.z) + 6.5 - P.y) * 0.05));
  ptero.group.rotation.set(steigen, -P.yaw, -P.turn * 0.55);
  if (S.rolle > 0) {
    S.rolle += dt / 1.1;
    const u = Math.min(1, S.rolle), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    ptero.group.rotation.z += e * Math.PI * 2; ptero.group.position.y += Math.sin(u * Math.PI) * 1.2;
    if (u >= 1) S.rolle = 0;
  }
  const flatter = fliegt || menu || S.phase === 'finale' ? Math.min(1, 0.25 + Math.max(0, P.tempo - 1) * 1.5 + Math.max(0, steigen) * 2 + (Math.sin(t * 0.7) > 0.6 ? 0.5 : 0)) : 0.2;
  ptero.schlagen(t, flatter);
  fluegelUhr += dt * (0.6 + flatter);
  if (fluegelUhr > 1.1) { fluegelUhr = 0; if (fliegt && flatter > 0.45) ton.fluegel(); }
  const bodenHier = Math.max(0, insel.hoehe(P.x, P.z));
  ptero.schatten.visible = !himmel.schattenAn;
  ptero.schatten.position.set(P.x, bodenHier + 0.08, P.z);
  const ss = Math.max(0.4, 1.4 - (P.y - bodenHier) * 0.07); ptero.schatten.scale.set(2.2 * ss, 1.1 * ss, 1); ptero.schatten.rotation.z = -P.yaw;

  /* Dinos laufen langsam um ihren Platz */
  let naechster = null, nd2 = 1e9;
  for (const z of dinos) {
    z.warten -= dt;
    if (!z.ziel && z.warten <= 0) { const a = Math.random() * 6.28, r = 3 + Math.random() * 6; const zx = z.hx + Math.cos(a) * r, zz = z.hz + Math.sin(a) * r; if (insel.hoehe(zx, zz) > 0.8) z.ziel = { x: zx, z: zz }; else z.warten = 1; }
    let lauf = 0;
    if (z.ziel) {
      const dx = z.ziel.x - z.x, dz = z.ziel.z - z.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { z.ziel = null; z.warten = 2 + Math.random() * 5; }
      else {
        const soll = Math.atan2(dx, dz), w = Math.atan2(Math.sin(soll - z.heading), Math.cos(soll - z.heading));
        z.heading += w * Math.min(1, dt * 2);
        if (Math.abs(w) < 0.8) { const v = 0.9 + z.groesse * 0.06; z.x += Math.sin(z.heading) * v * dt; z.z += Math.cos(z.heading) * v * dt; lauf = 1; }
      }
    }
    const y = Math.max(0.2, insel.hoehe(z.x, z.z));
    z.g.position.set(z.x, y, z.z); z.m.group.rotation.y = z.heading;
    /* weit weg im Dunst: nicht zeichnen (spart Zeichenaufrufe) */
    z.g.visible = Math.hypot(z.x - camera.position.x, z.z - camera.position.z) < 125;
    /* Kopf dreht sich zum Flugsaurier, wenn er nah ist */
    const bx = P.x - z.x, bz = P.z - z.z, bd = Math.hypot(bx, bz);
    let blick = null;
    if (bd < 28 && (fliegt || menu)) {
      const w = Math.atan2(bx, bz) - z.heading;
      blick = { yaw: Math.atan2(Math.sin(w), Math.cos(w)), pitch: -Math.atan2(P.y - (y + z.groesse * 0.7), Math.max(1, bd)) * 0.8, staerke: Math.min(1, (28 - bd) / 10) };
    }
    z.m.laufen(t + z.hx, lauf, blick);
    setzeLabel(z);
    const dx = z.x - P.x, dz = z.z - P.z, dist = Math.hypot(dx, dz);
    z.label.position.set(z.x, y + z.groesse * 0.9 + (z.labelArt === 'frage' ? 1.8 + Math.sin(t * 3 + z.hx) * 0.3 : 1.2), z.z);
    /* ganz nah ausblenden – sonst verdeckt die Schrift die Sicht */
    z.label.material.opacity = Math.min(Math.max(0, (dist - 6) / 8), z.labelArt === 'frage' ? 1 : Math.max(0, Math.min(1, 1.6 - dist / 45)));
    z.label.visible = z.label.material.opacity > 0.02;
    /* Überflogen? → Quiz */
    if (fliegt && !FOTO() && !S.erledigt.has(z.d.id) && dist < 3.2 + z.groesse * 0.35) { starteQuiz(z); return; }
    /* nächster Dino, der in dieser Runde noch fehlt – unentdeckte zuerst */
    /* Pfeil: zuerst Dinos, die zum Auftrag passen, dann unentdeckte */
    if (!S.erledigt.has(z.d.id)) { const fuerAuftrag = S.auftrag && S.auftrag.ziele.some((ziel) => !S.erfuellt.has(ziel.id) && passt(ziel, z.d)); const g = dist * (fuerAuftrag ? 0.35 : 1) * (album.dinos[z.d.id] == null ? 0.6 : 1); if (g < nd2) { nd2 = g; naechster = z; } }
    /* gedämpftes Brüllen in der Nähe */
    if (fliegt && dist < 22) { z.bruell -= dt; if (z.bruell < 0) { z.bruell = 8 + Math.random() * 10; if (['raeuber', 'horn', 'langhals', 'entenschnabel'].includes(z.d.form)) ton.bruellen(1 - dist / 22); } }
  }

  /* Megalodon: zieht Kreise vor der Küste und taucht ab und zu auf (Überraschung) */
  const ma = t * 0.045 + 1.3, mr = insel.R * 1.12;
  const mx = Math.cos(ma) * mr, mz = Math.sin(ma) * mr;
  const zyklus = (t % 26) / 26, oben = zyklus > 0.55 ? Math.sin((zyklus - 0.55) / 0.45 * Math.PI) : 0;
  const sprung = zyklus > 0.72 && zyklus < 0.8 ? Math.sin((zyklus - 0.72) / 0.08 * Math.PI) : 0;
  mega.group.position.set(mx, -2.4 + oben * 2.0 + sprung * 4.5, mz);
  mega.group.rotation.set(-sprung * 0.6 * (zyklus < 0.76 ? 1 : -1), Math.atan2(-Math.sin(ma), Math.cos(ma)) + Math.PI / 2, 0);
  mega.group.visible = oben > 0.05;
  mega.schwimmen(t);
  const md = Math.hypot(mx - P.x, mz - P.z);
  if (fliegt && mega.group.visible && md < 40 && !megaGesehen) { megaGesehen = true; kit.toast('Huch! Ein Megalodon! 🦈 Flieg drüber!', 2600); }
  if (fliegt && !FOTO() && !S.mega && oben > 0.3 && md < 9) { starteMegaQuiz(); return; }

  /* Kamera */
  kameraArt = fliegt && hilfe ? hilfe.kamera : (fliegt ? kameraArt : null);
  if (S.phase === 'finale' || S.phase === 'ende') {
    const a = t * 0.15;
    zp.set(insel.NEST.x + Math.cos(a) * 14, insel.NEST.y + 7, insel.NEST.z + Math.sin(a) * 14); zl.set(insel.NEST.x, insel.NEST.y + 1, insel.NEST.z);
    /* Auftrag erfüllt: Blick hebt sich zum Abendhimmel mit den Sternschnuppen */
    if (S.ausgang === 'gewonnen') { zp.set(insel.NEST.x + Math.cos(a) * 18, insel.NEST.y + 4, insel.NEST.z + Math.sin(a) * 18); zl.set(insel.NEST.x, insel.NEST.y + 9, insel.NEST.z); }
    if (S.phase === 'finale' && S.finale < 3) { zp.set(P.x - Math.sin(P.yaw) * 10, P.y + 4.5, P.z + Math.cos(P.yaw) * 10); zl.copy(ptero.group.position); }
  } else {
    const fx = Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    /* Kamera hoch hinter dem Flugsaurier: er fliegt im unteren Drittel, der Blick geht weit nach vorn */
    zp.set(P.x - fx * 9, P.y + 5.8, P.z - fz * 9); zl.set(P.x + fx * 16, P.y - 3.2, P.z + fz * 16);
    /* in der Höhle tief und nah dahinter, im Aufwind weit zurück mit Blick über die Insel */
    if (kameraArt === 'tunnel') { zp.set(P.x - fx * 6.5, P.y + 1.4, P.z - fz * 6.5); zl.set(P.x + fx * 14, P.y - 0.4, P.z + fz * 14); }
    else if (kameraArt === 'hoch') { zp.set(P.x - fx * 15, P.y + 9, P.z - fz * 15); zl.set(P.x + fx * 22, P.y - 9, P.z + fz * 22); }
  }
  const kk = 1 - Math.exp(-dt * 4);
  camPos.lerp(zp, kk); camLook.lerp(zl, kk);
  camera.position.copy(camPos);
  /* Vulkane werden unruhiger: ganz leichtes Beben ab Stufe 3 */
  const beben = fliegt && stufe() >= 3 ? (stufe() - 2) * 0.04 : 0;
  if (beben) camera.position.y += Math.sin(t * 23) * beben;
  camera.lookAt(camLook);

  insel.update(t, dt, { stufe: stufe(), ausbruch: S.ausgang === 'ausbruch', erloschen: S.ausgang === 'gewonnen', kamera: camera });
  /* echte Schatten nur im Flug (im Menü und hinter Fenstern liegt die Szene unscharf unter dem Glas) */
  himmel.imFlug(fliegt || S.phase === 'finale');
  const knall = himmel.update(t, dt, { kamera: camera, ziel: P, ausbruch: S.ausgang === 'ausbruch', erloschen: S.ausgang === 'gewonnen', feuerwerk: S.ausgang === 'gewonnen' && S.finale > 2.5 });
  if (knall && S.phase === 'finale') ton.feuerwerk();
  abenteuer.update(t, dt, camera);
  nestDeko.update(t);
  if (fliegt && S.stand) {
    const ab = abenteuer.stand();
    if (ab.ringeGeschafft > (S.ringeGezeigt || 0)) { S.ringeGezeigt = ab.ringeGeschafft; plus(`⭕ ${ab.ringeGeschafft}/${ab.ringe}`, null, beimFlieger()); if (ab.ringeGeschafft >= ab.ringe) konfetti(beimFlieger(), { n: 26 }); }
    if ((ab.ringeGeschafft >= ab.ringe && !S.stand.ringe) || (ab.tunnel && !S.stand.hoehle)) { S.stand.ringe ||= ab.ringeGeschafft >= ab.ringe; S.stand.hoehle ||= ab.tunnel; pruefeAuftrag(); }
  }
  const ev = sammeln.update(t, dt, { P, fliegt: fliegt && !FOTO(), kamera: camera });
  if (ev.bernstein) { S.bernstein += ev.bernstein; album.bernstein += ev.bernstein; if (ev.muecke) album.muecke = true; speichereAlbum(); S.stand.bernstein = S.bernstein; pruefeAuftrag(); plus(`+${ev.bernstein} 🟠`, $('bern-anzeige'), beimFlieger()); }
  if (ev.ei) { album.babys[ev.ei.id] = true; speichereAlbum(); kit.toast(`🐣 Ein Baby-${ev.ei.name} ist geschlüpft! Es ist jetzt in deinem Album.`, 3200); konfetti(beimFlieger(), { n: 30 }); S.stand.ei = true; pruefeAuftrag(); }
  else if (ev.hinweis && fliegt) kit.toast(ev.hinweis, 3000);
  if (ev.graben && fliegt) { starteGraben(ev.graben); return; }
  const hinweis = extra.update(t, dt, { spieler: P, fliegt });
  if (hinweis && fliegt) kit.toast(hinweis, 2800);
  ton.grollen(S.ausgang === 'gewonnen' || menu ? 0 : (S.ausgang === 'ausbruch' ? 0.5 : 0.08 + stufe() * 0.1 + (S.zeit % STUFE > STUFE - 8 ? 0.1 : 0)));

  if (fliegt) zeigePfeil(naechster, t);
  else $('pfeil').hidden = true;
  zeichneMini(naechster, t);
  if (t - hudUhr > 0.25 || t < hudUhr) { hudUhr = t; zeigeHud(); }
}
const TEST_SCHNELL = () => !!(window.SPIEL && window.SPIEL.schnell); // nur der Durchspiel-Test setzt das
const FOTO = () => !!(window.SPIEL && window.SPIEL.foto);            // Fotos: Flugsaurier schwebt auf der Stelle, kein Quiz

/* Pfeil am Bildschirmrand zum nächsten Dino (nur, wenn der Dino nicht schon gut zu sehen ist) */
function zeigePfeil(z, t) {
  const el = $('pfeil');
  if (!z) { el.hidden = true; return; }
  tmp.set(z.x, insel.hoehe(z.x, z.z) + z.groesse * 0.5, z.z).project(camera);
  const hinten = tmp.z > 1;
  let x = tmp.x, y = tmp.y;
  if (!hinten && Math.abs(x) < 0.8 && y > -0.55 && y < 0.75) { el.hidden = true; return; }
  if (hinten) { x = -x; y = -y; if (Math.abs(x) < 0.05 && Math.abs(y) < 0.05) y = -1; }
  const W = innerWidth, H = innerHeight, a = Math.atan2(x * W, y * H);
  /* Platz am Rand: oben Anzeigen, unten Steuerkreuz bzw. Minikarte */
  const cx = W / 2, cy = H * 0.52, rx = W / 2 - 40, ry = H / 2 - (W < 600 ? 150 : 90);
  const k = 1 / Math.max(Math.abs(Math.sin(a)) / rx, Math.abs(Math.cos(a)) / ry);
  const px = cx + Math.sin(a) * k, py = cy - Math.cos(a) * k * (1 + 0.04 * Math.sin(t * 5));
  el.hidden = false;
  el.style.transform = `translate(${px.toFixed(0)}px,${py.toFixed(0)}px) rotate(${(a * 180 / Math.PI).toFixed(0)}deg)`;
}

function zeichneMini(ziel, t) {
  const cv = $('mini');
  if (cv.classList.contains('hidden')) return;
  const c = cv.getContext('2d'), w = cv.width;
  c.drawImage(insel.minikarte, 0, 0, w, w);
  const k = w / insel.kartenGroesse;
  for (const z of dinos) {
    const [px, py] = insel.zuKarte(z.x, z.z).map((v) => v * k);
    const fertigR = S.erledigt.has(z.d.id), bekannt = album.dinos[z.d.id] != null;
    c.beginPath(); c.arc(px, py, fertigR ? 5 : 6, 0, 6.283);
    c.fillStyle = fertigR ? '#2fb457' : (bekannt ? '#ffffff' : '#ff8a1f'); c.fill();
    c.lineWidth = 2; c.strokeStyle = '#16324f'; c.stroke();
  }
  if (ziel && S.phase === 'flug') {
    const [px, py] = insel.zuKarte(ziel.x, ziel.z).map((v) => v * k);
    c.beginPath(); c.arc(px, py, 9 + 3 * Math.abs(Math.sin(t * 4)), 0, 6.283); c.lineWidth = 3; c.strokeStyle = '#ff5a1f'; c.stroke();
  }
  const [px, py] = insel.zuKarte(P.x, P.z).map((v) => v * k);
  c.save(); c.translate(px, py); c.rotate(P.yaw);
  c.beginPath(); c.moveTo(0, -11); c.lineTo(9, 8); c.lineTo(0, 4); c.lineTo(-9, 8); c.closePath();
  c.fillStyle = '#e8590c'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); c.restore();
}

/* ungefähr dort, wo der Flugsaurier im Bild ist (Kamera hinter ihm, unteres Drittel) */
const beimFlieger = () => ({ x: innerWidth / 2, y: innerHeight * 0.6 });
function zeigeHud() {
  $('punkte').textContent = `⭐ ${S.punkte} · 📜 ${auftragZahl()}/${S.auftrag ? S.auftrag.ziele.length : 3}`;
  $('bern-anzeige').textContent = `🟠 ${S.bernstein || 0}`; $('bern-anzeige').hidden = !S.bernstein;
  const rest = Math.max(0, Math.ceil(RUNDE - S.zeit)), st = stufe();
  $('uhr').textContent = S.ausgang === 'gewonnen' ? '💧' : `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
  $('vulkan').classList.toggle('aus', S.ausgang === 'gewonnen');
  /* Segmente: je Stufe eins mehr; das letzte glüht kurz vor dem Ausbruch */
  [...document.querySelectorAll('#vulkan .stufen i')].forEach((el, i) => { el.classList.toggle('an', i < st || (i === st && S.zeit > 0)); el.classList.toggle('heiss', st >= 3 && i <= st); });
}

/* ---------- Ablauf ---------- */
function setPhase(p) {
  S.phase = p;
  kit.setState(p === 'menu' || p === 'album' || p === 'laden' ? 'menu' : p === 'ende' ? 'end' : 'play');
  /* Menü und offene Fenster: die Szene lebt mit 20 Bildern/s weiter (spart Akku) */
  /* hinter dem Glas der Fenster bewegt sich die Szene nur sanft: 12 Bilder/s reichen und sparen Akku */
  loop.setMaxFps(p === 'flug' || p === 'finale' ? 0 : 12);
  const imSpiel = p === 'flug' || p === 'quiz' || p === 'steckbrief' || p === 'finale' || p === 'graben' || p === 'auftrag';
  $('links').hidden = !imSpiel;
  $('kreuz').hidden = p !== 'flug';
  $('album-knopf').hidden = p !== 'flug';
  $('mini').classList.toggle('hidden', p !== 'flug');
  if (p !== 'flug') { input.clear(); ziehen.id = null; ziehen.dx = ziehen.dy = 0; }
}

function neueRunde() {
  Object.assign(S, { zeit: 0, punkte: 0, perfekt: 0, mega: false, ausgang: null, finale: 0, auftragFertig: false, rolle: 0, ringeGezeigt: 0 });
  S.erledigt = new Set();
  megaGesehen = false; if (extra) extra.neueRunde(); if (abenteuer) abenteuer.neueRunde(); if (sammeln) sammeln.neueRunde(album);
  S.bernstein = 0;
  const fossilOffen = SKELETT_DINOS.some((id) => (album.fossilien[id] || 0) < FOSSIL_TEILE.length);
  S.auftrag = baueAuftrag(album.stufe, { dinos: DINOS, fossilOffen });
  S.stand = { quizze: [], bernstein: 0, ei: false, fossil: false, ringe: false, hoehle: false };
  S.erfuellt = new Set();
  document.documentElement.classList.remove('ausbruch');
  Object.assign(P, { x: insel.NEST.x, z: insel.NEST.z + 4, y: insel.NEST.y + 3, yaw: Math.PI * 0.9, turn: 0, tempo: 1 });
}
/* ---------- Auftrag: Ansage zu Beginn, Stand jederzeit über „📜“ oben (die Uhr steht solange) ---------- */
const auftragZahl = () => (S.auftrag ? S.auftrag.ziele.filter((z) => fortschritt(z, S.stand) >= z.n).length : 0);
function zeigeAuftrag(beginn = false) {
  setPhase('auftrag');
  const ul = $('auftrag-liste'); ul.innerHTML = '';
  S.auftrag.ziele.forEach((z) => {
    const f = Math.min(z.n, fortschritt(z, S.stand)), fertig = f >= z.n;
    const li = document.createElement('li'); li.className = fertig ? 'fertig' : '';
    li.innerHTML = `<span class="ico" aria-hidden="true">${fertig ? '✅' : z.icon}</span><span class="txt"></span>${z.n > 1 ? `<span class="zahl">${f}/${z.n}</span>` : ''}`;
    li.querySelector('.txt').textContent = z.text;
    ul.appendChild(li);
  });
  $('auftrag-titel').textContent = beginn ? '📜 Dein Auftrag' : `📜 Auftrag: ${auftragZahl()} von ${S.auftrag.ziele.length} geschafft`;
  document.querySelector('[data-action="auftrag-los"]').textContent = beginn ? "▶ Los geht's!" : '🦅 Weiterfliegen';
  kit.show('auftrag');
  /* vorlesen: auch Kinder, die noch nicht lesen, sollen den Auftrag kennen */
  if (beginn) ton.sprich(`Dein Auftrag: ${S.auftrag.ziele.map((z) => z.text).join('. ')}. Schaffst du alles, kommen die Sternschnuppen!`);
}
function auftragLos() { ton.stillSprechen(); kit.show(null); setPhase('flug'); }
/* nach jedem Ereignis: neu erfüllte Ziele melden; alles erfüllt → Finale (im Flug sofort, sonst nach dem Fenster) */
function pruefeAuftrag() {
  if (!S.auftrag || S.ausgang) return;
  S.auftrag.ziele.forEach((z) => {
    if (!S.erfuellt.has(z.id) && fortschritt(z, S.stand) >= z.n) {
      S.erfuellt.add(z.id);
      ton.ziel();
      banner(`${z.icon} Ziel geschafft!`, z.text);
      setTimeout(() => huepfen($('punkte')), 900);
    }
  });
  zeigeHud();
  if (S.erfuellt.size === S.auftrag.ziele.length && !S.auftragFertig) {
    S.auftragFertig = true; S.punkte += BONUS;
    if (S.phase === 'flug') starteFinale('gewonnen');
  }
}

/* Stufe wählen: beim ersten Start, danach im Startbildschirm änderbar */
let nachStufe = null;
function zeigeStufe(danach) {
  nachStufe = danach;
  setPhase('menu');
  document.querySelectorAll('[data-stufe]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stufe === album.stufe)));
  kit.show('stufe');
  ton.sprich('Wer spielt? Tipp an, was zu dir passt.');
}
function waehleStufe(id) {
  album.stufe = id; speichereAlbum();
  ton.stillSprechen();
  zeigeStufeImStart();
  if (nachStufe === 'start') starten(); else zeigeStart();
}
function zeigeStufeImStart() { $('stufe-jetzt').textContent = album.stufe ? STUFEN[album.stufe].label : ''; $('stufe-zeile').hidden = !album.stufe; }
function starten() {
  if (!album.stufe) { zeigeStufe('start'); return; }
  neueRunde();
  ton.musik(true);
  zeigeAuftrag(true);
}

/* ---------- Quiz ---------- */
let Q = null;   // { z, d, fragen, i, richtig, sonder }
function starteQuiz(z) {
  /* Frage 1 → Lernkarte → Frage 2 → Frage zur Lernkarte */
  const fragen = baueQuiz(z.d, DINOS, { bild: (d) => bildVon(d.id), schatten: (d) => bildVon(d.id, true), zuletzt: S.letzteTypen, stufe: album.stufe, wiederholen: album.wiederholen[z.d.id] }).slice(0, 2);
  fragen.push(kartenFrage(z.d));
  S.letzteTypen = fragen.map((f) => f.typ);
  Q = { z, d: z.d, fragen, i: 0, richtig: 0, sonder: false, neu: album.dinos[z.d.id] == null };
  ton.entdeckt();
  setPhase('quiz');
  zeigeFrage();
}
function starteMegaQuiz() {
  S.mega = true;
  const fragen = shuffle(MEGALODON.fragen).map((f) => ({ typ: 'mega', t: f.t, sprich: `${f.t} ${f.a.map((x) => x.replace(/^\S+\s/, '')).join(', oder ')}`, antworten: f.a.map((a) => { const [icon, ...rest] = a.split(' '); return { icon, text: rest.join(' ') }; }), r: f.r, e: f.e })).slice(0, 2);
  fragen.push(kartenFrage(MEGALODON));
  Q = { z: null, d: MEGALODON, fragen, i: 0, richtig: 0, sonder: true, neu: !album.megalodon };
  ton.entdeckt();
  setPhase('quiz');
  zeigeFrage();
}
/* Antworten haben Nummern 1, 2, 3 – vorgelesen als „Eins: …“, damit Kinder, die noch nicht lesen, zuordnen können */
const ZAHLWORT = ['Eins', 'Zwei', 'Drei', 'Vier'];
function sprichFrage(f) {
  const antworten = f.typ === 'schatten'
    ? `Schatten ${f.antworten.map((_, i) => ZAHLWORT[i].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' oder $1')}?`
    : f.antworten.map((a, i) => `${ZAHLWORT[i]}: ${a.text}.`).join(' ');
  return [f.typ === 'karte' ? 'Hast du genau gelesen?' : '', f.t, f.satz || '', antworten].filter(Boolean).join(' ');
}
function zeigeFrage() {
  const f = Q.fragen[Q.i];
  const nameBekannt = !(f.typ === 'name' || f.typ === 'schatten') || Q.i > 0;
  $('quiz-titel').textContent = f.typ === 'karte' ? `📖 Hast du genau gelesen? · Frage ${Q.i + 1} von ${Q.fragen.length}`
    : `${Q.sonder ? '🦈' : '🦕'} ${nameBekannt || Q.sonder ? Q.d.name : 'Wer ist das?'} · Frage ${Q.i + 1} von ${Q.fragen.length}`;
  $('frage-text').textContent = f.t;
  $('frage-satz').hidden = !f.satz; $('frage-satz').textContent = f.satz || '';
  const bild = $('frage-bild');
  bild.hidden = !f.bildFrage; if (f.bildFrage) bild.src = f.bildFrage; else bild.removeAttribute('src');
  bild.style.filter = '';
  const box = $('antworten');
  box.innerHTML = '';
  const bilder = f.antworten.every((a) => a.bild !== undefined);
  box.className = bilder ? (f.antworten.length === 2 ? 'bilder zwei-bilder' : 'bilder') : f.zeitleiste ? 'zeitleiste' : f.antworten.length === 2 ? 'zwei' : '';
  f.antworten.forEach((a, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gt-option';
    const nr = document.createElement('span'); nr.className = 'nr'; nr.textContent = String(i + 1); nr.setAttribute('aria-hidden', 'true'); b.appendChild(nr);
    if (a.bild !== undefined) { const im = document.createElement('img'); im.src = a.bild; im.alt = a.text || `Schatten ${i + 1}`; b.appendChild(im); b.setAttribute('aria-label', `${i + 1}: ${a.text || `Schatten ${i + 1}`}`); }
    if (a.icon) { const s = document.createElement('span'); s.className = 'ico'; s.textContent = a.icon; s.setAttribute('aria-hidden', 'true'); b.appendChild(s); }
    if (a.text) { const t = document.createElement(a.bild !== undefined ? 'small' : 'span'); t.textContent = a.text; b.appendChild(t); }
    if (f.zeitleiste) { const s = document.createElement('small'); s.textContent = ['🦎 älteste', '🌴 mittlere', '🌸 jüngste'][i]; b.appendChild(s); }
    b.addEventListener('click', () => antworte(i, b));
    box.appendChild(b);
  });
  $('rueckmeldung').textContent = '';
  $('erklaerung').hidden = true;
  document.querySelector('[data-action="weiter"]').hidden = true;
  kit.show('quiz');
  ton.sprich(sprichFrage(f));
}
function antworte(i, b) {
  const f = Q.fragen[Q.i];
  if (f.beantwortet) return;
  f.beantwortet = true;
  const knoepfe = [...$('antworten').children];
  knoepfe.forEach((k) => { k.disabled = true; });
  if (i === f.r) {
    Q.richtig++; S.punkte += 100;
    if (!Q.sonder) {
      const ty = album.typen[Q.d.id] || (album.typen[Q.d.id] = []); if (!ty.includes(f.typ)) ty.push(f.typ);
      /* gesessen: aus der Wiederholung nehmen */
      const w = album.wiederholen[Q.d.id]; if (w) { album.wiederholen[Q.d.id] = w.filter((x) => x !== f.typ); if (!album.wiederholen[Q.d.id].length) delete album.wiederholen[Q.d.id]; }
    }
    b.classList.add('gt-good');
    konfetti(b, { n: 18 }); plus('+100', $('punkte'), b);
    $('rueckmeldung').textContent = ['✅ Richtig! Super!', '✅ Richtig! Toll gemacht!', '✅ Genau!'][Math.floor(Math.random() * 3)];
    ton.richtig();
    ton.sprich('Richtig!');
    zeigeHud();
    setTimeout(naechsteFrage, TEST_SCHNELL() ? 0 : 1300);
  } else {
    /* Fehler: freundlich die richtige Antwort zeigen und erklären, dann geht es weiter */
    b.classList.add('gt-bad');
    /* falsch: diese Frageart kommt bei diesem Dino später wieder (nicht die Kartenfrage – die hängt an der Karte) */
    if (!Q.sonder && f.typ !== 'karte') { const w = album.wiederholen[Q.d.id] || (album.wiederholen[Q.d.id] = []); if (!w.includes(f.typ)) w.push(f.typ); }
    knoepfe[f.r].classList.add('zeige');
    $('rueckmeldung').textContent = `🙂 Nicht schlimm! Richtig ist Nummer ${f.r + 1}:`;
    $('erklaerung').hidden = false; $('erklaerung').textContent = f.e;
    ton.falsch();
    ton.sprich(`Nicht schlimm! Richtig ist ${ZAHLWORT[f.r]}. ${f.e}`);
    const w = document.querySelector('[data-action="weiter"]'); w.hidden = false; w.focus({ preventScroll: true, focusVisible: false });
  }
}
function naechsteFrage() {
  if (!Q || S.phase !== 'quiz') return;
  Q.i++;
  /* nach der ersten Frage: Lernkarte – die letzte Frage wird zu ihr gestellt */
  if (Q.i === 1 && !Q.karteGelesen) { zeigeSteckbrief(Q.d, { modus: 'lernen' }); return; }
  if (Q.i < Q.fragen.length) zeigeFrage(); else quizFertig();
}
function quizFertig() {
  const sterne = Q.richtig;
  const ohneFehler = sterne === Q.fragen.length;
  let bonus = 0;
  if (ohneFehler) { bonus = 300; S.punkte += bonus; if (!Q.sonder) S.perfekt++; S.rolle = -1; }
  if (!Q.sonder) { S.stand.quizze.push({ d: Q.d, ohneFehler }); pruefeAuftrag(); }
  if (Q.sonder) { album.megalodon = Math.max(album.megalodon || 0, sterne); album.megalodonEntdeckt = true; }
  else { S.erledigt.add(Q.d.id); album.dinos[Q.d.id] = Math.max(album.dinos[Q.d.id] ?? 0, sterne); }
  speichereAlbum();
  zeigeHud();
  zeigeSteckbrief(Q.d, { modus: 'ergebnis', sterne, punkte: Q.richtig * 100 + bonus, ohneFehler, neu: Q.neu });
}

/* ---------- Steckbrief: Lernkarte im Quiz, Ergebnis nach dem Quiz, Karte im Album ----------
   modus 'lernen'   nach der 1. Frage: Fakten + Größenvergleich, „Weiter“ erst nach ein paar Sekunden (zum Lesen),
                    danach Frage 2 und eine Frage zu dieser Karte
   modus 'ergebnis' nach der letzten Frage: Sterne, Punkte, Ziel – ohne Fakten
   modus 'album'    alles, zurück ins Album
   Vorgelesen wird nur auf Wunsch: 🔈 liest die Karte, ein Tipp auf einen Fakt liest diesen. */
let steckZurueck = null, steckTimer = 0;
const LESEZEIT = 4;   // Sekunden, bis „Weiter“ auf der Lernkarte erscheint
function zeigeSteckbrief(d, { modus = 'album', sterne = null, punkte = null, ohneFehler = false, neu = false, zurueck = 'album' } = {}) {
  const lernen = modus === 'lernen', ergebnis = modus === 'ergebnis';
  $('steck-titel').textContent = lernen ? (Q && Q.neu ? '📖 Neu im Album! Lies genau:' : '📖 Lies genau:') : ergebnis ? (ohneFehler ? '🎉 Alles richtig!' : '🦕 Quiz fertig!') : '📖 Steckbrief';
  $('steck-bild').src = bildVon(d.id); $('steck-bild').alt = d.name;
  $('steck-name').textContent = d.name;
  const st = sterne ?? (d.id === 'megalodon' ? album.megalodon : sterneVon(d).n) ?? 0;
  $('steck-sterne').hidden = d.id === 'pteranodon' || lernen;
  $('steck-sterne').innerHTML = `${'<span class="stern">⭐</span>'.repeat(st)}<span class="leer">${'⭐'.repeat(3 - st)}</span>`;
  /* Ergebnis: Sterne ploppen nacheinander auf, jeder mit eigenem Ton; alle drei → Konfetti */
  $('steck-sterne').classList.toggle('ploppen', ergebnis);
  if (ergebnis) {
    [...$('steck-sterne').querySelectorAll('.stern')].forEach((el, i) => { el.style.animationDelay = `${0.25 + i * 0.35}s`; setTimeout(() => ton.stern(i), 250 + i * 350); });
    if (st === 3) setTimeout(() => konfetti($('steck-sterne'), { n: 30, streu: 1.3 }), 1200);
  }
  $('steck-punkte').textContent = punkte != null ? `+${punkte} Punkte${ohneFehler ? ' – alles richtig! 🎉' : ''}` : '';
  $('steck-punkte').hidden = punkte == null;
  const fakten = d.fakten.slice(0, 3);
  $('steck-fakten').innerHTML = '';
  $('steck-fakten').hidden = ergebnis;
  /* Fakten antippen → vorlesen → grüner Haken und ein fröhlicher Ton. Alle drei → kleine Fanfare, „Weiter“ sofort */
  fakten.forEach((f) => {
    const li = document.createElement('li');
    const b = document.createElement('button'); b.type = 'button'; b.textContent = f;
    b.setAttribute('aria-label', `${f} – vorlesen`);
    b.addEventListener('click', () => faktAnhoeren(li, b, f));
    li.appendChild(b); $('steck-fakten').appendChild(li);
  });
  const vg = $('vergleich');
  vg.hidden = !!d.sonder || ergebnis;
  let ziel = '';
  if (lernen) ziel = '🔎 Gleich kommt eine Frage zu dieser Karte!';
  else if (ergebnis && !Q.sonder) {
    const n = S.auftrag.ziele.length, f = auftragZahl();
    ziel = S.auftragFertig ? '🌠 Auftrag erfüllt! Gleich kommen die Sternschnuppen!' : `📜 Auftrag: ${f} von ${n} geschafft – tipp oben auf 📜, um ihn anzusehen.`;
  } else if (ergebnis && neu) ziel = '📖 Neu in deinem Album!';
  /* Album: wofür es die Sterne gibt, Baby und Fossilien */
  const abz = $('steck-abzeichen'); abz.innerHTML = '';
  if (modus === 'album' && !d.sonder && album.dinos[d.id] != null) {
    const sv = sterneVon(d);
    [`⭐ entdeckt ✓`, `⭐ Quiz ohne Fehler ${sv.ohne ? '✓' : '–'}`, `⭐ alle Fragearten ${sv.hat}/${sv.alle}`,
      ...(album.babys[d.id] ? ['🐣 Baby geschlüpft'] : []),
      ...(album.fossilien[d.id] ? [`🦴 Fossilien ${album.fossilien[d.id]}/${FOSSIL_TEILE.length}`] : [])]
      .forEach((x) => { const sp = document.createElement('span'); sp.textContent = x; abz.appendChild(sp); });
  }
  abz.hidden = !abz.children.length;
  $('steck-ziel').textContent = ziel;
  $('steck-ziel').hidden = !ziel;
  $('steck-ziel').classList.toggle('hinweis', lernen);
  const knopf = document.querySelector('[data-action="steck-weiter"]');
  knopf.textContent = lernen ? 'Weiter zur Frage ➜' : ergebnis ? (S.auftragFertig ? '🌠 Zum Nest!' : '🦅 Weiterfliegen') : zurueck === 'nest' ? '◀ Zurück zum Zeitstrahl' : '◀ Zurück zum Album';
  steckZurueck = lernen ? 'quiz' : ergebnis ? 'flug' : zurueck;
  /* Lernkarte: erst lesen, dann weiter – kein Zeitdruck, nur kein Wegtippen */
  clearTimeout(steckTimer);
  knopf.hidden = lernen && !TEST_SCHNELL();
  if (knopf.hidden) steckTimer = setTimeout(() => { knopf.hidden = false; }, LESEZEIT * 1000);
  if (modus !== 'album') setPhase('steckbrief');
  kit.show('steckbrief');
  if (!vg.hidden) requestAnimationFrame(() => zeichneVergleich(d));
  steckText = ergebnis ? '' : `${d.name}. ${fakten.join(' ')}`;
  $('steck-vorlesen').hidden = ergebnis;
  ton.stillSprechen();
}
let steckText = '', faktAuftrag = 0;
function faktAnhoeren(li, b, f) {
  const auftrag = ++faktAuftrag, start = performance.now();
  /* Vorlesen bricht ab, wenn ein anderer Fakt angetippt wird – dann zählt nur der neue */
  const fertig = () => {
    if (auftrag !== faktAuftrag || li.classList.contains('gelesen') || !li.isConnected) return;
    li.classList.add('gelesen');
    b.setAttribute('aria-label', `${f} – angehört ✓`);
    const alle = [...$('steck-fakten').children], gelesen = alle.filter((x) => x.classList.contains('gelesen')).length;
    if (gelesen === alle.length) {
      ton.gewonnen();
      $('steck-ziel').textContent = '⭐ Super! Du hast alle Fakten angehört.' + (steckZurueck === 'quiz' ? ' Jetzt kommt die Frage!' : '');
      $('steck-ziel').hidden = false;
      clearTimeout(steckTimer);
      document.querySelector('[data-action="steck-weiter"]').hidden = false;
    } else ton.fakt();
  };
  const laeuft = ton.sprich(f, { onEnd: fertig });
  /* ohne Vorlesen (Ton aus, keine Stimme): Haken nach der Lesezeit; mit Vorlesen als Sicherheit, falls kein Ende gemeldet wird */
  const lesezeit = Math.max(1200, f.length * 55);
  if (TEST_SCHNELL()) { setTimeout(fertig, 0); return; }   // Durchspiel-Test: der Test-Browser meldet kein Ende
  setTimeout(() => { if (performance.now() - start >= lesezeit) fertig(); }, laeuft ? lesezeit * 1.6 + 1500 : lesezeit);
}

/* Größenvergleich: Kind (1,3 m) – Dino – Bus (12 m), als einfache Silhouetten */
function zeichneVergleich(d) {
  const cv = $('vergleich'), r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, boden = H - 22;
  const links = 14;
  c.clearRect(0, 0, W, H);
  const meter = Math.min((W - 30) / (0.8 + d.laenge + 12 + 3), (boden - 6) / Math.max(4, d.laenge * 0.42));
  let x = links;
  c.fillStyle = '#e8f3e0'; c.fillRect(0, boden, W, 3);
  c.fillStyle = '#46617d'; c.font = 'bold 12px "Trebuchet MS",sans-serif'; c.textAlign = 'center';
  /* Kind */
  const kh = 1.3 * meter, kw = Math.max(3, 0.35 * meter);
  c.fillStyle = '#3b8fd8';
  c.beginPath(); c.arc(x + kw / 2, boden - kh + kw * 0.5, kw * 0.5, 0, 6.283); c.fill();
  c.fillRect(x + kw * 0.15, boden - kh + kw, kw * 0.7, kh - kw);
  c.fillStyle = '#46617d'; c.fillText('Kind', x + kw / 2 + 4, boden - kh - 6);
  x += kw + 1.2 * meter;
  /* Dino: Schatten-Bild, auf seine Länge gestreckt */
  const breite = d.laenge * meter, img = new Image();
  const dx = x;
  img.onload = () => {
    const h = breite * img.height / img.width / 0.85;
    c.drawImage(img, dx - breite * 0.08, boden - h * 0.92, breite / 0.85, h);
  };
  img.src = bildVon(d.id, true);
  c.fillText(`${d.name} (${String(d.laenge).replace('.', ',')} m)`, x + breite / 2, H - 6);
  x += breite + 1.5 * meter;
  /* Bus */
  const bw = 12 * meter, bh = 3.2 * meter;
  c.fillStyle = '#ffc23d'; c.beginPath(); c.roundRect ? c.roundRect(x, boden - bh, bw, bh * 0.85, 4) : c.rect(x, boden - bh, bw, bh * 0.85); c.fill();
  c.fillStyle = '#bfe6ff'; for (let i = 0; i < 5; i++) c.fillRect(x + bw * (0.06 + i * 0.18), boden - bh * 0.9, bw * 0.13, bh * 0.3);
  c.fillStyle = '#333'; [0.2, 0.8].forEach((f) => { c.beginPath(); c.arc(x + bw * f, boden - bh * 0.12, Math.max(2, bh * 0.14), 0, 6.283); c.fill(); });
  c.fillStyle = '#46617d'; c.fillText('Bus (12 m)', x + bw / 2, H - 6);
}

function steckWeiter() {
  ton.stillSprechen();
  clearTimeout(steckTimer);
  if (steckZurueck === 'album') { zeigeAlbum(); return; }
  if (steckZurueck === 'nest') { zeigeNest('zeit'); return; }
  if (steckZurueck === 'quiz') { Q.karteGelesen = true; setPhase('quiz'); zeigeFrage(); return; }
  Q = null;
  if (S.auftragFertig) { starteFinale('gewonnen'); return; }
  kit.show(null);
  setPhase('flug');
  if (S.rolle === -1) { S.rolle = 0.001; ton.richtig(); }   // Freudenrolle nach einem Quiz ohne Fehler
}

/* ---------- Finale: Vulkane erlöschen (gewonnen) oder brechen sanft aus ---------- */
function starteFinale(ausgang) {
  if (S.ausgang) return;
  S.ausgang = ausgang; S.finale = 0;
  kit.show(null);
  setPhase('finale');
  if (ausgang === 'ausbruch') {
    document.documentElement.classList.add('ausbruch');
    ton.ausbruch();
    kit.toast('🌋 Die Vulkane brechen aus! Schnell ins Nest!', 2600);
    ton.sprich('Die Vulkane brechen aus! Dein Flugsaurier fliegt schnell ins Nest.');
  } else {
    ton.gewonnen();
    kit.toast('🌠 Auftrag erfüllt! Die Vulkane erlöschen – schau, Sternschnuppen!', 3000);
    ton.sprich('Super! Auftrag erfüllt! Die Vulkane erlöschen, und schau mal: Sternschnuppen!');
  }
}
async function zeigeEnde() {
  if (S.phase === 'ende') return;
  $('finale-weiter').hidden = true;
  setPhase('ende');
  ton.musik(false);
  const gewonnen = S.ausgang === 'gewonnen';
  album.runden = (album.runden || 0) + 1;
  speichereAlbum();
  /* Ergebnis für die Bestenliste: Punkte, bei Gleichstand die kürzere Flugzeit */
  if (S.punkte > 0) storage.saveScore({ points: S.punkte, seconds: Math.round(S.zeit), variant: album.stufe || 'kl12' });
  $('ende-emoji').textContent = gewonnen ? '🌠🪺🌠' : '🌋🪺';
  $('ende-titel').textContent = gewonnen ? 'Auftrag erfüllt!' : 'Die Vulkane sind ausgebrochen!';
  $('ende-text').textContent = gewonnen
    ? `Die Vulkane sind erloschen, und Sternschnuppen fliegen über die Insel. Dafür gibt es ${BONUS} Extra-Punkte!`
    : `Dein Flugsaurier ist sicher im Nest. Vom Auftrag hast du ${auftragZahl()} von ${S.auftrag.ziele.length} geschafft – deine Punkte zählen trotzdem!`;
  $('ende-punkte').textContent = `⭐ ${S.punkte} Punkte`;
  const entdeckt = Object.keys(album.dinos).length;
  $('ende-info').textContent = `📖 Im Album: ${entdeckt} von ${DINOS.length} Dinos${album.megalodonEntdeckt ? ' + Megalodon' : ''} · ⏱ Flugzeit ${Math.floor(S.zeit / 60)}:${String(Math.round(S.zeit % 60)).padStart(2, '0')}`;
  kit.show('ende');
  if (gewonnen) ton.gewonnen();
  ton.sprich(`${$('ende-titel').textContent} Du hast ${S.punkte} Punkte.`);
}

/* ---------- Album ---------- */
function zeigeAlbum() {
  setPhase('album');
  const liste = $('album-liste');
  liste.innerHTML = '';
  const karten = [...DINOS.map((d) => ({ d, sterne: sterneVon(d).n, frei: album.dinos[d.id] != null })),
    { d: MEGALODON, sterne: album.megalodon, frei: !!album.megalodonEntdeckt, sonder: '🦈 kein Dino' },
    { d: FLUGSAURIER, sterne: null, frei: true, sonder: '🦅 dein Flugsaurier' }];
  karten.forEach(({ d, sterne, frei, sonder }) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `karte${sonder ? ' sonder' : ''}`;
    if (frei) {
      const im = document.createElement('img'); im.src = bildVon(d.id); im.alt = ''; b.appendChild(im);
      const n = document.createElement('b'); n.textContent = d.name; b.appendChild(n);
      const s = document.createElement('small'); s.textContent = sonder || '⭐'.repeat(sterne || 0) + '☆'.repeat(3 - (sterne || 0)) + abzeichenKurz(d); b.appendChild(s);
      b.addEventListener('click', () => zeigeSteckbrief(d));
      b.setAttribute('aria-label', `${d.name} – Steckbrief`);
    } else {
      const f = document.createElement('div'); f.className = 'fragez'; f.textContent = '❓'; b.appendChild(f);
      const n = document.createElement('b'); n.textContent = sonder ? 'Überraschung im Meer' : '???'; b.appendChild(n);
      /* Baby oder Fossilien schon gefunden, den Dino aber noch nicht: das zeigt die Karte schon */
      const ab = sonder ? '' : abzeichenKurz(d).trim();
      if (ab) { const s = document.createElement('small'); s.textContent = ab; b.appendChild(s); }
      b.disabled = true; b.setAttribute('aria-label', 'noch nicht entdeckt');
    }
    liste.appendChild(b);
  });
  const n = Object.keys(album.dinos).length;
  const bern = album.bernstein ? ` · 🟠 ${album.bernstein} Bernstein${album.muecke ? ' (einer mit Mücke 🦟)' : ''}` : '';
  $('album-info').textContent = (n ? `Du hast ${n} von ${DINOS.length} Dinos entdeckt. Tipp auf eine Karte für den Steckbrief.` : 'Noch leer! Flieg über die Dinos auf der Insel, dann kommen sie in dein Album.') + bern;
  kit.show('album');
}
/* ---------- Album-Sterne: entdeckt · Quiz ohne Fehler · alle Fragearten richtig beantwortet ---------- */
function sterneVon(d) {
  if (album.dinos[d.id] == null) return { n: 0, ohne: false, hat: 0, alle: 0 };
  const alle = [...new Set([...verfuegbareTypen(d), 'karte'])];
  const hat = (album.typen[d.id] || []).filter((t) => alle.includes(t)).length;
  const ohne = album.dinos[d.id] >= 3;
  return { n: 1 + (ohne ? 1 : 0) + (hat >= alle.length ? 1 : 0), ohne, hat, alle: alle.length };
}
const abzeichenKurz = (d) => (album.babys[d.id] ? ' 🐣' : '') + (album.fossilien[d.id] ? ` 🦴${album.fossilien[d.id]}` : '');

/* ---------- Ausgraben: Sand wegwischen (Finger/Maus) oder Pinsel-Knopf (Tastatur, kleine Hände) ---------- */
let G = null;
const FUND_ARTIKEL = { Zahn: 'einen', Kralle: 'eine', Schädel: 'einen' };
function starteGraben({ i, dino }) {
  const d = DINOS.find((x) => x.id === dino);
  const teil = Math.min(FOSSIL_TEILE.length - 1, album.fossilien[dino] || 0);
  G = { i, d, teil, fertig: false, letzt: null, messUhr: 0 };
  setPhase('graben');
  $('graben-titel').textContent = `⛏️ Ausgrabung · Fossil ${teil + 1} von ${FOSSIL_TEILE.length}`;
  $('graben-text').textContent = 'Hier liegt etwas im Sand!';
  $('graben-info').textContent = 'Wisch den Sand mit dem Finger weg – oder tipp auf den Pinsel.';
  $('graben-sand').classList.remove('weg');
  document.querySelector('[data-action="pinsel"]').hidden = false;
  document.querySelector('[data-action="graben-weiter"]').hidden = true;
  kit.show('graben');
  ton.entdeckt();
  requestAnimationFrame(() => { zeichneFossil(FOSSIL_TEILE[teil]); sandAuftragen(); });
}
function grabGroesse(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
  return { W: cv.width, H: cv.height, c: cv.getContext('2d', { willReadFrequently: cv.id === 'graben-sand' }) };
}
function zeichneFossil(teil) {
  const { W, H, c } = grabGroesse($('graben-bild'));
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9b7650'); g.addColorStop(1, '#6e5038');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(60,40,25,${0.15 + (k % 3) * 0.08})`; c.beginPath(); c.ellipse((k * 97) % W, (k * 53) % H, 6 + (k % 5) * 4, 4 + (k % 3) * 3, k, 0, 6.28); c.fill(); }
  c.save(); c.translate(W / 2, H / 2); const s = Math.min(W, H) / 300; c.scale(s, s);
  c.fillStyle = '#f2e7c9'; c.strokeStyle = '#a88f62'; c.lineWidth = 6; c.lineJoin = 'round';
  c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
  c.beginPath();
  if (teil === 'Zahn') {
    c.moveTo(-45, 95); c.quadraticCurveTo(-60, 0, 10, -110); c.quadraticCurveTo(0, -20, 45, 95); c.closePath();
  } else if (teil === 'Kralle') {
    c.moveTo(-90, 70); c.quadraticCurveTo(-60, -110, 90, -80); c.quadraticCurveTo(-20, -60, -40, 80); c.closePath();
  } else {
    c.moveTo(-130, 10); c.quadraticCurveTo(-110, -70, 10, -75); c.quadraticCurveTo(110, -70, 130, -10);
    c.lineTo(125, 30); c.quadraticCurveTo(20, 55, -120, 40); c.closePath();
  }
  c.fill(); c.shadowColor = 'transparent'; c.stroke();
  c.strokeStyle = '#b8a274'; c.lineWidth = 3;
  if (teil === 'Zahn') for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(18 + k * 4, -60 + k * 25); c.lineTo(28 + k * 4, -55 + k * 25); c.stroke(); }
  if (teil === 'Schädel') {
    c.fillStyle = '#6e5038'; c.beginPath(); c.ellipse(60, -30, 18, 14, 0, 0, 6.28); c.fill();
    c.beginPath(); c.ellipse(-5, -25, 26, 18, 0, 0, 6.28); c.fill();
    c.fillStyle = '#f2e7c9'; for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(-100 + k * 26, 38); c.lineTo(-92 + k * 26, 58); c.lineTo(-84 + k * 26, 38); c.fill(); }
  }
  c.restore();
}
function sandAuftragen() {
  const { W, H, c } = grabGroesse($('graben-sand'));
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f0d9a2'); g.addColorStop(1, '#ddb978');
  c.globalCompositeOperation = 'source-over'; c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let k = 0; k < 900; k++) { c.fillStyle = k % 2 ? 'rgba(180,140,80,.35)' : 'rgba(255,245,215,.5)'; c.fillRect((k * 7919) % W, (k * 104729) % H, 2 + (k % 3), 2 + (k % 2)); }
}
function wischen(x, y, r) {
  const cv = $('graben-sand'), c = cv.getContext('2d', { willReadFrequently: true });
  c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  if (G.letzt) { c.lineWidth = r * 2; c.lineCap = 'round'; c.moveTo(G.letzt.x, G.letzt.y); c.lineTo(x, y); c.stroke(); }
  c.arc(x, y, r, 0, 6.28); c.fill();
}
function grabMessen() {
  if (!G || G.fertig) return;
  const cv = $('graben-sand'), c = cv.getContext('2d', { willReadFrequently: true });
  const d = c.getImageData(0, 0, cv.width, cv.height).data;
  let frei = 0, n = 0;
  for (let y = 0; y < 18; y++) for (let x = 0; x < 24; x++) { n++; if (d[(Math.floor((y + 0.5) / 18 * cv.height) * cv.width + Math.floor((x + 0.5) / 24 * cv.width)) * 4 + 3] < 40) frei++; }
  if (frei / n > 0.6) grabFertig();
}
function grabFertig() {
  G.fertig = true;
  $('graben-sand').classList.add('weg');
  const teil = FOSSIL_TEILE[G.teil], n = Math.min(FOSSIL_TEILE.length, (album.fossilien[G.d.id] || 0) + 1);
  album.fossilien[G.d.id] = n; speichereAlbum();
  sammeln.gegraben(G.i);
  S.stand.fossil = true; pruefeAuftrag();
  $('graben-text').textContent = `🎉 Du hast ${FUND_ARTIKEL[teil]} ${teil} vom ${G.d.name} gefunden!`;
  $('graben-info').textContent = n >= FOSSIL_TEILE.length ? '🦴🦴🦴 Das Skelett ist komplett! Schau in dein Album.' : `🦴 ${n} von ${FOSSIL_TEILE.length} Fossilien – das nächste liegt beim nächsten Besuch hier.`;
  document.querySelector('[data-action="pinsel"]').hidden = true;
  const w = document.querySelector('[data-action="graben-weiter"]'); w.hidden = false;
  ton.gewonnen();
}
{
  const cv = $('graben-sand');
  const punkt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }; };
  cv.addEventListener('pointerdown', (e) => { if (!G || G.fertig) return; G.zieht = true; G.letzt = null; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } const p = punkt(e); wischen(p.x, p.y, cv.width * 0.07); G.letzt = p; });
  cv.addEventListener('pointermove', (e) => {
    if (!G || G.fertig || !G.zieht) return;
    const p = punkt(e); wischen(p.x, p.y, cv.width * 0.07); G.letzt = p;
    const jetzt = performance.now(); if (jetzt - G.messUhr > 150) { G.messUhr = jetzt; grabMessen(); }
  });
  const los = () => { if (G) { G.zieht = false; G.letzt = null; grabMessen(); } };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => cv.addEventListener(n, los));
}
function pinsel() {
  if (!G || G.fertig) return;
  const cv = $('graben-sand');
  for (let k = 0; k < 7; k++) { G.letzt = null; wischen(Math.random() * cv.width, Math.random() * cv.height, cv.width * 0.13); }
  G.pinsel = (G.pinsel || 0) + 1;
  if (G.pinsel >= 4) grabFertig(); else grabMessen();
}
function grabenWeiter() { G = null; kit.show(null); setPhase('flug'); }

/* ---------- Nest & Museum (zwischen den Runden): Museum, Zeitstrahl, Laden ---------- */
let nestVon = 'start', nestTab = 'museum';
const ZEIT_INFO = { trias: { icon: '🦎', jahre: 'vor 252 bis 201 Millionen Jahren', farbe: '#c2763a' }, jura: { icon: '🌴', jahre: 'vor 201 bis 145 Millionen Jahren', farbe: '#3d9a5a' }, kreide: { icon: '🌸', jahre: 'vor 145 bis 66 Millionen Jahren', farbe: '#c95ca8' } };
function zeigeNest(tab = nestTab) {
  nestTab = tab;
  setPhase('menu');
  document.querySelectorAll('[data-nest-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.nestTab === tab)));
  const box = $('nest-inhalt'); box.innerHTML = '';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  if (tab === 'museum') {
    const summe = SKELETT_DINOS.reduce((n, id) => n + Math.min(FOSSIL_TEILE.length, album.fossilien[id] || 0), 0);
    box.appendChild(el('p', 'nest-info', `🦴 ${summe} von ${SKELETT_DINOS.length * FOSSIL_TEILE.length} Fossilien. Grab an den Skeletten auf der Insel (⛏️) – mit jedem Fund wächst ein Skelett.`));
    const g = el('div', 'museum');
    SKELETT_DINOS.forEach((id) => {
      const d = DINOS.find((x) => x.id === id), n = Math.min(FOSSIL_TEILE.length, album.fossilien[id] || 0);
      const k = el('div', `museum-karte${n >= FOSSIL_TEILE.length ? ' komplett' : ''}`);
      if (n) {
        const im = el('img'); im.src = bildVon(id, true); im.alt = `Skelett von ${d.name}`;
        im.style.clipPath = `inset(0 ${Math.round(100 - 100 * n / FOSSIL_TEILE.length)}% 0 0)`;   // wächst von links mit jedem Fossil
        k.appendChild(im); k.appendChild(el('b', '', d.name));
      } else { k.appendChild(el('div', 'leer', '❓')); k.appendChild(el('b', '', 'noch leer')); }
      k.appendChild(el('small', '', n >= FOSSIL_TEILE.length ? '🦴 komplett!' : `🦴 ${n}/${FOSSIL_TEILE.length}`));
      g.appendChild(k);
    });
    box.appendChild(g);
  } else if (tab === 'zeit') {
    box.appendChild(el('p', 'nest-info', 'Wann haben deine Dinos gelebt? Tipp auf einen Dino für seinen Steckbrief.'));
    const z = el('div', 'zeitstrahl');
    ['trias', 'jura', 'kreide'].forEach((t, i) => {
      if (i) z.appendChild(el('div', 'zeit-pfeil', '⬇ später'));
      const sec = el('section', 'zeitalter'); sec.style.setProperty('--farbe', ZEIT_INFO[t].farbe);
      sec.appendChild(el('h3', '', `${ZEIT_INFO[t].icon} ${ZEITALTER[t].name}${t === 'trias' ? '' : 'zeit'}`));
      sec.appendChild(el('p', '', ZEIT_INFO[t].jahre));
      const reihe = el('div', 'reihe');
      DINOS.filter((d) => d.zeit === t).forEach((d) => {
        const b = el('button'); b.type = 'button';
        if (album.dinos[d.id] != null) {
          const im = el('img'); im.src = bildVon(d.id); im.alt = ''; b.appendChild(im); b.appendChild(el('span', '', d.name));
          b.addEventListener('click', () => zeigeSteckbrief(d, { zurueck: 'nest' }));
        } else { b.textContent = '❓'; b.disabled = true; b.setAttribute('aria-label', 'noch nicht entdeckt'); }
        reihe.appendChild(b);
      });
      sec.appendChild(reihe); z.appendChild(sec);
    });
    box.appendChild(z);
  } else {
    const l = el('div', 'laden');
    const kopf = el('div', 'laden-kopf');
    const im = el('img'); im.src = bildVon('pteranodon'); im.alt = 'Dein Flugsaurier'; kopf.appendChild(im);
    kopf.appendChild(el('div', 'guthaben', `🟠 ${guthaben(album)}`));
    l.appendChild(kopf);
    l.appendChild(el('p', 'nest-info', 'Bernstein sammelst du im Flug. Kaufe Farben und Hüte für deinen Flugsaurier und Deko fürs Nest.'));
    const st = stilVon(album);
    [['farbe', '🎨 Farbe'], ['hut', '🎩 Hut'], ['deko', '🪺 Nest-Deko']].forEach(([art, titel]) => {
      l.appendChild(el('h3', '', titel));
      const reihe = el('div', 'laden-reihe');
      ARTIKEL.filter((a) => a.art === art).forEach((a) => {
        const besitzt = hat(album, a.id), an = art === 'farbe' ? st.farbe === a.id : art === 'hut' ? st.hut === a.id : st.deko.includes(a.id);
        const b = el('button', `${an ? 'an' : ''}${!besitzt && guthaben(album) < a.preis ? ' zu-teuer' : ''}`); b.type = 'button';
        b.appendChild(el('span', 'em', a.emoji)); b.appendChild(el('span', 'nm', a.name));
        b.appendChild(el('span', 'pr', an ? '✓ an' : besitzt ? 'anziehen' : `🟠 ${a.preis}`));
        b.setAttribute('aria-pressed', String(an));
        b.dataset.artikel = a.id;
        b.addEventListener('click', () => {
          const neuGekauft = !besitzt;
          const r = waehle(album, a.id);
          if (!r.ok) { kit.toast(r.text, 2600); ton.falsch(); return; }
          speichereAlbum(); setzeStil();
          if (neuGekauft) { ton.bernstein(); kit.toast(`Gekauft: ${r.text}!`, 2200); } else ton.fakt();
          zeigeNest('laden');
        });
        reihe.appendChild(b);
      });
      l.appendChild(reihe);
    });
    box.appendChild(l);
  }
  kit.show('nest');
}

let albumVon = 'start';
function albumZurueck() {
  ton.stillSprechen();
  /* aus dem Flug geöffnet: weiterfliegen (die Vulkan-Uhr stand solange still) */
  if (albumVon === 'flug') { kit.show(null); setPhase('flug'); return; }
  setPhase(albumVon === 'ende' ? 'ende' : 'menu');
  kit.show(albumVon);
}
async function zeigeStart() {
  setPhase('menu');
  zeigeStufeImStart();
  kit.show('start');
  try {
    const liste = await storage.getScores();
    const best = liste.filter((s) => (s.variant || 'kl12') === (album.stufe || 'kl12')).reduce((m, s) => Math.max(m, s.points || 0), 0);   // Rekord je Stufe
    $('rekord').textContent = best ? `🏅 Dein Rekord: ${best} Punkte` : '';
  } catch { /* ohne Rekord */ }
}

/* ---------- Knöpfe ---------- */
const knopf = (a, fn) => document.querySelectorAll(`[data-action="${a}"]`).forEach((b) => b.addEventListener('click', fn));
knopf('start', starten);
knopf('nest', () => { nestVon = S.phase === 'ende' ? 'ende' : 'start'; zeigeNest(); });
knopf('nest-zurueck', () => { if (nestVon === 'ende') { setPhase('ende'); kit.show('ende'); } else zeigeStart(); });
document.querySelectorAll('[data-nest-tab]').forEach((b) => b.addEventListener('click', () => zeigeNest(b.dataset.nestTab)));
knopf('auftrag-los', auftragLos);
knopf('auftrag-zeigen', () => { if (S.phase === 'flug') { ton.stillSprechen(); zeigeAuftrag(false); } });
knopf('stufe-aendern', () => zeigeStufe('menu'));
document.querySelectorAll('[data-stufe]').forEach((b) => b.addEventListener('click', () => waehleStufe(b.dataset.stufe)));
knopf('nochmal', starten);
knopf('album', () => { albumVon = S.phase === 'ende' ? 'ende' : 'start'; zeigeAlbum(); });
/* Album-Knopf oben links im Flug */
knopf('album-flug', () => { if (S.phase !== 'flug') return; albumVon = 'flug'; ton.stillSprechen(); zeigeAlbum(); });
knopf('album-zurueck', albumZurueck);
knopf('weiter', naechsteFrage);
knopf('vorlesen', () => { if (Q) ton.sprich(sprichFrage(Q.fragen[Q.i])); });
/* Tasten 1, 2, 3 wählen eine Antwort (Computer) */
addEventListener('keydown', (e) => {
  if (S.phase !== 'quiz' || !Q || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = Number(e.key);
  const b = $('antworten').children[k - 1];
  if (k >= 1 && b && !b.disabled) { e.preventDefault(); b.click(); }
});
knopf('vorlesen-steck', () => ton.sprich(steckText));
knopf('steck-weiter', steckWeiter);
knopf('finale-weiter', () => { if (S.phase === 'finale') zeigeEnde(); });
knopf('pinsel', pinsel);
knopf('graben-weiter', grabenWeiter);
input.on('aktion', () => { if (S.phase === 'menu' && !document.querySelector('[data-screen="start"]').hidden) starten(); });

/* ---------- Zugang für den Durchspiel-Test (tools/spieltests/dino-vulcano.js) ---------- */
window.SPIEL = {
  dinos: DINOS.map((d) => d.id), loop, schnell: false,
  state: () => ({ phase: S.phase, punkte: S.punkte, perfekt: S.perfekt, zeit: S.zeit, stufe: stufe(), erledigt: S.erledigt.size, yaw: P.yaw, x: P.x, y: P.y, z: P.z, ausgang: S.ausgang }),
  quiz: () => Q && { id: Q.d.id, i: Q.i, fragen: Q.fragen.map((f) => ({ typ: f.typ, t: f.t, r: f.r, e: f.e, n: f.antworten.length })) },
  /* Flugsaurier über einen Dino setzen – im nächsten Bild startet sein Quiz */
  zuDino(id) { const z = dinos.find((x) => x.d.id === id); P.x = z.x; P.z = z.z; },
  /* Flugsaurier ein Stück vor einen Dino setzen, mit Blick auf ihn (Fotos, Vorschaubild) */
  vorDino(id, abstand = 22) { const z = dinos.find((x) => x.d.id === id); const a = Math.random() * 6.28; P.x = z.x + Math.cos(a) * abstand; P.z = z.z + Math.sin(a) * abstand; P.yaw = Math.atan2(z.x - P.x, -(z.z - P.z)); P.turn = 0; camPos.set(P.x - Math.sin(P.yaw) * 9, P.y + 5.8, P.z + Math.cos(P.yaw) * 9); },
  offen: () => dinos.filter((z) => !S.erledigt.has(z.d.id)).map((z) => z.d.id),
  /* an einen Ort setzen und dorthin schauen (Fotos der Überraschungen) */
  nach(x, z, zx, zz) { P.x = x; P.z = z; P.yaw = Math.atan2(zx - x, -(zz - z)); P.turn = 0; camPos.set(P.x - Math.sin(P.yaw) * 9, P.y + 5.8, P.z + Math.cos(P.yaw) * 9); },
  orte: () => extra && extra.orte,
  abenteuer: () => abenteuer && { ...abenteuer.stand(), orte: abenteuer.orte },
  sammeln: () => sammeln && { ...sammeln.stand(), orte: { bernstein: sammeln.orte.bernstein, ei: sammeln.orte.ei, skelette: sammeln.orte.skelette } },
  zeitVor(s) { S.zeit = Math.min(RUNDE - 0.01, S.zeit + s); },
  album: () => album,
  stil: () => ({ ...stilVon(album), guthaben: guthaben(album), modellKinder: ptero.model.group.children.length }),
  /* nur für den Test: Bernstein gutschreiben */
  bernsteinGeben(n) { album.bernstein += n; speichereAlbum(); },
  auftrag: () => S.auftrag && { ziele: S.auftrag.ziele.map((z) => ({ ...z, wert: fortschritt(z, S.stand), fertig: S.erfuellt.has(z.id) })), fertig: !!S.auftragFertig },
  /* nur für den Test: festen Auftrag setzen, z. B. [{ art: 'ohneFehler', n: 3 }, { art: 'essen', essen: 'pflanzen', n: 1 }, { art: 'ei', n: 1 }] */
  auftragSetzen(ziele) { S.auftrag = { ziele: ziele.map((z, i) => ({ ...z, id: i, ...zielText(z) })) }; S.erfuellt = new Set(); zeigeHud(); },
  info: (id) => { const d = DINOS.find((x) => x.id === id); return d && { essen: d.essen, zeit: d.zeit, laenge: d.laenge }; },
  /* Detailstufe lesen oder setzen (0 = volle Qualität … 2 = einfachste) – setzen für Tests mit echtem Zeichnen */
  quality: (st) => { if (quality && st != null) quality.set(st); return quality && quality.stufe; },
};

/* ---------- Start ---------- */
ladeAlbum();
if (!THREE) $('loading').textContent = 'Das Spiel konnte nicht geladen werden. Bitte lade die Seite neu.';
else {
  try { baueSzene(); } catch (e) {
    $('loading').textContent = 'Dein Browser kann leider kein 3D (WebGL). Bitte probiere einen anderen Browser.';
    throw e;
  }
  /* Kamera sofort hinter den Flugsaurier */
  neueRunde();
  camPos.set(P.x - Math.sin(P.yaw) * 9.5, P.y + 4.6, P.z + Math.cos(P.yaw) * 9.5); camLook.set(P.x, P.y, P.z);
  fertig = true;
  $('loading').hidden = true;
  zeigeStart();
  loop.start();
}
