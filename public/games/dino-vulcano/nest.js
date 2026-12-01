/* Dino Vulcano – Deko am Nest (gekauft mit Bernstein, laden.js). Jede Deko ist eine kleine Gruppe neben dem Nest,
   die nur sichtbar ist, wenn sie im Stil ausgewählt ist. Das Nest sieht man am Rundenende und im Menü.

   const deko = baueNestDeko(scene, insel);  deko.setze(['nestblumen', 'kristalle']);  deko.update(t) */

import { weichTextur } from './insel.js';

const THREE = window.THREE;

export function baueNestDeko(scene, insel) {
  const { NEST, hoehe } = insel;
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const boden = (x, z) => hoehe(NEST.x + x, NEST.z + z);
  const glanz = weichTextur('255,255,255', 0.5);
  const gruppen = {};
  const neu = (id) => { const g = new THREE.Group(); g.visible = false; scene.add(g); gruppen[id] = g; return g; };

  /* Blumen im Kreis ums Nest */
  {
    const g = neu('nestblumen'), farben = [0xff7ab8, 0xffd23f, 0xffffff, 0xc58cff, 0xff8a3d];
    const stiel = new THREE.CylinderGeometry(0.04, 0.05, 0.7, 5); stiel.translate(0, 0.35, 0);
    const bluete = new THREE.IcosahedronGeometry(0.22, 0);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, r = 3 + (i % 2) * 0.5, x = Math.cos(a) * r, z = Math.sin(a) * r, y = boden(x, z);
      const s = new THREE.Mesh(stiel, lam(0x4f9e3c)); s.position.set(NEST.x + x, y, NEST.z + z); g.add(s);
      const b = new THREE.Mesh(bluete, lam(farben[i % farben.length])); b.position.set(NEST.x + x, y + 0.75, NEST.z + z); g.add(b);
    }
  }
  /* Leuchtkristalle: vier Gruppen, glimmen */
  const kristallSchein = [];
  {
    const g = neu('kristalle'), geo = new THREE.OctahedronGeometry(0.4, 0); geo.scale(0.6, 1.7, 0.6);
    const farben = [0x7df9ff, 0xc38bff, 0x8cffc1, 0xff9de2];
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + 0.4, x = Math.cos(a) * 4.2, z = Math.sin(a) * 4.2, y = boden(x, z);
      for (let k = 0; k < 3; k++) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: farben[i] }));
        m.position.set(NEST.x + x + (k - 1) * 0.35, y + 0.45 + (k === 1 ? 0.2 : 0), NEST.z + z); m.rotation.z = (k - 1) * 0.35; g.add(m);
      }
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz, color: farben[i], transparent: true, depthWrite: false, opacity: 0.5, blending: THREE.AdditiveBlending }));
      sp.position.set(NEST.x + x, y + 0.8, NEST.z + z); sp.scale.setScalar(2.6); g.add(sp); kristallSchein.push(sp);
    }
  }
  /* Wimpelkette zwischen zwei Stangen über dem Nest */
  const wimpel = [];
  {
    const g = neu('wimpel'), stange = new THREE.CylinderGeometry(0.07, 0.09, 4, 6);
    const ends = [[-3.6, -1.2], [3.6, 1.2]];
    ends.forEach(([x, z]) => { const m = new THREE.Mesh(stange, lam(0x8d6a40)); m.position.set(NEST.x + x, boden(x, z) + 2, NEST.z + z); g.add(m); });
    const farben = [0xff5a5a, 0xffd23f, 0x5aa8ff, 0x6fd46f, 0xc58cff, 0xff8a3d];
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.25, 0, 0, 0.25, 0, 0, 0, -0.55, 0], 3)); tri.computeVertexNormals();
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, x = -3.6 + 7.2 * u, z = -1.2 + 2.4 * u, y = Math.max(boden(-3.6, -1.2), boden(3.6, 1.2)) + 3.8 - Math.sin(u * Math.PI) * 0.8;
      const m = new THREE.Mesh(tri, lam(farben[i % farben.length], { side: THREE.DoubleSide }));
      m.position.set(NEST.x + x, y, NEST.z + z); m.rotation.y = Math.atan2(2.4, 7.2); g.add(m); wimpel.push(m);
    }
  }
  /* Bernstein-Schatz: Haufen leuchtender Tropfen neben dem Nest */
  const schatzSchein = [];
  {
    const g = neu('schatz'), geo = new THREE.IcosahedronGeometry(0.3, 1); geo.scale(0.85, 1.2, 0.85);
    const m = new THREE.MeshLambertMaterial({ color: 0xffa31a, emissive: 0x9a4400, transparent: true, opacity: 0.93 });
    const x0 = -3.2, z0 = 2.4, y0 = boden(x0, z0);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = 0.15 + (i % 5) * 0.16, lage = Math.floor(i / 6);
      const d = new THREE.Mesh(geo, m); d.position.set(NEST.x + x0 + Math.cos(a) * r, y0 + 0.25 + lage * 0.32, NEST.z + z0 + Math.sin(a) * r); d.rotation.set(i, i * 0.7, 0); g.add(d);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanz, color: 0xffc46b, transparent: true, depthWrite: false, opacity: 0.5, blending: THREE.AdditiveBlending }));
    sp.position.set(NEST.x + x0, y0 + 0.8, NEST.z + z0); sp.scale.setScalar(3); g.add(sp); schatzSchein.push(sp);
  }

  return {
    setze(ids = []) { Object.entries(gruppen).forEach(([id, g]) => { g.visible = ids.includes(id); }); },
    update(t) {
      if (gruppen.kristalle.visible) kristallSchein.forEach((s, i) => { s.material.opacity = 0.35 + 0.2 * Math.sin(t * 2 + i); });
      if (gruppen.wimpel.visible) wimpel.forEach((w, i) => { w.rotation.x = Math.sin(t * 2.2 + i * 0.6) * 0.25; });
      if (gruppen.schatz.visible) schatzSchein.forEach((s) => { s.material.opacity = 0.4 + 0.15 * Math.sin(t * 2.5); });
    },
  };
}
