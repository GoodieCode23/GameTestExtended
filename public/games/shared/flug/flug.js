/* Gemeinsame Engine der Flugspiele (europaflug, deutschlandflug, weltflug): Flugzeug, Steuerung, Stecknadeln,
   Beschriftungen, Wolken, Landen mit Fragen, Start- und Gewinn-Fenster, Minikarte, Spielstand und Bestenliste.
   Jedes Spiel liefert in seiner game.js nur Daten, Texte und den Bau seiner Karte.

     import { startKit } from '../shared/kit/kit.js';
     import { createFlug } from '../shared/flug/flug.js';
     const flug = createFlug({ … });
     const kit = startKit({ key, orientation: 'any', saveKey, pause: flug.pause, resume: flug.resume, sound: { setMuted: flug.setMuted } });
     flug.start(kit);

   Einstellungen (cfg):
     ziele          Liste der Ziele: { id, name, cap, pLon, pLat, lLon, lLat, lSize, … } (beliebige weitere Felder)
     MW, MH, wx, wz Kartengröße (Einheiten) und Umrechnung lon/lat → x/z; die Kartenmitte liegt bei x = z = 0
     wrap           true: links und rechts geht die Karte weiter (Welt), sonst Rand mit Hinweis
     rand           { x0, x1, z0, z1, text } – bis wohin man fliegen kann (bei wrap nur z0/z1)
     start          { lon, lat } – Startpunkt
     flug           { speed, turn, boost, slow, climb, rLand, near } – Fluggefühl, Landeradius, Kamera-Nahgrenze
     buildMap(ctx)  baut die Karte, gibt { mini: Canvas der Minikarte, update?(P) } zurück (ctx: karte.js)
     scenery(ctx)   optional: Berge usw.
     label          { text(c), y(c), fs?, lazy? } – Beschriftung der Ziele
     pinExtra(c, group)  optional: etwas an die Stecknadel hängen (z. B. eine kleine Insel)
     clouds         { n, follow } – follow: Wolken begleiten das Flugzeug (endlose Karte)
     zielNahe       Anzahl der nächstgelegenen Ziele, aus denen das nächste Ziel gewählt wird (0 = beliebig)
     flagURL(c), loadFlags?(liste, fertig(ok))
     buildQs(c)     Fragen: [{ t, ans, opts }] oder [{ type: 'flag', t, ans: id, flags: [Ziel, …] }]
     sterne2        so viele Fehlversuche gibt es höchstens noch für 2 Sterne
     texte          { landen(c), gelandet(c), ergebnis(c) (HTML), gewinn: { titel, text }, start (HTML), entfernung(ziel, P) }
     mini           { dot: [besucht, offen], ring, eckig }
     extras         optional (Weltflug: Bauwerke), siehe weltflug/bauwerke.js */

import { createQuality } from '../kit/kit.js';
import { makeLabel } from './karte.js';

export const isMobile = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || (('ontouchstart' in window) && innerWidth < 900);
const HOME = '../../#/';
const mod = (a, n) => ((a % n) + n) % n;

export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* Einwohnerzahl gerundet: „ca. 8,4 Millionen“ */
export function fmtPop(n) {
  const m = Math.pow(10, Math.floor(Math.log(n) / Math.LN10 + 1e-9) - 1);
  n = Math.round(n / m) * m;
  const num = (v) => { let s = v >= 100 ? String(Math.round(v)) : v.toFixed(1).replace('.', ','); if (s.slice(-2) === ',0') s = s.slice(0, -2); return s; };
  if (n >= 1e9) { const b = num(n / 1e9); return `ca. ${b}${b === '1' ? ' Milliarde' : ' Milliarden'}`; }
  if (n >= 1e6) { const s = num(n / 1e6); return `ca. ${s}${s === '1' ? ' Million' : ' Millionen'}`; }
  if (n >= 1000) return `ca. ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  return `ca. ${Math.round(n)}`;
}
/* Vier Antworten zur Einwohnerzahl, der Größe nach sortiert */
export function popOpts(c, max = 2.5e9) {
  const correct = fmtPop(c.pop), seen = { [correct]: 1 }, items = [{ v: c.pop, s: correct }];
  const mult = shuffle([0.15, 0.25, 0.4, 0.6, 1.7, 2.5, 4, 7]);
  for (let i = 0; i < mult.length && items.length < 4; i++) {
    const v = c.pop * mult[i];
    if (v > max) continue;
    const s = fmtPop(v);
    if (!seen[s]) { seen[s] = 1; items.push({ v, s }); }
  }
  items.sort((a, b) => a.v - b.v);
  return { ans: correct, opts: items.map((x) => x.s) };
}

export function createFlug(cfg) {
  const THREE = window.THREE;
  const $ = (id) => document.getElementById(id);
  const C = cfg.ziele, NC = C.length, BYID = {};
  C.forEach((c, i) => { c.i = i; BYID[c.id] = c; });
  const X = cfg.extras || null;
  const { MW, MH, wx, wz } = cfg;
  const F = { speed: 6.4, turn: 1.3, boost: 1.8, slow: 0.55, climb: 1.6, rLand: 2.7, near: 0.1, ...cfg.flug };
  const texte = cfg.texte;
  const mini = { dot: [5, 3.5], ring: 7, eckig: false, ...cfg.mini };
  const flagURL = cfg.flagURL;
  const loadFlags = cfg.loadFlags || ((list, cb) => cb(true));

  let state = 'loading', score = 0, visited = {}, target = null, curPin = null, lockId = null, muted = false, nearC = null;
  let kit = null, quality = null, paused = false, raf = 0, lastDraw = 0, map = null;
  let renderer, scene, camera, clock, plane, prop, shadow, beam, clouds = [], miniBild = null, miniCtx = null;
  const input = { left: false, right: false, boost: false, slow: false };
  const P = { x: wx(cfg.start.lon), z: wz(cfg.start.lat), y: 3.2, yaw: 0.1, turn: 0 };
  const nearX = cfg.wrap ? (bx) => bx + MW * Math.round((P.x - bx) / MW) : (bx) => bx;

  /* ---------- Bedienelemente über der Szene ---------- */
  document.body.insertAdjacentHTML('beforeend', `
<div id="left" class="hud">
  <div id="mission" class="hidden">
    <svg id="arrow" viewBox="0 0 40 40"><polygon points="20,2 35,35 20,27 5,35" fill="#ff9f1c" stroke="#7a4a00" stroke-width="2.5" stroke-linejoin="round"/></svg>
    <div><div class="lbl">Flieg nach</div><div class="tgt" id="tgtName">–</div><div class="dst" id="tgtDist"></div></div>
  </div>
  <div id="score" class="hidden">⭐ <span id="sc">0</span> &nbsp;·&nbsp; 🗺️ <span id="cnt">0</span>/<span id="tot">0</span>${X && X.hudHtml ? X.hudHtml : ''}</div>
  <button id="bN" type="button" class="hidden">🎲 Anderes Ziel</button>
</div>
<canvas id="mini" class="hud hidden" width="300" height="200"></canvas>
<div id="bL" class="btnrow ctl hidden">◀</div>
<div id="bR" class="btnrow ctl hidden">▶</div>
<div id="bB" class="btnrow ctl hidden">🚀</div>
<button id="land" type="button" class="hidden">🛬 Landen</button>
<section id="ov" class="gt-screen" hidden></section>`);
  const ov = $('ov'), arrow = $('arrow');
  const showOv = (html) => { ov.hidden = false; ov.innerHTML = html; return ov.firstChild; };
  const hideOv = () => { ov.hidden = true; ov.innerHTML = ''; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const homeBtn = () => { const a = el('a', 'gt-btn gt-alt', '🏠 Alle Spiele'); a.href = HOME; a.target = '_top'; return a; };
  const row = (...kids) => { const r = el('div', 'gt-row'); kids.forEach((k) => r.appendChild(k)); return r; };

  /* ---------- Ton ---------- */
  let ac = null;
  function tone(seq) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime;
      seq.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.12); g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.12 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.22);
        o.connect(g); g.connect(ac.destination); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.25);
      });
    } catch { /* ohne Ton weiter */ }
  }

  /* ---------- Spielstand (pro Spieler in der Datenbank, über kit.storage) ---------- */
  function load() {
    const s = kit.storage.loadProgress();
    if (!s) return;
    visited = {}; Object.keys(s.visited || {}).forEach((k) => { if (BYID[k]) visited[k] = s.visited[k]; });
    score = s.score || 0;
    if (X && X.load) X.load(s);
  }
  function save() { kit.storage.saveProgress({ visited, score, ...(X && X.save ? X.save() : {}) }); }
  /* Punktestand an die Bestenliste melden (nach jedem neuen Ziel) */
  function melde() { if (score > 0) kit.storage.saveScore({ points: score }); }
  function reset() { visited = {}; score = 0; if (X && X.reset) X.reset(); save(); }
  const visitedCount = () => Object.keys(visited).length;
  function kitState() { if (kit) kit.setState(state === 'menu' || state === 'loading' ? 'menu' : state === 'win' ? 'end' : 'play'); }

  /* ---------- Szene ---------- */
  function setupScene() {
    renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    const FOG = new THREE.Color(0xd6ecfb);
    scene.fog = new THREE.Fog(FOG, 25, 60);
    camera = new THREE.PerspectiveCamera(60, 1, F.near, 300);
    clock = new THREE.Clock();
    const onResize = () => {
      const w = innerWidth, h = innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 0.9 ? 76 : 60;
      camera.updateProjectionMatrix();
    };
    addEventListener('resize', onResize); onResize();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x88aacc, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 0.7); sun.position.set(-10, 20, 8); scene.add(sun);
    return {
      scene, renderer, uniforms: { uTime: { value: 0 } }, FOG,
      SEA: new THREE.Color(0x2f98d6), SHALLOW: new THREE.Color(0x7fdcf0), isMobile, MW, MH, wx, wz, nearX, P,
    };
  }

  function buildPlane() {
    plane = new THREE.Group();
    const white = new THREE.MeshLambertMaterial({ color: 0xffffff }), red = new THREE.MeshLambertMaterial({ color: 0xe53935 }), blue = new THREE.MeshLambertMaterial({ color: 0x4fc3f7 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 1.9, 14), white); body.rotation.x = Math.PI / 2; plane.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 14), red); nose.rotation.x = -Math.PI / 2; nose.position.z = -1.2; plane.add(nose);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 0.7), red); wing.position.set(0, -0.02, -0.15); plane.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.4), red); tail.position.set(0, 0.02, 0.85); plane.add(tail);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.45), red); fin.position.set(0, 0.3, 0.85); plane.add(fin);
    const cock = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), blue); cock.scale.set(1, 0.8, 1.5); cock.position.set(0, 0.22, -0.25); plane.add(cock);
    prop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.09, 0.05), new THREE.MeshLambertMaterial({ color: 0x333333 })); prop.position.z = -1.48; plane.add(prop);
    plane.scale.setScalar(0.85); plane.rotation.order = 'YXZ'; scene.add(plane);
    shadow = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false, fog: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1.6, 1, 1); scene.add(shadow);
  }

  function buildWorld() {
    const pinGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), ballGeo = new THREE.SphereGeometry(0.3, 16, 12), ringGeo = new THREE.TorusGeometry(0.55, 0.06, 8, 24);
    const poleMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    C.forEach((c) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0xff4f5a, emissive: 0x331111 });
      const pole = new THREE.Mesh(pinGeo, poleMat); pole.position.y = 0.55;
      const ball = new THREE.Mesh(ballGeo, mat); ball.position.y = 1.25;
      const ring = new THREE.Mesh(ringGeo, mat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08;
      g.add(pole, ball, ring);
      if (cfg.pinExtra) cfg.pinExtra(c, g);
      g.position.set(wx(c.pLon), 0, wz(c.pLat)); scene.add(g);
      /* bx = Platz auf der Karte, x = Platz auf der Kopie der Karte, die dem Flugzeug am nächsten ist (wrap) */
      c.pin = { bx: g.position.x, x: g.position.x, z: g.position.z, ball, mat, group: g, ring };
      c.lbx = wx(c.lLon); c.lz = wz(c.lLat); c.sprite = null;
      if (!cfg.label.lazy) addLabel(c, c.lbx);
    });
    /* Wolken */
    const cg = new THREE.SphereGeometry(1, 10, 8), cm = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
    const CW = 150;
    for (let i = 0; i < cfg.clouds.n; i++) {
      const cl = new THREE.Group();
      for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(cg, cm); const r = 0.5 + Math.random() * 0.6; s.scale.set(r * 1.4, r * 0.7, r); s.position.set(j * 0.9 - 1.3, Math.random() * 0.2, Math.random() * 0.5); cl.add(s); }
      cl.userData = { v: 0.3 + Math.random() * 0.4, ox: Math.random() * CW, oz: Math.random() * CW };
      cl.position.set((Math.random() - 0.5) * MW, 5.0 + Math.random() * 2.5, (Math.random() - 0.5) * MH);
      scene.add(cl); clouds.push(cl);
    }
    /* Zielstrahl */
    beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    beam.position.y = 4.5; beam.visible = false; scene.add(beam);
  }
  function addLabel(c, x) {
    c.sprite = makeLabel(cfg.label.text(c), c.lSize, { fs: cfg.label.fs || 64 });
    c.sprite.position.set(x, cfg.label.y(c), c.lz); scene.add(c.sprite);
  }

  /* ---------- Steuerung ---------- */
  function hold(b, key) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* egal */ } input[key] = true; b.classList.add('on'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => b.addEventListener(n, () => { input[key] = false; b.classList.remove('on'); }));
  }
  hold($('bL'), 'left'); hold($('bR'), 'right'); hold($('bB'), 'boost');
  const KEYS = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'boost', w: 'boost', W: 'boost', ArrowDown: 'slow', s: 'slow', S: 'slow' };
  addEventListener('keydown', (e) => {
    if (KEYS[e.key]) { input[KEYS[e.key]] = true; e.preventDefault(); }
    else if ((e.key === ' ' || e.key === 'Enter') && state === 'fly' && nearC) { e.preventDefault(); startLanding(nearC); }
  });
  addEventListener('keyup', (e) => { if (KEYS[e.key]) input[KEYS[e.key]] = false; });
  const releaseAll = () => { input.left = input.right = input.boost = input.slow = false; };
  addEventListener('blur', releaseAll);
  $('land').addEventListener('click', () => { if (state === 'fly' && nearC) startLanding(nearC); });
  $('bN').addEventListener('click', () => { if (state === 'fly') { chooseTarget(true); refreshPins(); } });

  /* ---------- Ziele, Landung, Fragen ---------- */
  function dist2(c) { const dx = nearX(c.pin.bx) - P.x, dz = c.pin.z - P.z; return dx * dx + dz * dz; }
  function chooseTarget(skip) {
    let left = C.filter((c) => !visited[c.id] && (!skip || !target || c !== target));
    if (!left.length) left = C.filter((c) => !visited[c.id]);
    if (!left.length) { target = null; return; }
    if (!skip && cfg.zielNahe) { left.sort((a, b) => dist2(a) - dist2(b)); left = left.slice(0, cfg.zielNahe); }
    target = left[Math.floor(Math.random() * left.length)];
    const tn = $('tgtName'); tn.textContent = target.name; tn.className = `tgt${target.name.length > 16 ? ' long' : ''}`;
    tone([523, 659]);
  }
  function refreshPins() {
    C.forEach((c) => {
      c.pin.mat.color.setHex(visited[c.id] ? 0x35c26b : (c === target ? 0xffd23f : 0xff4f5a));
      c.pin.mat.emissive.setHex(visited[c.id] ? 0x0a2a12 : (c === target ? 0x554400 : 0x331111));
    });
    beam.visible = !!target;
  }
  function updateScore() {
    $('sc').textContent = score; $('cnt').textContent = visitedCount(); $('tot').textContent = NC;
    if (X && X.hud) X.hud();
  }

  /* Landen: bei einem Ziel (Fragen) oder bei einem Extra (z. B. Bauwerk) */
  function startLanding(n) {
    state = 'landing'; curPin = n.pin; lockId = n.id; nearC = null; $('land').classList.add('hidden');
    releaseAll();
    tone([392, 523, 659]);
    if (n.pin.extra) { setTimeout(() => X.open(n), 1500); return; }
    const qs = cfg.buildQs(n);
    if (qs[0].flags) loadFlags(qs[0].flags, () => {});
    setTimeout(() => openQuiz(n, qs), 1200);
  }
  function openQuiz(c, qs) {
    let qi = 0, mistakes = 0, gained = 0;
    const first = !visited[c.id];
    const next = () => { qi++; if (qi < qs.length) showQ(); else finish(); };
    function showQ() {
      const q = qs[qi];
      if (q.type === 'flag') {
        showOv('<div class="gt-card"><h2>🏳️ Flaggen werden geladen …</h2></div>');
        loadFlags(q.flags, (ok) => { if (!ok) { next(); return; } renderQ(q); });
      } else renderQ(q);
    }
    function renderQ(q) {
      let tries = 0, done = false;
      const card = showOv('<div class="gt-card"></div>');
      const wrap = el('div'), fb = el('div', 'gt-feedback');
      card.append(el('div', 'gt-small', `🛬 Gelandet ${texte.gelandet(c)}!  ·  Aufgabe ${qi + 1} von ${qs.length}`), el('h2', '', q.t), wrap, fb);
      function answer(b, ok) {
        if (done || b.disabled) return;
        if (ok) {
          done = true; b.classList.add('gt-good');
          const pts = tries === 0 ? 10 : (tries === 1 ? 5 : (tries === 2 ? 2 : 0));
          if (first) gained += pts;
          mistakes += tries;
          fb.textContent = tries === 0 ? '✅ Richtig! Super!' : '✅ Richtig!';
          tone([660, 880]);
          setTimeout(next, 1100);
        } else {
          tries++; b.classList.add('gt-bad'); b.disabled = true;
          fb.textContent = 'Fast! Probier es nochmal 🙂'; tone([220]);
        }
      }
      if (q.type === 'flag') {
        wrap.className = 'flags';
        q.flags.forEach((f) => {
          const b = el('button', 'gt-option flagopt'); b.type = 'button';
          const im = el('img'); im.src = flagURL(f); im.alt = 'Flagge';
          b.appendChild(im);
          b.addEventListener('click', () => answer(b, f.id === q.ans));
          wrap.appendChild(b);
        });
      } else {
        q.opts.forEach((o) => {
          const b = el('button', 'gt-option', o); b.type = 'button';
          b.addEventListener('click', () => answer(b, o === q.ans));
          wrap.appendChild(b);
        });
      }
    }
    function finish() {
      const stars = mistakes === 0 ? 3 : (mistakes <= cfg.sterne2 ? 2 : 1);
      if (first) { visited[c.id] = stars; score += gained; save(); melde(); }
      else if (stars > (visited[c.id] || 0)) { visited[c.id] = stars; save(); }
      updateScore(); refreshPins();
      tone([523, 659, 784, 1047]);
      const all = visitedCount() >= NC;
      const card = showOv(`<div class="gt-card"><div class="stars">${'⭐'.repeat(stars)}<span style="opacity:.25">${'⭐'.repeat(3 - stars)}</span></div>
        <h2>Geschafft: ${c.name}!</h2>${texte.ergebnis(c)}
        <p class="gt-small">${first ? `+${gained} Punkte` : 'Geübt – Punkte gibt es nur beim ersten Mal'}</p></div>`);
      const b = el('button', 'gt-btn', all ? '🏆 Zum Ziel!' : 'Weiterfliegen ✈️'); b.type = 'button';
      b.addEventListener('click', () => {
        hideOv();
        if (all) { showWin(); return; }
        if ((target && target.id === c.id) || !target) chooseTarget(false);
        refreshPins();
        state = 'fly';
      });
      card.appendChild(row(b));
      if (all) target = null;
    }
    showQ();
  }
  function showWin() {
    state = 'win'; kitState();
    const card = showOv(`<div class="gt-card"><div class="gt-emoji" style="font-size:70px">🏆</div><h1>${texte.gewinn.titel}</h1><p>${texte.gewinn.text(NC)}</p><p class="stars">⭐ ${score}</p></div>`);
    const b = el('button', 'gt-btn', 'Nochmal spielen'); b.type = 'button';
    b.addEventListener('click', () => { reset(); updateScore(); hideOv(); chooseTarget(false); refreshPins(); state = 'fly'; kitState(); });
    card.appendChild(row(b, homeBtn()));
    tone([523, 659, 784, 1047, 1319]);
  }
  function showStart() {
    const has = visitedCount() > 0 && visitedCount() < NC;
    const card = showOv(`<div class="gt-card">${texte.start}</div>`);
    const go = (fresh) => {
      if (fresh) reset();
      hideOv();
      ['mission', 'score', 'mini', 'bN', 'bL', 'bR', 'bB'].forEach((id) => $(id).classList.remove('hidden'));
      updateScore(); chooseTarget(false); refreshPins(); state = 'fly'; kitState();
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.resume) ac.resume(); } catch { /* ohne Ton */ }
    };
    const b = el('button', 'gt-btn', has ? `Weiterspielen (${visitedCount()}/${NC})` : 'Los geht’s!'); b.type = 'button';
    b.addEventListener('click', () => go(false));
    const buttons = [b, homeBtn()];
    if (has) { const b2 = el('button', 'gt-btn gt-alt', 'Neu starten'); b2.type = 'button'; b2.addEventListener('click', () => go(true)); buttons.push(b2); }
    card.appendChild(row(...buttons));
  }

  /* Zugang für Extras (z. B. Bauwerke in weltflug/bauwerke.js) */
  const api = {
    THREE, P, nearX, tone, makeLabel, isMobile,
    get scene() { return scene; }, get state() { return state; }, get curPin() { return curPin; }, get miniCtx() { return miniCtx; },
    show: showOv, el, row,
    addScore(n) { score += n; save(); melde(); updateScore(); },
    save, updateScore,
    weiter() { hideOv(); state = 'fly'; },
  };

  /* ---------- Hauptschleife ---------- */
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), dp = new THREE.Vector3(), dl = new THREE.Vector3();
  const R = cfg.rand;
  let lastClampToast = 0, hudT = -1, ctx = null;

  function update(dt, t) {
    ctx.uniforms.uTime.value = t;
    const flying = (state === 'fly' || state === 'menu');
    let yT = 3.2, i, c;
    let tgtTurn = 0;
    if (state === 'menu') tgtTurn = 0.28;
    else if (state === 'fly') tgtTurn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (flying) {
      P.turn += (tgtTurn - P.turn) * Math.min(1, dt * 6);
      P.yaw += P.turn * F.turn * dt;
      const sp = F.speed * (input.boost ? F.boost : (input.slow ? F.slow : 1));
      P.x += Math.sin(P.yaw) * sp * dt; P.z -= Math.cos(P.yaw) * sp * dt;
      if (X && X.cruiseY) yT = X.cruiseY();
      P.y += (yT - P.y) * Math.min(1, dt * (yT > P.y ? F.climb : 1.6));
      const cx = cfg.wrap ? P.x : Math.min(R.x1, Math.max(R.x0, P.x)), cz = Math.min(R.z1, Math.max(R.z0, P.z));
      if ((cx !== P.x || cz !== P.z) && state === 'fly' && t - lastClampToast > 2.5) { kit.toast(R.text); lastClampToast = t; }
      P.x = cx; P.z = cz;
    } else if (state === 'landing' || state === 'win') {
      P.turn += (0 - P.turn) * Math.min(1, dt * 4);
      if (curPin) { const k = Math.min(1, dt * 2.4); P.x += (curPin.x - P.x) * k; P.z += (curPin.z - P.z) * k; }
      P.y += (0.55 - P.y) * Math.min(1, dt * 2.2);
    }
    let pitch = Math.max(-0.35, Math.min(0.3, (yT - P.y) * 0.12 * (flying ? 1 : -1)));
    if (!flying) pitch = Math.max(-0.3, Math.min(0.2, (P.y - 0.55) * -0.08));
    plane.position.set(P.x, P.y, P.z);
    plane.rotation.set(pitch, -P.yaw, -P.turn * 0.6);
    prop.rotation.z += dt * 45;
    shadow.position.set(P.x, 0.05, P.z); shadow.rotation.z = -P.yaw;
    const ss = Math.max(0.5, 1.3 - P.y * 0.12); shadow.scale.set(ss * 1.7, ss, 1);

    /* Endlose Karte: Karte, Stecknadeln und Extras zum Flugzeug holen */
    if (map.update) map.update(P);
    if (cfg.wrap) for (i = 0; i < NC; i++) { c = C[i]; c.pin.x = nearX(c.pin.bx); c.pin.group.position.x = c.pin.x; }
    if (X && X.update) X.update(t);

    /* Nähe zu einer Hauptstadt – das Ziel hat Vorrang, wenn mehrere Hauptstädte dicht beieinander liegen */
    if (state === 'fly') {
      const R2 = F.rLand * F.rLand;
      let best = null, bd = 1e9;
      for (i = 0; i < NC; i++) {
        const p = C[i].pin, dx = p.x - P.x, dz = p.z - P.z; let d = dx * dx + dz * dz;
        if (C[i] === target && d < R2) d = -1;
        if (d < bd) { bd = d; best = C[i]; }
      }
      if (X && X.ziele) X.ziele.forEach((b) => { const dx = b.pin.x - P.x, dz = b.pin.z - P.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = b; } });
      if (lockId) {
        const lp = (BYID[lockId] || (X && X.byId && X.byId[lockId])).pin, ddx = lp.x - P.x, ddz = lp.z - P.z;
        if (ddx * ddx + ddz * ddz > (F.rLand + 1.2) * (F.rLand + 1.2)) lockId = null;
      }
      if (best && bd < R2 && best.id !== lockId) {
        if (nearC !== best) { nearC = best; $('land').textContent = `🛬 ${best.pin.extra ? best.at : texte.landen(best)} landen`; $('land').classList.remove('hidden'); }
      } else if (nearC) { nearC = null; $('land').classList.add('hidden'); }
    }

    /* Kamera */
    if (state === 'landing' || state === 'win') {
      const cp = curPin || { x: P.x, z: P.z };
      if (cp.kamera) cp.kamera(dp, dl);
      else { dp.set(cp.x + 3.2, 1.9, cp.z + 4.4); dl.set(cp.x, 0.8, cp.z); }
    } else {
      const fx = Math.sin(P.yaw), fz = -Math.cos(P.yaw);
      dp.set(P.x - fx * 6.8, P.y + 2.7, P.z - fz * 6.8); dl.set(P.x + fx * 9, P.y - 1.0, P.z + fz * 9);
    }
    const kk = 1 - Math.exp(-dt * (flying ? 7 : 2.2));
    camPos.lerp(dp, kk); camLook.lerp(dl, kk);
    camera.position.copy(camPos); camera.lookAt(camLook);

    /* Stecknadeln, Beschriftungen, Strahl, Wolken */
    const pulse = 1 + 0.18 * Math.sin(t * 5);
    const verdeckt = state !== 'fly' && curPin && curPin.extra; /* beim Bauwerk verdecken Ländernamen sonst die Sicht */
    for (i = 0; i < NC; i++) {
      c = C[i];
      c.pin.ball.scale.setScalar(c === target ? pulse * 1.25 : 1);
      c.pin.ring.scale.setScalar(c === target ? 1 + 0.25 * Math.sin(t * 4) : 1);
      const lx = nearX(c.lbx), ddx = lx - P.x, ddz = c.lz - P.z;
      const op = verdeckt ? 0 : Math.max(0, Math.min(1, 1.25 - Math.sqrt(ddx * ddx + ddz * ddz) / 17));
      if (op > 0.02 && !c.sprite) addLabel(c, lx);
      if (c.sprite) { c.sprite.position.x = lx; c.sprite.material.opacity = op; c.sprite.visible = op > 0.02; }
    }
    if (target) {
      beam.position.x = target.pin.x; beam.position.z = target.pin.z;
      const bdx = target.pin.x - camera.position.x, bdz = target.pin.z - camera.position.z, bdd = Math.sqrt(bdx * bdx + bdz * bdz);
      beam.material.opacity = (0.3 + 0.12 * Math.sin(t * 4)) * Math.min(1, Math.max(0, (bdd - 3) / 4));
    }
    clouds.forEach((cl) => {
      if (cfg.clouds.follow) {
        cl.userData.ox += cl.userData.v * dt;
        cl.position.x = P.x + mod(cl.userData.ox - P.x, 150) - 75;
        cl.position.z = P.z + mod(cl.userData.oz - P.z, 150) - 75;
      } else {
        cl.position.x += cl.userData.v * dt;
        if (cl.position.x > MW / 2 + 5) cl.position.x = -MW / 2 - 5;
      }
    });

    /* Anzeige: Pfeil und Entfernung zum Ziel */
    if (target && (state === 'fly' || state === 'menu')) {
      const tx = target.pin.x - P.x, tz = target.pin.z - P.z;
      arrow.style.transform = `rotate(${((Math.atan2(tx, -tz) - P.yaw) * 180 / Math.PI).toFixed(1)}deg)`;
      if (t - hudT > 0.25 || t < hudT) { hudT = t; $('tgtDist').textContent = texte.entfernung(target, P); }
    }
    drawMini(t);
  }

  function drawMini(t) {
    const cv = $('mini');
    if (!miniBild || cv.classList.contains('hidden')) return;
    const w = cv.width, h = cv.height;
    miniCtx.drawImage(miniBild, 0, 0, w, h);
    const m = cfg.wrap ? (x, z) => [mod(x / MW + 0.5, 1) * w, (z + MH / 2) / MH * h] : (x, z) => [(x + MW / 2) / MW * w, (z + MH / 2) / MH * h];
    C.forEach((c) => {
      const p = m(c.pin.bx, c.pin.z), v = visited[c.id];
      if (mini.eckig) {
        if (v) { miniCtx.fillStyle = '#0f7a3a'; miniCtx.fillRect(p[0] - 2, p[1] - 2, 4, 4); }
        else { miniCtx.fillStyle = 'rgba(255,255,255,.85)'; miniCtx.fillRect(p[0] - 1, p[1] - 1, 2, 2); }
      } else {
        miniCtx.beginPath(); miniCtx.arc(p[0], p[1], v ? mini.dot[0] : mini.dot[1], 0, 6.283);
        miniCtx.fillStyle = v ? '#1fae55' : '#ffffff'; miniCtx.fill();
        miniCtx.lineWidth = 1.5; miniCtx.strokeStyle = '#16324f'; miniCtx.stroke();
      }
    });
    if (X && X.mini) X.mini(m);
    if (target) {
      const q = m(target.pin.bx, target.pin.z), r = mini.ring + 4 * Math.abs(Math.sin(t * 4));
      miniCtx.beginPath(); miniCtx.arc(q[0], q[1], r, 0, 6.283); miniCtx.lineWidth = 3; miniCtx.strokeStyle = '#ff9f1c'; miniCtx.stroke();
      if (mini.eckig) { miniCtx.beginPath(); miniCtx.arc(q[0], q[1], 2.5, 0, 6.283); miniCtx.fillStyle = '#ffd23f'; miniCtx.fill(); }
    }
    const pp = m(P.x, P.z);
    miniCtx.save(); miniCtx.translate(pp[0], pp[1]); miniCtx.rotate(P.yaw);
    miniCtx.beginPath(); miniCtx.moveTo(0, -11); miniCtx.lineTo(8, 9); miniCtx.lineTo(0, 5); miniCtx.lineTo(-8, 9); miniCtx.closePath();
    miniCtx.fillStyle = '#e53935'; miniCtx.fill(); miniCtx.lineWidth = 2; miniCtx.strokeStyle = '#fff'; miniCtx.stroke(); miniCtx.restore();
  }

  function frame(now) {
    raf = 0;
    if (paused) return; /* Pause: kein Zeichnen, das Gerät bleibt kühl */
    raf = requestAnimationFrame(frame);
    /* Menü und offene Fenster (Fragen, Gewinn): die Szene lebt nur mit 20 Bildern/s weiter */
    if (state !== 'fly' && state !== 'landing' && now && now - lastDraw < 50) return;
    lastDraw = now || 0;
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
    if (quality && state === 'fly') quality.frame(raw);
    update(dt, clock.elapsedTime);
    renderer.render(scene, camera);
  }

  /* Zugang für den Durchspiel-Test (tools/flugtest.js), nur mit ?test in der Adresse */
  if (/[?&]test\b/.test(location.search)) {
    window.FLUGTEST = {
      C, P, extras: X,
      state: () => state, score: () => score, near: () => nearC && nearC.id,
      letztesZiel() { visited = {}; score = 0; C.slice(0, -1).forEach((c) => { visited[c.id] = 3; }); return C[C.length - 1]; },
      landen(c) { state = 'landing'; lockId = c.id; const qs = cfg.buildQs(c); window.FLUGTEST.qs = qs; openQuiz(c, qs); },
    };
  }

  return {
    pause() { paused = true; },
    resume() { paused = false; if (clock) clock.getDelta(); if (!raf && state !== 'loading') frame(); },
    setMuted(v) { muted = v; },
    start(k) {
      kit = k;
      load();
      if (!THREE) { $('loading').textContent = 'Das Spiel konnte nicht geladen werden. Bitte lade die Seite neu.'; return; }
      try { ctx = setupScene(); } catch {
        $('loading').textContent = 'Dein Browser kann leider kein 3D (WebGL). Bitte probiere einen anderen Browser.';
        return;
      }
      quality = createQuality({ renderer });
      kitState();
      setTimeout(() => {
        try {
          buildPlane();
          map = cfg.buildMap(ctx);
          buildWorld();
          if (cfg.scenery) cfg.scenery(ctx);
          if (X && X.build) X.build(ctx, api);
        } catch (e) {
          $('loading').textContent = `Leider ist beim Laden ein Fehler passiert: ${e.message}`;
          return;
        }
        miniBild = map.mini;
        const mc = $('mini'); mc.width = miniBild.width; mc.height = miniBild.height; mc.style.aspectRatio = `${miniBild.width}/${miniBild.height}`;
        miniCtx = mc.getContext('2d');
        /* Kamera sofort hinter das Flugzeug setzen */
        const fx = Math.sin(P.yaw), fz = -Math.cos(P.yaw);
        camPos.set(P.x - fx * 6.8, P.y + 2.7, P.z - fz * 6.8); camLook.set(P.x + fx * 9, P.y - 1.0, P.z + fz * 9);
        state = 'menu';
        updateScore();
        $('loading').classList.add('hidden');
        showStart();
        if (!paused) frame();
      }, 60);
    },
  };
}
