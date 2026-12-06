/* Einhorn-Spiele – die Welt: Himmel, Zuckerguss-Straße mit drei Spuren, Süßigkeiten am Rand, Hügel,
   Schloss am Horizont (kommt im Lauf der Runde näher), Regenbogen, Wolken und Glitzer in der Luft.

   Das Einhorn bleibt bei z = 0 – die Welt läuft ihm entgegen (z wächst). Alles Wiederkehrende ist
   ein InstancedMesh (Sorte aus bau.js): wenige Zeichenaufrufe, auch auf älteren iPads flüssig.

   const welt = baueWelt(scene, renderer, { mobil });
   welt.update(dt, weg, t)   weg = Strecke dieses Bildes (Einheiten)
   welt.fortschritt(f)       0 … 1: Schloss kommt näher
   welt.schloss              Gruppe – z selbst setzen, wenn das Einhorn das Schloss erreichen soll (Zauberschule);
                             ist es nah (z > -110), werden Kulissen ausgeblendet, die im Schloss stünden
   welt.tuer(a)              0 … 1: goldenes Licht im Schlosstor; welt.TUER_Z = Tor vorne (zu schloss.position.z addieren)
   welt.ziel                 Zielbogen (Gruppe): z setzen, visible = true
   welt.detail(stufe)        0 … 2 (createQuality) – Stufe 2 ohne Blumen und Luftglitzer
   welt.turbo(an)            Himmel leuchtet kräftiger */
import { REGENBOGEN, Sorte, extrudiert, herzForm, matrix, teil, verbinde } from './bau.js';
import * as T from './texturen.js';

const THREE = window.THREE;
export const BREITE = 9, SPUR = 2.4, BODEN_Y = -0.7, VORNE = 18, HINTEN = -190;
const LAENGE = VORNE - HINTEN;

export function baueWelt(scene, renderer, { mobil = false } = {}) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const zufall = Math.random;

  /* ---------- Himmel: Verlauf Lila → Rosa → Pfirsich, sanft schimmernd ---------- */
  const himmelMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uTurbo: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      varying vec3 vP; uniform float uT; uniform float uTurbo;
      void main(){
        float h = vP.y;
        vec3 oben = vec3(0.62,0.48,1.0), mitte = vec3(1.0,0.62,0.86), unten = vec3(1.0,0.84,0.92);
        vec3 c = mix(unten, mitte, smoothstep(0.0, 0.22, h));
        c = mix(c, oben, smoothstep(0.2, 0.75, h));
        float sonne = pow(max(0.0, dot(vP, normalize(vec3(0.25,0.18,-1.0)))), 24.0);
        c += vec3(1.0,0.95,0.85) * sonne * 0.3;
        vec3 bunt = 0.5 + 0.5 * cos(6.2831 * (h * 0.8 + vP.x * 0.2 - uT * 0.15 + vec3(0.0,0.33,0.67)));
        c = mix(c, c * 0.6 + bunt * 0.5, uTurbo * 0.55 * smoothstep(0.05, 0.6, h));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), himmelMat);
  scene.add(himmel);
  scene.fog = new THREE.Fog(0xffd6ec, 55, 175);

  /* ---------- Licht ---------- */
  /* zusammen etwa 1,0 – mehr Licht macht die Pastellfarben weiß */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xff9fd0, 0.5));
  const sonne = new THREE.DirectionalLight(0xfff6fb, 0.55);
  sonne.position.set(-5, 12, 7);
  scene.add(sonne);
  scene.add(new THREE.AmbientLight(0xffe6f6, 0.06));

  /* ---------- Straße mit Zuckerguss-Rand ---------- */
  const strTex = T.strasse();
  strTex.anisotropy = aniso; strTex.repeat.set(1, LAENGE / BREITE);
  const strasse = new THREE.Mesh(new THREE.PlaneGeometry(BREITE, LAENGE), new THREE.MeshPhongMaterial({ map: strTex, shininess: 40, specular: 0x241824 }));
  strasse.rotation.x = -Math.PI / 2; strasse.position.set(0, 0, (VORNE + HINTEN) / 2);
  scene.add(strasse);

  const seitenCanvas = T.seite();
  const seiten = [-1, 1].map((seite) => {
    const tex = seite < 0 ? seitenCanvas : seitenCanvas.clone();
    tex.needsUpdate = true; tex.anisotropy = aniso; tex.repeat.set(LAENGE / 2.8, 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(LAENGE, 0.7), new THREE.MeshPhongMaterial({ map: tex, shininess: 30 }));
    m.rotation.y = seite * Math.PI / 2; m.position.set(seite * BREITE / 2, -0.35, (VORNE + HINTEN) / 2);
    scene.add(m);
    return { tex, seite };
  });

  /* Kaugummikugeln auf den Rändern: feste Reihe, die Gruppe rückt nur um den Rest einer Farbfolge weiter */
  const KUGEL_ABSTAND = 1.5, FOLGE = KUGEL_ABSTAND * REGENBOGEN.length;
  const kugelGruppe = new THREE.Group(); scene.add(kugelGruppe);
  {
    const n = Math.ceil((LAENGE + FOLGE) / KUGEL_ABSTAND);
    const kugeln = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 7), new THREE.MeshPhongMaterial({ shininess: 120, specular: 0xffffff }), n * 2);
    let i = 0;
    for (let k = 0; k < n; k++) for (const seite of [-1, 1]) {
      kugeln.setMatrixAt(i, matrix({ p: [seite * (BREITE / 2 - 0.12), 0.12, VORNE - k * KUGEL_ABSTAND] }));
      kugeln.setColorAt(i, new THREE.Color(REGENBOGEN[k % 7]));
      i++;
    }
    kugeln.frustumCulled = false;
    kugelGruppe.add(kugeln);
  }

  /* ---------- Boden: rosa Zuckerguss mit Streuseln ---------- */
  const bodenTex = T.boden();
  bodenTex.anisotropy = aniso; bodenTex.repeat.set(280 / 11, (LAENGE + 60) / 11);
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(280, LAENGE + 60), new THREE.MeshLambertMaterial({ map: bodenTex }));
  boden.rotation.x = -Math.PI / 2; boden.position.set(0, BODEN_Y, (VORNE + HINTEN) / 2 - 30);
  scene.add(boden);

  /* ---------- Kulissen: Süßigkeiten links und rechts ---------- */
  const glanz = (o = {}) => new THREE.MeshPhongMaterial({ shininess: 90, specular: 0x555555, ...o });
  const weissMat = glanz({ color: 0xffffff });
  const kulissen = [];
  const PASTELL = ['#ffb3de', '#d7b8ff', '#b8e4ff', '#ffd2b8', '#c4f5dc', '#fff0a8', '#ff9fcf'];
  const farbe = (liste = PASTELL) => new THREE.Color(liste[Math.floor(zufall() * liste.length)]);

  function art(name, teile, kap, platz) {
    const sorte = new Sorte(scene, teile, kap);
    for (let i = 0; i < kap; i++) {
      const o = { art: name, x: 0, y: BODEN_Y, z: VORNE - zufall() * LAENGE, s: 1, ry: 0, phase: zufall() * 6.28 };
      platz(o); sorte.neu(o);
    }
    kulissen.push({ name, sorte, platz });
    return sorte;
  }
  const seiteX = (min, max) => (zufall() < 0.5 ? -1 : 1) * (min + zufall() * (max - min));

  /* Lolli-Bäume */
  const lolliTex = T.spirale(); lolliTex.anisotropy = aniso;
  art('lolli', [
    { geo: new THREE.CylinderGeometry(0.09, 0.09, 3.4, 8).translate(0, 1.7, 0), mat: weissMat },
    { geo: new THREE.CylinderGeometry(1.15, 1.15, 0.24, 40).rotateX(Math.PI / 2).translate(0, 3.5, 0), mat: glanz({ map: lolliTex, shininess: 110 }), tint: true },
  ], mobil ? 10 : 14, (o) => { o.x = seiteX(6.2, 20); o.s = 0.8 + zufall() * 0.6; o.ry = (zufall() - 0.5) * 0.6; o.farbe = farbe(['#ffffff', '#ffe0f2', '#e8dcff', '#dcfff0']); });

  /* Zuckerwatte-Bäume */
  const stammTex = T.streifen('#ff8cc6', '#ffffff', 3); stammTex.repeat.set(1, 3);
  art('watte', [
    { geo: new THREE.CylinderGeometry(0.13, 0.17, 2.3, 10).translate(0, 1.15, 0), mat: glanz({ map: stammTex }) },
    { geo: verbinde([
      teil(new THREE.SphereGeometry(1, 14, 9), '#ffffff', { p: [0, 2.8, 0] }),
      teil(new THREE.SphereGeometry(0.72, 12, 8), '#ffffff', { p: [0.72, 2.45, 0.15] }),
      teil(new THREE.SphereGeometry(0.78, 12, 8), '#ffffff', { p: [-0.7, 2.5, -0.1] }),
      teil(new THREE.SphereGeometry(0.66, 12, 8), '#ffffff', { p: [0.1, 3.45, -0.1] }),
      teil(new THREE.SphereGeometry(0.6, 12, 8), '#ffffff', { p: [0.05, 2.55, 0.75] }),
    ]), mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 8, emissive: 0x2a1426 }), tint: true },
  ], mobil ? 12 : 18, (o) => { o.x = seiteX(6.5, 24); o.s = 0.85 + zufall() * 0.7; o.ry = zufall() * 6.28; o.farbe = farbe(); });

  /* Gummi-Tropfen (glänzende Halbkugeln) nah am Rand */
  art('gummi', [
    { geo: new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), mat: glanz({ shininess: 140, specular: 0x888888 }), tint: true },
  ], mobil ? 22 : 34, (o) => { o.x = seiteX(5.2, 11); o.s = 0.45 + zufall() * 0.55; o.sy = 1.15; o.farbe = farbe(['#ff6fb5', '#b88cff', '#6fd6ff', '#7ce3a5', '#ffd35c', '#ff9a6b']); });

  /* Zuckerstangen */
  const stangeTex = T.streifen('#ff3f8e', '#ffffff', 4); stangeTex.repeat.set(10, 1);
  const bogen = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(0, 2.6, 0),
    new THREE.Vector3(0.15, 3.05, 0), new THREE.Vector3(0.55, 3.25, 0), new THREE.Vector3(0.95, 3.05, 0), new THREE.Vector3(1.05, 2.65, 0),
  ]);
  art('stange', [{ geo: new THREE.TubeGeometry(bogen, 40, 0.16, 10), mat: glanz({ map: stangeTex, shininess: 120, specular: 0x777777 }) }],
    mobil ? 8 : 12, (o) => { o.x = seiteX(5.6, 15); o.s = 0.8 + zufall() * 0.5; o.ry = zufall() * 6.28; });

  /* Pilze mit Tupfen */
  const pilzTex = T.tupfen();
  art('pilz', [
    { geo: new THREE.CylinderGeometry(0.22, 0.3, 0.9, 12).translate(0, 0.45, 0), mat: glanz({ color: 0xfff3e2, shininess: 20 }) },
    { geo: new THREE.SphereGeometry(0.75, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(0, 0.82, 0), mat: glanz({ map: pilzTex }), tint: true },
  ], mobil ? 8 : 12, (o) => { o.x = seiteX(5.4, 13); o.s = 0.7 + zufall() * 0.7; o.ry = zufall() * 6.28; o.farbe = farbe(['#ffffff', '#ffd9ef', '#e6d6ff']); });

  /* Eistüten */
  const waffelTex = T.waffel();
  art('eis', [
    { geo: new THREE.ConeGeometry(0.42, 1.35, 16).rotateX(Math.PI).translate(0, 0.68, 0), mat: glanz({ map: waffelTex, shininess: 15 }) },
    { geo: verbinde([
      teil(new THREE.SphereGeometry(0.48, 18, 12), '#ff9fcf', { p: [0, 1.42, 0] }),
      teil(new THREE.SphereGeometry(0.44, 18, 12), '#a8f0d0', { p: [0.04, 1.95, 0] }),
      teil(new THREE.SphereGeometry(0.4, 18, 12), '#d8c0ff', { p: [-0.02, 2.4, 0] }),
      teil(new THREE.SphereGeometry(0.12, 10, 8), '#ff2d55', { p: [0, 2.82, 0] }),
    ]), mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50 }) },
  ], mobil ? 5 : 8, (o) => { o.x = seiteX(6, 16); o.s = 0.9 + zufall() * 0.5; o.ry = zufall() * 6.28; });

  /* Herz-Ballons schweben über den Kulissen */
  art('ballon', [
    { geo: extrudiert(herzForm(), 0.32, 0.1), mat: glanz({ shininess: 130, specular: 0xffffff }), tint: true },
    { geo: new THREE.CylinderGeometry(0.012, 0.012, 2.2, 4).translate(0, -1.5, 0), mat: weissMat },
  ], mobil ? 6 : 9, (o) => { o.x = seiteX(6, 16); o.y0 = 3 + zufall() * 3; o.y = o.y0; o.s = 0.9 + zufall() * 0.5; o.farbe = farbe(['#ff4f9f', '#ff7ac0', '#c879ff', '#ff5c8a']); });

  /* Blumen (fallen auf der schwächsten Detailstufe weg) */
  const blueten = [];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; blueten.push(teil(new THREE.SphereGeometry(0.15, 8, 4), '#ffffff', { p: [Math.cos(a) * 0.17, 0.48, Math.sin(a) * 0.17], s: [1, 0.35, 0.7], r: [0, -a, 0] })); }
  const blumen = art('blume', [
    { geo: verbinde(blueten), mat: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 30 }), tint: true },
    { geo: verbinde([teil(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 5), '#6fd08f', { p: [0, 0.24, 0] }), teil(new THREE.SphereGeometry(0.09, 6, 4), '#ffd84a', { p: [0, 0.5, 0] })]), mat: new THREE.MeshLambertMaterial({ vertexColors: true }) },
  ], mobil ? 40 : 70, (o) => { o.x = seiteX(5.0, 12); o.s = 0.9 + zufall() * 0.8; o.ry = zufall() * 6.28; o.farbe = farbe(['#ffffff', '#ff8ac8', '#c9a2ff', '#8fd4ff', '#ffe36e']); });

  /* ---------- Hintergrund: Hügel, Schloss, Regenbogen, Wolken, Sonne ---------- */
  {
    const huegel = [];
    const HF = ['#bff3dd', '#dcc8ff', '#ffd5c2', '#ffc2e6', '#c9e6ff'];
    for (let i = 0; i < 16; i++) {
      const r = 18 + zufall() * 26, seite = i % 2 ? 1 : -1;
      const g = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      const pos = g.attributes.position, c = new THREE.Color(HF[i % HF.length]), w = new THREE.Color('#ffffff'), cols = new Float32Array(pos.count * 3);
      for (let k = 0; k < pos.count; k++) { const m = c.clone().lerp(w, pos.getY(k) * 0.45); cols.set([m.r, m.g, m.b], k * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.applyMatrix4(matrix({ p: [seite * (14 + zufall() * 110), BODEN_Y - r * 0.05, -125 - zufall() * 90], s: [r * 1.4, r * 0.55, r] }));
      huegel.push(g.toNonIndexed());
    }
    scene.add(new THREE.Mesh(verbinde(huegel), new THREE.MeshLambertMaterial({ vertexColors: true })));
  }

  /* Schloss: blasse Farben (Luftperspektive), ohne Nebel, damit es weit hinten sichtbar bleibt */
  const schloss = new THREE.Group();
  {
    const W = '#ffd3ea', D = '#d9b8ff', F = '#fff2a8', S = '#ffe9f5';
    const t = [
      teil(new THREE.BoxGeometry(16, 9, 6), W, { p: [0, 4.5, 0] }),
      teil(new THREE.CylinderGeometry(2.6, 2.6, 20, 20), S, { p: [0, 10, -1] }),
      teil(new THREE.ConeGeometry(3.3, 7, 20), D, { p: [0, 23.5, -1] }),
      teil(new THREE.SphereGeometry(0.6, 10, 8), F, { p: [0, 27.4, -1] }),
    ];
    for (const [x, h] of [[-8, 13], [8, 13], [-4.5, 15], [4.5, 15]]) {
      t.push(teil(new THREE.CylinderGeometry(1.7, 1.7, h, 16), x % 8 ? S : W, { p: [x, h / 2, 1] }));
      t.push(teil(new THREE.ConeGeometry(2.2, 5, 16), D, { p: [x, h + 2.5, 1] }));
      t.push(teil(new THREE.SphereGeometry(0.4, 8, 6), F, { p: [x, h + 5.2, 1] }));
    }
    /* Fenster mit Rundbogen und Rahmen, warm leuchtend */
    for (const [x, y, z] of [[-5, 6, 3.1], [5, 6, 3.1], [0, 14, 1.65], [-8, 10, 2.75], [8, 10, 2.75], [0, 18, 1.65], [-4.5, 12, 2.75], [4.5, 12, 2.75]]) {
      t.push(teil(new THREE.BoxGeometry(1.4, 1.9, 0.2), '#f3b6dc', { p: [x, y, z - 0.02] }));
      t.push(teil(new THREE.BoxGeometry(1.0, 1.3, 0.3), '#fff1a8', { p: [x, y - 0.1, z] }));
      t.push(teil(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14, 1, false, 0, Math.PI), '#fff1a8', { p: [x, y + 0.55, z], r: [Math.PI / 2, Math.PI / 2, 0] }));
    }
    /* Tor mit Rundbogen und Herz-Wappen darüber */
    t.push(teil(new THREE.BoxGeometry(3, 4.2, 0.3), '#e7a6d0', { p: [0, 2.1, 3.1] }));
    t.push(teil(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 24, 1, false, 0, Math.PI), '#e7a6d0', { p: [0, 4.2, 3.1], r: [Math.PI / 2, Math.PI / 2, 0] }));
    t.push(teil(new THREE.TorusGeometry(1.75, 0.22, 8, 24, Math.PI), '#ffffff', { p: [0, 4.2, 3.15] }));
    t.push(teil(new THREE.BoxGeometry(0.44, 4.2, 0.44), '#ffffff', { p: [-1.75, 2.1, 3.15] }));
    t.push(teil(new THREE.BoxGeometry(0.44, 4.2, 0.44), '#ffffff', { p: [1.75, 2.1, 3.15] }));
    t.push(teil(extrudiert(herzForm(), 0.3, 0.08), '#ff5ca8', { p: [0, 7.3, 3.2], s: 1.5 }));
    /* Zinnen auf der Mauer, Kränze an den Türmen */
    for (let x = -7.4; x <= 7.5; x += 1.48) t.push(teil(new THREE.BoxGeometry(0.85, 1.1, 0.85), W, { p: [x, 9.55, 2.55] }));
    for (const [x, h] of [[-8, 13], [8, 13], [-4.5, 15], [4.5, 15]]) t.push(teil(new THREE.TorusGeometry(1.8, 0.22, 6, 20), '#c79bff', { p: [x, h - 0.2, 1], r: [Math.PI / 2, 0, 0] }));
    t.push(teil(new THREE.TorusGeometry(2.7, 0.25, 6, 24), '#c79bff', { p: [0, 19.8, -1], r: [Math.PI / 2, 0, 0] }));
    const geo = verbinde(t.map((g) => (g.index ? g.toNonIndexed() : g)));
    /* sanfter Verlauf: unten etwas kräftiger, oben heller – gibt Tiefe */
    {
      const pos = geo.attributes.position, col = geo.attributes.color;
      for (let k = 0; k < pos.count; k++) { const f = 0.86 + Math.min(1, pos.getY(k) / 26) * 0.16; col.setXYZ(k, Math.min(1, col.getX(k) * f), Math.min(1, col.getY(k) * f), Math.min(1, col.getZ(k) * f)); }
    }
    schloss.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: 0x3a2034 })));
    const fahne = new THREE.Mesh(extrudiert(herzForm(), 0.2, 0.06), new THREE.MeshBasicMaterial({ color: 0xff5ca8, fog: false }));
    fahne.position.set(0, 29.2, -1); fahne.scale.setScalar(2.2); schloss.add(fahne);
    schloss.fahne = fahne;
    /* goldenes Licht im Tor (Zauberschule: das Einhorn reitet hinein) */
    const licht = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.6), new THREE.MeshBasicMaterial({ map: T.weich('rgba(255,236,150,1)'), color: 0xfff3c0, transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    licht.position.set(0, 2.2, 3.3); licht.scale.set(1.6, 1.3, 1);
    schloss.add(licht);
    schloss.licht = licht;
    schloss.position.set(0, BODEN_Y, -260); schloss.scale.setScalar(1.5);
    scene.add(schloss);
  }

  /* großer Regenbogen am Himmel */
  {
    const ringe = REGENBOGEN.map((f, i) => teil(new THREE.TorusGeometry(150 - i * 7, 3.6, 8, 80, Math.PI), f));
    const m = new THREE.Mesh(verbinde(ringe), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, fog: false, depthWrite: false }));
    m.position.set(-30, -25, -330);
    scene.add(m);
  }

  /* Wolken (Sprites) und Sonne */
  const wolkeTex = T.wolke();
  const wolken = [];
  for (let i = 0; i < (mobil ? 10 : 14); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: wolkeTex, color: 0xfff0fa, fog: false, transparent: true, depthWrite: false, opacity: 0.85 }));
    const b = 34 + zufall() * 40;
    s.scale.set(b, b / 2, 1);
    s.position.set((zufall() - 0.5) * 420, 45 + zufall() * 80, -180 - zufall() * 170);
    s.userData.v = 0.6 + zufall() * 1.4;
    scene.add(s); wolken.push(s);
  }
  {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.weich('rgba(255,250,225,1)'), fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.45 }));
    s.scale.set(90, 90, 1); s.position.set(75, 55, -340); scene.add(s);
  }

  /* Glitzer in der Luft */
  const LUFT = mobil ? 90 : 150;
  const luftPos = new Float32Array(LUFT * 3), luftFarbe = new Float32Array(LUFT * 3);
  for (let i = 0; i < LUFT; i++) {
    luftPos.set([(zufall() - 0.5) * 30, 0.4 + zufall() * 9, VORNE - zufall() * 130], i * 3);
    const c = new THREE.Color(zufall() < 0.5 ? '#ffffff' : REGENBOGEN[i % 7]).lerp(new THREE.Color('#ffffff'), 0.4);
    luftFarbe.set([c.r, c.g, c.b], i * 3);
  }
  const luftGeo = new THREE.BufferGeometry();
  luftGeo.setAttribute('position', new THREE.BufferAttribute(luftPos, 3));
  luftGeo.setAttribute('color', new THREE.BufferAttribute(luftFarbe, 3));
  const luft = new THREE.Points(luftGeo, new THREE.PointsMaterial({ size: 0.32, map: T.weich(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  luft.frustumCulled = false;
  scene.add(luft);

  /* ---------- Zielbogen ---------- */
  const ziel = new THREE.Group();
  {
    const ringe = REGENBOGEN.map((f, i) => teil(new THREE.TorusGeometry(5.6 - i * 0.2, 0.14, 10, 60, Math.PI), f));
    ziel.add(new THREE.Mesh(verbinde(ringe), new THREE.MeshBasicMaterial({ vertexColors: true })));
    const saeule = glanz({ map: T.streifen('#ff4f9a', '#ffffff', 4), shininess: 120 });
    for (const x of [-5.2, 5.2]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 14), saeule);
      s.position.set(x, 1.0, 0); ziel.add(s);
    }
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshBasicMaterial({ map: T.schrift('ZIEL'), transparent: true }));
    schild.position.set(0, 5.6, 0.2); ziel.add(schild);
    ziel.visible = false;
    scene.add(ziel);
  }

  /* ---------- Bewegung ---------- */
  let gesamt = 0;
  const api = {
    ziel, schloss, TUER_Z: 3.25 * 1.5,
    tuer(a) { schloss.licht.material.opacity = Math.max(0, Math.min(1, a)); },
    update(dt, weg, t) {
      gesamt += weg;
      himmelMat.uniforms.uT.value = t;
      strTex.offset.y = (strTex.offset.y + weg / BREITE) % 1;
      for (const s of seiten) s.tex.offset.x = (s.tex.offset.x - s.seite * weg / 2.8 + 10) % 1;
      bodenTex.offset.y = (bodenTex.offset.y + weg / 11) % 1;
      kugelGruppe.position.z = gesamt % FOLGE;
      for (const k of kulissen) {
        for (const o of k.sorte.liste) {
          o.z += weg;
          if (o.z > VORNE + 4) { o.z -= LAENGE + 4; k.platz(o); delete o.sNormal; }
          /* nahes Schloss: Kulissen, die im Schloss stünden, ausblenden */
          if (schloss.position.z > -110 || o.sNormal != null) {
            if (o.sNormal == null) o.sNormal = o.s == null ? 1 : o.s;
            o.s = Math.abs(o.x) < 16 && o.z < schloss.position.z + 8 ? 0.0001 : o.sNormal;
          }
          if (k.name === 'ballon') { o.y = o.y0 + Math.sin(t * 1.3 + o.phase) * 0.35; o.rz = Math.sin(t * 0.9 + o.phase) * 0.12; o.ry = Math.sin(t * 0.5 + o.phase) * 0.5; }
          else if (k.name === 'watte') o.sy = 1 + Math.sin(t * 1.6 + o.phase) * 0.025;
        }
        if (k.sorte.teile[0].mesh.visible) k.sorte.zeichne();
      }
      const lp = luftGeo.attributes.position.array;
      for (let i = 0; i < LUFT; i++) {
        lp[i * 3 + 2] += weg * 0.8;
        lp[i * 3 + 1] += Math.sin(t * 1.2 + i) * dt * 0.25;
        if (lp[i * 3 + 2] > VORNE) { lp[i * 3 + 2] -= 130; lp[i * 3] = (zufall() - 0.5) * 30; }
      }
      luftGeo.attributes.position.needsUpdate = true;
      for (const w of wolken) { w.position.x += w.userData.v * dt; if (w.position.x > 200) w.position.x -= 400; }
      schloss.fahne.rotation.y = t * 1.5;
      if (ziel.visible) ziel.position.z += weg;
    },
    fortschritt(f) { schloss.position.z = -260 + Math.min(1, Math.max(0, f)) * 95; },
    detail(stufe) { blumen.sichtbar = stufe < 2; luft.visible = stufe < 2; },
    turbo(an) { himmelMat.uniforms.uTurbo.value = an; },
  };
  return api;
}
