/* Einhorn Regenbogen – Glitzer und Spritzer als Punkt-Wolken (ein Zeichenaufruf je System), dazu das
   Regenbogen-Band, das das Einhorn im Turbo hinter sich herzieht.

   const f = baueFunken(scene, { max: 700, additiv: true, stern: 1 });
   f.spruehen(x, y, z, { n, farben, tempo, hoch, groesse, leben, schwere, welt })
   f.update(dt, weg)          weg: die Welt rückt vor – Funken mit welt: true wandern mit
   f.skalieren(pixelHoehe, fov)   Punktgröße an Bildschirm anpassen
   f.menge = 0.5               weniger Funken (schwache Geräte, „Bewegung reduzieren“)

   const band = baueBand(scene);  band.update(dt, weg, spitze, an) */
const THREE = window.THREE;

export function baueFunken(scene, { max = 700, additiv = true, stern = 1 } = {}) {
  const pos = new Float32Array(max * 3), farbe = new Float32Array(max * 3), groesse = new Float32Array(max), alpha = new Float32Array(max);
  const vel = new Float32Array(max * 3), leben = new Float32Array(max), dauer = new Float32Array(max), g0 = new Float32Array(max), schwere = new Float32Array(max), welt = new Uint8Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('farbe', new THREE.BufferAttribute(farbe, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('groesse', new THREE.BufferAttribute(groesse, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uSkala: { value: 400 }, uStern: { value: stern } },
    vertexShader: `attribute vec3 farbe; attribute float groesse; attribute float alpha; varying vec3 vF; varying float vA; uniform float uSkala;
      void main(){ vF = farbe; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = min(groesse * uSkala / max(0.5, -mv.z), 72.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vF; varying float vA; uniform float uStern;
      void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p);
        float kern = smoothstep(0.5, 0.0, d);
        float glanz = (max(0.0, 1.0 - abs(p.x) * 12.0) * smoothstep(0.5, 0.0, abs(p.y)) + max(0.0, 1.0 - abs(p.y) * 12.0) * smoothstep(0.5, 0.0, abs(p.x))) * uStern;
        float a = (kern * kern * (1.0 - uStern * 0.3) + glanz * 0.7) * vA;
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vF, vec3(1.0), kern * kern * 0.5 * uStern), a); }`,
  });
  const punkte = new THREE.Points(geo, mat);
  punkte.frustumCulled = false;
  punkte.renderOrder = 6;
  scene.add(punkte);
  let naechster = 0, lebendig = 0;
  const c = new THREE.Color();

  const api = {
    menge: 1,
    spruehen(x, y, z, { n = 12, farben = ['#ffffff'], tempo = 3, hoch = 1.5, groesse: gr = 0.35, leben: lb = 0.9, schwere: sw = 4, welt: mitWelt = true, streu = 0.2 } = {}) {
      const anzahl = Math.max(1, Math.round(n * api.menge));
      for (let k = 0; k < anzahl; k++) {
        const i = naechster; naechster = (naechster + 1) % max;
        const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), v = tempo * (0.4 + Math.random() * 0.6);
        pos[i * 3] = x + (Math.random() - 0.5) * streu; pos[i * 3 + 1] = y + (Math.random() - 0.5) * streu; pos[i * 3 + 2] = z + (Math.random() - 0.5) * streu;
        vel[i * 3] = Math.sin(b) * Math.cos(a) * v; vel[i * 3 + 1] = Math.cos(b) * v * 0.6 + hoch; vel[i * 3 + 2] = Math.sin(b) * Math.sin(a) * v;
        c.set(farben[k % farben.length]);
        farbe[i * 3] = c.r; farbe[i * 3 + 1] = c.g; farbe[i * 3 + 2] = c.b;
        dauer[i] = lb * (0.6 + Math.random() * 0.5); leben[i] = dauer[i];
        g0[i] = gr * (0.6 + Math.random() * 0.7); schwere[i] = sw; welt[i] = mitWelt ? 1 : 0;
        groesse[i] = g0[i]; alpha[i] = 1;
      }
      lebendig = max;
    },
    update(dt, weg) {
      if (!lebendig) return;
      let aktiv = 0;
      for (let i = 0; i < max; i++) {
        if (leben[i] <= 0) { if (alpha[i]) { alpha[i] = 0; } continue; }
        aktiv++;
        leben[i] -= dt;
        const u = Math.max(0, leben[i] / dauer[i]);
        vel[i * 3 + 1] -= schwere[i] * dt;
        const bremse = Math.exp(-dt * 1.8);
        vel[i * 3] *= bremse; vel[i * 3 + 2] *= bremse;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt + (welt[i] ? weg : 0);
        if (pos[i * 3 + 1] < 0.03 && vel[i * 3 + 1] < 0) { pos[i * 3 + 1] = 0.03; vel[i * 3 + 1] *= -0.3; }
        alpha[i] = Math.min(1, u * 2.2);
        groesse[i] = g0[i] * (0.4 + 0.6 * u);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.groesse.needsUpdate = true;
      geo.attributes.alpha.needsUpdate = true;
      geo.attributes.farbe.needsUpdate = true;
      if (!aktiv) lebendig = 0;
    },
    skalieren(pixelHoehe, fovGrad) { mat.uniforms.uSkala.value = pixelHoehe / (2 * Math.tan((fovGrad * Math.PI) / 360)); },
    leeren() { leben.fill(0); alpha.fill(0); geo.attributes.alpha.needsUpdate = true; },
  };
  return api;
}

/* Regenbogen-Band: sieben Farbstreifen übereinander, folgt der Spur des Einhorns und zieht nach hinten weg */
export function baueBand(scene, { glieder = 12, breite = 0.7, abstand = 0.3 } = {}) {
  const FARBEN = ['#ff5c8a', '#ff9a3c', '#ffd93d', '#6be38a', '#4fc3ff', '#7d7bff', '#c86bff'].map((f) => new THREE.Color(f));
  const nv = glieder * 14;
  const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [];
  for (let j = 0; j < glieder; j++) for (let b = 0; b < 7; b++) {
    const v = (j * 7 + b) * 2;
    for (const k of [0, 1]) col.set([FARBEN[b].r, FARBEN[b].g, FARBEN[b].b], (v + k) * 3);
    if (j < glieder - 1) { const w = ((j + 1) * 7 + b) * 2; idx.push(v, v + 1, w, v + 1, w + 1, w); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 3;
  scene.add(mesh);
  const spur = [];
  for (let j = 0; j < glieder; j++) spur.push(new THREE.Vector3(0, 1.4, 1 + j * abstand));

  return {
    update(dt, weg, spitze, an) {
      mat.opacity += ((an ? 0.88 : 0) - mat.opacity) * Math.min(1, dt * (an ? 4 : 2));
      mesh.visible = mat.opacity > 0.01;
      for (const p of spur) p.z += weg;
      spur[0].copy(spitze);
      if (spur[1].z - spitze.z > abstand) { const letzter = spur.pop(); letzter.copy(spitze); spur.splice(1, 0, letzter); }
      if (!mesh.visible) return;
      for (let j = 0; j < glieder; j++) {
        const p = spur[j], u = j / (glieder - 1), b = breite * (1 - u * 0.85);
        for (let s = 0; s < 7; s++) for (const k of [0, 1]) {
          const v = (j * 7 + s) * 2 + k, h = (s + k) / 7 - 0.5;
          pos[v * 3] = p.x; pos[v * 3 + 1] = p.y - h * b; pos[v * 3 + 2] = p.z;
        }
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
