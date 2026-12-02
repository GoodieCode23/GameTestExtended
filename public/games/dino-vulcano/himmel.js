/* Dino Vulcano – Himmel, Sonne, Wolken, Wind und Schatten.

   const himmel = baueHimmel(scene, renderer, { mobil });
   himmel.WIND            Windrichtung { x, z } (Rauch, Wolken und Pflanzen wehen gleich)
   himmel.windZeit        Uniform { value } für wiegende Pflanzen (insel.js)
   himmel.sonne           DirectionalLight mit Schatten
   himmel.schatten(an)    echte Schatten erlaubt (Detailstufe: aus auf schwachen Geräten)
   himmel.imFlug(an)      Schatten nur im Flug – im Menü und hinter Fenstern liegt die Szene unscharf unter dem Glas
   himmel.vorbereiten(kamera)  Shader mit und ohne Schatten vorab übersetzen (kein Ruckeln beim Umschalten)
   himmel.update(t, dt, { kamera, ziel, ausbruch, erloschen })   Kuppel folgt der Kamera, Schattenbereich dem Flugsaurier
                          erloschen (Auftrag erfüllt): Abendhimmel mit Sternen und Sternschnuppen
                          feuerwerk: bunte Sternen-Feuerwerke (Finale); gibt die Zahl neuer Feuerwerke zurück

   Schatten gibt es nur in einem Ausschnitt um den Flugsaurier (dort schaut das Kind hin) – das hält die
   Schattenkarte klein und scharf. Was außerhalb liegt, wirft keinen Schatten. */

import { weichTextur } from './insel.js';

const THREE = window.THREE;

export const WIND = { x: 0.94, z: 0.34 };
const SONNE_RICHTUNG = new THREE.Vector3(-0.45, 0.72, 0.53).normalize();

export function baueHimmel(scene, renderer, { mobil = false } = {}) {
  /* ---------- Kuppel: Verlauf vom warmen Horizont zum Blau, Sonne mit Schein ---------- */
  const uni = {
    uSonne: { value: SONNE_RICHTUNG.clone() },
    uOben: { value: new THREE.Color(0x3d8fd6) }, uMitte: { value: new THREE.Color(0x8cc8ee) }, uHorizont: { value: scene.fog.color },
    uDunkel: { value: 0 }, uAbend: { value: 0 },
  };
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: [
      'varying vec3 vD;uniform vec3 uSonne;uniform vec3 uOben;uniform vec3 uMitte;uniform vec3 uHorizont;uniform float uDunkel;uniform float uAbend;',
      'void main(){',
      ' float h=max(vD.y,0.0);',
      ' vec3 c=mix(uHorizont,uMitte,smoothstep(0.0,0.22,h));',
      ' c=mix(c,uOben,smoothstep(0.22,0.75,h));',
      ' float s=max(dot(normalize(vD),uSonne),0.0);',
      ' c+=vec3(1.0,0.86,0.6)*(pow(s,8.0)*0.35+pow(s,64.0)*0.5)*(1.0-uDunkel);',
      ' c=mix(c,vec3(1.0,0.99,0.92),smoothstep(0.9975,0.999,s)*(1.0-uDunkel));',
      ' c=mix(c,vec3(0.52,0.46,0.45)*(0.8+0.3*h),uDunkel);',
      /* Abend: oben tiefes Blau-Lila, am Horizont warmes Rosa-Orange */
      ' vec3 abend=mix(vec3(1.0,0.62,0.45),vec3(0.42,0.28,0.55),smoothstep(0.0,0.25,h));',
      ' abend=mix(abend,vec3(0.07,0.08,0.22),smoothstep(0.25,0.8,h));',
      ' c=mix(c,abend,uAbend);',
      ' gl_FragColor=vec4(c,1.0);',
      '}'].join('\n'),
  }));
  kuppel.renderOrder = -10; kuppel.frustumCulled = false;
  scene.add(kuppel);

  /* ---------- Licht: Himmel + Sonne mit Schatten ---------- */
  const halb = new THREE.HemisphereLight(0xfff1d6, 0x5a7050, 0.78);
  scene.add(halb);
  const sonne = new THREE.DirectionalLight(0xfff3df, 0.78);
  sonne.position.copy(SONNE_RICHTUNG).multiplyScalar(80);
  scene.add(sonne, sonne.target);
  const BEREICH = mobil ? 34 : 44;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(mobil ? 1024 : 2048, mobil ? 1024 : 2048);
  Object.assign(sonne.shadow.camera, { left: -BEREICH, right: BEREICH, top: BEREICH, bottom: -BEREICH, near: 10, far: 200 });
  sonne.shadow.camera.updateProjectionMatrix();
  sonne.shadow.bias = -0.0006;
  sonne.shadow.normalBias = 0.04;

  /* ---------- Wolken: weiche Haufen aus Sprites, ziehen mit dem Wind ---------- */
  const tex = weichTextur('255,255,255', 0.75);
  const wolken = [];
  const anzahl = mobil ? 9 : 14;
  for (let i = 0; i < anzahl; i++) {
    const w = new THREE.Group();
    const teile = 4 + (i % 3);
    for (let k = 0; k < teile; k++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.85, color: 0xffffff }));
      const g = 9 + ((i * 7 + k * 13) % 9);
      sp.position.set((k - teile / 2) * 6 + ((k * 5) % 3), ((k * 3) % 4) * 0.9 + (k === 1 || k === 2 ? 2.5 : 0), ((k * 11) % 5) - 2.5);
      sp.scale.set(g * 1.5, g, 1);
      w.add(sp);
    }
    const a = i / anzahl * Math.PI * 2 + (i % 2) * 0.4, r = 60 + ((i * 53) % 130);
    w.position.set(Math.cos(a) * r, 52 + ((i * 17) % 16), Math.sin(a) * r);
    w.userData.v = 1.2 + (i % 4) * 0.35;
    scene.add(w); wolken.push(w);
  }

  /* ---------- Abend (Auftrag erfüllt): Sterne und Sternschnuppen, folgen der Kamera ---------- */
  const abendGruppe = new THREE.Group(); abendGruppe.visible = false; scene.add(abendGruppe);
  const sternPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const zf = (k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };   // fester Zufall
    const a = zf(1) * Math.PI * 2, hoehe = 0.15 + Math.pow(zf(2), 0.7) * 0.83, r = 360;
    const ring = Math.sqrt(1 - hoehe * hoehe);
    sternPos.set([Math.cos(a) * ring * r, hoehe * r, Math.sin(a) * ring * r], i * 3);
  }
  const sternGeo = new THREE.BufferGeometry(); sternGeo.setAttribute('position', new THREE.BufferAttribute(sternPos, 3));
  const sterne = new THREE.Points(sternGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  sterne.renderOrder = -9; sterne.frustumCulled = false; abendGruppe.add(sterne);
  /* Sternschnuppe: langer, schmaler Streifen (heller Kopf, Schweif verblasst), dreht sich in Flugrichtung */
  const schweif = (() => {
    const n = 64, d = new Uint8Array(n * 8 * 4);
    for (let y = 0; y < 8; y++) for (let x = 0; x < n; x++) {
      const u = x / (n - 1), v = 1 - Math.abs(y - 3.5) / 4;
      d.set([255, 250, 230, Math.round(255 * Math.pow(u, 2.2) * v * v)], (y * n + x) * 4);
    }
    const t = new THREE.DataTexture(d, n, 8, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  })();
  const schnuppen = Array.from({ length: 8 }, () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: schweif, transparent: true, depthWrite: false, fog: false, opacity: 0, blending: THREE.AdditiveBlending }));
    sp.userData = { t: -1, warte: Math.random() * 2 };
    abendGruppe.add(sp); return sp;
  });
  /* Sternen-Feuerwerk im Finale: bunte Funken-Kugeln, die aufgehen, sinken und verglühen */
  const funke = (() => {   // runder, weicher Funke (heller Kern, leuchtender Rand)
    const n = 32, d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - r);
      const kern = Math.max(0, 1 - r * 2.6);
      d.set([255, 255, 255, Math.round(255 * Math.min(1, kern + a * a * 0.9))], (y * n + x) * 4);
    }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  })();
  const FW_N = 110, FW_FARBEN = [0xffd23f, 0xff7ab8, 0x7df9ff, 0x8cff8c, 0xc58cff, 0xffa64d];
  const feuer = Array.from({ length: 5 }, () => {
    const pos = new Float32Array(FW_N * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: funke, size: 14, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; pts.visible = false; abendGruppe.add(pts);
    const vel = Array.from({ length: FW_N }, (_, i) => {
      const y = 1 - (i + 0.5) / FW_N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;   // gleichmäßig auf der Kugel
      return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    });
    return { pts, pos, vel, t: -1, mitte: new THREE.Vector3(), farbe: 0 };
  });
  let fwWarte = 0.6;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();

  const windZeit = { value: 0 };
  let erlaubt = true, flug = false;
  const setze = () => { sonne.castShadow = erlaubt && flug; };
  setze();
  return {
    WIND, windZeit, sonne,
    schatten(an) { erlaubt = !!an; setze(); },
    imFlug(an) { flug = !!an; setze(); },
    get schattenAn() { return sonne.castShadow; },
    vorbereiten(kamera) {
      try {
        for (const an of [true, false]) { sonne.castShadow = an; renderer.compile(scene, kamera); }
      } catch { /* egal – dann eben beim ersten Bild */ }
      setze();
    },
    /** gibt die Zahl der Feuerwerke zurück, die in diesem Bild aufgehen (für den Ton) */
    update(t, dt, { kamera, ziel, ausbruch = false, erloschen = false, feuerwerk = false } = {}) {
      let knall = 0;
      windZeit.value = t;
      if (kamera) kuppel.position.copy(kamera.position);
      uni.uDunkel.value += ((ausbruch ? 0.75 : 0) - uni.uDunkel.value) * Math.min(1, dt * 0.6);
      uni.uAbend.value += ((erloschen ? 1 : 0) - uni.uAbend.value) * Math.min(1, dt * 0.5);
      const abend = uni.uAbend.value;
      abendGruppe.visible = abend > 0.02;
      if (abendGruppe.visible && kamera) {
        abendGruppe.position.copy(kamera.position);
        sterne.material.opacity = Math.max(0, abend - 0.25) * 1.2;
        /* Sternschnuppen: starten vor der Kamera am Himmel und ziehen schräg nach unten */
        kamera.getWorldDirection(v1); v1.y = 0; v1.normalize();
        v2.set(-v1.z, 0, v1.x);   // rechts
        schnuppen.forEach((sp) => {
          const u = sp.userData;
          if (u.t < 0) {
            u.warte -= dt;
            if (u.warte <= 0 && abend > 0.5) {
              u.t = 0; u.dauer = 0.9 + Math.random() * 0.6; u.links = Math.random() < 0.5 ? -1 : 1;
              u.start = v3.copy(v1).multiplyScalar(220).addScaledVector(v2, (Math.random() - 0.5) * 260).setY(kamera.position.y + 35 + Math.random() * 70).clone();   // 10–25° über dem Horizont: gut im Bild
              u.weg = v2.clone().multiplyScalar(u.links * 120).setY(-40);
            }
            sp.material.opacity = 0; return;
          }
          u.t += dt / u.dauer;
          if (u.t >= 1) { u.t = -1; u.warte = 0.4 + Math.random() * 1.4; sp.material.opacity = 0; return; }
          sp.position.copy(u.start).addScaledVector(u.weg, u.t);
          sp.scale.set(38, 1.6, 1);
          sp.material.rotation = u.links > 0 ? -0.42 : Math.PI + 0.42;
          sp.material.opacity = Math.sin(u.t * Math.PI) * abend;
        });
        /* Feuerwerk: neue Kugel vor der Kamera, hoch am Himmel */
        fwWarte -= dt;
        if (feuerwerk && abend > 0.4 && fwWarte <= 0) {
          const f = feuer.find((x) => x.t < 0);
          if (f) {
            f.t = 0; knall++;
            f.mitte.copy(v1).multiplyScalar(170).addScaledVector(v2, (Math.random() - 0.5) * Math.min(150, 120 * (kamera.aspect || 1))).setY(kamera.position.y + 60 + Math.random() * 40);
            f.pts.material.color.setHex(FW_FARBEN[Math.floor(Math.random() * FW_FARBEN.length)]);
            f.pts.visible = true;
          }
          fwWarte = 0.5 + Math.random() * 0.8;
        }
        feuer.forEach((f) => {
          if (f.t < 0) return;
          f.t += dt;
          const d = 1.9, u = f.t / d;
          if (u >= 1) { f.t = -1; f.pts.visible = false; return; }
          const r = 40 * (1 - Math.pow(1 - Math.min(1, u * 1.6), 3)), fall = 16 * u * u;
          f.vel.forEach((v, i) => f.pos.set([f.mitte.x + v.x * r, f.mitte.y + v.y * r - fall, f.mitte.z + v.z * r], i * 3));
          f.pts.geometry.attributes.position.needsUpdate = true;
          f.pts.material.opacity = (u < 0.1 ? u / 0.1 : 1 - Math.pow((u - 0.1) / 0.9, 1.5)) * abend;
          f.pts.material.size = (16 - u * 7) * Math.min(2, devicePixelRatio || 1) / 1.5 * (innerWidth < 600 ? 1 : 1.3);
        });
      }
      halb.intensity = 0.78 - uni.uDunkel.value * 0.25 - abend * 0.22;
      sonne.intensity = 0.78 - uni.uDunkel.value * 0.45 - abend * 0.3;
      if (ziel) {
        /* Schattenbereich folgt dem Flugsaurier – in Texel-Schritten, damit die Schatten nicht flimmern */
        const schritt = (BEREICH * 2) / sonne.shadow.mapSize.x;
        const zx = Math.round(ziel.x / schritt) * schritt, zz = Math.round(ziel.z / schritt) * schritt;
        sonne.target.position.set(zx, 0, zz);
        sonne.position.set(zx + SONNE_RICHTUNG.x * 80, SONNE_RICHTUNG.y * 80, zz + SONNE_RICHTUNG.z * 80);
      }
      for (const w of wolken) {
        w.position.x += WIND.x * w.userData.v * dt; w.position.z += WIND.z * w.userData.v * dt;
        if (Math.hypot(w.position.x, w.position.z) > 230) { w.position.x = -w.position.x * 0.9; w.position.z = -w.position.z * 0.9; }
        const grau = 1 - uni.uDunkel.value * 0.45, ab = uni.uAbend.value;   // abends rosa angehaucht und etwas dunkler
        w.children.forEach((sp) => sp.material.color.setRGB(grau * (1 - ab * 0.12), grau * (0.98 - ab * 0.3), grau * (0.96 - ab * 0.2)));
      }
      return knall;
    },
  };
}
