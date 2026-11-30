/* Dino Vulcano – Low-Poly-Modelle aus Three.js-Grundformen (keine Modelldateien, keine weitere Bibliothek).
   8 Bauformen für die 15 Dinos, dazu der Flugsaurier des Spielers und der Megalodon.

   baueDino(d)       → { group, beine: [Object3D], kopf, schwanz, hals, laufen(t, tempo) }
                       Modell ist 1 Einheit lang (Schwanzspitze z = -0,5 … Schnauze z ≈ +0,5), steht auf y = 0,
                       schaut nach +z. Die Welt skaliert es (insel/game.js).
   baueFlugsaurier() → { group, fluegel: [l, r], kopf, schlagen(t, staerke) } – schaut nach -z (wie das Flugzeug der Flugspiele)
   baueMegalodon()   → { group, flosse, schwanz, schwimmen(t) } – schaut nach +z

   Freundlich statt furchterregend: große Augen mit Glanzpunkt, runde Formen, warme Farben. */

const THREE = window.THREE;
const mats = new Map();
export function mat(color, opts = {}) {
  const k = `${color}|${opts.emissive || 0}|${opts.side || 0}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: opts.emissive || 0, side: opts.side || THREE.FrontSide }));
  return mats.get(k);
}
const GEO = {
  kugel: new THREE.SphereGeometry(1, 9, 7),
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
  const geo = new THREE.CylinderGeometry(r1, r0, len, 7);
  const o = new THREE.Mesh(geo, m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return o;
}
/* Freundliche Augen: weiß, große Pupille, Glanzpunkt. s = Größe, seitlich am Kopf bei ±x */
function augen(kopf, [x, y, z], s) {
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    g.add(teil(GEO.kugelFein, mat(WEISS), [0, 0, 0], [s, s, s]));
    g.add(teil(GEO.kugelFein, mat(SCHWARZ), [sx * s * 0.45, 0, s * 0.35], [s * 0.6, s * 0.65, s * 0.6]));
    g.add(teil(GEO.kugel, mat(WEISS, { emissive: 0x666666 }), [sx * s * 0.7, s * 0.3, s * 0.6], [s * 0.2, s * 0.2, s * 0.2]));
    g.position.set(sx * x, y, z);
    kopf.add(g);
  }
}

/* ---------- Dinos ---------- */
export function baueDino(d) {
  const haut = mat(d.farbe), bauch = mat(d.bauch), dunkel = mat(new THREE.Color(d.farbe).multiplyScalar(0.72).getHex());
  const horn = mat(0xf4ecd8), kralle = mat(0x5a4a3a);
  const g = new THREE.Group();
  const beine = [];
  const ex = d.extra || {};
  let kopf, schwanz, hals = null;

  /* Bein: Gruppe am Hüftpunkt, damit es beim Laufen schwingt */
  const bein = (x, y, z, len, dick, vorn = false) => {
    const b = new THREE.Group(); b.position.set(x, y, z);
    /* kräftiger Oberschenkel, dann schmaler Unterschenkel – keine Stelzen */
    b.add(teil(GEO.kugel, haut, [0, -len * 0.18, vorn ? 0 : -dick * 0.2], [dick * 1.5, len * 0.32, dick * (vorn ? 1.4 : 1.9)]));
    b.add(glied(vorn ? haut : dunkel, [0, -len * 0.3, 0], [0, -len, 0], dick * 0.85, dick * 0.7));
    b.add(teil(GEO.kugel, dunkel, [0, -len, dick * 0.4], [dick * 1.1, dick * 0.55, dick * 1.5]));
    g.add(b); beine.push(b);
    return b;
  };

  switch (d.form) {
    case 'raeuber': case 'klein': case 'urahn': {
      /* Zweibeiner: Körper waagerecht, Schwanz als Gegengewicht */
      const klein = d.form === 'klein', urahn = d.form === 'urahn';
      const hy = klein ? 0.34 : 0.4, br = klein ? 0.08 : 0.12;
      g.add(teil(GEO.kugel, haut, [0, hy, 0.02], [br, br * 1.05, klein ? 0.16 : 0.2], [-0.12]));
      g.add(teil(GEO.kugel, bauch, [0, hy - br * 0.35, 0.04], [br * 0.85, br * 0.75, klein ? 0.13 : 0.17], [-0.12]));
      schwanz = new THREE.Group(); schwanz.position.set(0, hy + 0.01, -0.14);
      schwanz.add(glied(haut, [0, 0, 0], [0, -0.04, -0.36], br * 0.75, 0.012));
      g.add(schwanz);
      const langHals = ex.strauss || urahn;
      hals = new THREE.Group(); hals.position.set(0, hy + 0.04, 0.16);
      const halsEnde = langHals ? [0, 0.22, 0.12] : [0, 0.1, 0.1];
      hals.add(glied(haut, [0, 0, 0], halsEnde, br * 0.6, br * (langHals ? 0.3 : 0.5)));
      kopf = new THREE.Group(); kopf.position.set(...halsEnde); hals.add(kopf);
      const ks = klein || langHals ? 0.055 : 0.085;
      const lang = ex.schnauze ? 1.7 : (ex.strauss ? 1.2 : 1);
      kopf.add(teil(GEO.kugel, haut, [0, 0.01, ks * 0.5], [ks, ks * 0.95, ks * 1.35]));
      kopf.add(teil(GEO.kugel, haut, [0, -ks * 0.15, ks * (1.3 + (lang - 1))], [ks * (ex.schnauze ? 0.55 : 0.8), ks * 0.62, ks * 0.95 * lang]));
      kopf.add(teil(GEO.kugel, bauch, [0, -ks * 0.5, ks * (1.15 + (lang - 1) * 0.8)], [ks * 0.62, ks * 0.3, ks * 0.85 * lang]));
      augen(kopf, [ks * 0.6, ks * 0.45, ks * 0.75], ks * 0.38);
      if (ex.hoernchen) for (const s of [-1, 1]) kopf.add(teil(GEO.kegel, horn, [s * ks * 0.45, ks * 0.95, ks * 0.55], [ks * 0.2, ks * 0.4, ks * 0.2]));
      if (ex.federn) for (let i = 0; i < 4; i++) kopf.add(teil(GEO.kegel, mat(0xe8c060), [0, ks * 0.8 - i * 0.004, -ks * 0.2 - i * ks * 0.35], [ks * 0.18, ks * 0.55, ks * 0.18], [-0.9]));
      g.add(hals);
      if (ex.segel) {
        const s = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12, 0, Math.PI), mat(0xe2804a, { side: THREE.DoubleSide }));
        s.rotation.y = Math.PI / 2; s.scale.set(1.15, 1, 1); s.position.set(0, hy + br * 0.6, 0.0); g.add(s);
        for (let i = -3; i <= 3; i++) g.add(glied(dunkel, [0, hy + br * 0.6, i * 0.05], [0, hy + br * 0.6 + 0.19 * Math.cos(i / 3.6 * 1.45), i * 0.06], 0.006));
      }
      if (ex.federn || ex.strauss) for (let i = 0; i < 5; i++) schwanz.add(teil(GEO.kegel, mat(0xe8c060), [0, 0.0, -0.1 - i * 0.05], [0.025, 0.06, 0.025], [-1.8]));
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
      g.add(teil(GEO.kugel, haut, [0, hy + 0.03, 0], [0.13, 0.13, 0.2], [hoch ? 0.18 : 0]));
      g.add(teil(GEO.kugel, bauch, [0, hy - 0.03, 0], [0.11, 0.1, 0.17]));
      schwanz = new THREE.Group(); schwanz.position.set(0, hy, -0.16);
      schwanz.add(glied(haut, [0, 0, 0], [0, -0.12, -0.3], 0.07, ex.peitsche ? 0.006 : 0.02));
      g.add(schwanz);
      hals = new THREE.Group(); hals.position.set(0, hy + 0.06, 0.15);
      const ende = hoch ? [0, 0.5, 0.18] : [0, 0.3, 0.3];
      hals.add(glied(haut, [0, 0, 0], ende, 0.07, 0.03));
      kopf = new THREE.Group(); kopf.position.set(...ende); hals.add(kopf);
      kopf.add(teil(GEO.kugel, haut, [0, 0.0, 0.03], [0.04, 0.035, 0.06]));
      kopf.add(teil(GEO.kugel, bauch, [0, -0.015, 0.06], [0.03, 0.02, 0.04]));
      if (hoch) kopf.add(teil(GEO.kugel, haut, [0, 0.03, 0.0], [0.03, 0.03, 0.035]));
      augen(kopf, [0.028, 0.016, 0.04], 0.016);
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
      g.add(teil(GEO.kugel, haut, [0, hy + 0.04, 0], [w, d.form === 'panzer' ? 0.1 : 0.14, 0.24], [d.form === 'platten' ? -0.15 : 0]));
      g.add(teil(GEO.kugel, bauch, [0, hy - 0.03, 0.01], [w * 0.85, 0.08, 0.2]));
      schwanz = new THREE.Group(); schwanz.position.set(0, hy + 0.03, -0.2);
      schwanz.add(glied(haut, [0, 0, 0], [0, -0.06, -0.26], 0.06, 0.015));
      g.add(schwanz);
      kopf = new THREE.Group();
      const kz = 0.25, ky = d.form === 'platten' ? hy - 0.04 : hy + 0.02;
      kopf.position.set(0, ky, kz); g.add(kopf);
      const ks = d.form === 'horn' ? 0.09 : 0.055;
      kopf.add(teil(GEO.kugel, haut, [0, 0, ks * 0.5], [ks * 0.9, ks * 0.85, ks * 1.2]));
      kopf.add(teil(GEO.kugel, bauch, [0, -ks * 0.25, ks * 1.35], [ks * 0.55, ks * 0.5, ks * 0.6]));
      augen(kopf, [ks * 0.6, ks * 0.35, ks * 0.8], ks * 0.32);
      if (d.form === 'horn') {
        const schild = new THREE.Mesh(new THREE.CircleGeometry(ks * 1.6, 9), mat(0xe9a868, { side: THREE.DoubleSide }));
        schild.position.set(0, ks * 0.6, -ks * 0.1); schild.rotation.x = -0.5; kopf.add(schild);
        for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + i * 0.7 / 6) * 1.0; kopf.add(teil(GEO.kugel, dunkel, [Math.cos(a + 0.2) * ks * 1.55, ks * 0.6 + Math.sin(a + 0.2) * ks * 1.4, -ks * 0.35], [ks * 0.16, ks * 0.16, ks * 0.16])); }
        for (const s of [-1, 1]) kopf.add(teil(GEO.kegel, horn, [s * ks * 0.42, ks * 0.75, ks * 0.95], [ks * 0.13, ks * 0.9, ks * 0.13], [0.9]));
        kopf.add(teil(GEO.kegel, horn, [0, ks * 0.2, ks * 1.75], [ks * 0.12, ks * 0.45, ks * 0.12], [0.5]));
      }
      if (d.form === 'platten') {
        const pm = mat(0xe0904a);
        for (let i = 0; i < 9; i++) {
          const z = 0.17 - i * 0.05, h = 0.07 + 0.06 * Math.sin((i + 1) / 10 * Math.PI);
          const p = teil(GEO.kiste, pm, [(i % 2 ? 1 : -1) * 0.025, hy + 0.15 + h * 0.4 - Math.abs(z) * 0.3, z], [0.012, h, h * 0.75], [0.785]);
          p.rotation.set(0, 0, 0); p.rotation.x = Math.PI / 4; g.add(p);
        }
        for (const s of [-1, 1]) for (const z of [-0.18, -0.23]) schwanz.add(teil(GEO.kegel, horn, [s * 0.05, -0.04, z], [0.012, 0.08, 0.012], [0, 0, s * 1.1]));
      }
      if (d.form === 'panzer') {
        for (let i = 0; i < 14; i++) {
          const a = (i % 7) / 6 - 0.5, z = (Math.floor(i / 7) ? -0.08 : 0.07) + a * 0.04;
          g.add(teil(GEO.kegel, horn, [a * 0.3, hy + 0.12 - Math.abs(a) * 0.06, z], [0.02, 0.04, 0.02], [0, 0, -a * 1.6]));
        }
        schwanz.add(teil(GEO.kugel, dunkel, [0, -0.06, -0.27], [0.06, 0.04, 0.05]));
      }
      const lb = hy - 0.0;
      bein(-w * 0.6, hy, 0.13, lb, 0.04, true); bein(w * 0.6, hy, 0.13, lb, 0.04, true);
      bein(-w * 0.6, hy, -0.12, lb, 0.05); bein(w * 0.6, hy, -0.12, lb, 0.05);
      break;
    }
    case 'entenschnabel': default: {
      const hy = 0.36;
      g.add(teil(GEO.kugel, haut, [0, hy + 0.03, 0], [0.12, 0.13, 0.21], [-0.15]));
      g.add(teil(GEO.kugel, bauch, [0, hy - 0.02, 0.03], [0.1, 0.1, 0.17], [-0.15]));
      schwanz = new THREE.Group(); schwanz.position.set(0, hy + 0.03, -0.17);
      schwanz.add(glied(haut, [0, 0, 0], [0, -0.06, -0.32], 0.07, 0.012));
      g.add(schwanz);
      hals = new THREE.Group(); hals.position.set(0, hy + 0.08, 0.15);
      hals.add(glied(haut, [0, 0, 0], [0, 0.13, 0.08], 0.055, 0.04));
      kopf = new THREE.Group(); kopf.position.set(0, 0.13, 0.08); hals.add(kopf);
      kopf.add(teil(GEO.kugel, haut, [0, 0, 0.03], [0.05, 0.05, 0.065]));
      kopf.add(teil(GEO.kugel, mat(0xf0d8a0), [0, -0.02, 0.1], [0.04, 0.022, 0.05]));
      augen(kopf, [0.034, 0.02, 0.04], 0.019);
      if (ex.kamm) kopf.add(glied(mat(0xe46a5a), [0, 0.03, 0.02], [0, 0.11, -0.16], 0.022, 0.016));
      if (ex.daumen) for (const s of [-1, 1]) g.add(teil(GEO.kegel, horn, [s * 0.1, hy - 0.16, 0.2], [0.012, 0.045, 0.012]));
      for (const s of [-1, 1]) g.add(glied(haut, [s * 0.09, hy - 0.02, 0.14], [s * 0.1, hy - 0.16, 0.19], 0.025, 0.018));
      g.add(hals);
      bein(-0.08, hy - 0.02, -0.02, hy - 0.02, 0.05); bein(0.08, hy - 0.02, -0.02, hy - 0.02, 0.05);
      break;
    }
  }

  const ruhe = beine.map((b) => b.rotation.x);
  return {
    group: g, beine, kopf, schwanz, hals,
    /* t = Zeit, tempo 0 … 1 (0 = stehen, Kopf wippt trotzdem leicht) */
    laufen(t, tempo) {
      beine.forEach((b, i) => { b.rotation.x = ruhe[i] + Math.sin(t * 6 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.45 * tempo; });
      if (schwanz) schwanz.rotation.y = Math.sin(t * 2.2) * 0.18;
      if (hals) hals.rotation.x = Math.sin(t * 1.7) * 0.07 + (tempo < 0.1 ? Math.sin(t * 0.5) * 0.05 : 0);
      else if (kopf) kopf.rotation.x = Math.sin(t * 1.7) * 0.06;
    },
  };
}

/* ---------- Der Flugsaurier des Spielers ---------- */
export function baueFlugsaurier() {
  const g = new THREE.Group();
  const haut = mat(0xf08a3c), hell = mat(0xffd6a0), fluegelMat = mat(0xffb36b, { side: THREE.DoubleSide }), kamm = mat(0xd9483b);
  /* Körper */
  g.add(teil(GEO.kugelFein, haut, [0, 0, 0], [0.32, 0.3, 0.62]));
  g.add(teil(GEO.kugelFein, hell, [0, -0.1, -0.05], [0.26, 0.2, 0.5]));
  /* Kopf mit Schnabel und Kamm, schaut nach -z */
  const kopf = new THREE.Group(); kopf.position.set(0, 0.28, -0.7); g.add(kopf);
  kopf.add(teil(GEO.kugelFein, haut, [0, 0, 0], [0.3, 0.27, 0.32]));
  kopf.add(teil(GEO.kegel, mat(0xffc23d), [0, -0.06, -0.55], [0.11, 0.7, 0.08], [-Math.PI / 2]));
  kopf.add(teil(GEO.kegel, kamm, [0, 0.12, 0.45], [0.06, 0.65, 0.16], [Math.PI / 2 - 0.25]));
  augen(kopf, [0.17, 0.08, -0.12], 0.11);
  for (const s of [-1, 1]) kopf.add(teil(GEO.kugel, mat(0xff8f8f), [s * 0.24, -0.08, -0.12], [0.05, 0.035, 0.05]));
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
