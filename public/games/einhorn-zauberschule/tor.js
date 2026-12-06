/* Einhorn Zauberschule – das Zauber-Tor: ein Bogen über alle drei Spuren, über jeder Spur eine Tafel mit einer
   Antwort, darunter ein schimmernder Zauber-Vorhang. Das Einhorn läuft durch die Spur seiner Antwort.

   const tor = baueTor(scene, renderer);
   tor.zeige(tafeln, z)        drei Inhalte (lernen.js) malen, Tor bei z aufstellen
   tor.gruppe.position.z       rückt mit der Welt (update)
   tor.markiere(i)             Tafel über der Spur, in der das Einhorn steht, sanft hervorheben (-1 = keine)
   tor.tafelWelt(i, v3)        Mitte der Tafel i in Weltkoordinaten (zum Antippen)
   tor.ergebnis(richtig, gewaehlt)   richtige Tafel leuchtet und hüpft, die anderen werden blass
   tor.update(dt, weg, t) · tor.verstecke() · tor.sichtbar */
import { REGENBOGEN, Sorte, extrudiert, sternForm, teil, verbinde } from '../shared/einhorn/bau.js';
import * as T from '../shared/einhorn/texturen.js';
import { SPUR } from '../shared/einhorn/welt.js';
import { maleTafel } from './lernen.js';

const THREE = window.THREE;
const RAHMEN = ['#ff7ad1', '#b77bff', '#53d6b4'];
const TW = 512, TH = 420;          // Tafel-Textur
const BREITE = 2.2, HOEHE = BREITE * TH / TW, TAFEL_Y = 3.2;

export function baueTor(scene, renderer) {
  const gruppe = new THREE.Group();
  gruppe.visible = false;
  scene.add(gruppe);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  /* Pfosten: Zuckerstangen mit Kugeln und Sternen oben */
  const stange = T.streifen('#ff4f9a', '#ffffff', 5); stange.repeat.set(1, 3);
  const pfostenX = [-1.5, -0.5, 0.5, 1.5].map((k) => k * SPUR);
  const pfostenGeo = verbinde(pfostenX.map((x) => teil(new THREE.CylinderGeometry(0.13, 0.15, 4.3, 14), '#ffffff', { p: [x, 2.15, 0] })));
  gruppe.add(new THREE.Mesh(pfostenGeo, new THREE.MeshPhongMaterial({ map: stange, vertexColors: true, shininess: 90, specular: 0xffffff })));
  const kugeln = verbinde(pfostenX.map((x, i) => teil(new THREE.SphereGeometry(0.27, 18, 12), REGENBOGEN[[0, 2, 4, 6][i]], { p: [x, 4.45, 0] })));
  gruppe.add(new THREE.Mesh(kugeln, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0xffffff, emissive: 0x2a1030 })));
  const sterne = new Sorte(gruppe, [{ geo: extrudiert(sternForm(5, 0.5, 0.23), 0.16, 0.05).scale(0.55, 0.55, 0.55), mat: new THREE.MeshPhongMaterial({ color: 0xffd23f, emissive: 0x7a4a00, shininess: 120, specular: 0xfff4c0 }) }], 4);
  const sternListe = pfostenX.map((x, i) => sterne.neu({ x, y: 5.0, z: 0, ry: i, s: 1 }));
  /* Regenbogen-Bogen oben über die ganze Breite */
  const bogenGeo = verbinde(REGENBOGEN.map((f, i) => teil(new THREE.TorusGeometry(4.0 - i * 0.09, 0.06, 6, 48, Math.PI), f, { p: [0, 2.6, -0.15], s: [1, 0.62, 1] })));
  gruppe.add(new THREE.Mesh(bogenGeo, new THREE.MeshBasicMaterial({ vertexColors: true })));

  /* Tafeln (eine Textur je Spur, wird für jede Frage neu gemalt) */
  const tafeln = RAHMEN.map((rahmen, i) => {
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = aniso;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(BREITE, HOEHE), mat);
    m.position.set((i - 1) * SPUR, TAFEL_Y, 0.05);
    m.rotation.x = -0.08;
    m.renderOrder = 3;
    gruppe.add(m);
    /* Leuchten hinter der Tafel (nur bei der richtigen) */
    const glanz = new THREE.Mesh(new THREE.PlaneGeometry(BREITE * 1.9, HOEHE * 2.1), new THREE.MeshBasicMaterial({ map: T.ring(), color: 0xfff0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    glanz.position.set((i - 1) * SPUR, TAFEL_Y, -0.02);
    glanz.renderOrder = 2;
    gruppe.add(glanz);
    return { cv, ctx: cv.getContext('2d'), tex, mat, m, glanz, rahmen, ziel: 1, s: 1 };
  });

  /* Zauber-Vorhang: schimmernd, durchsichtig, ein Zeichenaufruf für alle drei */
  const vorhangMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uA: { value: 0.8 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT; uniform float uA;
      void main(){
        float spur = fract(vUv.x * 3.0);
        float rand = smoothstep(0.0, 0.12, spur) * smoothstep(1.0, 0.88, spur);
        float welle = sin(vUv.y * 14.0 - uT * 3.0 + sin(vUv.x * 30.0) * 1.5) * 0.5 + 0.5;
        float funkel = pow(sin(vUv.x * 90.0 + uT * 2.0) * sin(vUv.y * 60.0 - uT * 4.0) * 0.5 + 0.5, 12.0);
        vec3 col = 0.6 + 0.4 * cos(6.2831 * (vUv.y * 0.6 + vUv.x * 0.4 - uT * 0.15 + vec3(0.0, 0.33, 0.67)));
        float a = rand * (0.12 + 0.18 * welle) * smoothstep(1.0, 0.55, vUv.y) + funkel * 0.6 * rand;
        gl_FragColor = vec4(mix(col, vec3(1.0), 0.35), a * uA); }`,
  });
  const vorhang = new THREE.Mesh(new THREE.PlaneGeometry(SPUR * 3, 2.6).translate(0, 1.3, 0), vorhangMat);
  vorhang.renderOrder = 4;
  gruppe.add(vorhang);

  let ergebnisZeit = -1, richtigI = -1, markiert = -1;
  const api = {
    gruppe,
    get sichtbar() { return gruppe.visible; },
    get z() { return gruppe.position.z; },
    zeige(inhalte, z) {
      inhalte.forEach((inh, i) => {
        const t = tafeln[i];
        maleTafel(t.ctx, TW, TH, inh, t.rahmen);
        t.tex.needsUpdate = true;
        t.mat.opacity = 1; t.ziel = 1; t.s = 1; t.glanz.material.opacity = 0;
        t.m.scale.setScalar(1);
      });
      vorhangMat.uniforms.uA.value = 0.8;
      ergebnisZeit = -1; richtigI = -1; markiert = -1;
      gruppe.position.set(0, 0, z);
      gruppe.visible = true;
    },
    markiere(i) { markiert = i; },
    tafelWelt(i, v) { return v.set((i - 1) * SPUR, TAFEL_Y + HOEHE * 0.1, gruppe.position.z + 0.05); },
    get tafelGroesse() { return { b: BREITE, h: HOEHE }; },
    ergebnis(richtig, gewaehlt) {
      ergebnisZeit = 0; richtigI = richtig; markiert = -1;
      tafeln.forEach((t, i) => { t.ziel = i === richtig ? 1 : i === gewaehlt ? 0.55 : 0.25; });
    },
    verstecke() { gruppe.visible = false; },
    update(dt, weg, t) {
      if (!gruppe.visible) return;
      gruppe.position.z += weg;
      vorhangMat.uniforms.uT.value = t;
      sternListe.forEach((s, i) => { if (s) { s.ry = t * 2 + i; s.y = 5.0 + Math.sin(t * 3 + i) * 0.08; } });
      sterne.zeichne();
      if (ergebnisZeit >= 0) {
        ergebnisZeit += dt;
        vorhangMat.uniforms.uA.value = Math.max(0, 0.8 - ergebnisZeit * 1.5);
      }
      tafeln.forEach((tf, i) => {
        tf.mat.opacity += (tf.ziel - tf.mat.opacity) * Math.min(1, dt * 6);
        const hops = i === richtigI && ergebnisZeit >= 0 ? 1 + Math.max(0, Math.sin(Math.min(ergebnisZeit, 1.2) * 8)) * 0.18 * Math.max(0, 1 - ergebnisZeit / 1.2) + 0.1 : 1;
        tf.s += ((i === markiert ? 1.16 + Math.sin(t * 5) * 0.03 : 1) - tf.s) * Math.min(1, dt * 10);
        tf.m.scale.setScalar(hops * tf.s);
        tf.m.position.y = TAFEL_Y + Math.sin(t * 2.2 + i * 1.7) * 0.05;
        tf.glanz.material.opacity = i === richtigI ? Math.min(0.9, ergebnisZeit * 3) : i === markiert ? 0.75 + Math.sin(t * 5) * 0.15 : 0;
        tf.glanz.position.y = tf.m.position.y;
      });
      if (gruppe.position.z > 14) gruppe.visible = false;
    },
  };
  return api;
}
