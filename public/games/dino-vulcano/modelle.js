/* Dino Vulcano – Low-Poly-Modelle aus Three.js-Grundformen (keine Modelldateien, keine weitere Bibliothek).
   8 Bauformen für die 15 Dinos, dazu der Flugsaurier des Spielers und der Megalodon.

   baueDino(d)       → { group, beine: [Object3D], kopf, schwanz, hals, laufen(t, tempo, blick) }
                       blick = { yaw, pitch, staerke } – Kopf dreht sich zum Flugsaurier (game.js), sonst null
                       Modell ist 1 Einheit lang (Schwanzspitze z = -0,5 … Schnauze z ≈ +0,5), steht auf y = 0,
                       schaut nach +z. Die Welt skaliert es (insel/game.js).
   baueFlugsaurier() → { group, fluegel: [l, r], kopf, schlagen(t, staerke) } – schaut nach -z (wie das Flugzeug der Flugspiele)
   baueMegalodon()   → { group, flosse, schwanz, schwimmen(t) } – schaut nach +z
   bauePlesiosaurier() → { group, hals, kopf, flossen, paddeln(t, hoch) } – Meeresreptil (Überraschung), schaut nach +z

   Freundlich statt furchterregend: große Augen mit Glanzpunkt und Lidern, runde, glatt schattierte Formen,
   warme Farben. Die Haut bekommt ein Muster (Streifen oder Flecken) und einen hellen Bauch-Verlauf aus einer
   kleinen Canvas-Textur je Dino (keine Bilddateien). Krallen, Nasenlöcher und ein zweiteiliger Schwanz, der
   beim Laufen nachschwingt. */

const THREE = window.THREE;
const mats = new Map();
export function mat(color, opts = {}) {
  const k = `${color}|${opts.emissive || 0}|${opts.side || 0}|${opts.glatt ? 1 : 0}`;
  if (!mats.has(k)) { const m = new THREE.MeshLambertMaterial({ color, emissive: opts.emissive || 0, side: opts.side || THREE.FrontSide }); m.userData.glatt = !!opts.glatt; mats.set(k, m); }
  return mats.get(k);
}
const glatt = (c, o = {}) => mat(c, { ...o, glatt: true });

/* Haut-Muster je Dino (frei erfunden – die Hautfarbe kennt niemand, das Muster macht sie unterscheidbar) */
const MUSTER = {
  tyrannosaurus: 'streifen', allosaurus: 'streifen', velociraptor: 'streifen', baryonyx: 'streifen', coelophysis: 'streifen',
  triceratops: 'flecken', stegosaurus: 'flecken', brachiosaurus: 'flecken', diplodocus: 'flecken', iguanodon: 'flecken',
  parasaurolophus: 'streifen', plateosaurus: 'flecken', gallimimus: 'flecken', spinosaurus: 'streifen', ankylosaurus: 'flecken',
};
const hautCache = new Map();
/* Canvas-Textur: Rücken etwas dunkler, Bauch heller (Kugel-UV: oben v = 1), darauf Streifen oder Flecken */
function hautMaterial(d) {
  if (hautCache.has(d.id)) return hautCache.get(d.id);
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  const basis = new THREE.Color(d.farbe), hell = basis.clone().lerp(new THREE.Color(d.bauch), 0.6), dunkel = basis.clone().multiplyScalar(0.68);
  const verlauf = x.createLinearGradient(0, 0, 0, 64);
  verlauf.addColorStop(0, '#' + basis.clone().multiplyScalar(0.86).getHexString());
  verlauf.addColorStop(0.55, '#' + basis.getHexString());
  verlauf.addColorStop(1, '#' + hell.getHexString());
  x.fillStyle = verlauf; x.fillRect(0, 0, 128, 64);
  x.fillStyle = '#' + dunkel.getHexString();
  let s = 0; for (const ch of d.id) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  /* Muster nur an den Flanken (v ≈ 0,5 … 0,85): oben am Rücken laufen die Kugel-Linien zusammen */
  x.fillStyle = '#' + basis.clone().lerp(dunkel, 0.75).getHexString();
  if ((MUSTER[d.id] || 'flecken') === 'streifen') {
    x.globalAlpha = 0.75;
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10 * 128, w = 2 + r() * 2, y0 = 9 + r() * 3, y1 = 24 + r() * 6;
      x.beginPath(); x.moveTo(u - w, y0); x.quadraticCurveTo(u + (r() - 0.5) * 8, (y0 + y1) / 2, u + (r() - 0.5) * 3, y1); x.quadraticCurveTo(u + w + 2, (y0 + y1) / 2, u + w, y0); x.fill();
    }
  } else {
    x.globalAlpha = 0.7;
    for (let i = 0; i < 24; i++) { x.beginPath(); x.ellipse(r() * 128, 9 + r() * 22, 2 + r() * 3.5, 1.5 + r() * 2.5, r() * 3, 0, 6.283); x.fill(); }
  }
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  const m = new THREE.MeshLambertMaterial({ map: tex });
  hautCache.set(d.id, m);
  return m;
}
const GEO = {
  kugel: new THREE.SphereGeometry(1, 9, 7),
  kugelGlatt: new THREE.SphereGeometry(1, 14, 10),
  kugelFein: new THREE.SphereGeometry(1, 12, 10),
  kegel: new THREE.ConeGeometry(1, 1, 7),
  rohr: new THREE.CylinderGeometry(1, 1, 1, 7),
  rohrSpitz: new THREE.CylinderGeometry(0.55, 1, 1, 7),
  kiste: new THREE.BoxGeometry(1, 1, 1),
};
const WEISS = 0xffffff, SCHWARZ = 0x1b1b24;

function teil(geo, m, [x, y, z], [sx, sy, sz], rot) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz);
  if (rot) o.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  return o;
}
/* Glieder zwischen zwei Punkten (Hals, Schwanz, Beine) */
function glied(m, a, b, r0, r1 = r0) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const geo = new THREE.CylinderGeometry(r1, r0, len, m.userData.glatt === false ? 7 : 12);
  const o = new THREE.Mesh(geo, m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return o;
}
/* Freundliche Augen: weiß, große Pupille, Glanzpunkt. s = Größe, seitlich am Kopf bei ±x */
function augen(kopf, [x, y, z], s, lid = null) {
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    g.add(teil(GEO.kugelFein, mat(WEISS), [0, 0, 0], [s, s, s]));
    /* Lid: eine flache Kappe über dem Auge – macht den Blick freundlich statt starr */
    if (lid) g.add(teil(GEO.kugelGlatt, lid, [0, s * 0.62, -s * 0.05], [s * 1.12, s * 0.5, s * 1.08], [-0.25]));
    g.add(teil(GEO.kugelFein, mat(SCHWARZ), [sx * s * 0.45, 0, s * 0.35], [s * 0.6, s * 0.65, s * 0.6]));
    g.add(teil(GEO.kugel, mat(WEISS, { emissive: 0x666666 }), [sx * s * 0.7, s * 0.3, s * 0.6], [s * 0.2, s * 0.2, s * 0.2]));
    g.position.set(sx * x, y, z);
    kopf.add(g);
  }
}


/* Viele kleine Teile → wenige Zeichenaufrufe: Meshes mit gleichem Material, die sich nicht gegeneinander bewegen,
   werden zu einem Mesh verschmolzen. bewegt = Gruppen, die animiert werden (Beine, Hals, Kopf, Schwanz) –
   sie bleiben eigene Knoten, ihr Inhalt wird für sich verschmolzen. */
function buendeln(wurzel, bewegt) {
  const hatBewegtes = (o) => { let ja = false; o.traverse((c) => { if (c !== o && bewegt.has(c)) ja = true; }); return ja; };
  const knoten = (node) => {
    const teile = [];
    const sammle = (n, matrix) => {
      for (const c of n.children) {
        c.updateMatrix();
        const m = new THREE.Matrix4().multiplyMatrices(matrix, c.matrix);
        if (c.isMesh) teile.push({ c, m });
        else if (!bewegt.has(c) && !hatBewegtes(c)) sammle(c, m);
      }
    };
    sammle(node, new THREE.Matrix4());
    const nachMat = new Map();
    for (const t of teile) { if (!nachMat.has(t.c.material)) nachMat.set(t.c.material, []); nachMat.get(t.c.material).push(t); }
    for (const [material, liste] of nachMat) {
      if (liste.length < 2) continue;
      const pos = [], nor = [], uv = [];
      for (const { c, m } of liste) {
        const geo = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(m);
        pos.push(...geo.attributes.position.array); nor.push(...geo.attributes.normal.array);
        if (geo.attributes.uv) uv.push(...geo.attributes.uv.array); else uv.push(...new Array(geo.attributes.position.count * 2).fill(0));
        c.parent.remove(c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      node.add(new THREE.Mesh(g, material));
    }
    /* leere, unbewegte Gruppen entfernen, dann die bewegten Kinder für sich bündeln */
    const weiter = [];
    node.traverse((c) => { if (c !== node && bewegt.has(c)) weiter.push(c); });
    for (const c of [...node.children]) if (!c.isMesh && !bewegt.has(c) && !hatBewegtes(c) && !c.children.length) node.remove(c);
    return weiter.filter((c) => { let p = c.parent; while (p && p !== node) { if (bewegt.has(p)) return false; p = p.parent; } return true; });
  };
  const offen = [wurzel];
  while (offen.length) offen.push(...knoten(offen.shift()));
}

/* ---------- Dinos ---------- */
export function baueDino(d) {
  const haut = hautMaterial(d), bauch = glatt(d.bauch), dunkel = glatt(new THREE.Color(d.farbe).multiplyScalar(0.72).getHex());
  const horn = glatt(0xf4ecd8), kralle = glatt(0x4a3a2e), nase = glatt(0x2a2228);
  const g = new THREE.Group();
  const beine = [];
  const ex = d.extra || {};
  let kopf, schwanz, hals = null;

  /* Bein: Gruppe am Hüftpunkt, damit es beim Laufen schwingt */
  const bein = (x, y, z, len, dick, vorn = false) => {
    const b = new THREE.Group(); b.position.set(x, y, z);
    /* kräftiger Oberschenkel, dann schmaler Unterschenkel – keine Stelzen */
    b.add(teil(GEO.kugelGlatt, haut, [0, -len * 0.18, vorn ? 0 : -dick * 0.2], [dick * 1.5, len * 0.32, dick * (vorn ? 1.4 : 1.9)]));
    b.add(glied(vorn ? haut : dunkel, [0, -len * 0.3, 0], [0, -len, 0], dick * 0.85, dick * 0.7));
    b.add(teil(GEO.kugelGlatt, dunkel, [0, -len, dick * 0.4], [dick * 1.1, dick * 0.55, dick * 1.5]));
    /* drei Krallen vorn am Fuß */
    for (const kx of [-0.55, 0, 0.55]) b.add(teil(GEO.kegel, kralle, [kx * dick, -len - dick * 0.12, dick * 1.75], [dick * 0.2, dick * 0.55, dick * 0.2], [Math.PI / 2]));
    g.add(b); beine.push(b);
    return b;
  };

  /* Schwanz aus zwei Teilen: die Spitze schwingt beim Laufen hinterher. Schmuck am Ende hängt an der Spitze. */
  const schwanzBau = (pos, ende, r0, r1) => {
    const sa = new THREE.Group(); sa.position.set(...pos);
    const mitte = ende.map((v) => v * 0.5), rm = r0 * 0.55 + r1 * 0.45;
    sa.add(glied(haut, [0, 0, 0], mitte, r0, rm));
    const sb = new THREE.Group(); sb.position.set(...mitte); sa.add(sb);
    sb.add(glied(haut, [0, 0, 0], ende.map((v, i) => v - mitte[i]), rm, r1));
    sb.add(teil(GEO.kugelGlatt, haut, [0, 0, 0], [rm, rm, rm]));
    sa.add(teil(GEO.kugelGlatt, haut, [0, 0, 0], [r0, r0, r0]));
    sa.spitze = sb; sa.mitte = mitte;
    g.add(sa); return sa;
  };
  /* Teil am Schwanz befestigen: liegt es hinter der Mitte, kommt es an die Spitze (schwingt mit) */
  const amSchwanz = (o) => {
    if (o.position.z < schwanz.mitte[2]) { o.position.x -= schwanz.mitte[0]; o.position.y -= schwanz.mitte[1]; o.position.z -= schwanz.mitte[2]; schwanz.spitze.add(o); } else schwanz.add(o);
  };
  const nasenloecher = (x, y, z, r) => { for (const sx of [-1, 1]) kopf.add(teil(GEO.kugel, nase, [sx * x, y, z], [r, r * 0.7, r])); };

  switch (d.form) {
    case 'raeuber': case 'klein': case 'urahn': {
      /* Zweibeiner: Körper waagerecht, Schwanz als Gegengewicht */
      const klein = d.form === 'klein', urahn = d.form === 'urahn';
      const hy = klein ? 0.34 : 0.4, br = klein ? 0.08 : 0.12;
      g.add(teil(GEO.kugelGlatt, haut, [0, hy, 0.02], [br, br * 1.05, klein ? 0.16 : 0.2], [-0.12]));
      g.add(teil(GEO.kugelGlatt, bauch, [0, hy - br * 0.35, 0.04], [br * 0.85, br * 0.75, klein ? 0.13 : 0.17], [-0.12]));
      schwanz = schwanzBau([0, hy + 0.01, -0.14], [0, -0.04, -0.36], br * 0.75, 0.012);
      const langHals = ex.strauss || urahn;
      hals = new THREE.Group(); hals.position.set(0, hy + 0.04, 0.16);
      const halsEnde = langHals ? [0, 0.22, 0.12] : [0, 0.1, 0.1];
      hals.add(glied(haut, [0, 0, 0], halsEnde, br * 0.6, br * (langHals ? 0.3 : 0.5)));
      kopf = new THREE.Group(); kopf.position.set(...halsEnde); hals.add(kopf);
      const ks = klein || langHals ? 0.055 : 0.085;
      const lang = ex.schnauze ? 1.7 : (ex.strauss ? 1.2 : 1);
      kopf.add(teil(GEO.kugelGlatt, haut, [0, 0.01, ks * 0.5], [ks, ks * 0.95, ks * 1.35]));
      kopf.add(teil(GEO.kugelGlatt, haut, [0, -ks * 0.15, ks * (1.3 + (lang - 1))], [ks * (ex.schnauze ? 0.55 : 0.8), ks * 0.62, ks * 0.95 * lang]));
      kopf.add(teil(GEO.kugelGlatt, bauch, [0, -ks * 0.5, ks * (1.15 + (lang - 1) * 0.8)], [ks * 0.62, ks * 0.3, ks * 0.85 * lang]));
      augen(kopf, [ks * 0.6, ks * 0.45, ks * 0.75], ks * 0.38, dunkel);
      nasenloecher(ks * 0.22, 0, ks * (1.3 + (lang - 1)) + ks * 0.9 * lang, ks * 0.09);
      /* kleine Zähnchen vorn (freundlich: kurz und rund) – nur bei Fleisch- und Fischfressern */
      if (d.essen === 'fleisch' || d.essen === 'fisch') for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) kopf.add(teil(GEO.kegel, horn, [sx * ks * (0.32 + (ex.schnauze ? -0.1 : 0)), -ks * 0.5, ks * (0.9 + i * 0.28 * lang)], [ks * 0.06, ks * 0.16, ks * 0.06], [Math.PI]));
      if (ex.hoernchen) for (const s of [-1, 1]) kopf.add(teil(GEO.kegel, horn, [s * ks * 0.45, ks * 0.95, ks * 0.55], [ks * 0.2, ks * 0.4, ks * 0.2]));
      if (ex.federn) for (let i = 0; i < 4; i++) kopf.add(teil(GEO.kegel, glatt(0xe8c060), [0, ks * 0.8 - i * 0.004, -ks * 0.2 - i * ks * 0.35], [ks * 0.18, ks * 0.55, ks * 0.18], [-0.9]));
      g.add(hals);
      if (ex.segel) {
        const s = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12, 0, Math.PI), glatt(0xe2804a, { side: THREE.DoubleSide }));
        s.rotation.y = Math.PI / 2; s.scale.set(1.15, 1, 1); s.position.set(0, hy + br * 0.6, 0.0); g.add(s);
        for (let i = -3; i <= 3; i++) g.add(glied(dunkel, [0, hy + br * 0.6, i * 0.05], [0, hy + br * 0.6 + 0.19 * Math.cos(i / 3.6 * 1.45), i * 0.06], 0.006));
      }
      if (ex.federn || ex.strauss) for (let i = 0; i < 5; i++) amSchwanz(teil(GEO.kegel, glatt(0xe8c060), [0, -0.01 * i, -0.1 - i * 0.05], [0.025, 0.06, 0.025], [-1.8]));
      /* Rückenzacken (ohne Segel und Federn) */
      if (!ex.segel && !ex.federn && !ex.strauss) for (let i = 0; i < 6; i++) g.add(teil(GEO.kegel, dunkel, [0, hy + br * 0.98 - Math.abs(i - 1.5) * 0.006, 0.12 - i * 0.045], [br * 0.12, br * 0.32, br * 0.22], [-0.25]));
      /* Ärmchen */
      for (const s of [-1, 1]) g.add(glied(haut, [s * br * 0.8, hy - 0.02, 0.15], [s * br * 0.9, hy - (urahn ? 0.14 : 0.08), 0.21], br * 0.18, br * 0.1));
      if (ex.daumen || urahn) for (const s of [-1, 1]) g.add(teil(GEO.kegel, horn, [s * br * 0.95, hy - 0.13, 0.22], [0.012, 0.04, 0.012]));
      const bl = hy - 0.02;
      bein(-br * 0.6, hy - 0.02, 0.0, bl, br * 0.38);
      bein(br * 0.6, hy - 0.02, 0.0, bl, br * 0.38);
      break;
    }
    case 'langhals': {
      const hoch = ex.hoch;
      const hy = 0.36;
      g.add(teil(GEO.kugelGlatt, haut, [0, hy + 0.03, 0], [0.13, 0.13, 0.2], [hoch ? 0.18 : 0]));
      g.add(teil(GEO.kugelGlatt, bauch, [0, hy - 0.03, 0], [0.11, 0.1, 0.17]));
      schwanz = schwanzBau([0, hy, -0.16], [0, -0.12, -0.3], 0.07, ex.peitsche ? 0.006 : 0.02);
      hals = new THREE.Group(); hals.position.set(0, hy + 0.06, 0.15);
      const ende = hoch ? [0, 0.5, 0.18] : [0, 0.3, 0.3];
      hals.add(glied(haut, [0, 0, 0], ende, 0.07, 0.03));
      kopf = new THREE.Group(); kopf.position.set(...ende); hals.add(kopf);
      kopf.add(teil(GEO.kugelGlatt, haut, [0, 0.0, 0.03], [0.04, 0.035, 0.06]));
      kopf.add(teil(GEO.kugelGlatt, bauch, [0, -0.015, 0.06], [0.03, 0.02, 0.04]));
      if (hoch) kopf.add(teil(GEO.kugelGlatt, haut, [0, 0.03, 0.0], [0.03, 0.03, 0.035]));
      augen(kopf, [0.028, 0.016, 0.04], 0.016, dunkel);
      nasenloecher(0.012, 0.012, 0.088, 0.005);
      g.add(hals);
      const lv = hoch ? 0.38 : 0.33, lh = 0.33;
      bein(-0.08, hy, 0.11, lv, 0.04, true); bein(0.08, hy, 0.11, lv, 0.04, true);
      bein(-0.08, hy, -0.1, lh, 0.045); bein(0.08, hy, -0.1, lh, 0.045);
      if (hoch) g.children[0].position.y += 0.02;
      break;
    }
    case 'horn': case 'platten': case 'panzer': {
      /* Vierbeiner mit Schmuck */
      const hy = d.form === 'panzer' ? 0.22 : 0.3;
      const w = d.form === 'panzer' ? 0.19 : 0.14;
      g.add(teil(GEO.kugelGlatt, haut, [0, hy + 0.04, 0], [w, d.form === 'panzer' ? 0.1 : 0.14, 0.24], [d.form === 'platten' ? -0.15 : 0]));
      g.add(teil(GEO.kugelGlatt, bauch, [0, hy - 0.03, 0.01], [w * 0.85, 0.08, 0.2]));
      schwanz = schwanzBau([0, hy + 0.03, -0.2], [0, -0.06, -0.26], 0.06, 0.015);
      kopf = new THREE.Group();
      const kz = 0.25, ky = d.form === 'platten' ? hy - 0.04 : hy + 0.02;
      kopf.position.set(0, ky, kz); g.add(kopf);
      const ks = d.form === 'horn' ? 0.09 : 0.055;
      kopf.add(teil(GEO.kugelGlatt, haut, [0, 0, ks * 0.5], [ks * 0.9, ks * 0.85, ks * 1.2]));
      kopf.add(teil(GEO.kugelGlatt, bauch, [0, -ks * 0.25, ks * 1.35], [ks * 0.55, ks * 0.5, ks * 0.6]));
      augen(kopf, [ks * 0.6, ks * 0.35, ks * 0.8], ks * 0.32, dunkel);
      nasenloecher(ks * 0.2, -ks * 0.1, ks * 1.9, ks * 0.08);
      if (d.form === 'horn') {
        const schild = new THREE.Mesh(new THREE.CircleGeometry(ks * 1.6, 9), glatt(0xe9a868, { side: THREE.DoubleSide }));
        schild.position.set(0, ks * 0.6, -ks * 0.1); schild.rotation.x = -0.5; kopf.add(schild);
        for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + i * 0.7 / 6) * 1.0; kopf.add(teil(GEO.kugelGlatt, dunkel, [Math.cos(a + 0.2) * ks * 1.55, ks * 0.6 + Math.sin(a + 0.2) * ks * 1.4, -ks * 0.35], [ks * 0.16, ks * 0.16, ks * 0.16])); }
        for (const s of [-1, 1]) kopf.add(teil(GEO.kegel, horn, [s * ks * 0.42, ks * 0.75, ks * 0.95], [ks * 0.13, ks * 0.9, ks * 0.13], [0.9]));
        kopf.add(teil(GEO.kegel, horn, [0, ks * 0.2, ks * 1.75], [ks * 0.12, ks * 0.45, ks * 0.12], [0.5]));
      }
      if (d.form === 'platten') {
        const pm = glatt(0xe0904a);
        for (let i = 0; i < 9; i++) {
          const z = 0.17 - i * 0.05, h = 0.07 + 0.06 * Math.sin((i + 1) / 10 * Math.PI);
          const p = teil(GEO.kiste, pm, [(i % 2 ? 1 : -1) * 0.025, hy + 0.15 + h * 0.4 - Math.abs(z) * 0.3, z], [0.012, h, h * 0.75], [0.785]);
          p.rotation.set(0, 0, 0); p.rotation.x = Math.PI / 4; g.add(p);
        }
        for (const s of [-1, 1]) for (const z of [-0.18, -0.23]) amSchwanz(teil(GEO.kegel, horn, [s * 0.04, -0.04, z], [0.012, 0.08, 0.012], [0, 0, s * 1.1]));
      }
      if (d.form === 'panzer') {
        for (let i = 0; i < 14; i++) {
          const a = (i % 7) / 6 - 0.5, z = (Math.floor(i / 7) ? -0.08 : 0.07) + a * 0.04;
          g.add(teil(GEO.kegel, horn, [a * 0.3, hy + 0.12 - Math.abs(a) * 0.06, z], [0.02, 0.04, 0.02], [0, 0, -a * 1.6]));
        }
        amSchwanz(teil(GEO.kugelGlatt, dunkel, [0, -0.06, -0.27], [0.06, 0.04, 0.05]));
      }
      const lb = hy - 0.0;
      bein(-w * 0.6, hy, 0.13, lb, 0.04, true); bein(w * 0.6, hy, 0.13, lb, 0.04, true);
      bein(-w * 0.6, hy, -0.12, lb, 0.05); bein(w * 0.6, hy, -0.12, lb, 0.05);
      break;
    }
    case 'entenschnabel': default: {
      const hy = 0.36;
      g.add(teil(GEO.kugelGlatt, haut, [0, hy + 0.03, 0], [0.12, 0.13, 0.21], [-0.15]));
      g.add(teil(GEO.kugelGlatt, bauch, [0, hy - 0.02, 0.03], [0.1, 0.1, 0.17], [-0.15]));
      schwanz = schwanzBau([0, hy + 0.03, -0.17], [0, -0.06, -0.32], 0.07, 0.012);
      hals = new THREE.Group(); hals.position.set(0, hy + 0.08, 0.15);
      hals.add(glied(haut, [0, 0, 0], [0, 0.13, 0.08], 0.055, 0.04));
      kopf = new THREE.Group(); kopf.position.set(0, 0.13, 0.08); hals.add(kopf);
      kopf.add(teil(GEO.kugelGlatt, haut, [0, 0, 0.03], [0.05, 0.05, 0.065]));
      kopf.add(teil(GEO.kugelGlatt, glatt(0xf0d8a0), [0, -0.02, 0.1], [0.04, 0.022, 0.05]));
      augen(kopf, [0.034, 0.02, 0.04], 0.019, dunkel);
      nasenloecher(0.014, -0.012, 0.145, 0.006);
      if (ex.kamm) kopf.add(glied(glatt(0xe46a5a), [0, 0.03, 0.02], [0, 0.11, -0.16], 0.022, 0.016));
      if (ex.daumen) for (const s of [-1, 1]) g.add(teil(GEO.kegel, horn, [s * 0.1, hy - 0.16, 0.2], [0.012, 0.045, 0.012]));
      for (const s of [-1, 1]) g.add(glied(haut, [s * 0.09, hy - 0.02, 0.14], [s * 0.1, hy - 0.16, 0.19], 0.025, 0.018));
      g.add(hals);
      bein(-0.08, hy - 0.02, -0.02, hy - 0.02, 0.05); bein(0.08, hy - 0.02, -0.02, hy - 0.02, 0.05);
      break;
    }
  }

  buendeln(g, new Set([...beine, kopf, hals, schwanz, schwanz && schwanz.spitze].filter(Boolean)));
  const ruhe = beine.map((b) => b.rotation.x);
  const dreh = { y: 0, x: 0 };   // aktueller Blick (weich nachgeführt)
  const kopfRuhe = kopf ? kopf.rotation.clone() : null;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    group: g, beine, kopf, schwanz, hals,
    /* t = Zeit, tempo 0 … 1 (0 = stehen, Kopf wippt trotzdem leicht),
       blick = { yaw, pitch, staerke } – Richtung zum Flugsaurier im Dino-Raum, staerke 0 … 1 (null = geradeaus) */
    laufen(t, tempo, blick = null) {
      beine.forEach((b, i) => { b.rotation.x = ruhe[i] + Math.sin(t * 6 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.45 * tempo; });
      /* Körper wippt beim Laufen, atmet im Stehen */
      g.position.y = Math.abs(Math.sin(t * 6)) * 0.012 * tempo;
      g.rotation.z = Math.sin(t * 6) * 0.02 * tempo;
      if (schwanz) {
        const w = 0.14 + 0.12 * tempo;
        schwanz.rotation.y = Math.sin(t * 2.2) * w;
        schwanz.rotation.x = Math.sin(t * 1.1) * 0.04;
        schwanz.spitze.rotation.y = Math.sin(t * 2.2 - 1.1) * w * 1.6;
      }
      const sy = blick ? Math.max(-0.9, Math.min(0.9, blick.yaw)) * blick.staerke : 0;
      const sx = blick ? Math.max(-0.6, Math.min(0.3, blick.pitch)) * blick.staerke : 0;
      const k = Math.min(1, 0.06 + (blick ? 0.06 : 0.02));
      dreh.y += (sy - dreh.y) * k; dreh.x += (sx - dreh.x) * k;
      const nicken = Math.sin(t * 1.7) * 0.06 + (tempo < 0.1 ? Math.sin(t * 0.5) * 0.05 : 0);
      if (hals) {
        hals.rotation.y = dreh.y * 0.6;
        hals.rotation.x = nicken + dreh.x * 0.6;
        if (kopf) { kopf.rotation.y = kopfRuhe.y + dreh.y * 0.4; kopf.rotation.x = kopfRuhe.x + dreh.x * 0.4; }
      } else if (kopf) {
        kopf.rotation.y = kopfRuhe.y + dreh.y;
        kopf.rotation.x = kopfRuhe.x + nicken + dreh.x;
      }
    },
  };
}

/* ---------- Der Flugsaurier des Spielers ---------- */
/* stil (Laden im Nest, laden.js): { farbe: { haut, fluegel, kamm }, hut: 'kappe' | 'blumen' | 'zylinder' | 'krone' | null } */
export function baueFlugsaurier(stil = {}) {
  const g = new THREE.Group();
  const f0 = stil.farbe || {};
  const haut = mat(f0.haut ?? 0xf08a3c), hell = mat(0xffd6a0), fluegelMat = mat(f0.fluegel ?? 0xffb36b, { side: THREE.DoubleSide }), kamm = mat(f0.kamm ?? 0xd9483b);
  /* Körper */
  g.add(teil(GEO.kugelFein, haut, [0, 0, 0], [0.32, 0.3, 0.62]));
  g.add(teil(GEO.kugelFein, hell, [0, -0.1, -0.05], [0.26, 0.2, 0.5]));
  /* Kopf mit Schnabel und Kamm, schaut nach -z */
  const kopf = new THREE.Group(); kopf.position.set(0, 0.28, -0.7); g.add(kopf);
  kopf.add(teil(GEO.kugelFein, haut, [0, 0, 0], [0.3, 0.27, 0.32]));
  kopf.add(teil(GEO.kegel, mat(0xffc23d), [0, -0.06, -0.55], [0.11, 0.7, 0.08], [-Math.PI / 2]));
  kopf.add(teil(GEO.kegel, kamm, [0, 0.12, 0.45], [0.06, 0.65, 0.16], [Math.PI / 2 - 0.25]));
  augen(kopf, [0.17, 0.08, -0.12], 0.11, glatt(0xd9702c));
  for (const s of [-1, 1]) kopf.add(teil(GEO.kugel, mat(0xff8f8f), [s * 0.24, -0.08, -0.12], [0.05, 0.035, 0.05]));
  /* Hut aus dem Laden – sitzt vor dem Kamm auf dem Kopf */
  if (stil.hut === 'kappe') {
    kopf.add(teil(GEO.kugelFein, mat(0x2f7dd1), [0, 0.2, 0.02], [0.24, 0.13, 0.24]));
    kopf.add(teil(GEO.rohr, mat(0x2f7dd1), [0, 0.2, -0.24], [0.2, 0.02, 0.16]));
    kopf.add(teil(GEO.kugel, mat(0xffffff), [0, 0.33, 0.02], [0.04, 0.04, 0.04]));
  } else if (stil.hut === 'blumen') {
    const farben = [0xff7ab8, 0xffd23f, 0xffffff, 0xc58cff, 0xff8a3d, 0x7fd8ff];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; kopf.add(teil(GEO.kugel, mat(farben[i % farben.length]), [Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.2], [0.06, 0.05, 0.06])); }
    kopf.add(teil(GEO.rohr, mat(0x4f9e3c), [0, 0.18, 0], [0.22, 0.02, 0.2]));
  } else if (stil.hut === 'zylinder') {
    kopf.add(teil(GEO.rohr, mat(0x2b2440), [0, 0.22, 0.02], [0.26, 0.025, 0.26]));
    kopf.add(teil(GEO.rohr, mat(0x2b2440), [0, 0.38, 0.02], [0.16, 0.3, 0.16]));
    kopf.add(teil(GEO.rohr, mat(0xd9483b), [0, 0.27, 0.02], [0.165, 0.05, 0.165]));
    kopf.add(teil(GEO.kugel, mat(0xffe066, { emissive: 0x665500 }), [0.1, 0.45, -0.12], [0.04, 0.04, 0.04]));
  } else if (stil.hut === 'krone') {
    const gold = mat(0xffc23d, { emissive: 0x553300 });
    kopf.add(teil(GEO.rohr, gold, [0, 0.24, 0.02], [0.2, 0.08, 0.2]));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; kopf.add(teil(GEO.kegel, gold, [Math.cos(a) * 0.17, 0.34, 0.02 + Math.sin(a) * 0.17], [0.05, 0.14, 0.05])); }
    kopf.add(teil(GEO.kugel, mat(0xff4d6d, { emissive: 0x330000 }), [0, 0.25, -0.19], [0.045, 0.045, 0.03]));
  }
  /* Flügel: Haut zwischen Arm und Körper */
  const fluegel = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(s * 0.22, 0.05, -0.15);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, -0.3, s * 1.1, 0.05, -0.15, 0, 0, 0.55,
      s * 1.1, 0.05, -0.15, s * 2.1, -0.05, 0.05, 0, 0, 0.55,
    ], 3));
    geo.computeVertexNormals();
    f.add(new THREE.Mesh(geo, fluegelMat));
    f.add(glied(haut, [0, 0.01, -0.3], [s * 1.1, 0.06, -0.15], 0.045, 0.035));
    f.add(glied(haut, [s * 1.1, 0.06, -0.15], [s * 2.1, -0.04, 0.05], 0.035, 0.012));
    g.add(f); fluegel.push(f);
  }
  /* Beinchen und Schwänzchen */
  for (const s of [-1, 1]) g.add(glied(hell, [s * 0.12, -0.15, 0.45], [s * 0.14, -0.2, 0.8], 0.04, 0.03));
  buendeln(g, new Set([kopf, ...fluegel]));
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    group: g, fluegel, kopf,
    /* staerke 0 = gleiten, 1 = kräftig schlagen */
    schlagen(t, staerke) {
      const a = Math.sin(t * 7) * (0.12 + 0.38 * staerke);
      fluegel[0].rotation.z = a; fluegel[1].rotation.z = -a;
      kopf.rotation.x = Math.sin(t * 1.3) * 0.05;
    },
  };
}

/* ---------- Megalodon (Überraschung im Meer) ---------- */
export function baueMegalodon() {
  const g = new THREE.Group();
  const haut = mat(0x5f7f9a), bauch = mat(0xe8eef2);
  g.add(teil(GEO.kugelFein, haut, [0, 0, 0], [0.18, 0.17, 0.5]));
  g.add(teil(GEO.kugelFein, bauch, [0, -0.06, 0.04], [0.15, 0.11, 0.44]));
  const flosse = teil(GEO.kegel, haut, [0, 0.2, 0.0], [0.04, 0.24, 0.12], [-0.45]);
  g.add(flosse);
  for (const s of [-1, 1]) g.add(teil(GEO.kegel, haut, [s * 0.18, -0.06, 0.12], [0.03, 0.2, 0.08], [0.6, 0, s * 1.5]));
  const schwanz = new THREE.Group(); schwanz.position.set(0, 0, -0.45); g.add(schwanz);
  schwanz.add(teil(GEO.kegel, haut, [0, 0.12, -0.08], [0.03, 0.26, 0.08], [-0.7]));
  schwanz.add(teil(GEO.kegel, haut, [0, -0.08, -0.06], [0.03, 0.18, 0.07], [-2.3]));
  const kopf = new THREE.Group(); kopf.position.set(0, 0.02, 0.32); g.add(kopf);
  augen(kopf, [0.13, 0.05, 0.02], 0.045);
  /* kleines Lächeln statt Zähnen */
  kopf.add(teil(GEO.kugel, mat(0x2d3d4a), [0, -0.07, 0.12], [0.07, 0.012, 0.02]));
  return { group: g, flosse, schwanz, schwimmen(t) { schwanz.rotation.y = Math.sin(t * 4) * 0.35; g.rotation.z = Math.sin(t * 2) * 0.05; } };
}

/* ---------- Plesiosaurier (Überraschung im Meer): Meeresreptil mit langem Hals, kein Dino ---------- */
export function bauePlesiosaurier() {
  const g = new THREE.Group();
  const haut = glatt(0x3f8f8a), bauch = glatt(0xd8efe6), dunkel = glatt(0x2f6f6a);
  g.add(teil(GEO.kugelGlatt, haut, [0, 0, 0], [0.2, 0.12, 0.3]));
  g.add(teil(GEO.kugelGlatt, bauch, [0, -0.05, 0.02], [0.17, 0.07, 0.26]));
  for (let i = 0; i < 7; i++) g.add(teil(GEO.kugelGlatt, dunkel, [((i * 37) % 5 - 2) * 0.04, 0.1, 0.15 - i * 0.05], [0.025, 0.012, 0.025]));
  /* vier Paddel-Flossen */
  const flossen = [];
  for (const [z, l] of [[0.14, 0.26], [-0.14, 0.2]]) for (const sx of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(sx * 0.16, -0.02, z);
    f.add(teil(GEO.kugelGlatt, haut, [sx * l * 0.5, 0, -0.03], [l * 0.5, 0.018, 0.06], [0, sx * 0.4, 0]));
    g.add(f); flossen.push(f);
  }
  g.add(glied(haut, [0, 0, -0.26], [0, -0.02, -0.46], 0.07, 0.01));
  /* Hals aus drei Gliedern, damit er sich biegt */
  const hals = new THREE.Group(); hals.position.set(0, 0.04, 0.26); g.add(hals);
  let teilG = hals; const glieder = [];
  for (let i = 0; i < 3; i++) {
    const r0 = 0.07 - i * 0.015, r1 = r0 - 0.015;
    teilG.add(glied(haut, [0, 0, 0], [0, 0.16, 0.06], r0, r1));
    teilG.add(teil(GEO.kugelGlatt, haut, [0, 0, 0], [r0, r0, r0]));
    const n = new THREE.Group(); n.position.set(0, 0.16, 0.06); teilG.add(n); glieder.push(n); teilG = n;
  }
  const kopf = teilG;
  kopf.add(teil(GEO.kugelGlatt, haut, [0, 0.01, 0.04], [0.05, 0.04, 0.08]));
  kopf.add(teil(GEO.kugelGlatt, bauch, [0, -0.015, 0.07], [0.035, 0.018, 0.06]));
  augen(kopf, [0.035, 0.025, 0.06], 0.017, dunkel);
  return {
    group: g, hals, kopf, flossen,
    /* hoch 0 … 1: wie weit der Hals aus dem Wasser ragt (0 = flach nach vorn) */
    paddeln(t, hoch) {
      flossen.forEach((f, i) => { f.rotation.z = Math.sin(t * 2.2 + (i > 1 ? 1.5 : 0)) * 0.35 * (i % 2 ? -1 : 1); });
      hals.rotation.x = -0.9 + hoch * 0.9 + Math.sin(t * 0.8) * 0.05;
      glieder.forEach((n, i) => { n.rotation.x = -0.15 * hoch + Math.sin(t * 1.1 + i) * 0.06; n.rotation.y = Math.sin(t * 0.6 + i * 0.7) * 0.18 * hoch; });
    },
  };
}
