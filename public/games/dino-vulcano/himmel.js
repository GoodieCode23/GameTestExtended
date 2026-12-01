/* Dino Vulcano – Himmel, Sonne, Wolken, Wind und Schatten.

   const himmel = baueHimmel(scene, renderer, { mobil });
   himmel.WIND            Windrichtung { x, z } (Rauch, Wolken und Pflanzen wehen gleich)
   himmel.windZeit        Uniform { value } für wiegende Pflanzen (insel.js)
   himmel.sonne           DirectionalLight mit Schatten
   himmel.schatten(an)    echte Schatten erlaubt (Detailstufe: aus auf schwachen Geräten)
   himmel.imFlug(an)      Schatten nur im Flug – im Menü und hinter Fenstern liegt die Szene unscharf unter dem Glas
   himmel.vorbereiten(kamera)  Shader mit und ohne Schatten vorab übersetzen (kein Ruckeln beim Umschalten)
   himmel.update(t, dt, { kamera, ziel, ausbruch, erloschen })   Kuppel folgt der Kamera, Schattenbereich dem Flugsaurier

   Schatten gibt es nur in einem Ausschnitt um den Flugsaurier (dort schaut das Kind hin) – das hält die
   Schattenkarte klein und scharf. Was außerhalb liegt, wirft keinen Schatten. */

const THREE = window.THREE;

export const WIND = { x: 0.94, z: 0.34 };
const SONNE_RICHTUNG = new THREE.Vector3(-0.45, 0.72, 0.53).normalize();

function weich() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 34, 0, 32, 34, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function baueHimmel(scene, renderer, { mobil = false } = {}) {
  /* ---------- Kuppel: Verlauf vom warmen Horizont zum Blau, Sonne mit Schein ---------- */
  const uni = {
    uSonne: { value: SONNE_RICHTUNG.clone() },
    uOben: { value: new THREE.Color(0x3d8fd6) }, uMitte: { value: new THREE.Color(0x8cc8ee) }, uHorizont: { value: scene.fog.color },
    uDunkel: { value: 0 },
  };
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: [
      'varying vec3 vD;uniform vec3 uSonne;uniform vec3 uOben;uniform vec3 uMitte;uniform vec3 uHorizont;uniform float uDunkel;',
      'void main(){',
      ' float h=max(vD.y,0.0);',
      ' vec3 c=mix(uHorizont,uMitte,smoothstep(0.0,0.22,h));',
      ' c=mix(c,uOben,smoothstep(0.22,0.75,h));',
      ' float s=max(dot(normalize(vD),uSonne),0.0);',
      ' c+=vec3(1.0,0.86,0.6)*(pow(s,8.0)*0.35+pow(s,64.0)*0.5)*(1.0-uDunkel);',
      ' c=mix(c,vec3(1.0,0.99,0.92),smoothstep(0.9975,0.999,s)*(1.0-uDunkel));',
      ' c=mix(c,vec3(0.52,0.46,0.45)*(0.8+0.3*h),uDunkel);',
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
  const tex = weich();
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
    update(t, dt, { kamera, ziel, ausbruch = false, erloschen = false } = {}) {
      windZeit.value = t;
      if (kamera) kuppel.position.copy(kamera.position);
      uni.uDunkel.value += ((ausbruch ? 0.75 : 0) - uni.uDunkel.value) * Math.min(1, dt * 0.6);
      halb.intensity = 0.78 - uni.uDunkel.value * 0.25;
      sonne.intensity = 0.78 - uni.uDunkel.value * 0.45;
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
        const grau = erloschen ? 1 : 1 - uni.uDunkel.value * 0.45;
        w.children.forEach((sp) => sp.material.color.setRGB(grau, grau * 0.98, grau * 0.96));
      }
    },
  };
}
