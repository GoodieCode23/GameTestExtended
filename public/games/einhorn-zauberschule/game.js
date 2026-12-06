/* Einhorn Zauberschule – Lernspiel für die 1. Klasse: Das Einhorn galoppiert über die Zuckerwatte-Strecke, sammelt
   Süßes und Regenbogen-Portale – und läuft durch Zauber-Tore. Über jeder der drei Spuren steht eine Antwort,
   das Kind wechselt in die Spur der richtigen. Lernen ist so Teil der Bewegung, ohne Quiz-Fenster.
   Regeln: docs/GAME_STANDARD.md · Briefing und Entscheidungen: readme.md

   Fächer (lernen.js): 🔢 Zahlen – Mengen bis 5 oder 10 · 🔤 Buchstaben – Anlaute (nur Buchstaben, die das Kind kennt)
   Bausteine aus ../shared/einhorn/ (wie Einhorn Regenbogen): Welt, Einhorn, Dinge, Glitzer, Ton, Jubel, Design.
   Eigenes: tor.js (Zauber-Tor mit drei Tafeln), lernen.js (Aufgaben, Wiederholung, Tafeln malen).

   Ablauf einer Runde: 3-2-1-Los → galoppieren → 6 Zauber-Tore → Finale (≈ 36 s) → Ritt zum Märchenschloss (das Schloss
     vom Horizont kommt näher, das Einhorn reitet durchs leuchtende Tor hinein) → Ende mit Sternen.
     Zauber-Tor: Es kommt näher, das Einhorn bleibt stehen, ruhige Nachdenk-Musik, die Frage wird vorgelesen (oben auch
     als Text und Bild). Das Einhorn wartet, bis das Kind auf eine Tafel tippt (Computer: Klick, oder ← → und
     Leertaste, oder 1 2 3) – kein Zeitdruck. Dann galoppiert es durch das gewählte Tor.
     Nach jedem Tor 7 s ohne Sachen auf der Strecke. Jede gelöste Aufgabe hebt die Zauber-Stufe (mehr Glitzer,
     Funken-Hufe, Regenbogen-Spur, Sternen-Regen, Dauer-Magnet, schnellere und vollere Musik).
     Richtig: +100 (im 2. Versuch +50), ein Streifen der Regenbogen-Leiste (7 Streifen = Regenbogen-Turbo).
     Falsch: freundlicher Hinweis, dieselbe Frage kommt gleich nochmal (andere Reihenfolge). Beim zweiten Mal falsch
     zeigt das Spiel die Lösung, und die Aufgabe kommt in späteren Runden öfter.
     Schlamm: ausrutschen, kurz langsamer, −20 Punkte – keine Herzen, kein vorzeitiges Ende.
   Bestenliste: Punkte (mehr ist besser), je Fach eine Liste. Spielstand (saveKey einhorn_zauberschule_v1):
     Fach, Zahlenraum, gewählte Buchstaben, Runden, Lernkartei (wissen) je Fach, Glitzersteine. */
import { startKit, createLoop, createQuality, createSpeech } from '../shared/kit/kit.js';
import { baueWelt, SPUR } from '../shared/einhorn/welt.js';
import { baueEinhorn } from '../shared/einhorn/einhorn.js';
import { ARTEN, baueDinge } from '../shared/einhorn/dinge.js';
import { baueBand, baueFunken } from '../shared/einhorn/funken.js';
import { REGENBOGEN, blasenMaterial } from '../shared/einhorn/bau.js';
import { weich } from '../shared/einhorn/texturen.js';
import { createTon } from '../shared/einhorn/ton.js';
import { banner, flieg, huepfen, konfetti, platsch, plus } from '../shared/einhorn/jubel.js';
import { baueTor } from './tor.js';
import { ALLE_BUCHSTABEN, START_BUCHSTABEN, neueAufgabe, maleInhalt } from './lernen.js';

const THREE = window.THREE;
const $ = (id) => document.getElementById(id);
const TORE = 6, SPAWN_Z = -120, TURBO_DAUER = 6, MAGNET_DAUER = 7;
const TOR_START = -95, TOR_HALT = -14, RUHE_NACH_TOR = 7, FINALE = 36, FINALE_RUHE = 7;
/* Abschnitte zwischen zwei Toren (räumlich geplant – neue Sachen entstehen weit hinten und brauchen ≈ 10 s bis zum Einhorn):
   - sobald das Einhorn zum Tor losläuft, entstehen die ersten Sachen FREI_HINTER_TOR Einheiten hinter dem Tor
     → nach dem Durchlaufen ≈ 7 s freier Galopp, dann kommen sie an
   - Sammel-Phase: SAMMELN Einheiten lang neue Sachen (≈ 13 s Sachen am Einhorn)
   - die letzten FREI_VOR_TOR Einheiten vor dem nächsten Tor kommt nichts mehr → rund ums Tor alles frei */
const SAMMELN = [115, 135], FREI_VOR_TOR = 58, FREI_HINTER_TOR = 70;
/* gemütliches Tempo (wie „Einfach“ bei Einhorn Regenbogen), wird über die Runde etwas schneller.
   In der Sammel-Phase dicht: viele Sachen, Schlamm, Portale, Magnete, Seifenblasen, Cupcakes */
const LAUF = { v0: 9.5, v1: 11.5, luecke: [5, 9], portalAbstand: 65,
  muster: { reihe: 2.4, bogen: 1.8, schlamm: 2.6, sprung: 1, leckerei: 2.6, schatz: 0.9, kraft: 1.4, doppel: 0, slalom: 0 } };
/* Finale nach dem letzten Tor: noch dichter und schneller */
const FIN = { luecke: [3, 6], portalAbstand: 40, tempo: 1.12,
  muster: { reihe: 2, bogen: 2, schlamm: 2.4, sprung: 1.4, leckerei: 2.6, schatz: 1.4, kraft: 1.4, doppel: 1.2, slalom: 1 } };
const FAECHER = { mathe: 'Zahlen', deutsch: 'Buchstaben' };
/* Zauber-Stufen: jede gelöste Aufgabe schaltet etwas frei */
const STUFEN = [null,
  { name: 'Glitzer-Schweif', text: 'Dein Schweif funkelt in allen Farben!' },
  { name: 'Funken-Hufe', text: 'Bei jedem Schritt sprühen Funken!' },
  { name: 'Regenbogen-Spur', text: 'Hinter dir leuchtet ein Regenbogen!' },
  { name: 'Sternen-Regen', text: 'Jetzt regnet es Sterne!' },
  { name: 'Zauber-Magnet', text: 'Alles fliegt von selbst zu dir!' },
  { name: 'Regenbogen-Zauber', text: 'Du kannst alles!' },
];
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const mobil = matchMedia('(pointer: coarse)').matches;
const TEST_SCHNELL = () => !!(window.SPIEL && window.SPIEL.schnell);   // nur der Durchspiel-Test setzt das

/* ---------- Kit ---------- */
const ton = createTon();
const sprache = createSpeech();
let stumm = false;
const kit = startKit({
  key: 'einhorn-zauberschule', orientation: 'any', saveKey: 'einhorn_zauberschule_v1',
  pause: () => { loop.pause(); ton.suspend(); sprache.pause(); },
  resume: () => { loop.resume(); ton.resume(); sprache.resume(); },
  sound: { setMuted: (m) => { stumm = m; ton.setMuted(m); if (m) sprache.stop(); } },
  pauseButtons: [{ label: '📚 Anderes Fach', action: () => zeigeStart() }],
});
const { input, storage } = kit;

/* ---------- Spielstand ---------- */
let stand = { fach: 'mathe', raum: 5, buchstaben: [...START_BUCHSTABEN], runden: 0, diamanten: 0, wissen: { mathe: {}, deutsch: {} } };
{
  const s = storage.loadProgress();
  if (s && typeof s === 'object') {
    stand = {
      fach: FAECHER[s.fach] ? s.fach : 'mathe', raum: s.raum === 10 ? 10 : 5,
      buchstaben: Array.isArray(s.buchstaben) && s.buchstaben.filter((b) => ALLE_BUCHSTABEN.includes(b)).length >= 3 ? s.buchstaben.filter((b) => ALLE_BUCHSTABEN.includes(b)) : [...START_BUCHSTABEN],
      runden: s.runden || 0, diamanten: s.diamanten || 0,
      wissen: { mathe: { ...(s.wissen && s.wissen.mathe) }, deutsch: { ...(s.wissen && s.wissen.deutsch) } },
    };
  }
}
const speichern = () => storage.saveProgress(stand);

/* ---------- Zustand ---------- */
const S = {
  phase: 'laden',          // laden | menu | zaehlen | lauf | ziel | ende
  ausgang: null, uhr: 0, t: 0, punkte: 0, anzeige: 0, maxMoeglich: 0,
  v: 3, bremse: 1, abstand: 0, seitPortal: 0,
  turbo: 0, magnet: 0, schild: false, bogen: 0, serie: 0, portale: 0, schlammTreffer: 0,
  sammelSerie: 0, letztesSammeln: -9, unverwundbar: 0, rutsch: 0, dreck: 0, wackeln: 0,
  gesammelt: {}, zaehler: 0, zielZeit: 0, kam: 0, rekord: 0, glitzer: 0, huf: 0, horn: 0, versatz: 0,
  /* Zauber-Tore */
  tor: null, bisTor: 0, erledigt: 0, gleich: 0, geloest: 0, ergebnisse: [], wiederholung: null, zuletzt: null, frageZu: -1,
  ruhe: 0, finale: -1, turboWartet: false, spawnVersatz: 0,
};
const E = { spur: 0, x: 0, y: 0, vy: 0, kipp: 0, flug: 0, puffer: 0 };

let renderer, scene, camera, welt, einhorn, dinge, funken, matsch, band, quality, schatten, tor;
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
  tor = baueTor(scene, renderer);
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
    /* hochkant: alle drei Spuren und die Tafeln der Tore sichtbar */
    basisFov = THREE.MathUtils.clamp((2 * Math.atan(3.6 / 9.6 / a) * 180) / Math.PI, 50, 82);
    KAM = { y: 4.6, z: 8.6, blickY: 1.3, blickZ: -9, front: 6.4 };
  } else {
    basisFov = a < 1.3 ? 60 : 54;
    KAM = a > 1.9 ? { y: 4.0, z: 7.8, blickY: 1.4, blickZ: -10, front: 4.9 } : { y: 3.8, z: 7.2, blickY: 1.4, blickZ: -10, front: 4.7 };
  }
  camera.fov = basisFov;
  camera.updateProjectionMatrix();
  const ph = h * renderer.getPixelRatio();
  funken.skalieren(ph, basisFov); matsch.skalieren(ph, basisFov);
  if (loop) loop.renderOnce();
}

/* ---------- Muster auf der Strecke (wie Einhorn Regenbogen, ohne doppelte Schlammlöcher) ---------- */
const zufall = (a, b) => a + Math.random() * (b - a);
const spurZufall = () => Math.floor(Math.random() * 3) - 1;
function setze(art, spur, dz = 0, y) {
  const o = dinge.neu(art, spur * SPUR, SPAWN_Z + S.spawnVersatz - dz, y);
  if (o && ARTEN[art].punkte > 0) S.maxMoeglich += ARTEN[art].punkte;
  return o;
}
const andere = (spur) => [-1, 0, 1].filter((s) => s !== spur);
const MUSTER = {
  reihe() { const s = spurZufall(), n = 5 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) setze(i === n - 1 && Math.random() < 0.4 ? 'stern' : 'herz', s, i * 2.6); return n * 2.6; },
  bogen() { const a = spurZufall(), b = a === 0 ? (Math.random() < 0.5 ? -1 : 1) : -a; const m = Math.round((a + b) / 2); [a, a, a, m, m, m, b, b, b].forEach((s, i) => setze('herz', s, i * 2.4)); return 9 * 2.4; },
  portal() { const s = spurZufall(); setze('stern', s, 0); setze('stern', s, 2.6); setze('stern', s, 5.2); setze('portal', s, 10); S.seitPortal = 0; return 11; },
  schlamm() { const s = spurZufall(), [a, b] = andere(s); setze('schlamm', s, 0); const frei = Math.random() < 0.5 ? a : b; setze('herz', frei, -2.6); setze('herz', frei, 0); setze('herz', frei, 2.6); return 4; },
  sprung() { const s = spurZufall(); setze('schlamm', s, 0); for (let i = 0; i < 5; i++) { const d = -4 + i * 2; setze('stern', s, d + 0.5, 1.0 + 1.5 * (1 - (d / 4.5) ** 2)); } return 6; },
  leckerei() { const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) setze(['cupcake', 'lolli', 'stern'][Math.floor(Math.random() * 3)], spurZufall(), i * 4.5); return n * 4.5; },
  schatz() { const s = spurZufall(); if (Math.random() < 0.25) { for (let i = 0; i < 4; i++) setze('herz', s, i * 2.6); setze('krone', s, 4 * 2.6); return 12; } setze('diamant', s, 0); return 3; },
  kraft() { if (S.magnet > 0 || S.schild || S.turbo > 0) return MUSTER.leckerei(); setze(Math.random() < 0.5 ? 'magnet' : 'blase', spurZufall(), 0); return 3; },
  regen() { for (let i = 0; i < 4; i++) for (const s of [-1, 0, 1]) setze(i % 2 ? 'stern' : 'herz', s, i * 2.4, 2.3); return 10; },
  /* zwei Schlammlöcher, eine Spur frei – mit Leckerei als Belohnung */
  doppel() { const frei = spurZufall(); for (const s of andere(frei)) setze('schlamm', s, 0); setze(Math.random() < 0.5 ? 'cupcake' : 'lolli', frei, 0); return 4; },
  /* Schlamm im Zickzack, Herzen in der freien Spur */
  slalom() { let s = spurZufall(); for (let i = 0; i < 3; i++) { setze('schlamm', s, i * 9); const f = andere(s)[Math.floor(Math.random() * 2)]; setze('herz', f, i * 9); s = f === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0; } return 22; },
};
function muster() {
  if (S.turbo > 1) return MUSTER.regen();
  if (S.t < 3) return MUSTER.reihe();
  const L = S.finale > 0 ? FIN : LAUF;
  if (S.seitPortal > L.portalAbstand) return MUSTER.portal();
  /* je höher die Zauber-Stufe, desto mehr Leckereien, Schätze, Sternen-Regen und ab Stufe 2 auch Doppel-Schlamm */
  const st = S.finale > 0 ? 6 : S.geloest;
  const w = { ...L.muster, leckerei: L.muster.leckerei + st * 0.3, schatz: L.muster.schatz + st * 0.25, regen: st >= 4 ? 0.4 + (st - 4) * 0.4 : 0 };
  if (S.finale <= 0 && st >= 2) w.doppel = 0.5 + (st - 2) * 0.2;
  let summe = 0;
  for (const k in w) summe += w[k];
  let r = Math.random() * summe;
  for (const k in w) { r -= w[k]; if (r <= 0) return MUSTER[k](); }
  return MUSTER.reihe();
}

/* ---------- Steuerung ---------- */
const laeuft = () => S.phase === 'lauf' || S.phase === 'ziel';
const amTor = () => S.tor && S.tor.phase === 'frage';
function wechsle(r) {
  if (!laeuft() || kit.paused) return;
  if (S.tor && S.tor.phase === 'los') return;   // auf dem Weg durchs Tor bleibt die Wahl
  const neu = Math.max(-1, Math.min(1, E.spur + r));
  if (neu !== E.spur) { E.spur = neu; ton.spur(); if (amTor()) tor.markiere(E.spur + 1); }
}
function springen() {
  if (!laeuft() || kit.paused) return;
  if (amTor()) { waehle(E.spur + 1); return; }   // am Tor: Leertaste/▲ = „durch dieses Tor“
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

/* Wischen und Tippen auf der Szene: links/rechts wischen = Spur, hoch = springen, kurz tippen = Spur zur Seite */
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
  if (e.pointerId === zeiger.id && !zeiger.fertig && performance.now() - zeiger.t < 400) {
    if (amTor()) tippeTor(e.clientX, e.clientY);
    else wechsle(e.clientX < innerWidth / 2 ? -1 : 1);
  }
  zeiger.id = null;
});
/* am Tor: 1, 2, 3 wählen direkt */
addEventListener('keydown', (e) => { if (amTor() && !kit.paused && /^Digit[123]$/.test(e.code)) waehle(Number(e.code.slice(5)) - 1); });
gl.addEventListener('pointercancel', () => { zeiger.id = null; });

/* ---------- Vorlesen ---------- */
let sprechNr = 0;
/* liest vor; solange ist die Musik leiser (spätestens nach einer Lesezeit wieder normal, falls kein Ende gemeldet wird) */
let leiseTimer = 0;
function sprich(text) {
  const nr = ++sprechNr;
  const ende = () => { if (nr === sprechNr) ton.leise(false); };
  if (stumm || TEST_SCHNELL() || sprache.speak(text, { onEnd: ende }) === false) return;
  ton.leise(true);
  clearTimeout(leiseTimer);
  leiseTimer = setTimeout(ende, 2500 + text.length * 90);
}

/* ---------- Zauber-Tore ---------- */
const frageBild = $('frage-bild'), frageCtx = frageBild.getContext('2d');
function zeigeFrage(text, oben, art = '') {
  const f = $('frage');
  $('frage-text').textContent = text;
  frageCtx.clearRect(0, 0, frageBild.width, frageBild.height);
  if (oben) {
    if (oben.art === 'buchstabe' && oben.bild) {
      /* „M m“ und daneben das Beispielbild */
      maleInhalt(frageCtx, 0, 10, 140, 176, { art: 'buchstabe', b: oben.b });
      maleInhalt(frageCtx, 130, 30, 110, 140, { art: 'bild', e: oben.bild });
    } else maleInhalt(frageCtx, 8, 8, frageBild.width - 16, frageBild.height - 16, oben);
  }
  frageBild.classList.toggle('leer', !oben);
  f.className = art;
  f.hidden = false;
  if (!art) { void f.offsetWidth; f.classList.add('neu'); }
}
function versteckeFrage() { $('frage').hidden = true; }
$('vorlesen').addEventListener('click', () => { if (S.tor && S.tor.a) sprich(S.tor.a.sprich); });

/* dieselbe Aufgabe mit neuer Reihenfolge (zweiter Versuch) */
function umsortieren(a) {
  const reihe = [0, 1, 2].sort(() => Math.random() - 0.5);
  if (reihe[a.richtig] === a.richtig) reihe.push(reihe.shift());   // richtige Antwort steht woanders
  const tafeln = [], neu = { ...a };
  reihe.forEach((alt, i) => { tafeln[i] = a.tafeln[alt]; if (alt === a.richtig) neu.richtig = i; });
  neu.tafeln = tafeln;
  if (a.art === 'anlaut' || a.art === 'menge') neu.zeigen = (g) => a.zeigen(reihe[g]);
  return neu;
}

function neuesTor(abstand) {
  const fach = stand.fach;
  const a = S.wiederholung || neueAufgabe(fach, { raum: stand.raum, buchstaben: stand.buchstaben, wissen: stand.wissen[fach], zuletzt: S.zuletzt });
  S.tor = { a, versuch: S.wiederholung ? 2 : 1, phase: 'kommt', zeit: 0 };
  S.wiederholung = null;
  /* rund ums Tor alles frei – normal liegt dort schon nichts, weil die letzten FREI_VOR_TOR Einheiten nichts mehr kommt;
     was davor liegt, ist am Einhorn vorbei, bevor es am Tor anhält */
  const z = abstand != null ? -abstand : TOR_START;
  for (const o of [...dinge.liste]) if (o.z < z + 25) dinge.weg(o);
  tor.zeige(a.tafeln, z);
  zeichneTore();
  ton.tor();
}

function frageStellen() {
  const T = S.tor;
  T.phase = 'frage'; T.zeit = 0;
  $('frage-tipp').hidden = true;
  zeigeFrage(T.versuch === 2 ? `Nochmal: ${T.a.text}` : T.a.text, T.a.oben);
  sprich(T.versuch === 2 ? `Probier es nochmal. ${T.a.sprich}` : T.a.sprich);
  tor.markiere(E.spur + 1);
  ton.musik(true, { art: 'denken' });
}

/* Antwort gewählt (0 … 2): das Einhorn stellt sich in die Spur und galoppiert durchs Tor */
function waehle(i) {
  if (!amTor() || i < 0 || i > 2) return;
  E.spur = i - 1;
  S.tor.phase = 'los';
  /* die nächste Sammel-Phase beginnt jetzt: erste Sachen FREI_HINTER_TOR hinter dem Tor */
  S.bisTor = zufall(SAMMELN[0], SAMMELN[1]) + FREI_VOR_TOR;
  S.spawnVersatz = Math.max(0, tor.z - FREI_HINTER_TOR - SPAWN_Z);
  S.abstand = 0;
  tor.markiere(i);
  $('frage-tipp').hidden = true;
  ton.spur(); ton.sprung();
  ton.musik(true, { art: 'galopp', stufe: S.geloest });
}
/* Tippen auf die Szene: die Tafel unter dem Finger – großzügig, Kinderfinger treffen nicht genau */
const tv = new THREE.Vector3();
function tippeTor(x, y) {
  const { b, h } = tor.tafelGroesse;
  let best = -1, bestD = Infinity;
  for (let i = 0; i < 3; i++) {
    const m = bildschirm(...tor.tafelWelt(i, tv).toArray());
    const rand = bildschirm(tv.x + b * 0.5, tv.y + h * 0.5, tv.z);
    const bx = Math.abs(rand.x - m.x) * 1.25, by = Math.abs(rand.y - m.y) * 1.6;
    const dx = Math.abs(x - m.x) / bx, dy = Math.abs(y - m.y) / by;
    if (dx <= 1 && dy <= 1 && dx < bestD) { best = i; bestD = dx; }
  }
  /* daneben, aber unterhalb der Tafeln (Tor, Spur davor): die Spalte, die am nächsten liegt */
  if (best < 0) {
    const oben = bildschirm(...tor.tafelWelt(1, tv).toArray()).y;
    if (y > oben) {
      for (let i = 0; i < 3; i++) { const d = Math.abs(x - bildschirm(...tor.tafelWelt(i, tv).toArray()).x); if (d < bestD) { bestD = d; best = i; } }
    }
  }
  if (best >= 0) waehle(best);
}

function auswerten() {
  const T = S.tor, a = T.a, gew = E.spur + 1, ok = gew === a.richtig;
  tor.ergebnis(a.richtig, gew);
  const wissen = stand.wissen[stand.fach];
  const p = { x: innerWidth / 2, y: innerHeight * 0.42 };
  S.zuletzt = a.id;
  if (ok) {
    const n = punkte(T.versuch === 1 ? 100 : 50);
    if (T.versuch === 1) { S.gleich++; wissen[a.id] = Math.min(4, (wissen[a.id] || 0) + 1); }
    S.erledigt++; S.geloest++;
    setTimeout(() => zauberStufe(S.geloest), TEST_SCHNELL() ? 0 : 1300);
    S.ergebnisse.push({ text: a.loesung, ok: T.versuch === 1 });
    ton.richtig();
    zeigeFrage(`✨ ${a.lob}`, a.oben, 'gut');
    sprich(a.lob);
    plus(`+${n}`, p.x, p.y, 'gross');
    konfetti(p.x, p.y, { n: 28, streu: 1.2 });
    funken.spruehen(E.x, 3.2, -1, { n: 50, farben: REGENBOGEN, tempo: 6, hoch: 1.5, groesse: 0.5, leben: 1.1, schwere: 2, streu: 2 });
    if (S.turbo <= 0) {
      flieg('🌈', p.x, p.y, $('bogen'));
      S.bogen = Math.min(7, S.bogen + 1);
      if (S.bogen >= 7) S.turboWartet = true;   // Turbo erst, wenn wieder Sachen kommen
    }
  } else {
    wissen[a.id] = 0;
    ton.fast();
    if (T.versuch === 1) {
      const text = `${a.zeigen(gew)} Probier es gleich nochmal!`;
      zeigeFrage(`💜 Fast! ${text}`, a.oben, 'fast');
      sprich(`Fast! ${text}`);
      S.wiederholung = umsortieren(a);
    } else {
      S.erledigt++;
      S.ergebnisse.push({ text: a.loesung, ok: false });
      const text = `Richtig war ${a.loesung}. Das üben wir nochmal!`;
      zeigeFrage(`💜 ${text}`, a.tafeln[a.richtig], 'fast');
      sprich(text);
    }
  }
  speichern();
  S.tor = null;
  S.frageZu = TEST_SCHNELL() ? 0.05 : 2.6;
  /* hinter dem Tor erst mal frei galoppieren (die ersten Sachen liegen weit hinten, siehe waehle); der Turbo wartet so lange */
  S.ruhe = RUHE_NACH_TOR;
  if (S.wiederholung) S.bisTor = FREI_VOR_TOR;   // zweiter Versuch gleich – ohne Sachen dazwischen
  ton.musik(true, { art: 'galopp', stufe: S.geloest });
  if (S.erledigt >= TORE) startFinale();
  zeichneTore();
}

/* Zauber-Stufe: nach jeder gelösten Aufgabe wird es bunter, schneller und lustiger */
function zauberStufe(n) {
  const st = STUFEN[Math.min(6, n)];
  if (!st || S.phase !== 'lauf') return;
  banner(`✨ Zauber-Stufe ${n}: ${st.name}`, st.text);
  ton.turbo();
  funken.spruehen(E.x, 1.6, 0, { n: 30 + n * 12, farben: REGENBOGEN, tempo: 5 + n * 0.6, hoch: 2, groesse: 0.5, leben: 1.2, schwere: 2, streu: 1.5 });
  ton.musik(true, { art: 'galopp', stufe: n, turbo: S.turbo > 0 });
}

/* Finale nach dem letzten Tor: erst Jubel und freie Bahn, dann Regenbogen-Turbo und jede Menge Sachen bis zum Schloss */
function startFinale() {
  S.finale = FINALE;
  S.ruhe = FINALE_RUHE;   // der Turbo startet, wenn die ersten Sachen da sind
  S.turboWartet = true;
  S.bogen = 7;
  setTimeout(() => { if (S.phase === 'lauf') banner('🏰 Finale!', 'Sammle alles bis zum Schloss!'); }, TEST_SCHNELL() ? 0 : 2600);
  for (let i = 0; i < 5; i++) setTimeout(() => { if (S.phase === 'lauf') funken.spruehen(E.x + zufall(-4, 4), 4 + Math.random() * 2, -8 - Math.random() * 6, { n: 36, farben: REGENBOGEN, tempo: 6, hoch: 2, groesse: 0.6, leben: 1.4, schwere: 3 }); }, 3000 + i * 500);
}

/* ---------- Ereignisse ---------- */
const v3 = new THREE.Vector3();
function bildschirm(x, y, z) { v3.set(x, y, z).project(camera); return { x: (v3.x * 0.5 + 0.5) * innerWidth, y: (-v3.y * 0.5 + 0.5) * innerHeight }; }
function punkte(basis) { const n = Math.round(basis * (S.turbo > 0 ? 2 : 1)); S.punkte += n; return n; }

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
  if (o.art === 'krone') banner('👑 Krönchen gefunden!', `+${100 * (S.turbo > 0 ? 2 : 1)} Punkte`);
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
  if (S.phase !== 'lauf' || S.turbo > 0 || S.tor) return;
  S.turbo = TURBO_DAUER; S.bogen = 7;
  banner('🌈 Regenbogen-Turbo!', 'Flieg und sammle doppelte Punkte!');
  ton.turbo(); ton.musik(true, { turbo: true, art: 'galopp', stufe: S.geloest });
  $('turbo-rand').classList.add('an'); $('bogen').classList.add('turbo');
  funken.spruehen(E.x, 1.5, 0, { n: 70, farben: REGENBOGEN, tempo: 7, hoch: 2, groesse: 0.55, leben: 1.3, schwere: 2, streu: 1.5 });
}
function turboEnde() {
  S.turbo = 0; S.bogen = 0; S.unverwundbar = Math.max(S.unverwundbar, 1.3);
  ton.musik(laeuft(), { turbo: false, art: 'galopp', stufe: S.geloest });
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
  S.schlammTreffer++; S.serie = 0;
  const abzug = Math.min(S.punkte, 20);
  S.punkte -= abzug;
  S.bremse = 0.5; S.v *= 0.6; S.rutsch = 0.9; S.unverwundbar = 2; S.dreck = 1; S.wackeln = ruhig.matches ? 0 : 0.5;
  ton.schlamm(); platsch();
  matsch.spruehen(E.x, 0.3, 0.2, { n: 40, farben: ['#6b4128', '#8a5a3b', '#4a2a18', '#a77450'], tempo: 5.5, hoch: 4.5, groesse: 0.5, leben: 1.1, schwere: 13, streu: 1 });
  plus(abzug ? `Platsch! −${abzug}` : 'Platsch!', p.x, p.y, 'minus');
}

/* Ziel ist das Märchenschloss vom Horizont: nach dem Finale galoppiert das Einhorn darauf zu (die letzten Sachen
   kommen noch), vor dem Tor wird es langsamer, das Tor leuchtet, es trabt hinein – Feuerwerk über dem Schloss */
const tuerZ = () => welt.schloss.position.z + welt.TUER_Z;
const SCHLOSS_HALT = -16;
const SCHLOSS_START = -400, SCHLOSS_VOR = -170, SCHLOSS_ENDE = -125;   // Schloss: am Anfang, nach dem 6. Tor, am Ende des Finales   // hier bleibt das Schloss stehen, die letzten Meter läuft das Einhorn selbst (Kamera bleibt)
function zielErreicht() {
  S.phase = 'ziel'; S.ausgang = 'ziel'; S.zielZeit = 0; S.zielDurch = false; S.imSchloss = false; S.tuer = 0; S.einhornZ = 0;
  if (S.turbo > 0) turboEnde();
  banner('🏰 Auf zum Märchenschloss!', 'Gleich bist du da!');
}
function durchsZiel() {
  S.zielDurch = true;
  S.suessRegen = true; S.regenUhr = 0; S.regenKlang = 0;   // im Ziel regnet es Süßigkeiten (Wunsch einer Spielerin)
  ton.ziel(); ton.musik(false);
  banner('🏰 Angekommen!', `${S.gleich} von ${TORE} Toren gleich richtig`);
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = true;
  E.spur = 0;
}
/* Süßigkeiten-Regen im Ziel: Herzen, Sterne, Cupcakes, Lollis, Glitzersteine und ab und zu ein Krönchen fallen vom
   Himmel zwischen Kamera und Schloss, hüpfen auf dem Boden und verschwinden nach ein paar Sekunden.
   Es sind die Sachen von der Strecke (dinge.js), nur zum Anschauen – sie zählen nicht als Punkte. */
const REGEN = ['herz', 'herz', 'herz', 'stern', 'stern', 'cupcake', 'cupcake', 'lolli', 'lolli', 'diamant', 'krone'];
function suessRegen(dt) {
  const hoch = innerWidth < innerHeight, breit = hoch ? 6.5 : 12;
  S.regenUhr -= dt;
  while (S.regenUhr <= 0) {
    S.regenUhr += hoch ? 0.065 : 0.042;   // quer ist die Fläche breiter
    const zMin = Math.max(welt.schloss.position.z + 7, -16);
    const o = dinge.neu(REGEN[Math.floor(Math.random() * REGEN.length)], zufall(-breit, breit), zufall(zMin, hoch ? 4 : 10), zufall(13, 22));
    if (!o) break;
    Object.assign(o, { regen: true, gezogen: true, vy: -zufall(1.5, 4), leben: 0, ry: Math.random() * 6.28, rx: zufall(-0.4, 0.4) });
  }
  S.regenKlang -= dt;
  for (let i = dinge.liste.length - 1; i >= 0; i--) {
    const o = dinge.liste[i];
    if (!o.regen) continue;
    o.leben += dt;
    o.vy -= 8 * dt; o.y += o.vy * dt;
    if (o.y < 0.45) {
      o.y = 0.45;
      if (o.vy < -2.5 && S.regenKlang <= 0 && S.phase === 'ziel') { ton.sammeln(o.art, Math.floor(Math.random() * 6)); S.regenKlang = 0.28; }
      o.vy = o.vy < -1.5 ? -o.vy * 0.42 : 0;
    }
    if (o.schatten) o.schatten.s = Math.max(0.3, 1.1 - o.y * 0.08);
    if (o.leben > 4.5) { o.alter = 0.6 * Math.max(0.01, 1 - (o.leben - 4.5) * 2); if (o.leben > 5) dinge.weg(o); }   // dinge.js blendet über alter aus
  }
}

function insSchloss() {
  S.imSchloss = true;
  ton.turbo();
  funken.spruehen(0, 1.6, tuerZ() - 0.5, { n: 90, farben: ['#fff3a8', '#ffffff', '#ff9ad5', '#c79bff'], tempo: 5, hoch: 2.5, groesse: 0.55, leben: 1.4, schwere: 1.5, streu: 1.5 });
  /* Feuerwerk über den Türmen */
  for (let i = 0; i < 6; i++) setTimeout(() => {
    if (S.phase !== 'ziel' && S.phase !== 'ende') return;
    const z = welt.schloss.position.z;
    funken.spruehen(zufall(-14, 14), 22 + Math.random() * 14, z - 2, { n: 60, farben: REGENBOGEN, tempo: 9, hoch: 2, groesse: 1.1, leben: 1.6, schwere: 3, streu: 0.5 });
    ton.sammeln('diamant');
  }, (TEST_SCHNELL() ? 0 : 250) + i * 420);
}

/* ---------- Spielschleife ---------- */
const loop = createLoop({ update, render: () => { if (renderer) renderer.render(scene, camera); } });
const camPos = new THREE.Vector3(), camBlick = new THREE.Vector3(), zielPos = new THREE.Vector3(), zielBlick = new THREE.Vector3(), tmp = new THREE.Vector3();
const glatt = (u) => u * u * (3 - 2 * u);

function update(dt) {
  if (!renderer) return;
  S.uhr += dt;
  const t = S.uhr;
  const zst = S.finale > 0 ? 6 : S.geloest;   // Zauber-Stufe für die Effekte
  if (S.phase === 'lauf' && quality) quality.frame(dt);

  /* Countdown */
  if (S.phase === 'zaehlen') {
    const vorher = Math.ceil(S.zaehler - 0.4);
    S.zaehler -= dt;
    const jetzt = Math.ceil(S.zaehler - 0.4);
    if (jetzt !== vorher && jetzt >= 0) zeigeZahl(jetzt);
    if (S.zaehler <= 0) S.phase = 'lauf';
  }
  if (S.phase === 'lauf') S.t += dt;

  /* Zauber-Tor: kommt → Frage (Einhorn steht und wartet auf die Antwort) → los (Galopp durchs Tor) → Auswertung */
  const T = S.tor;
  if (T && S.phase === 'lauf') {
    if (T.phase === 'kommt' && tor.z > TOR_HALT) frageStellen();
    else if (T.phase === 'frage') {
      /* das Einhorn wartet – nach einer Weile zeigt ein Hinweis, wie es weitergeht */
      T.zeit += dt;
      if (T.zeit > (TEST_SCHNELL() ? 0 : 5) && $('frage-tipp').hidden) $('frage-tipp').hidden = false;
    } else if (T.phase === 'los' && tor.z > -0.3) auswerten();
  }
  /* Ruhe hinter dem Tor, Finale */
  if (S.phase === 'lauf' && !S.tor) {
    if (S.ruhe > 0) S.ruhe -= dt;
    if (S.ruhe <= 0 && S.turboWartet) { S.turboWartet = false; S.bogen = 7; turboStart(); }
    if (S.finale > 0) { S.finale -= dt; if (S.finale <= 0) zielErreicht(); }
  }
  if (S.frageZu > 0) { S.frageZu -= dt; if (S.frageZu <= 0 && !S.tor) versteckeFrage(); }

  /* Tempo */
  const fortschritt = S.finale > 0 ? Math.min(1, (S.erledigt + 1 - S.finale / FINALE) / (TORE + 1)) : Math.min(1, S.erledigt / (TORE + 1));
  let vZiel = 3;
  if (S.phase === 'lauf') {
    vZiel = (LAUF.v0 + (LAUF.v1 - LAUF.v0) * fortschritt + S.geloest * 0.35) * (S.turbo > 0 ? 1.3 : 1) * (S.finale > 0 ? FIN.tempo : 1) * S.bremse;
    if (S.tor && S.tor.phase === 'frage') vZiel = 0;
    else if (S.tor && S.tor.phase === 'kommt' && tor.z > TOR_HALT - 14) vZiel = Math.min(vZiel, 5);
  } else if (S.phase === 'zaehlen') vZiel = S.zaehler < 0.9 ? LAUF.v0 * 0.7 : 0;
  else if (S.phase === 'ziel') vZiel = tuerZ() >= SCHLOSS_HALT - 0.2 ? 0 : tuerZ() > SCHLOSS_HALT - 28 ? 4.5 : LAUF.v1 * FIN.tempo;
  else vZiel = 0;
  S.v += (vZiel - S.v) * Math.min(1, dt * (S.tor && S.tor.phase === 'frage' ? 2.6 : S.tor && S.tor.phase === 'los' ? 2.4 : 1.6));
  S.bremse = Math.min(1, S.bremse + dt * 0.3);
  let weg = S.v * dt;
  if (S.phase === 'ziel') weg = Math.min(weg, Math.max(0, SCHLOSS_HALT - tuerZ()));   // das Schloss bleibt vor dem Einhorn stehen

  /* neue Muster: nur in der Sammel-Phase – nicht in der Ruhe nach dem Tor, nicht kurz vor dem nächsten Tor */
  const ohneTore = !!(window.SPIEL && window.SPIEL.ohneTore);
  const sammeln = S.finale > 0 || (S.erledigt < TORE && (S.bisTor > FREI_VOR_TOR || ohneTore));
  const torFrei = !S.tor || S.tor.phase === 'los';
  if (S.spawnVersatz > 0) S.spawnVersatz = Math.max(0, S.spawnVersatz - weg);   // neue Sachen wieder ganz hinten
  if (S.phase === 'lauf' && !(window.SPIEL && window.SPIEL.ruhe) && torFrei && sammeln) {
    S.abstand -= weg; S.seitPortal += weg;
    const L = S.finale > 0 ? FIN : LAUF;
    if (S.abstand <= 0) S.abstand = muster() + zufall(L.luecke[0], L.luecke[1]);
  }
  /* nächstes Tor: der Abstand zählt erst nach der Ruhe und nicht im Turbo */
  if (S.phase === 'lauf' && !S.tor && S.erledigt < TORE && S.turbo <= 0 && !S.turboWartet && !ohneTore) {
    S.bisTor -= weg;
    if (S.bisTor <= 0) neuesTor();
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
  if (S.phase === 'ziel' && S.zielDurch && E.y === 0 && S.zielZeit > 0.3 && S.zielZeit < 2.2) { E.vy = 8; E.y = 0.001; }

  const rutschDreh = S.rutsch > 0 ? glatt(1 - S.rutsch / 0.9) * Math.PI * 2 : 0;
  einhorn.group.position.set(E.x + (S.rutsch > 0 ? Math.sin(S.rutsch * 18) * 0.12 : 0), E.y, S.einhornZ || 0);
  einhorn.group.rotation.set(0, rutschDreh - vx * 0.015, E.kipp);
  einhorn.group.visible = !S.imSchloss && !(S.unverwundbar > 0 && S.rutsch <= 0 && Math.floor(t * 10) % 2 === 0 && S.phase === 'lauf');
  einhorn.update(dt, { tempo: S.zielDurch && !S.imSchloss ? 4 : S.v, luft: E.flug < 0.5 ? Math.min(1, E.y * 3) : 0, flug: E.flug, sitzen: 0, t });
  einhorn.schild(S.schild);
  if (S.schild) einhorn.schildMesh.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
  einhorn.dreck(S.dreck);
  schatten.position.set(E.x, 0.03, 0.05 + (S.einhornZ || 0));
  schatten.visible = !S.imSchloss;
  const hoch = Math.min(1, E.y * 0.35);
  schatten.scale.set(1.9 * (1 - hoch * 0.4), 1, 3 * (1 - hoch * 0.4));
  schatten.material.opacity = 0.38 * (1 - hoch * 0.6);

  /* Welt, Dinge, Tor */
  welt.update(dt, weg, t);
  /* Märchenschloss: kommt während des ganzen Spiels stetig näher – mit einem Teil des Tempos (weit weg = langsam, wie
     echte Ferne), nie weiter als bis zur Marke für das nächste Tor; am Tor steht es still. Nach dem Finale reitet das
     Einhorn mit vollem Tempo hin. Insgesamt wächst es so auf etwa das Dreifache. */
  const sz = welt.schloss.position;
  if (S.phase === 'ziel') sz.z += weg + Math.max(0, SCHLOSS_ENDE - sz.z) * Math.min(1, dt * 0.8);   // war es noch weit weg, holt es auf
  else if (S.phase === 'lauf' || S.phase === 'zaehlen') {
    const marke = S.finale > 0 ? SCHLOSS_ENDE : SCHLOSS_START + (SCHLOSS_VOR - SCHLOSS_START) * Math.min(TORE, S.erledigt + 1) / TORE;
    sz.z = Math.min(marke, sz.z + weg * (S.finale > 0 ? 0.3 : 0.22));
  }
  /* weit weg größer, damit die Türme über die Hügel ragen – auf dem Bildschirm wächst es trotzdem stetig (bis ≈ doppelt) */
  welt.schloss.scale.setScalar(sz.z < SCHLOSS_ENDE ? 1.5 + Math.min(1, (SCHLOSS_ENDE - sz.z) / (SCHLOSS_ENDE - SCHLOSS_START)) * 1.6 : 1.5);
  welt.turbo(Math.max(Math.min(1, Math.max(0, S.turbo) * 2), zst >= 4 ? 0.25 + (zst - 4) * 0.1 : 0) * (S.phase === 'lauf' ? 1 : 0));
  dinge.update(dt, weg, t);
  if (S.suessRegen) suessRegen(dt);
  tor.update(dt, weg, t);
  if (laeuft()) pruefe(dt, weg);

  /* Glitzer: Schweif, Horn */
  if (S.phase !== 'ende' && S.v > 1) {
    S.glitzer += dt * (S.turbo > 0 ? 55 : 14 + zst * 7);
    if (S.glitzer >= 1) {
      const n = Math.floor(S.glitzer); S.glitzer -= n;
      einhorn.schweifEnde(tmp);
      const bunt = S.turbo > 0 || zst >= 1;
      funken.spruehen(tmp.x, tmp.y, tmp.z, { n, farben: bunt ? REGENBOGEN : ['#ff9ad5', '#d8b4ff', '#fff2a8', '#9fd8ff'], tempo: 0.8, hoch: 0.7, groesse: S.turbo > 0 ? 0.36 : 0.22 + zst * 0.02, leben: S.turbo > 0 ? 0.6 : 0.4 + zst * 0.03, schwere: 0.4, streu: 0.5 });
    }
  }
  S.horn -= dt;
  if (S.horn <= 0) {
    S.horn = S.magnet > 0 || (S.tor && S.tor.phase === 'frage') ? 0.06 : 0.3;
    einhorn.hornSpitze(tmp);
    funken.spruehen(tmp.x, tmp.y, tmp.z, { n: 1, farben: S.magnet > 0 ? ['#ff4fa8', '#ffffff'] : ['#fff2a8', '#ffffff'], tempo: 0.6, hoch: 0.8, groesse: 0.35, leben: 0.7, schwere: 0, streu: 0.05 });
  }
  if (S.phase === 'lauf' || S.phase === 'zaehlen') {
    S.huf += dt * S.v / 5;
    if (S.huf > 0.5 && E.y === 0) {
      S.huf = 0; ton.huf();
      /* ab Stufe 2: Funken-Hufe */
      if (zst >= 2 && S.v > 3) funken.spruehen(E.x + (Math.random() - 0.5) * 0.6, 0.1, 0.3, { n: 3 + zst, farben: ['#fff2a8', '#ffffff', '#ff9ad5', '#9fd8ff'], tempo: 2.2, hoch: 1.2, groesse: 0.3, leben: 0.45, schwere: 3, streu: 0.4 });
    }
  }
  einhorn.schweifEnde(tmp);
  band.update(dt, weg, tmp, E.flug > 0.3 || (zst >= 3 && S.phase === 'lauf' && S.v > 3));   // ab Stufe 3: Regenbogen-Spur
  funken.update(dt, weg);
  matsch.update(dt, weg);

  /* Ziel und Ende */
  if (S.phase === 'ziel') {
    S.zielZeit += dt;
    if (!S.zielDurch && tuerZ() > SCHLOSS_HALT - 8) { durchsZiel(); S.zielZeit = 0; }
    if (S.zielDurch) { S.tuer = Math.min(1, S.tuer + dt * 1.2); welt.tuer(S.tuer); }
    /* steht das Schloss, trabt das Einhorn selbst durchs leuchtende Tor */
    if (S.zielDurch && !S.imSchloss && tuerZ() >= SCHLOSS_HALT - 0.2 && S.zielZeit > 0.4) {
      S.einhornZ -= dt * 4;
      if (S.einhornZ <= tuerZ() + 0.5) { insSchloss(); S.zielZeit = 0; }
    }
    if (S.imSchloss && (S.zielZeit > 3.6 || TEST_SCHNELL())) zeigeEnde();
  }
  if (S.phase === 'zaehlen' || S.phase === 'lauf') S.kam = Math.min(1, S.kam + dt / 1.3);

  kamera(dt, t);
  anzeigen(dt);
}

function pruefe(dt, weg) {
  const ziehen = S.magnet > 0 || S.turbo > 0 || S.geloest >= 5 || S.finale > 0;   // ab Stufe 5: Zauber-Magnet
  const koerperY = E.y + 1.0, k = 1 - Math.exp(-dt * 8);
  for (let i = dinge.liste.length - 1; i >= 0; i--) {
    const o = dinge.liste[i];
    if (!o || o.regen) continue;   // Süßigkeiten-Regen im Ziel: nur zum Anschauen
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

const wack = new THREE.Vector3(), schlossPos = new THREE.Vector3(), schlossBlick = new THREE.Vector3();
function kamera(dt, t) {
  const m = glatt(S.kam);
  const a = 0.6 + Math.sin(t * 0.25) * 0.28;
  const fx = E.x + Math.sin(a) * KAM.front, fz = -Math.cos(a) * KAM.front - 0.4;
  /* vor einem Tor etwas höher schauen, damit die Tafeln gut im Bild sind */
  const torBlick = S.tor && tor.z > TOR_HALT - 20 ? 0.9 : 0;
  S.torBlick = (S.torBlick || 0) + (torBlick - (S.torBlick || 0)) * Math.min(1, dt * 2);
  zielPos.set(fx + (E.x * 0.55 - fx) * m, 1.9 + (KAM.y + E.y * 0.35 + E.flug * 0.9 - 1.9) * m, fz + (KAM.z - fz) * m);
  zielBlick.set(E.x + (E.x * 0.7 - E.x) * m, 1.5 + E.y * 0.5 + (KAM.blickY + S.torBlick + E.y * 0.4 + E.flug * 0.8 - 1.5 - E.y * 0.5) * m, -0.6 + (KAM.blickZ + 0.6) * m);
  /* am Schloss: Kamera fährt zurück und hoch, damit das ganze Schloss mit den Türmen im Bild ist */
  const amSchloss = S.phase === 'ziel' || (S.phase === 'ende' && S.ausgang === 'ziel');
  const sch = amSchloss ? glatt(Math.min(1, Math.max(0, (tuerZ() + 50) / 30))) : 0;
  if (sch > 0) {
    const hoch = innerWidth < innerHeight;   // hochkant: etwas näher (die Straße endet bei z = 18), Blick nach oben
    zielPos.lerp(schlossPos.set(0, hoch ? 7 : 9, hoch ? 14 : 22), sch);
    zielBlick.lerp(schlossBlick.set(0, hoch ? 15 : 14, tuerZ() - 8), sch);
  }
  const k = 1 - Math.exp(-dt * (sch > 0 ? 2.2 : 7));
  camPos.lerp(zielPos, k); camBlick.lerp(zielBlick, k);
  camera.position.copy(camPos);
  if (S.wackeln > 0) { wack.set(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(S.wackeln * 0.35); camera.position.add(wack); }
  camera.lookAt(camBlick);
  const fov = basisFov + E.flug * 7;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const breit = innerWidth / innerHeight > 1.25 && innerWidth >= 800;
  const ziel = breit && S.phase === 'menu' && document.querySelector('[data-screen="buchstaben"]').hidden ? 0.2 : 0;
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
  const an = S.turbo > 0 ? Math.ceil((S.turbo / TURBO_DAUER) * 7) : S.bogen;
  setze_('bogen', an, (v) => {
    [...$('bogen').children].forEach((el, i) => { el.classList.toggle('an', i < v); el.style.background = i < v ? REGENBOGEN[i] : ''; });
    if (S.turbo <= 0 && v > 0) huepfen($('bogen'));
  });
  setze_('kraefte', `${S.magnet > 0 ? '🧲' : ''}${S.schild ? '🫧' : ''}`, (v) => { $('kraefte').textContent = v; });
}
/* ein Platz je Tor: ⭐ gleich richtig, 💜 geübt, leuchtend = das Tor, das gerade kommt */
function zeichneTore() {
  $('tore').innerHTML = Array.from({ length: TORE }, (_, i) => {
    const e = S.ergebnisse[i];
    if (e) return `<i class="${e.ok ? 'gut' : 'geuebt'}">${e.ok ? '⭐' : '💜'}</i>`;
    return `<i class="${i === S.ergebnisse.length && S.tor ? 'jetzt' : ''}"></i>`;
  }).join('');
  if (S.ergebnisse.length) huepfen($('tore'));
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
function markiere() {
  document.querySelectorAll('[data-fach]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fach === stand.fach)));
  document.querySelectorAll('[data-raum]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.raum) === stand.raum)));
  $('mathe-optionen').hidden = stand.fach !== 'mathe';
  $('deutsch-optionen').hidden = stand.fach !== 'deutsch';
  $('buchstaben-liste').textContent = stand.buchstaben.join(' ');
}
async function zeigeRekord() {
  const fach = stand.fach;
  let best = 0;
  try { best = (await storage.getScores({ variant: fach })).reduce((m, s) => Math.max(m, s.points || 0), 0); } catch { best = 0; }
  if (fach !== stand.fach) return;
  S.rekord = best;
  $('rekord').textContent = best ? `🏆 Dein Rekord (${FAECHER[fach]}): ${best}` : `Noch kein Rekord bei ${FAECHER[fach]} – leg los!`;
}

function zeigeStart() {
  S.phase = 'menu';
  kit.setState('menu');
  kit.show('start');
  $('hud').hidden = true;
  versteckeFrage();
  sprache.stop(); ton.leise(false);
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = true;
  $('turbo-rand').classList.remove('an');
  ton.musik(false);
  dinge.leeren(); tor.verstecke();
  welt.ziel.visible = false; welt.tuer(0); welt.schloss.position.z = SCHLOSS_START; S.imSchloss = false; S.zielDurch = false; S.einhornZ = 0; S.suessRegen = false; S.ausgang = null;
  E.spur = 0; E.y = 0; E.vy = 0; S.turbo = 0; S.schild = false; S.magnet = 0; S.tor = null;
  /* im Menü steht das Einhorn und bewegt sich nur sanft – wenige Bilder/s schonen den Akku */
  loop.setMaxFps(12);
  markiere();
  zeigeRekord();
}

/* Buchstaben wählen (Deutsch): nur Buchstaben, die das Kind schon kennt */
function zeigeBuchstaben() {
  const box = $('buchstaben-chips');
  box.innerHTML = '';
  for (const b of ALLE_BUCHSTABEN) {
    const k = document.createElement('button');
    k.type = 'button'; k.className = 'gt-option'; k.textContent = `${b}${b.toLowerCase()}`; k.dataset.buchstabe = b;
    k.setAttribute('aria-pressed', String(stand.buchstaben.includes(b)));
    k.addEventListener('click', () => {
      const an = stand.buchstaben.includes(b);
      if (an && stand.buchstaben.length <= 3) { $('buchstaben-hinweis').textContent = 'Mindestens 3 Buchstaben, damit es drei Tore gibt.'; return; }
      stand.buchstaben = an ? stand.buchstaben.filter((x) => x !== b) : ALLE_BUCHSTABEN.filter((x) => x === b || stand.buchstaben.includes(x));
      k.setAttribute('aria-pressed', String(!an));
      $('buchstaben-hinweis').textContent = `${stand.buchstaben.length} Buchstaben gewählt`;
      ton.sammeln('herz', stand.buchstaben.length % 8);
    });
    box.appendChild(k);
  }
  $('buchstaben-hinweis').textContent = `${stand.buchstaben.length} Buchstaben gewählt`;
  kit.show('buchstaben');
}

function starten() {
  if (!['menu', 'ende'].includes(S.phase)) return;
  Object.assign(S, {
    phase: 'zaehlen', ausgang: null, t: 0, punkte: 0, anzeige: 0, maxMoeglich: 0,
    bremse: 1, abstand: 0, seitPortal: LAUF.portalAbstand * 0.55, turbo: 0, magnet: 0, schild: false, bogen: 0, serie: 0, portale: 0,
    schlammTreffer: 0, sammelSerie: 0, unverwundbar: 0, rutsch: 0, dreck: 0, gesammelt: {}, zaehler: TEST_SCHNELL() ? 0.001 : 3.4,
    zielZeit: 0, zielDurch: false,
    tor: null, bisTor: zufall(SAMMELN[0], SAMMELN[1]) * 0.8 + FREI_VOR_TOR, erledigt: 0, gleich: 0, geloest: 0, ergebnisse: [], wiederholung: null, frageZu: -1,
    ruhe: 0, finale: -1, turboWartet: false, spawnVersatz: 25,   // die ersten Sachen etwas näher, damit es gleich losgeht
  });
  Object.assign(E, { spur: 0, y: 0, vy: 0, flug: 0, puffer: 0 });
  dinge.leeren(); funken.leeren(); matsch.leeren(); tor.verstecke();
  welt.ziel.visible = false; welt.tuer(0); welt.schloss.position.z = SCHLOSS_START;
  S.imSchloss = false; S.zielDurch = false; S.einhornZ = 0; S.suessRegen = false;
  for (const k in alt) delete alt[k];
  zeichneTore();
  versteckeFrage();
  $('turbo-rand').classList.remove('an'); $('bogen').classList.remove('turbo');
  kit.show(null);
  kit.setState('play');
  $('hud').hidden = false;
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = false;
  loop.setMaxFps(0);
  ton.musik(true, { art: 'galopp', stufe: 0 });
  if (S.zaehler > 1) zeigeZahl(3);
}

function zeigeEnde() {
  if (S.phase === 'ende') return;
  S.phase = 'ende';
  kit.setState('end');
  $('hud').hidden = true;
  versteckeFrage();
  $('steuerung-links').hidden = $('steuerung-rechts').hidden = true;
  $('turbo-rand').classList.remove('an');
  ton.musik(false);
  storage.saveScore({ points: S.punkte, seconds: Math.max(1, Math.round(S.t)), variant: stand.fach });
  stand.runden++;
  speichern();

  const sterne = S.gleich >= TORE ? 3 : S.gleich >= TORE - 2 ? 2 : 1;
  $('ende-bild').textContent = sterne === 3 ? '🏆🦄' : '🦄✨';
  $('ende-titel').textContent = sterne === 3 ? 'Zauberhaft!' : 'Geschafft!';
  $('ende-text').textContent = S.gleich === TORE
    ? `Alle ${TORE} Zauber-Tore gleich richtig. Du bist ein echter Zauber-Profi!`
    : `${S.gleich} von ${TORE} Zauber-Toren gleich richtig. ${sterne === 2 ? 'Super gemacht!' : 'Toll geübt – beim nächsten Mal klappt noch mehr!'}`;
  $('ende-punkte').textContent = `🌈 ${S.punkte}`;
  $('ende-sterne').innerHTML = [0, 1, 2].map((i) => `<span class="stern${i < sterne ? '' : ' leer'}" style="animation-delay:${0.3 + i * 0.35}s">⭐</span>`).join('');
  for (let i = 0; i < sterne; i++) setTimeout(() => ton.stern(i), 300 + i * 350);
  $('ende-ergebnisse').innerHTML = S.ergebnisse.map((e) => `<span class="${e.ok ? '' : 'ueben'}">${e.ok ? '⭐' : '💜'} ${e.text}</span>`).join('');
  const beute = Object.entries(S.gesammelt).filter(([, n]) => n > 0).map(([art, n]) => `<span>${ARTEN[art].emoji} ${n}</span>`);
  if (S.portale) beute.unshift(`<span>🌈 ${S.portale} Portale</span>`);
  $('ende-beute').innerHTML = beute.join('');
  const neu = S.punkte > S.rekord && S.punkte > 0;
  $('ende-rekord').innerHTML = neu ? `<span class="neu-rekord">🎉 Neuer Rekord bei ${FAECHER[stand.fach]}!</span>` : (S.rekord ? `Dein Rekord: ${S.rekord}` : '');
  if (neu) { S.rekord = S.punkte; setTimeout(() => ton.rekord(), 1500); }
  kit.show('ende');
  loop.setMaxFps(S.suessRegen ? 30 : 15);   // hinter dem Ende-Fenster regnet es weiter
  sprich(S.gleich === TORE ? 'Zauberhaft! Alles gleich richtig!' : `Geschafft! ${S.gleich} von ${TORE} gleich richtig.`);
  konfetti(innerWidth / 2, innerHeight * 0.3, { n: 40, streu: 1.6 });
  setTimeout(() => konfetti(innerWidth * 0.3, innerHeight * 0.4, { n: 24 }), 400);
  setTimeout(() => konfetti(innerWidth * 0.7, innerHeight * 0.4, { n: 24 }), 700);
}

/* ---------- Knöpfe ---------- */
const knopf = (sel, fn) => document.querySelectorAll(sel).forEach((b) => b.addEventListener('click', fn));
knopf('[data-action="start"]', starten);
knopf('[data-action="nochmal"]', starten);
knopf('[data-action="fach"]', zeigeStart);
knopf('[data-action="buchstaben"]', zeigeBuchstaben);
knopf('[data-action="buchstaben-fertig"]', () => { speichern(); zeigeStart(); });
document.querySelectorAll('[data-fach]').forEach((b) => b.addEventListener('click', () => {
  stand.fach = b.dataset.fach; speichern(); markiere(); zeigeRekord();
  ton.sammeln(stand.fach === 'mathe' ? 'stern' : 'lolli', 2);
}));
document.querySelectorAll('[data-raum]').forEach((b) => b.addEventListener('click', () => {
  stand.raum = Number(b.dataset.raum); speichern(); markiere();
  ton.sammeln('herz', stand.raum === 10 ? 4 : 1);
}));

/* ---------- Zugang für den Durchspiel-Test (tools/spieltests/einhorn-zauberschule.js) ---------- */
window.SPIEL = {
  loop, schnell: false, ruhe: false, ohneTore: false,
  state: () => ({
    phase: S.phase, fach: stand.fach, t: S.t, punkte: S.punkte, spur: E.spur, x: E.x, y: E.y, v: S.v,
    turbo: S.turbo, bogen: S.bogen, schild: S.schild, gesammelt: { ...S.gesammelt }, portale: S.portale, schlamm: S.schlammTreffer,
    dinge: dinge ? dinge.liste.length : 0, ausgang: S.ausgang,
    tor: S.tor ? { phase: S.tor.phase, versuch: S.tor.versuch, richtig: S.tor.a.richtig, art: S.tor.a.art, text: S.tor.a.text, z: tor.z } : null,
    erledigt: S.erledigt, gleich: S.gleich, geloest: S.geloest, ergebnisse: S.ergebnisse.map((e) => ({ ...e })), wiederholung: !!S.wiederholung,
    ruhe: S.ruhe, finale: S.finale, turboWartet: S.turboWartet, musik: ton.musikArt, bisTor: S.bisTor,
    umTor: S.tor && dinge ? dinge.liste.filter((o) => Math.abs(o.z - tor.z) < 25).length : 0,
    imSchloss: !!S.imSchloss, regen: dinge ? dinge.liste.filter((o) => o.regen).length : 0, zielDurch: !!S.zielDurch, tuerZ: welt ? tuerZ() : 0,
    vorne: dinge ? dinge.liste.reduce((m, o) => (o.z < 0 ? Math.min(m, -o.z) : m), 999) : 999,
    nah: dinge ? dinge.liste.filter((o) => o.z < 0 && o.z > -55).length : 0,
  }),
  /* Bildschirmpunkt der Tafel i (0 … 2) – zum Antippen im Test */
  tafelPunkt(i) { return bildschirm(...tor.tafelWelt(i, new THREE.Vector3()).toArray()); },
  leeren() { dinge.leeren(); },
  /* gleich zum Schloss reiten (Fotos auf anderen Größen) */
  zumSchloss() { S.erledigt = TORE; S.tor = null; welt.schloss.position.z = -75; zielErreicht(); },
  schlossZ: () => welt.schloss.position.z,
  finaleVor(s) { if (S.finale > 0) S.finale = Math.max(0.05, S.finale - s); },
  /* Zauber-Tor sofort aufstellen, abstand Einheiten vor dem Einhorn */
  torJetzt(abstand = 40) { S.bisTor = 0; neuesTor(abstand); },
  aufgabe: (fach = 'mathe', opt = {}) => neueAufgabe(fach, { raum: 10, buchstaben: ALLE_BUCHSTABEN, ...opt }),
  setze(art, spur, abstand = 14, y) { return !!dinge.neu(art, spur * SPUR, -abstand, y); },
  bogen(n) { S.bogen = n; },
  stand: () => JSON.parse(JSON.stringify(stand)),
  quality: (st) => { if (quality && st != null) quality.set(st); return quality && quality.stufe; },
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
