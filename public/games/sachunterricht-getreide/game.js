/* Getreide-Abenteuer – mit dem Traktor über das Feld zu 10 Stationen.
   Die Stationen und ihr Aufgabenfenster: ../shared/getreide/aufgaben.js (gemeinsam mit der Getreideernte).
   Kit: ../shared/kit/kit.js (Leiste, Pause, Ton). Test-Zugang mit ?test: window.GETREIDE. */
import { startKit, createQuality } from '../shared/kit/kit.js';
import { createAufgaben } from '../shared/getreide/aufgaben.js';

const THREE = window.THREE;

// --- GERÄTE-ERKENNUNG (Desktop vs. Touch/Mobile ohne Tastatur) ---
const isMobileMode = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth <= 820);

function updateDeviceUI() {
    const touchDiv = document.getElementById('touch-controls');
    const hintDiv = document.getElementById('controls-hint');

    if (isMobileMode) {
        touchDiv.style.display = 'flex';
        hintDiv.innerText = '🚜 Unten auf die Pfeile tippen';
    } else {
        touchDiv.style.display = 'none';
        hintDiv.innerText = '🚜 Pfeiltasten (↑ ↓ ← →) zum Fahren';
    }
}

// Game-Test: Fehlversuche und Zeit für die Bestenliste
let fehler = 0;
let startZeit = Date.now(), pausiertSeit = 0;
function zeigeErgebnis() {
    const sekunden = Math.min(86400, Math.round((Date.now() - startZeit) / 1000));
    const zeit = sekunden >= 60 ? `${Math.floor(sekunden / 60)} min ${sekunden % 60} s` : `${sekunden} s`;
    document.getElementById('win-stats').innerText = `Fehlversuche: ${fehler} · Zeit: ${zeit}`;
    kit.storage.saveScore({ points: fehler, seconds: sekunden });
    gewonnen = true;
    kit.setState('end'); kit.sound.gewonnen();
}

// --- 3D WELT (THREE.JS) ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.Fog(0x87CEEB, 35, 110);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));   /* scharf auf iPad/iPhone */
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.68));
const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.85);
dirLight.position.set(35, 55, 25);
dirLight.castShadow = true;
scene.add(dirLight);

// Ackerboden & Wiese
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 130),
    new THREE.MeshLambertMaterial({ color: 0x7c5832 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 320),
    new THREE.MeshLambertMaterial({ color: 0x4d7c0f })
);
grass.rotation.x = -Math.PI / 2;
grass.position.y = -0.05;
scene.add(grass);

// Getreidehalme auf dem Feld
const stalkGeo = new THREE.CylinderGeometry(0.06, 0.08, 1.4, 5);
const stalkMat = new THREE.MeshLambertMaterial({ color: 0xeab308 });
const earGeo = new THREE.BoxGeometry(0.16, 0.45, 0.16);
const earMat = new THREE.MeshLambertMaterial({ color: 0xfde047 });

for (let i = 0; i < 420; i++) {
    const x = (Math.random() - 0.5) * 100;
    const z = (Math.random() - 0.5) * 100;
    if (Math.abs(x) < 5 && Math.abs(z) < 5) continue;
    const g = new THREE.Group();
    const s = new THREE.Mesh(stalkGeo, stalkMat); s.position.y = 0.7;
    const e = new THREE.Mesh(earGeo, earMat); e.position.y = 1.5;
    g.add(s); g.add(e);
    g.position.set(x, 0, z);
    scene.add(g);
}

// Traktor bauen
const tractor = new THREE.Group();
const redMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
const blackMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
const glassMat = new THREE.MeshLambertMaterial({ color: 0xbae6fd });
const rimMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 2.4), redMat);
body.position.set(0, 1.1, 0.3);
tractor.add(body);

const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.4), glassMat);
cabin.position.set(0, 2.1, -0.4);
tractor.add(cabin);

const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.2, 1.6), redMat);
roof.position.set(0, 2.8, -0.4);
tractor.add(roof);

function addWheel(r, w, x, y, z) {
    const wg = new THREE.CylinderGeometry(r, r, w, 16);
    wg.rotateZ(Math.PI / 2);
    const wheel = new THREE.Mesh(wg, blackMat);
    wheel.position.set(x, y, z);

    const rg = new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.04, 12);
    rg.rotateZ(Math.PI / 2);
    wheel.add(new THREE.Mesh(rg, rimMat));
    tractor.add(wheel);
}
addWheel(0.85, 0.5, -1.0, 0.85, -0.6);
addWheel(0.85, 0.5,  1.0, 0.85, -0.6);
addWheel(0.55, 0.4, -0.95, 0.55, 1.1);
addWheel(0.55, 0.4,  0.95, 0.55, 1.1);
scene.add(tractor);

// 10 Quiz-Stationen auf dem Feld verteilen
const coords = [
    { x: -12, z: -12 }, { x:  12, z: -12 },
    { x: -20, z:   4 }, { x:  20, z:   4 },
    { x: -14, z:  20 }, { x:  14, z:  20 },
    { x:   0, z: -26 }, { x:   0, z:  30 },
    { x: -32, z: -18 }, { x:  32, z: -18 }
];

const stations = [];
const beaconGeo = new THREE.CylinderGeometry(1.4, 1.4, 6, 16, 1, true);
const cubeGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);

coords.forEach((pos, idx) => {
    const group = new THREE.Group();
    const beacon = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({
        color: 0xfacc15, transparent: true, opacity: 0.45, side: THREE.DoubleSide
    }));
    beacon.position.y = 3;

    const cube = new THREE.Mesh(cubeGeo, new THREE.MeshLambertMaterial({ color: 0xf59e0b }));
    cube.position.y = 1.8;

    group.add(beacon);
    group.add(cube);
    group.position.set(pos.x, 0, pos.z);
    scene.add(group);

    stations.push({
        mesh: group,
        beacon: beacon,
        cube: cube,
        x: pos.x,
        z: pos.z,
        solved: false,
        qIndex: idx,
        cooldown: 0
    });
});

// --- STEUERUNG (NUR PFEILTASTEN + TOUCH D-PAD) ---
const inputState = { up: false, down: false, left: false, right: false };
let isModalOpen = false;
let solvedCount = 0;
let currentStation = null;

window.addEventListener('keydown', (e) => {
    if (isModalOpen) return;
    if (e.key === 'ArrowUp') { inputState.up = true; e.preventDefault(); }
    if (e.key === 'ArrowDown') { inputState.down = true; e.preventDefault(); }
    if (e.key === 'ArrowLeft') { inputState.left = true; e.preventDefault(); }
    if (e.key === 'ArrowRight') { inputState.right = true; e.preventDefault(); }
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp') inputState.up = false;
    if (e.key === 'ArrowDown') inputState.down = false;
    if (e.key === 'ArrowLeft') inputState.left = false;
    if (e.key === 'ArrowRight') inputState.right = false;
});

function bindTouchBtn(id, dir) {
    const btn = document.getElementById(id);
    const start = (e) => { e.preventDefault(); inputState[dir] = true; btn.classList.add('pressed'); };
    const end = (e) => { e.preventDefault(); inputState[dir] = false; btn.classList.remove('pressed'); };
    btn.addEventListener('touchstart', start, { passive: false });
    btn.addEventListener('touchend', end, { passive: false });
    btn.addEventListener('mousedown', start);
    btn.addEventListener('mouseup', end);
    btn.addEventListener('mouseleave', end);
}
bindTouchBtn('btn-up', 'up');
bindTouchBtn('btn-down', 'down');
bindTouchBtn('btn-left', 'left');
bindTouchBtn('btn-right', 'right');

function openQuiz(st) {
    isModalOpen = true;
    currentStation = st;
    inputState.up = inputState.down = inputState.left = inputState.right = false;
    aufgaben.open(st.qIndex, st.solved);
}

function closeModal() {
    isModalOpen = false;
    if (currentStation) {
        currentStation.cooldown = 90; // Kurzer Schutz, damit das Fenster nicht sofort wieder aufspringt
    }
    if (solvedCount === stations.length && !gewonnen) {
        zeigeErgebnis();
        document.getElementById('win-screen').classList.remove('hidden');
    }
}

/* Aufgabenfenster der 10 Stationen: ../shared/getreide/aufgaben.js */
function stationGeloest() {
    if (currentStation.solved) return;
    currentStation.solved = true;
    solvedCount++;
    document.getElementById('score').innerText = solvedCount;
    currentStation.beacon.material.color.setHex(0x22c55e);
    currentStation.cube.material.color.setHex(0x16a34a);
}

let speed = 0, last = performance.now(), raf = 0, lastDraw = 0, paused = false;
let spielLaeuft = false, gewonnen = false;
function animate(now = performance.now()) {
    raf = 0;
    if (paused) return;                                   /* Pause: nichts zeichnen */
    raf = requestAnimationFrame(animate);
    const ruhig = !spielLaeuft || isModalOpen || gewonnen;
    if (ruhig && now - lastDraw < 50) return;              /* Start, Fragen, Ende: 20 Bilder/s */
    lastDraw = now;
    const real = Math.max(0, (now - last) / 1000), dt = Math.min(0.05, real);
    last = now;
    if (!ruhig) quality.frame(real);
    /* Bewegung pro Sekunde statt pro Bild: k = 1 bei 60 Bildern/s (wie bisher), 0,5 bei 120 Hz */
    const k = dt * 60;

    stations.forEach(st => {
        st.cube.rotation.y += 0.02 * k;
        st.cube.rotation.x += 0.01 * k;
        if (st.cooldown > 0) st.cooldown = Math.max(0, st.cooldown - k);
    });

    if (!isModalOpen && spielLaeuft) {
        if (inputState.up) speed = Math.min(speed + 0.015 * k, 0.28);
        else if (inputState.down) speed = Math.max(speed - 0.015 * k, -0.18);
        else speed *= Math.pow(0.9, k);

        if (Math.abs(speed) > 0.01) {
            const dir = speed > 0 ? 1 : -1;
            if (inputState.left) tractor.rotation.y += 0.045 * dir * k;
            if (inputState.right) tractor.rotation.y -= 0.045 * dir * k;
        }

        tractor.position.x += Math.sin(tractor.rotation.y) * speed * k;
        tractor.position.z += Math.cos(tractor.rotation.y) * speed * k;

        tractor.position.x = Math.max(-50, Math.min(50, tractor.position.x));
        tractor.position.z = Math.max(-50, Math.min(50, tractor.position.z));

        stations.forEach(st => {
            if (!st.solved && st.cooldown === 0) {
                const dx = tractor.position.x - st.x;
                const dz = tractor.position.z - st.z;
                if (Math.sqrt(dx * dx + dz * dz) < 2.3) {
                    openQuiz(st);
                }
            }
        });
    }

    const camOffset = new THREE.Vector3(0, 7.5, -12.5);
    camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), tractor.rotation.y);
    camera.position.lerp(tractor.position.clone().add(camOffset), 1 - Math.pow(0.9, k));
    camera.lookAt(tractor.position.x, tractor.position.y + 1.5, tractor.position.z);

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------- Start und Game-Test-Kit (public/games/shared/kit/): Leiste mit Pause, Ton, Vollbild,
   „Alle Spiele“, Pause-Fenster, automatische Pause, Klänge, Detailstufe ---------- */
document.getElementById('startBtn').addEventListener('click', () => {
    spielLaeuft = true;
    startZeit = Date.now();
    document.querySelector('[data-screen="start"]').hidden = true;
    kit.setState('play');
});
document.getElementById('againBtn').addEventListener('click', () => location.reload());
const kit = startKit({
    key: 'sachunterricht-getreide', orientation: 'any',
    pause() { paused = true; pausiertSeit = Date.now(); },
    resume() {
        paused = false; last = performance.now();
        if (spielLaeuft && !gewonnen) startZeit += Date.now() - pausiertSeit;   /* Pause zählt nicht zur Zeit */
        if (!raf) raf = requestAnimationFrame(animate);
    },
});
const quality = createQuality({ renderer });
kit.setState('menu');
const aufgaben = createAufgaben({
    kit, weiterText: 'Weiterfahren',
    onRichtig: stationGeloest,
    onFalsch() { if (!currentStation.solved) fehler++; },
    onSchliessen: closeModal,
});

/* Zugang für den Durchspiel-Test (tools/spieltests/sachunterricht-getreide.js), nur mit ?test */
if (/[?&]test\b/.test(location.search)) window.GETREIDE = { stations, openQuiz, state: () => ({ solved: solvedCount, fehler, offen: isModalOpen, gewonnen }) };

updateDeviceUI();
animate();
