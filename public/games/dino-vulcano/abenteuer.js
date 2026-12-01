/* Dino Vulcano – Abenteuer im Flug: Wasserfall, Höhle zum Durchfliegen, Ringflug und Aufwind über den Vulkanen.
   Nur zum Erleben – keine Punkte (Sammeln kommt später), kein Zeitdruck.

   const ab = baueAbenteuer(scene, insel, { mobil, ton });
   ab.steuern(P, { lenk, tempo, dt })  → { lenk, tempo, zielY, rate, kamera, hinweis }
       Flughilfe: in der Schlucht/Höhle sanft mittig führen und tief halten, vor einem Ring auf seine Höhe gehen,
       über einem Krater steigen (Aufwind), danach schneller gleiten; nach allen Ringen kurz Turbo.
       zielY = gewünschte Flughöhe oder null (dann wie bisher: über dem Boden voraus), rate = wie schnell
       kamera = 'tunnel' (tief und nah) | 'hoch' (weit hinten, Blick über die Insel) | null
   ab.update(t, dt, kamera)  Wasser fließt, Ringe leuchten, Kristalle funkeln
   ab.neueRunde()        Ringe von vorn, Hinweise wieder erlauben
   ab.stand()            für den Durchspiel-Test: { ringe, ringeGeschafft, tunnel, tunnelMaxHoehe, aufwind, wasserfall }
   ab.orte               Positionen (Test, Fotos) */

import { weichTextur, zufall } from './insel.js';

const THREE = window.THREE;
const winkel = (w) => Math.atan2(Math.sin(w), Math.cos(w));

/* fließendes Wasser: Streifen laufen entlang v, Ränder weich */
function wasserMaterial({ tempo = 1.2, hell = 0.75, alpha = 0.9 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uZeit: { value: 0 }, uTempo: { value: tempo }, uHell: { value: hell }, uAlpha: { value: alpha } }]),
    vertexShader: 'varying vec2 vUv;\n#include <fog_pars_vertex>\nvoid main(){vUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: [
      'varying vec2 vUv;uniform float uZeit;uniform float uTempo;uniform float uHell;uniform float uAlpha;',
      '#include <fog_pars_fragment>',
      'float h(float n){return fract(sin(n)*43758.5453);}',
      'void main(){',
      /* weiche Längsstreifen (kein Raster), die nach unten laufen (v wächst in Fließrichtung) */
      ' float x=vUv.x*7.0;',
      ' float n=sin(x*2.3+sin(x*1.3)*2.0)*0.5+0.5;',
      ' float v=vUv.y*7.0-uZeit*uTempo*(0.85+n*0.3);',
      ' float streifen=pow(sin(v*3.0+n*5.0)*0.5+0.5,3.0)*0.55+pow(sin(v*7.0+x*1.7)*0.5+0.5,6.0)*0.3+n*0.12;',
      ' vec3 c=mix(vec3(0.35,0.7,0.88),vec3(0.97,0.99,1.0),clamp(uHell*0.55+streifen,0.0,1.0));',
      ' float rand=smoothstep(0.0,0.12,vUv.x)*smoothstep(1.0,0.88,vUv.x);',
      ' gl_FragColor=vec4(c,uAlpha*rand);',
      '#include <fog_fragment>',
      '}'].join('\n'),
  });
}

/* Band entlang einer Punktliste (x, y, z) mit Breite quer zur Richtung (waagerecht) */
function band(punkte, breite, quer) {
  const pos = [], uv = [], idx = [];
  punkte.forEach((p, i) => {
    const v = i / (punkte.length - 1);
    pos.push(p.x - quer.x * breite / 2, p.y, p.z - quer.z * breite / 2, p.x + quer.x * breite / 2, p.y, p.z + quer.z * breite / 2);
    uv.push(0, v, 1, v);
    if (i > 0) { const b = i * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function baueAbenteuer(scene, insel, { mobil = false, ton = null } = {}) {
  const { hoehe, FALL, PLATEAU, BERG } = insel;
  const rnd = zufall(99);
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const gesagt = new Set();
  const melde = (id, text) => { if (gesagt.has(id)) return null; gesagt.add(id); return text; };
  const glanz = weichTextur('255,255,255', 0.5);

  /* ================= Wasserfall ================= */
  const quer = { x: -FALL.dir.z, z: FALL.dir.x };
  /* Bach auf dem Plateau: von der Quelle zur Kante */
  const bachPunkte = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, x = FALL.quelle.x + (FALL.oben.x + FALL.dir.x * 3 - FALL.quelle.x) * u, z = FALL.quelle.z + (FALL.oben.z + FALL.dir.z * 3 - FALL.quelle.z) * u;
    bachPunkte.push({ x, y: PLATEAU.h - 0.35, z });
  }
  const bachMat = wasserMaterial({ tempo: 0.5, hell: 0.35, alpha: 0.95 });
  scene.add(new THREE.Mesh(band(bachPunkte, 3.2, quer), bachMat));
  const quelle = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16), new THREE.MeshLambertMaterial({ color: 0x5cc4e0 }));
  quelle.rotation.x = -Math.PI / 2; quelle.position.set(FALL.quelle.x, PLATEAU.h - 0.3, FALL.quelle.z); scene.add(quelle);
  /* der Fall: folgt der Felskante etwas davor, von oben bis in den See */
  const fallPunkte = [];
  const start = Math.hypot(FALL.oben.x - PLATEAU.x, FALL.oben.z - PLATEAU.z) + 3;
  for (let i = 0; i <= 16; i++) {
    const r = start + i * 0.55, x = PLATEAU.x + FALL.dir.x * r, z = PLATEAU.z + FALL.dir.z * r;
    const boden = Math.max(-0.4, hoehe(x, z));
    /* Wasser löst sich von der Kante: oben fast waagerecht, dann fällt es (Parabel), nie im Fels */
    const frei = PLATEAU.h - 0.35 - Math.pow(i / 16, 1.6) * (PLATEAU.h + 0.2);
    fallPunkte.push({ x: x + FALL.dir.x * 0.6, y: Math.max(frei, boden + 0.4), z: z + FALL.dir.z * 0.6 });
  }
  const fallMat = wasserMaterial({ tempo: 2.4, hell: 1.0, alpha: 0.92 });
  const fall = new THREE.Mesh(band(fallPunkte, 7, quer), fallMat);
  fall.renderOrder = 2; scene.add(fall);
  /* Gischt am Fuß und ein Regenbogen */
  const gischt = [];
  const unten = fallPunkte[fallPunkte.length - 1];
  for (let i = 0; i < 9; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz, transparent: true, depthWrite: false, color: 0xffffff, opacity: 0.5 }));
    sp.userData = { a: rnd() * 6.28, r: 1 + rnd() * 2.5, ph: rnd() * 6.28 };
    scene.add(sp); gischt.push(sp);
  }
  const bogenGeo = new THREE.RingGeometry(5.2, 6.6, 32, 6, 0, Math.PI);
  const farbe = [], bp = bogenGeo.attributes.position, regen = [0xff5a5a, 0xffa53d, 0xffe35a, 0x6fd46f, 0x5aa8ff, 0xa27bff];
  for (let i = 0; i < bp.count; i++) {
    const r = Math.hypot(bp.getX(i), bp.getY(i)), c = new THREE.Color(regen[Math.min(5, Math.floor((r - 5.2) / 1.4 * 6))]);
    farbe.push(c.r, c.g, c.b);
  }
  bogenGeo.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
  const bogen = new THREE.Mesh(bogenGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
  bogen.position.set(unten.x + FALL.dir.x * 2, 0.2, unten.z + FALL.dir.z * 2);
  bogen.rotation.y = Math.atan2(FALL.dir.x, FALL.dir.z);
  scene.add(bogen);

  /* ================= Höhle im Bergrücken ================= */
  /* Dach über der Schlucht, wo der Berg hoch genug ist; innen dunkler Fels, Kristalle, Glühwürmchen */
  const TX = BERG.x, RAD = 6.2;
  const boden = (z) => insel.grund(TX, z);
  const dachDa = (z) => insel.bergOhneSchlucht(TX + BERG.wand + 1, z) > 2 * RAD - 0.5;
  let zA = BERG.z, zB = BERG.z;
  while (dachDa(zA - 0.5)) zA -= 0.5;
  while (dachDa(zB + 0.5)) zB += 0.5;
  const TUNNEL = { x: TX, zA, zB, rad: RAD };
  {
    const M = 22, K = 12, pos = [], col = [], idx = [];
    const FELS = new THREE.Color(0x8a6a58), INNEN = new THREE.Color(0x4a3a36), MOOS = new THREE.Color(0x6f8f48);
    const breite = BERG.wand + 1.5;
    /* je Scheibe: K+1 Punkte innen (Bogen) und K+1 außen (Bergoberfläche über der Schlucht) */
    for (let i = 0; i <= M; i++) {
      const z = zA + (zB - zA) * i / M, f = boden(z);
      for (let k = 0; k <= K; k++) {
        const th = k / K * Math.PI;
        pos.push(TX + Math.cos(th) * RAD, f + 4.6 + Math.sin(th) * RAD * 0.95, z);
        const c = INNEN.clone().multiplyScalar(0.85 + rnd() * 0.3); col.push(c.r, c.g, c.b);
      }
      for (let k = 0; k <= K; k++) {
        const x = TX + breite - k / K * breite * 2;
        const y = insel.grund(x, z) + insel.bergOhneSchlucht(x, z) + 0.15;
        pos.push(x, Math.max(y, f + 4.6 + RAD + 0.8), z);
        const c = FELS.clone().lerp(MOOS, Math.max(0, 1 - Math.abs(x - TX) / breite) * 0.5); col.push(c.r, c.g, c.b);
      }
    }
    const S = (K + 1) * 2;
    for (let i = 0; i < M; i++) for (let k = 0; k < K; k++) {
      const a = i * S + k, b = (i + 1) * S + k;            // innen
      idx.push(a, b, a + 1, a + 1, b, b + 1);
      const ao = a + K + 1, bo = b + K + 1;                // außen
      idx.push(ao, ao + 1, bo, ao + 1, bo + 1, bo);
    }
    /* Stirnseiten an beiden Eingängen: zwischen Bogen und Bergoberfläche */
    for (const i of [0, M]) for (let k = 0; k < K; k++) {
      const a = i * S + k, o = i * S + K + 1 + k;
      idx.push(a, o, a + 1, a + 1, o, o + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const dach = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    dach.castShadow = true; dach.receiveShadow = true;
    scene.add(dach);
  }
  /* Kristalle an den Wänden – leuchten von selbst. Alle in einem Mesh, der Schein als ein Punkte-Objekt
     (je 1 Zeichenaufruf statt vieler einzelner Objekte) */
  const kristalle = new THREE.Group(), KF = [0x7df9ff, 0xc38bff, 0x8cffc1, 0xff9de2].map((c) => new THREE.Color(c));
  const kristallGeo = new THREE.OctahedronGeometry(0.5, 0); kristallGeo.scale(0.6, 1.6, 0.6);
  const kPos = [], kCol = [], sPos = [], sCol = [], dm = new THREE.Object3D(), v3 = new THREE.Vector3();
  const kristall = (x, y, z, rx, ry, rz, s, c) => {
    dm.position.set(x, y, z); dm.rotation.set(rx, ry, rz); dm.scale.setScalar(s); dm.updateMatrix();
    const p = kristallGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(dm.matrix); kPos.push(v3.x, v3.y, v3.z); kCol.push(c.r, c.g, c.b); }
  };
  for (let i = 0; i < (mobil ? 12 : 18); i++) {
    const z = zA + 1 + rnd() * (zB - zA - 2), seite = rnd() < 0.5 ? -1 : 1, th = 0.25 + rnd() * 0.9;
    const f = boden(z), x = TX + seite * Math.cos(th) * (RAD - 0.3), y = f + 4.6 + Math.sin(th) * RAD * 0.92;
    const c = KF[i % KF.length];
    kristall(x, y, z, rnd() - 0.5, rnd() * 3, seite * (0.9 + rnd() * 0.5), 0.7 + rnd() * 0.8, c);
    sPos.push(x - seite * 0.6, y, z); sCol.push(c.r, c.g, c.b);
  }
  /* Kristallhaufen am Boden */
  for (let i = 0; i < 6; i++) {
    const z = zA + 2 + rnd() * (zB - zA - 4), seite = rnd() < 0.5 ? -1 : 1, f = boden(z);
    for (let j = 0; j < 3; j++) kristall(TX + seite * (4.2 + rnd()), f + 0.5, z + (j - 1) * 0.6, (j - 1) * 0.4, 0, seite * 0.3, 1, KF[(i + j) % KF.length]);
  }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(kPos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(kCol, 3));
    kristalle.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })));
  }
  const scheinGeo = new THREE.BufferGeometry();
  scheinGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  scheinGeo.setAttribute('color', new THREE.Float32BufferAttribute(sCol, 3));
  const schein = new THREE.Points(scheinGeo, new THREE.PointsMaterial({ size: 2.2, map: glanz, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.5, blending: THREE.AdditiveBlending }));
  kristalle.add(schein);
  scene.add(kristalle);
  /* Glühwürmchen an der Decke */
  const gwN = mobil ? 60 : 110, gwPos = new Float32Array(gwN * 3);
  for (let i = 0; i < gwN; i++) {
    const z = zA + rnd() * (zB - zA), th = 0.35 + rnd() * 2.4, f = boden(z);
    gwPos.set([TX + Math.cos(th) * (RAD - 0.25), f + 4.6 + Math.sin(th) * RAD * 0.93 - 0.2, z], i * 3);
  }
  const gwGeo = new THREE.BufferGeometry(); gwGeo.setAttribute('position', new THREE.BufferAttribute(gwPos, 3));
  const gw = new THREE.Points(gwGeo, new THREE.PointsMaterial({ color: 0x9ff6ff, size: 0.18, map: glanz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  kristalle.add(gw);

  /* ================= Ringflug: vom Nest zum Wasserfall ================= */
  const pfad = [[-22, -20], [-32, -12], [-41, -4], [-48, 5], [-53, 12]];
  const RING = 3.4;
  const ringe = pfad.map(([x, z], i) => {
    const [nx2, nz2] = pfad[Math.min(pfad.length - 1, i + 1)], [px2, pz2] = pfad[Math.max(0, i - 1)];
    let dx = nx2 - px2, dz = nz2 - pz2;
    if (i === pfad.length - 1) { dx = FALL.oben.x - x; dz = FALL.oben.z - z; }
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    /* Höhe wie im normalen Flug: über dem Boden voraus */
    let b = 0; for (const a of [0, 6, 12, 20]) b = Math.max(b, hoehe(x + dx * a, z + dz * a));
    const y = Math.max(8, b + 6.5);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9 });
    const m = new THREE.Mesh(new THREE.TorusGeometry(RING, 0.32, 8, 32), mat);
    m.position.set(x, y, z); m.rotation.y = Math.atan2(dx, dz);
    const sch = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz, color: 0xfff2b0, transparent: true, depthWrite: false, opacity: 0.25, blending: THREE.AdditiveBlending }));
    sch.scale.setScalar(RING * 3); m.add(sch);
    scene.add(m);
    return { x, y, z, nx: dx, nz: dz, m, mat, sch, vorher: -1 };
  });

  /* ================= Zustand ================= */
  const R0 = { naechster: 0, uhr: 0, geschafft: 0, turbo: 0, gleiten: 0, aufwind: 0 };
  const stand = { tunnel: false, tunnelMaxHoehe: 0, aufwind: false, wasserfall: false };
  const VULK = insel.VULKANE;

  return {
    orte: { tunnel: TUNNEL, ringe: ringe.map((r) => ({ x: r.x, y: r.y, z: r.z, nx: r.nx, nz: r.nz })), fall: { x: unten.x, z: unten.z }, vulkane: VULK.map((v) => ({ x: v.x, z: v.z, top: v.top, r: v.r })) },
    stand: () => ({ ringe: ringe.length, ringeGeschafft: R0.geschafft, naechster: R0.naechster, ...stand }),
    neueRunde() {
      gesagt.clear();
      Object.assign(R0, { naechster: 0, uhr: 0, geschafft: 0, turbo: 0, gleiten: 0, aufwind: 0 });
      Object.assign(stand, { tunnel: false, tunnelMaxHoehe: 0, aufwind: false, wasserfall: false });
    },

    steuern(P, { lenk, tempo, dt }) {
      let zielY = null, rate = null, kamera = null, hinweis = null;
      const fx = Math.sin(P.yaw), fz = -Math.cos(P.yaw);

      /* ---- Höhle: in der Schlucht und im Berg mittig und tief führen ---- */
      const dx = P.x - TX, w = (P.z - BERG.z) / BERG.az;
      const innen = Math.abs(dx) < RAD && P.z > zA && P.z < zB;
      const schneise = Math.abs(dx) < 9 && Math.abs(w) < 2.1 && Math.abs(fz) > 0.6;
      if (innen || schneise) {
        const soll = fz > 0 ? Math.PI : 0;
        P.yaw += winkel(soll - P.yaw) * Math.min(1, dt * 3);
        P.x += (TX - P.x) * Math.min(1, dt * (innen ? 3 : 1.6));
        lenk = 0;
        zielY = Math.max(0.5, hoehe(TX, P.z)) + 4.4; rate = 3.5;
        if (Math.abs(w) < 1.6) kamera = 'tunnel';
        if (innen) {
          stand.tunnel = true;
          stand.tunnelMaxHoehe = Math.max(stand.tunnelMaxHoehe, P.y - boden(P.z));
          hinweis = melde('tunnel', '⛰️ Eine Höhle! Sieh mal, die Kristalle! 💎');
        }
      }

      /* ---- Aufwind über den Kratern: hoch hinauf, danach schnell gleiten ---- */
      if (!innen && !schneise) {
        let auf = null;
        for (const v of VULK) if (Math.hypot(P.x - v.x, P.z - v.z) < v.r * 0.32) auf = v;
        if (auf) {
          R0.aufwind = Math.min(1, R0.aufwind + dt);
          zielY = auf.top + 22; rate = 0.9; kamera = 'hoch';
          R0.gleiten = 7; stand.aufwind = true;
          if (!gesagt.has('aufwind')) { if (ton && ton.aufwind) ton.aufwind(); }
          hinweis = melde('aufwind', '🌋 Aufwind! Der warme Vulkan trägt dich hoch.');
        } else if (R0.gleiten > 0) {
          R0.gleiten -= dt;
          tempo = Math.max(tempo, 1.6); rate = 0.25;   // langsam sinken
          if (R0.gleiten > 4) kamera = 'hoch';
        }
      }

      /* ---- Ringe: vor dem aktiven Ring auf seine Höhe gehen und leicht zur Mitte lenken ---- */
      const r = ringe[R0.naechster];
      if (r && !innen) {
        const rx = r.x - P.x, rz = r.z - P.z, d = Math.hypot(rx, rz);
        const vorn = rx * fx + rz * fz;
        if (d < 18 && vorn > 0) {
          zielY = r.y; rate = 2.6;
          const w2 = winkel(Math.atan2(rx, -rz) - P.yaw);
          if (Math.abs(w2) < 0.7) P.yaw += w2 * Math.min(1, dt * 2.2);
        }
        if (R0.naechster === 0 && d < 34) hinweis = hinweis || melde('ringe', '⭕ Flieg durch die goldenen Ringe!');
      }
      if (R0.turbo > 0) { R0.turbo -= dt; tempo = Math.max(tempo, 1.9); }

      /* ---- Ring durchflogen? (Seite gewechselt und nah an der Mitte) ---- */
      if (r) {
        const seite = (P.x - r.x) * r.nx + (P.z - r.z) * r.nz;
        const qx = P.x - r.x - r.nx * seite, qz = P.z - r.z - r.nz * seite, quer2 = Math.hypot(qx, qz, P.y - r.y);
        if (r.vorher < 0 && seite >= 0 && quer2 < RING + 1.2) {
          R0.geschafft++; R0.naechster++; R0.uhr = 0;
          r.mat.color.set(0x8cff9a); r.mat.opacity = 0.35; r.sch.material.opacity = 0;
          if (ton) ton.ring(R0.naechster);
          if (R0.naechster >= ringe.length) {
            R0.turbo = 5;
            hinweis = '🎉 Ringflug geschafft – Turbo!';
            if (ton) ton.gewonnen();
          } else hinweis = `⭕ ${R0.naechster} von ${ringe.length}`;
        }
        r.vorher = seite < 0 ? -1 : 1;
        /* angefangen, aber zu lange nichts: wieder von vorn */
        if (R0.naechster > 0 && R0.naechster < ringe.length) {
          R0.uhr += dt;
          if (R0.uhr > 25) { R0.naechster = 0; R0.uhr = 0; ringe.forEach((x) => { x.mat.color.set(0xffd23f); x.mat.opacity = 0.9; x.vorher = -1; }); }
        }
      }

      /* ---- Wasserfall entdeckt ---- */
      if (Math.hypot(P.x - unten.x, P.z - unten.z) < 22) { stand.wasserfall = true; hinweis = hinweis || melde('fall', '💦 Ein Wasserfall! Flieg mal hindurch.'); }

      return { lenk, tempo, zielY, rate, kamera, hinweis };
    },

    update(t, dt, kamera = null) {
      bachMat.uniforms.uZeit.value = t; fallMat.uniforms.uZeit.value = t;
      gischt.forEach((sp, i) => {
        const u = sp.userData, k = (t * 0.5 + u.ph) % 1;
        sp.position.set(unten.x + Math.cos(u.a) * u.r * (0.5 + k), 0.6 + k * 3.5, unten.z + Math.sin(u.a) * u.r * (0.5 + k));
        sp.scale.setScalar(2.2 + k * 3.5); sp.material.opacity = 0.45 * Math.sin(k * Math.PI);
      });
      bogen.material.opacity = 0.22 + 0.1 * Math.sin(t * 0.7);
      /* Höhleninneres nur zeichnen, wenn die Kamera in der Nähe ist */
      kristalle.visible = !kamera || Math.hypot(kamera.position.x - TX, kamera.position.z - (zA + zB) / 2) < 70;
      if (kristalle.visible) { schein.material.opacity = 0.4 + 0.2 * Math.sin(t * 2); gw.material.opacity = 0.7 + 0.3 * Math.sin(t * 3); }
      /* Wasserfall-Gischt nur in der Nähe */
      const nah = !kamera || Math.hypot(kamera.position.x - unten.x, kamera.position.z - unten.z) < 110;
      gischt.forEach((sp) => { sp.visible = nah; });
      ringe.forEach((r, i) => {
        const aktiv = i === R0.naechster;
        r.m.rotation.z = t * 0.6 + i;
        if (i >= R0.naechster) { r.mat.opacity = aktiv ? 0.95 : 0.45; r.sch.material.opacity = aktiv ? 0.3 + 0.2 * Math.sin(t * 4) : 0.08; }
        const s = aktiv ? 1 + 0.06 * Math.sin(t * 4) : 1; r.m.scale.setScalar(s);
      });
    },
  };
}
