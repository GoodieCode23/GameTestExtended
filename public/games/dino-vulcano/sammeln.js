/* Dino Vulcano – Sammeln im Flug: Bernstein, ein verstecktes Dino-Ei und Fossilien an den Skeletten.
   Reine Belohnung: zählt nicht für die Bestenliste, kein Zeitdruck.

   const sam = baueSammeln(scene, insel, { mobil, ton, abenteuer, dinos: DINOS, baueDino });
   sam.neueRunde(album)        Bernstein wieder auslegen, Ei an einen neuen Ort, Skelette wieder offen
   sam.update(t, dt, { P, fliegt, kamera })  → Ereignisse:
       { bernstein: 0|1, muecke: bool, ei: dino | null, graben: { i, dino } | null, hinweis: text | null }
   sam.gegraben(i)             Skelett i ist in dieser Runde erledigt
   sam.stand()                 für den Test: { bernstein, eiGefunden }
   sam.orte                    { bernstein: [{x,y,z}], ei: {x,z}, skelette: [{x,z,dino}] }

   Bernstein: 14 Tropfen an besonderen Orten (Höhle, Wasserfall, Plateau, über den Kratern, Nachbarinsel, Lagune …).
   In der Nähe fliegen sie dem Flugsaurier entgegen (Magnet) – Kinder müssen nicht genau zielen.
   Einer enthält eine Mücke (Lern-Hinweis: so bleiben Tiere Millionen Jahre erhalten).
   Dino-Ei: jede Runde an einem anderen versteckten Ort, ein Lichtstrahl hilft beim Finden; daraus schlüpft ein Baby.
   Fossilien: 7 Skelette gehören zu 7 Dinos, je 3 Teile (Zahn, Kralle, Schädel) – das Ausgraben macht game.js. */

import { weichTextur, zufall } from './insel.js';

const THREE = window.THREE;
export const SKELETT_DINOS = ['tyrannosaurus', 'triceratops', 'stegosaurus', 'diplodocus', 'velociraptor', 'spinosaurus', 'ankylosaurus'];
export const FOSSIL_TEILE = ['Zahn', 'Kralle', 'Schädel'];

export function baueSammeln(scene, insel, { mobil = false, ton = null, abenteuer = null, dinos = [], baueDino = null } = {}) {
  const { hoehe } = insel;
  const rnd = zufall(31415);
  const glanz = weichTextur('255,255,255', 0.5);
  /* Höhe wie im normalen Flug (über dem Boden ringsum) – dort fliegt der Flugsaurier ohnehin */
  const natur = (x, z) => { let b = hoehe(x, z); for (let a = 0; a < 6.28; a += 1.05) b = Math.max(b, hoehe(x + Math.cos(a) * 7, z + Math.sin(a) * 7)); return Math.max(8, b + 6.5); };

  /* ---------- Orte für den Bernstein ---------- */
  const orte = [];
  const tu = abenteuer && abenteuer.orte.tunnel;
  if (tu) for (const u of [0.3, 0.7]) { const z = tu.zA + (tu.zB - tu.zA) * u; orte.push({ x: tu.x, y: Math.max(0.5, hoehe(tu.x, z)) + 4.4, z }); }
  const F = insel.FALL;
  orte.push({ x: F.see.x - F.dir.x * 2, y: 8.5, z: F.see.z - F.dir.z * 2 });                         // vor dem Wasserfall
  orte.push({ x: F.quelle.x, y: insel.PLATEAU.h + 6.5, z: F.quelle.z });                                 // Plateau, an der Quelle
  orte.push({ x: insel.PLATEAU.x - F.dir.z * 12, y: insel.PLATEAU.h + 6.5, z: insel.PLATEAU.z + F.dir.x * 12 });
  insel.VULKANE.forEach((v) => orte.push({ x: v.x, y: v.top + 12, z: v.z }));                           // im Aufwind
  orte.push({ x: insel.INSEL2.x + 4, y: natur(insel.INSEL2.x + 4, insel.INSEL2.z), z: insel.INSEL2.z }); // Nachbarinsel
  orte.push({ x: insel.INSEL2.x - 5, y: natur(insel.INSEL2.x - 5, insel.INSEL2.z + 6), z: insel.INSEL2.z + 6 });
  orte.push({ x: insel.LAGUNE.x, y: 8, z: insel.LAGUNE.z });                                            // über der Lagune
  /* der Rest: über freiem Land, weit verteilt */
  for (let k = 0; k < 3000 && orte.length < 14; k++) {
    const x = (rnd() - 0.5) * 1.7 * insel.R, z = (rnd() - 0.5) * 1.7 * insel.R, h = hoehe(x, z);
    if (h < 1 || insel.sonder(x, z) || orte.some((o) => Math.hypot(o.x - x, o.z - z) < 35)) continue;
    orte.push({ x, y: natur(x, z), z });
  }
  const N = orte.length;
  const tropfen = new THREE.IcosahedronGeometry(0.62, 1); tropfen.scale(0.85, 1.2, 0.85);
  const bernMat = new THREE.MeshLambertMaterial({ color: 0xffa31a, emissive: 0x9a4400, transparent: true, opacity: 0.93 });
  const bern = new THREE.InstancedMesh(tropfen, bernMat, N);
  bern.frustumCulled = false; scene.add(bern);
  const glowPos = new Float32Array(N * 3);
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  const glow = new THREE.Points(glowGeo, new THREE.PointsMaterial({ color: 0xffc46b, size: 3.2, map: glanz, transparent: true, depthWrite: false, opacity: 0.55, blending: THREE.AdditiveBlending }));
  glow.frustumCulled = false; scene.add(glow);
  const muecke = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: 0x2b1a10 }));
  muecke.scale.set(1.6, 0.7, 0.7); scene.add(muecke);
  const B = orte.map((o, i) => ({ ...o, i, da: true, px: o.x, py: o.y, pz: o.z }));
  let mueckeIn = 0;

  /* ---------- Dino-Ei ---------- */
  const EI_ORTE = [
    { x: insel.INSEL2.x, z: insel.INSEL2.z },
    { x: F.quelle.x + F.dir.z * 6, z: F.quelle.z - F.dir.x * 6 },
    { x: F.see.x - F.dir.z * 10, z: F.see.z + F.dir.x * 10 },
    { x: insel.LAGUNE.x - insel.LAGUNE.x / Math.hypot(insel.LAGUNE.x, insel.LAGUNE.z) * (insel.LAGUNE.r + 8), z: insel.LAGUNE.z - insel.LAGUNE.z / Math.hypot(insel.LAGUNE.x, insel.LAGUNE.z) * (insel.LAGUNE.r + 8) },
    ...(tu ? [{ x: tu.x + 12, z: tu.zB + 22 }] : []),
    { x: insel.VULKANE[2].x - insel.VULKANE[2].r * 1.1, z: insel.VULKANE[2].z },
  ].filter((o) => hoehe(o.x, o.z) > 0.6);
  const ei = new THREE.Group();
  const nestMat = new THREE.MeshLambertMaterial({ color: 0x8d6a40 });
  const nest = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.4, 6, 12), nestMat); nest.rotation.x = Math.PI / 2; ei.add(nest);
  const eiTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#f6ecd2'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 40; i++) { x.fillStyle = i % 3 ? '#8fb86a' : '#5f8f4a'; x.beginPath(); x.arc((i * 37) % 64, (i * 23) % 64, 2 + (i % 4), 0, 6.28); x.fill(); }
    return new THREE.CanvasTexture(c);
  })();
  const eiMesh = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), new THREE.MeshLambertMaterial({ map: eiTex }));
  eiMesh.scale.set(1, 1.35, 1); eiMesh.position.y = 0.85; eiMesh.castShadow = true; ei.add(eiMesh);
  /* Lichtstrahl: von weitem sichtbar, damit Kinder das Ei finden */
  const strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  strahl.position.y = 20; ei.add(strahl);
  scene.add(ei);
  let eiOrt = EI_ORTE[0], eiStatus = 'versteckt', eiZeit = 0, baby = null, babyDino = null;

  /* ---------- Skelette: Fossil-Stellen ---------- */
  const skelette = insel.skelette.slice(0, SKELETT_DINOS.length).map((k, i) => ({ ...k, dino: SKELETT_DINOS[i], offen: true }));
  const funkelPos = new Float32Array(skelette.length * 3);
  skelette.forEach((k, i) => funkelPos.set([k.x, k.h + 2.2, k.z], i * 3));
  const funkelGeo = new THREE.BufferGeometry(); funkelGeo.setAttribute('position', new THREE.BufferAttribute(funkelPos, 3));
  const funkel = new THREE.Points(funkelGeo, new THREE.PointsMaterial({ color: 0xfff6c8, size: 4, map: glanz, transparent: true, depthWrite: false, opacity: 0.6, blending: THREE.AdditiveBlending }));
  funkel.frustumCulled = false; scene.add(funkel);

  const gesagt = new Set();
  const melde = (id, text) => { if (gesagt.has(id)) return null; gesagt.add(id); return text; };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
  let gesammelt = 0;

  function setzeEi(o) {
    eiOrt = o; eiStatus = 'versteckt'; eiZeit = 0;
    const h = hoehe(o.x, o.z);
    ei.position.set(o.x, h, o.z); ei.visible = true;
    eiMesh.visible = true; eiMesh.scale.set(1, 1.35, 1); strahl.visible = true;
    if (baby) { scene.remove(baby.group); baby = null; }
  }

  return {
    orte: { bernstein: orte.map((o) => ({ x: o.x, y: o.y, z: o.z })), get ei() { return { x: eiOrt.x, z: eiOrt.z }; }, skelette: skelette.map((k) => ({ x: k.x, z: k.z, dino: k.dino })) },
    stand: () => ({ bernstein: gesammelt, eiGefunden: eiStatus !== 'versteckt' }),
    neueRunde(album) {
      gesagt.clear(); gesammelt = 0;
      B.forEach((b) => { b.da = true; b.px = b.x; b.py = b.y; b.pz = b.z; });
      mueckeIn = Math.floor(Math.random() * N);
      setzeEi(EI_ORTE[Math.floor(Math.random() * EI_ORTE.length)]);
      /* Baby: am liebsten ein Dino, der noch keins im Album hat */
      const ohne = dinos.filter((d) => !(album.babys || {})[d.id]);
      babyDino = (ohne.length ? ohne : dinos)[Math.floor(Math.random() * (ohne.length || dinos.length))];
      skelette.forEach((k) => { k.offen = ((album.fossilien || {})[k.dino] || 0) < FOSSIL_TEILE.length; });
    },
    gegraben(i) { if (skelette[i]) skelette[i].offen = false; },

    update(t, dt, { P, fliegt, kamera }) {
      const ev = { bernstein: 0, muecke: false, ei: null, graben: null, hinweis: null };
      /* Bernstein: schweben, drehen, Magnet */
      B.forEach((b) => {
        if (!b.da) { m4.makeScale(0, 0, 0); bern.setMatrixAt(b.i, m4); glowPos.set([0, -999, 0], b.i * 3); return; }
        if (fliegt && P) {
          const dx = P.x - b.px, dy = P.y - b.py, dz = P.z - b.pz, d = Math.hypot(dx, dy, dz);
          if (d < 9) { const k = Math.min(1, dt * (5 - d * 0.35)); b.px += dx * k; b.py += dy * k; b.pz += dz * k; }
          if (d < 1.8) {
            b.da = false; gesammelt++; ev.bernstein++;
            if (ton && ton.bernstein) ton.bernstein();
            if (b.i === mueckeIn) { ev.muecke = true; ev.hinweis = '🦟 Eine Mücke im Bernstein! Harz hat sie vor Millionen Jahren eingeschlossen.'; }
            else ev.hinweis = ev.hinweis || melde('bernstein', '🟠 Bernstein! Sammle so viele du findest.');
          }
        }
        const bob = Math.sin(t * 2 + b.i) * 0.35;
        e.set(0, t * 1.4 + b.i, Math.sin(t + b.i) * 0.2); q.setFromEuler(e);
        pv.set(b.px, b.py + bob, b.pz); sc.setScalar(1 + 0.08 * Math.sin(t * 4 + b.i));
        m4.compose(pv, q, sc); bern.setMatrixAt(b.i, m4);
        glowPos.set([pv.x, pv.y, pv.z], b.i * 3);
        if (b.i === mueckeIn) { muecke.position.copy(pv); muecke.rotation.y = t * 1.4 + b.i; }
      });
      muecke.visible = B[mueckeIn] && B[mueckeIn].da;
      bern.instanceMatrix.needsUpdate = true; glowGeo.attributes.position.needsUpdate = true;
      glow.material.opacity = 0.45 + 0.15 * Math.sin(t * 3);

      /* Dino-Ei: Lichtstrahl pulsiert; drüberfliegen → das Ei bricht auf, ein Baby schlüpft */
      strahl.material.opacity = 0.16 + 0.08 * Math.sin(t * 2.5);
      if (eiStatus === 'versteckt') {
        eiMesh.rotation.z = Math.sin(t * 3) * 0.06;
        if (fliegt && P && Math.hypot(P.x - eiOrt.x, P.z - eiOrt.z) < 6.5) {
          eiStatus = 'schluepft'; eiZeit = 0; ev.ei = babyDino; strahl.visible = false;
          if (ton) ton.entdeckt();
          if (baueDino && babyDino) {
            baby = baueDino(babyDino); baby.group.scale.setScalar(0.01); baby.group.position.set(0, 0.4, 0);
            baby.group.rotation.y = Math.random() * 6.28; ei.add(baby.group);
          }
        }
      } else if (eiStatus === 'schluepft') {
        eiZeit += dt;
        eiMesh.rotation.z = Math.sin(t * 30) * 0.15 * Math.max(0, 1 - eiZeit);
        if (eiZeit > 0.6) eiMesh.visible = false;
        if (baby) { const s = Math.min(1, Math.max(0, eiZeit - 0.5) * 1.5) * 2.6; baby.group.scale.setScalar(Math.max(0.01, s)); baby.group.position.y = 0.4 + Math.abs(Math.sin(eiZeit * 5)) * 0.6 * Math.max(0, 1.6 - eiZeit); }
        if (eiZeit > 2) eiStatus = 'geschluepft';
      } else if (baby) baby.laufen(t, 0, null);
      if (fliegt && P && eiStatus === 'versteckt' && t > 3) ev.hinweis = ev.hinweis || melde('ei', '🥚 Irgendwo liegt heute ein Dino-Ei. Such den Lichtstrahl!');

      /* Skelette: funkeln, solange es dort noch etwas auszugraben gibt; drüberfliegen → Ausgrabung */
      skelette.forEach((k, i) => {
        funkelPos[i * 3 + 1] = k.offen ? k.h + 2.2 + Math.sin(t * 2 + i) * 0.3 : -999;
        if (fliegt && P && k.offen && !ev.graben && Math.hypot(P.x - k.x, P.z - k.z) < 4.2) ev.graben = { i, dino: k.dino };
      });
      funkelGeo.attributes.position.needsUpdate = true;
      funkel.material.opacity = 0.45 + 0.25 * Math.sin(t * 2.2);
      if (kamera) ei.visible = Math.hypot(kamera.position.x - eiOrt.x, kamera.position.z - eiOrt.z) < 220;
      return ev;
    },
  };
}
