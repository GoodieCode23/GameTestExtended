/* Einhorn-Spiele – alles, was auf der Strecke liegt: Herzen, Sterne, Cupcakes, Lollis, Glitzersteine, Kronen,
   Glitzer-Magnet, Seifenblase, Regenbogen-Portale und Schlammlöcher. Jede Art ist ein InstancedMesh (Sorte).

   const dinge = baueDinge(scene, { blase });
   dinge.neu(art, x, z, y?)   legt etwas auf die Strecke, gibt das Objekt zurück ({ art, x, y, z, … })
   dinge.weg(o)               entfernt es (eingesammelt)
   dinge.liste                alle Dinge auf der Strecke
   dinge.update(dt, weg, t)   rückt alles um weg nach vorn, dreht und wippt, räumt hinter der Kamera auf */
import { REGENBOGEN, Sorte, extrudiert, herzForm, matrix, sternForm, teil, verbinde } from './bau.js';
import * as T from './texturen.js';

const THREE = window.THREE;

/* punkte: Grundwert (× Stufe, × 2 im Turbo) · h: Schwebehöhe · sammeln: wird eingesammelt (nicht Portal/Schlamm) */
export const ARTEN = {
  herz: { punkte: 10, h: 0.95, emoji: '💖' },
  stern: { punkte: 15, h: 1.0, emoji: '⭐' },
  cupcake: { punkte: 20, h: 0.75, emoji: '🧁' },
  lolli: { punkte: 25, h: 0.95, emoji: '🍭' },
  diamant: { punkte: 50, h: 1.05, emoji: '💎' },
  krone: { punkte: 100, h: 1.0, emoji: '👑' },
  magnet: { punkte: 0, h: 1.05, emoji: '🧲' },
  blase: { punkte: 0, h: 1.15, emoji: '🫧' },
  portal: { punkte: 100, h: 0, emoji: '🌈' },
  schlamm: { punkte: 0, h: 0.0, emoji: '🟤' },
};

export function baueDinge(scene, { blase }) {
  const glanz = (o) => new THREE.MeshPhongMaterial({ shininess: 110, specular: 0xffffff, ...o });
  const sorten = {};

  sorten.herz = new Sorte(scene, [{ geo: extrudiert(herzForm(), 0.26, 0.09).scale(0.78, 0.78, 0.78), mat: glanz({ color: 0xff3d9a, emissive: 0x7a0838 }) }], 70);
  sorten.stern = new Sorte(scene, [{ geo: extrudiert(sternForm(5, 0.5, 0.23), 0.2, 0.07).scale(0.9, 0.9, 0.9), mat: glanz({ color: 0xffd23f, emissive: 0x7a4a00, specular: 0xfff4c0 }) }], 40);

  /* Cupcake: gestreiftes Förmchen, Sahnehaube mit Streuseln, Kirsche */
  {
    const haube = [];
    const profil = [[0.36, 0], [0.4, 0.06], [0.36, 0.14], [0.3, 0.16], [0.33, 0.22], [0.26, 0.3], [0.2, 0.32], [0.22, 0.38], [0.14, 0.46], [0.06, 0.5], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
    haube.push(teil(new THREE.LatheGeometry(profil, 24), '#ff9ad5', { p: [0, 0.32, 0] }));
    haube.push(teil(new THREE.SphereGeometry(0.1, 12, 8), '#ff2d55', { p: [0, 0.88, 0] }));
    const sf = ['#ffffff', '#ffd23f', '#5fd98a', '#43b6ff', '#b36bff'];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = 0.12 + (i % 4) * 0.06, y = 0.32 + 0.48 - r * 0.9;
      haube.push(teil(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 5), sf[i % 5], { p: [Math.cos(a) * r, y, Math.sin(a) * r], r: [a, 0, 1.2] }));
    }
    const foermchen = T.streifen('#c79bff', '#f2e6ff', 6); foermchen.repeat.set(4, 1);
    sorten.cupcake = new Sorte(scene, [
      { geo: new THREE.CylinderGeometry(0.36, 0.26, 0.36, 20).translate(0, 0.18 - 0.45, 0), mat: glanz({ map: foermchen, shininess: 30 }) },
      { geo: verbinde(haube).translate(0, -0.45, 0), mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x888888 }) },
    ], 20);
  }

  /* Lolli */
  sorten.lolli = new Sorte(scene, [
    { geo: new THREE.CylinderGeometry(0.035, 0.035, 0.8, 6).translate(0, -0.45, 0), mat: glanz({ color: 0xffffff }) },
    { geo: new THREE.CylinderGeometry(0.42, 0.42, 0.12, 32).rotateX(Math.PI / 2), mat: glanz({ map: T.spirale('#ff3d9a', '#8a5cff') }) },
  ], 20);

  /* Glitzerstein: Brillant-Schliff, kantig schattiert */
  sorten.diamant = new Sorte(scene, [{
    geo: verbinde([
      teil(new THREE.CylinderGeometry(0.26, 0.42, 0.2, 8, 1), '#9ff3ff', { p: [0, 0.1, 0] }),
      teil(new THREE.ConeGeometry(0.42, 0.5, 8, 1), '#67d9ff', { p: [0, -0.25, 0], r: [Math.PI, 0, 0] }),
    ]),
    mat: new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 200, specular: 0xffffff, emissive: 0x135a6e }),
  }], 12);

  /* Krone */
  {
    const t = [teil(new THREE.CylinderGeometry(0.36, 0.34, 0.24, 24, 1, true), '#ffcc33', { p: [0, 0, 0] })];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      t.push(teil(new THREE.ConeGeometry(0.09, 0.28, 8), '#ffcc33', { p: [Math.cos(a) * 0.34, 0.24, Math.sin(a) * 0.34] }));
      t.push(teil(new THREE.SphereGeometry(0.055, 8, 6), '#ff4fa8', { p: [Math.cos(a) * 0.34, 0.4, Math.sin(a) * 0.34] }));
      t.push(teil(new THREE.SphereGeometry(0.05, 8, 6), i % 2 ? '#6be3ff' : '#ff4fa8', { p: [Math.cos(a + 0.6) * 0.37, 0, Math.sin(a + 0.6) * 0.37] }));
    }
    sorten.krone = new Sorte(scene, [{ geo: verbinde(t), mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 140, specular: 0xfff0b0, emissive: 0x3a2400, side: THREE.DoubleSide }) }], 6);
  }

  /* Glitzer-Magnet (Hufeisen in Rosa mit weißen Spitzen) */
  sorten.magnet = new Sorte(scene, [{
    geo: verbinde([
      teil(new THREE.TorusGeometry(0.3, 0.11, 10, 20, Math.PI), '#ff4fa8', { p: [0, 0.1, 0], r: [0, 0, Math.PI] }),
      teil(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 12), '#ff4fa8', { p: [-0.3, 0.23, 0] }),
      teil(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 12), '#ff4fa8', { p: [0.3, 0.23, 0] }),
      teil(new THREE.CylinderGeometry(0.115, 0.115, 0.14, 12), '#ffffff', { p: [-0.3, 0.42, 0] }),
      teil(new THREE.CylinderGeometry(0.115, 0.115, 0.14, 12), '#ffffff', { p: [0.3, 0.42, 0] }),
    ]),
    mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0xffffff, emissive: 0x2a0a1a }),
  }], 4);

  /* Seifenblase mit kleinem Herz darin */
  sorten.blase = new Sorte(scene, [
    { geo: extrudiert(herzForm(), 0.12, 0.04).scale(0.38, 0.38, 0.38), mat: glanz({ color: 0x9fdcff, emissive: 0x1a4a6a }) },
    { geo: new THREE.SphereGeometry(0.55, 28, 18), mat: blase, renderOrder: 4 },
  ], 4);

  /* Regenbogen-Portal: sieben Ringe, wirbelnde Mitte, Leuchten dahinter, Wolken an den Füßen */
  const wirbelMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * p; }`,
    fragmentShader: `varying vec2 vUv; uniform float uT;
      void main(){ vec2 c = vUv - 0.5; float r = length(c) * 2.0; float a = atan(c.y, c.x);
        float sw = sin(a * 3.0 + r * 9.0 - uT * 5.0) * 0.5 + 0.5;
        vec3 col = 0.55 + 0.45 * cos(6.2831 * (r * 0.9 - uT * 0.35 + vec3(0.0, 0.33, 0.67)));
        col = mix(col, vec3(1.0), sw * 0.45 + (1.0 - r) * 0.35);
        float alpha = smoothstep(1.0, 0.82, r) * (0.45 + 0.35 * sw);
        gl_FragColor = vec4(col, alpha); }`,
  });
  sorten.portal = new Sorte(scene, [
    { geo: new THREE.PlaneGeometry(4.4, 4.4).translate(0, 1.5, -0.05), mat: new THREE.MeshBasicMaterial({ map: T.ring(), color: 0xffd6f4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }), renderOrder: 2 },
    { geo: new THREE.CircleGeometry(1.0, 40).translate(0, 1.5, 0), mat: wirbelMat, renderOrder: 3 },
    { geo: verbinde(REGENBOGEN.map((f, i) => teil(new THREE.TorusGeometry(1.42 - i * 0.075, 0.055, 8, 56), f, { p: [0, 1.5, 0] }))), mat: new THREE.MeshBasicMaterial({ vertexColors: true }) },
    { geo: verbinde([[-1.1, 0.12, 0.25], [-0.75, 0.05, 0.35], [-1.4, 0.0, 0.1], [1.1, 0.12, 0.25], [0.75, 0.05, 0.35], [1.4, 0.0, 0.1]].map((p, i) => teil(new THREE.SphereGeometry(0.32 - (i % 3) * 0.06, 14, 10), '#ffffff', { p, s: [1.2, 0.75, 1] }))), mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 10, emissive: 0x3a2a38 }) },
  ], 8);

  /* Schlammloch: nasser Fleck mit Rand und blubbernden Blasen */
  sorten.schlamm = new Sorte(scene, [
    { geo: new THREE.PlaneGeometry(2.35, 3.0).rotateX(-Math.PI / 2).translate(0, 0.025, 0), mat: new THREE.MeshPhongMaterial({ map: T.schlamm(), transparent: true, depthWrite: false, shininess: 120, specular: 0x9a8070 }), renderOrder: 1 },
  ], 16);
  const blasen = new Sorte(scene, [{ geo: new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat: new THREE.MeshPhongMaterial({ color: 0x6b4128, shininess: 140, specular: 0xd0b0a0 }) }], 60);

  /* weiche Schatten unter allem, was schwebt */
  const schatten = new Sorte(scene, [{ geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: T.weich('rgba(120,40,90,1)'), transparent: true, depthWrite: false, opacity: 0.32 }), renderOrder: 1 }], 120);

  const liste = [];
  const api = {
    liste, sorten,
    neu(art, x, z, y) {
      const a = ARTEN[art];
      const o = { art, x, z, y: y == null ? a.h : y, h: y == null ? a.h : y, ry: Math.random() * 6.28, s: 1, phase: Math.random() * 6.28, sammeln: art !== 'portal' && art !== 'schlamm', alter: 0 };
      if (!sorten[art].neu(o)) return null;
      if (o.sammeln) o.schatten = schatten.neu({ x, y: 0.02, z, s: 1 });
      if (art === 'schlamm') {
        o.blasen = [0, 1, 2].map((k) => blasen.neu({ x: x + (k - 1) * 0.45, y: 0.03, z: z + (k % 2 ? 0.5 : -0.4), s: 0, phase: Math.random() * 3, dx: (k - 1) * 0.45, dz: k % 2 ? 0.5 : -0.4 })).filter(Boolean);
        o.ry = 0;
      }
      if (art === 'portal') o.ry = 0;
      liste.push(o);
      return o;
    },
    weg(o) {
      const i = liste.indexOf(o);
      if (i < 0) return;
      liste.splice(i, 1);
      sorten[o.art].weg(o);
      if (o.schatten) schatten.weg(o.schatten);
      if (o.blasen) o.blasen.forEach((b) => blasen.weg(b));
    },
    leeren() { while (liste.length) api.weg(liste[liste.length - 1]); },
    update(dt, weg, t) {
      wirbelMat.uniforms.uT.value = t;
      for (let i = liste.length - 1; i >= 0; i--) {
        const o = liste[i];
        o.z += weg;
        if (o.z > 12) { api.weg(o); continue; }
        if (o.sammeln) {
          if (!o.gezogen) o.y = o.h + Math.sin(t * 3 + o.phase) * 0.12;
          o.ry += dt * (o.art === 'cupcake' ? 1.2 : 2.4);
          if (o.schatten) { o.schatten.x = o.x; o.schatten.z = o.z; o.schatten.s = Math.max(0.3, 1.1 - o.y * 0.25); }
          /* weit hinten klein, und immer sanft einblenden (falls etwas näher entsteht) */
          o.alter += dt;
          o.s = Math.min(o.z < -95 ? Math.max(0.01, 1 - (-95 - o.z) / 20) : 1, Math.max(0.01, o.alter / 0.6));
        } else if (o.art === 'portal') {
          o.rz = Math.sin(t * 2 + o.phase) * 0.05;
          o.s = 1 + Math.sin(t * 4 + o.phase) * 0.04;
        } else if (o.art === 'schlamm' && o.blasen) {
          for (const b of o.blasen) {
            b.x = o.x + b.dx; b.z = o.z + b.dz;
            const u = ((t * 0.8 + b.phase) % 1.6) / 1.6;
            b.s = u < 0.8 ? 0.06 + u * 0.22 : 0;
            b.sy = 0.85;
          }
        }
      }
      for (const s of Object.values(sorten)) s.zeichne();
      blasen.zeichne();
      schatten.zeichne();
    },
  };
  return api;
}
