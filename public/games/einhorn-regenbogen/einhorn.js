/* Einhorn Regenbogen – das Einhorn: weißer Perlmutt-Körper, Regenbogen-Mähne und -Schweif, goldenes Horn,
   große Augen, rosa Bäckchen. Läuft in -z (vom Betrachter weg), Hufe bei y = 0.

   const e = baueEinhorn({ blase });
   e.group                         in die Szene hängen, Position/Drehung setzt das Spiel
   e.update(dt, { tempo, luft, flug, sitzen, t })
                                   tempo = Laufgeschwindigkeit (0 = steht), luft 0…1 (Sprung), flug 0…1 (Turbo mit Flügeln),
                                   sitzen 0…1 (nach dem letzten Schlammloch)
   e.schild(an), e.dreck(0…1)      Seifenblase drumherum, Schlammflecken auf dem Fell
   e.hornSpitze(v)                 Weltposition der Hornspitze (Glitzer)
   e.schweifEnde(v)                Weltposition des Schweifendes (Regenbogen-Band im Turbo) */
import { REGENBOGEN, randLicht, teil, verbinde } from './bau.js';
import { streifen } from './texturen.js';

const THREE = window.THREE;
const FELL = '#fff8fc', SCHNAUZE = '#ffdcee', HUF = '#c7a0ff';

export function baueEinhorn({ blase }) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const koerper = new THREE.Group();
  group.add(koerper);
  const mat = randLicht(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x5a4656, emissive: 0x3d2a3a }), '#c39cff', 0.5);

  /* Rumpf mit Brust, Hinterteil und Hals */
  koerper.add(new THREE.Mesh(verbinde([
    teil(new THREE.SphereGeometry(1, 28, 20), FELL, { p: [0, 1.16, 0.05], s: [0.47, 0.45, 0.78] }),
    teil(new THREE.SphereGeometry(0.41, 24, 16), FELL, { p: [0, 1.22, -0.44], s: [1, 1.04, 0.95] }),
    teil(new THREE.SphereGeometry(0.42, 24, 16), FELL, { p: [0, 1.15, 0.43], s: [1, 0.98, 1] }),
    teil(new THREE.SphereGeometry(0.27, 18, 12), FELL, { p: [0, 1.5, -0.6] }),
    teil(new THREE.CylinderGeometry(0.2, 0.3, 0.92, 20), FELL, { p: [0, 1.72, -0.72], r: [-0.55, 0, 0] }),
  ]), mat));

  /* Mähne: lange Strähnen in Regenbogenfarben, die über den Hals zur rechten Seite fallen */
  const maehne = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8, y = 2.3 - 0.8 * t, z = -0.82 + 0.58 * t, f = REGENBOGEN[i % 7];
    maehne.push(teil(new THREE.SphereGeometry(1, 14, 10), f, { p: [0.04, y, z], s: [0.1, 0.17 - 0.03 * t, 0.15], r: [0.5, 0, 0] }));
    maehne.push(teil(new THREE.SphereGeometry(1, 14, 10), f, { p: [0.15, y - 0.17, z + 0.04], s: [0.075, 0.24 - 0.04 * t, 0.12], r: [0.4, 0, -0.45] }));
    maehne.push(teil(new THREE.SphereGeometry(1, 12, 8), REGENBOGEN[(i + 3) % 7], { p: [-0.08, y - 0.05, z + 0.03], s: [0.07, 0.15, 0.11], r: [0.5, 0, 0.35] }));
  }
  const maehneMesh = new THREE.Mesh(verbinde(maehne), randLicht(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: 0x777777 }), '#ffffff', 0.35, 3));
  koerper.add(maehneMesh);

  /* Kopf (nickt beim Galopp) */
  const kopf = new THREE.Group();
  kopf.position.set(0, 2.08, -0.96);
  koerper.add(kopf);
  const kopfTeile = [
    teil(new THREE.SphereGeometry(0.34, 26, 18), FELL, { p: [0, 0.05, -0.08], s: [0.92, 0.95, 1.08] }),
    teil(new THREE.SphereGeometry(0.26, 20, 14), SCHNAUZE, { p: [0, -0.1, -0.4], s: [0.86, 0.74, 1] }),
  ];
  for (const s of [-1, 1]) {
    kopfTeile.push(
      teil(new THREE.SphereGeometry(0.035, 8, 6), '#e57fb0', { p: [s * 0.09, -0.07, -0.63] }),
      teil(new THREE.SphereGeometry(0.075, 12, 8), '#ff9ccc', { p: [s * 0.25, -0.06, -0.33], s: [1, 0.55, 0.4] }),
      teil(new THREE.ConeGeometry(0.09, 0.28, 12), FELL, { p: [s * 0.17, 0.39, 0.0], r: [0.12, 0, -s * 0.32] }),
      teil(new THREE.ConeGeometry(0.05, 0.18, 10), '#ffb3d6', { p: [s * 0.172, 0.37, -0.045], r: [0.12, 0, -s * 0.32] }),
    );
  }
  /* Augen (eigenes Material ohne Perlmutt-Leuchten, damit sie schön dunkel glänzen) und Wimpern */
  const augen = [];
  for (const s of [-1, 1]) augen.push(
    teil(new THREE.SphereGeometry(0.09, 16, 12), '#22102e', { p: [s * 0.25, 0.1, -0.22], s: [0.85, 1.05, 0.85] }),
    teil(new THREE.SphereGeometry(0.032, 8, 6), '#ffffff', { p: [s * 0.29, 0.15, -0.27] }),
    teil(new THREE.SphereGeometry(0.018, 6, 4), '#ffffff', { p: [s * 0.3, 0.07, -0.25] }),
  );
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    augen.push(teil(new THREE.BoxGeometry(0.018, 0.07, 0.018), '#2b1640', { p: [s * (0.3 + k * 0.012), 0.2 + k * 0.012, -0.2 + k * 0.03], r: [0, 0, -s * (0.5 + k * 0.35)] }));
  }
  kopf.add(new THREE.Mesh(verbinde(kopfTeile), mat));
  kopf.add(new THREE.Mesh(verbinde(augen), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 140, specular: 0xffffff })));
  /* Stirnlocke */
  kopf.add(new THREE.Mesh(verbinde([
    teil(new THREE.SphereGeometry(0.13, 12, 8), REGENBOGEN[0], { p: [0, 0.34, -0.2] }),
    teil(new THREE.SphereGeometry(0.11, 12, 8), REGENBOGEN[5], { p: [0.1, 0.3, -0.27] }),
    teil(new THREE.SphereGeometry(0.11, 12, 8), REGENBOGEN[4], { p: [-0.1, 0.3, -0.27] }),
    teil(new THREE.SphereGeometry(0.13, 12, 8), REGENBOGEN[2], { p: [0, 0.38, 0.0] }),
  ]), maehneMesh.material));
  /* Horn: Spirale in Gold */
  const hornTex = streifen('#ffe9a3', '#ffc23d', 3); hornTex.repeat.set(1, 2.5);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.62, 18, 1), new THREE.MeshPhongMaterial({ map: hornTex, shininess: 140, specular: 0xffffff, emissive: 0x4a3000 }));
  horn.position.set(0, 0.46, -0.2); horn.rotation.x = -0.5;
  kopf.add(horn);

  /* Beine: Hüfte → Knie → Huf */
  const obenGeo = verbinde([teil(new THREE.CylinderGeometry(0.12, 0.1, 0.52, 12), FELL, { p: [0, -0.26, 0] })]);
  const untenGeo = verbinde([
    teil(new THREE.CylinderGeometry(0.095, 0.085, 0.38, 12), FELL, { p: [0, -0.19, 0] }),
    teil(new THREE.CylinderGeometry(0.105, 0.125, 0.12, 12), HUF, { p: [0, -0.43, 0] }),
    teil(new THREE.TorusGeometry(0.1, 0.035, 6, 12), '#ffd6f0', { p: [0, -0.35, 0], r: [Math.PI / 2, 0, 0] }),
  ]);
  const beine = [[-0.22, -0.48, 0, true], [0.22, -0.48, 0.12, true], [-0.22, 0.52, 0.5, false], [0.22, 0.52, 0.62, false]].map(([x, z, off, vorne]) => {
    const huefte = new THREE.Group(); huefte.position.set(x, 0.98, z); koerper.add(huefte);
    huefte.add(new THREE.Mesh(obenGeo, mat));
    const knie = new THREE.Group(); knie.position.y = -0.5; huefte.add(knie);
    knie.add(new THREE.Mesh(untenGeo, mat));
    return { huefte, knie, off, vorne };
  });

  /* Schweif: Kette aus Regenbogen-Kugeln (InstancedMesh), schwingt beim Laufen */
  const SCHWEIF = 18;
  const schweif = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhongMaterial({ shininess: 80, specular: 0x777777, emissive: 0x1a0820 }), SCHWEIF);
  schweif.frustumCulled = false;
  const farbeAuf = (u) => { const f = u * 6, i = Math.min(5, Math.floor(f)); return new THREE.Color(REGENBOGEN[i]).lerp(new THREE.Color(REGENBOGEN[i + 1]), f - i); };
  for (let i = 0; i < SCHWEIF; i++) schweif.setColorAt(i, farbeAuf(i / (SCHWEIF - 1)));
  koerper.add(schweif);
  const sm = new THREE.Matrix4(), sp = new THREE.Vector3(), sq = new THREE.Quaternion(), ss = new THREE.Vector3();
  const schweifPos = [], richtung = new THREE.Vector3(), vorne = new THREE.Vector3(0, 0, 1);

  /* Flügel (nur im Turbo) */
  const fluegelForm = new THREE.Shape();
  fluegelForm.moveTo(0, 0);
  fluegelForm.bezierCurveTo(0.3, 0.45, 0.85, 0.95, 1.35, 0.85);
  fluegelForm.bezierCurveTo(1.15, 0.62, 1.2, 0.5, 1.02, 0.4);
  fluegelForm.bezierCurveTo(1.05, 0.25, 0.9, 0.2, 0.78, 0.14);
  fluegelForm.bezierCurveTo(0.75, 0.02, 0.55, -0.04, 0.4, 0.0);
  fluegelForm.bezierCurveTo(0.25, -0.06, 0.1, -0.05, 0, 0);
  const fg = new THREE.ShapeGeometry(fluegelForm, 16);
  {
    const p = fg.attributes.position, c = new Float32Array(p.count * 3);
    const a = new THREE.Color('#ffffff'), b = new THREE.Color('#ffb6e6'), d = new THREE.Color('#b9a2ff');
    for (let i = 0; i < p.count; i++) { const u = Math.min(1, p.getX(i) / 1.35); const m = u < 0.5 ? a.clone().lerp(b, u * 2) : b.clone().lerp(d, (u - 0.5) * 2); c.set([m.r, m.g, m.b], i * 3); }
    fg.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  const fluegelMat = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 40, emissive: 0x2a1a2a });
  const fluegel = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.3, 1.55, -0.25);
    const m = new THREE.Mesh(fg, fluegelMat); m.scale.set(s * 1.15, 1.15, 1.15); m.rotation.y = s * 0.25;
    g.add(m); koerper.add(g); g.visible = false;
    return { g, s };
  });

  /* Schild (Seifenblase) und Schlammflecken */
  const schildMesh = new THREE.Mesh(new THREE.SphereGeometry(1.45, 32, 20), blase);
  schildMesh.position.set(0, 1.25, 0); schildMesh.visible = false; schildMesh.renderOrder = 5;
  group.add(schildMesh);
  const dreckMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, transparent: true, opacity: 0 });
  const dreckMesh = new THREE.Mesh(verbinde([
    [0.38, 1.3, 0.2], [-0.36, 1.0, 0.4], [0.12, 1.58, 0.15], [-0.25, 1.42, -0.45], [0.3, 0.95, -0.3], [0.05, 1.3, 0.9], [-0.42, 1.25, -0.05], [0.16, 0.6, -0.48], [-0.2, 0.45, 0.5],
  ].map((p, i) => teil(new THREE.SphereGeometry(0.11 + (i % 3) * 0.03, 10, 8), i % 2 ? '#6b4128' : '#8a5a3b', { p, s: [1, 0.75, 1] }))), dreckMat);
  dreckMesh.visible = false;
  koerper.add(dreckMesh);

  /* ---------- Bewegung ---------- */
  let phase = 0, scharren = 0;
  const spitze = new THREE.Vector3(0, 0.33, 0);
  const api = {
    group, koerper,
    update(dt, { tempo = 0, luft = 0, flug = 0, sitzen = 0, t = 0 } = {}) {
      const lauf = Math.min(1, tempo / 6);
      phase += dt * (lauf > 0.02 ? 1.4 + tempo * 0.09 : 0) * Math.PI * 2;
      const ruhe = (1 - lauf) * (1 - sitzen);
      const g = lauf * (1 - luft) * (1 - flug) * (1 - sitzen);
      /* Schritt beim Stehen: ab und zu mit dem Huf scharren */
      scharren = Math.max(0, scharren - dt);
      if (ruhe > 0.8 && scharren <= 0 && Math.random() < dt * 0.35) scharren = 0.9;
      const scharr = scharren > 0 ? Math.sin((0.9 - scharren) / 0.9 * Math.PI) : 0;
      for (const b of beine) {
        const a = phase + b.off * Math.PI * 2;
        let h = g * Math.sin(a) * 0.8, k = g * -Math.max(0, Math.sin(a + 1.7)) * 1.35;
        h += luft * (b.vorne ? 0.95 : -0.75) * (1 - flug) + flug * (b.vorne ? 0.7 : -0.55);
        k += luft * -1.5 * (1 - flug) + flug * -1.25;
        h += sitzen * (b.vorne ? -0.15 : 1.25); k += sitzen * (b.vorne ? 0 : -2.3);
        if (b.vorne && b.off === 0) { h += ruhe * scharr * 0.7; k += ruhe * scharr * -1.2; }
        b.huefte.rotation.x = h; b.knie.rotation.x = k;
      }
      koerper.position.y = g * (Math.sin(phase) * 0.5 + 0.5) * 0.16 + ruhe * Math.sin(t * 2.2) * 0.02 - sitzen * 0.42;
      koerper.rotation.x = g * Math.cos(phase) * 0.06 + luft * -0.12 * (1 - flug) + flug * -0.08 + sitzen * -0.22;
      kopf.rotation.x = g * Math.sin(phase + 0.9) * 0.12 - 0.04 + ruhe * Math.sin(t * 0.9) * 0.06 + sitzen * 0.35;
      kopf.rotation.y = ruhe * Math.sin(t * 0.55) * 0.35;
      kopf.rotation.z = ruhe * Math.sin(t * 0.7 + 1) * 0.08;
      maehneMesh.rotation.z = Math.sin(phase * 2) * 0.03 * lauf + Math.sin(t * 2) * 0.01;
      /* Schweif */
      const wehen = Math.max(lauf, flug);
      for (let i = 0; i < SCHWEIF; i++) {
        const u = i / (SCHWEIF - 1);
        const x = Math.sin(t * (4 + lauf * 6) - i * 0.4) * 0.018 * i * (0.6 + wehen * 0.5);
        const y = 1.45 + wehen * (0.16 * u - 0.34 * u * u) + (1 - wehen) * (0.15 * u - 1.05 * u * u) + Math.sin(phase * 2 - i * 0.4) * 0.02 * g * i * 0.3;
        const z = 0.88 + u * (0.55 + wehen * 0.75);
        const r = 0.08 + 0.08 * Math.sin(u * Math.PI * 0.8) + u * u * 0.05;
        sp.set(x, y - sitzen * 0.3, z);
        schweifPos[i] = schweifPos[i] || new THREE.Vector3();
        /* jedes Glied zeigt in Richtung des vorigen: ein weicher, fließender Schweif statt einer Perlenkette */
        if (i > 0) { richtung.subVectors(sp, schweifPos[i - 1]).normalize(); sq.setFromUnitVectors(vorne, richtung); }
        else sq.identity();
        schweifPos[i].copy(sp);
        ss.set(r * 1.05, r, r * 2.3); sm.compose(sp, sq, ss);
        schweif.setMatrixAt(i, sm);
      }
      schweif.instanceMatrix.needsUpdate = true;
      /* Flügel */
      for (const f of fluegel) {
        f.g.visible = flug > 0.02;
        f.g.scale.setScalar(Math.max(0.01, flug));
        f.g.rotation.z = f.s * (0.25 + Math.sin(t * 11) * 0.55);
        f.g.rotation.y = f.s * -0.35;
      }
    },
    schild(an) { schildMesh.visible = an; },
    schildMesh,
    dreck(w) { dreckMat.opacity = w; dreckMesh.visible = w > 0.02; },
    hornSpitze(v) { return horn.localToWorld(v.copy(spitze)); },
    schweifEnde(v) { const p = schweifPos[SCHWEIF - 1]; return p ? koerper.localToWorld(v.copy(p)) : v.set(0, 1.4, 1.6); },
  };
  return api;
}
