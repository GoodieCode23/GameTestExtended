/* Einhorn Regenbogen – kleine Bausteine für die 3D-Modelle.

   teil(geo, farbe, { p, r, s })   Geometrie einfärben (Vertex-Farben) und an ihren Platz setzen
   verbinde([geo, …])               mehrere eingefärbte Teile zu EINER Geometrie (ein Zeichenaufruf)
   herzForm(), sternForm(n)        Umrisse für ExtrudeGeometry
   Sorte                            viele gleiche Dinge als InstancedMesh (Herzen, Bäume …): ein Zeichenaufruf je Teil,
                                    die Positionen kommen jedes Bild aus einfachen Objekten { x, y, z, rx, ry, rz, s, farbe } */
const THREE = window.THREE;

export const REGENBOGEN = ['#ff5c8a', '#ff9a3c', '#ffd93d', '#6be38a', '#4fc3ff', '#7d7bff', '#c86bff'];

export function farbig(geo, farbe) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const c = new THREE.Color(farbe), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();

export function matrix({ p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  const sk = typeof s === 'number' ? [s, s, s] : s;
  return new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])), new THREE.Vector3(...sk));
}

export function teil(geo, farbe, lage = {}) {
  const g = farbig(geo, farbe);
  g.applyMatrix4(matrix(lage));
  return g;
}

/* Teile mit position, normal, color (und uv, falls alle eins haben) zusammenfügen */
export function verbinde(geos) {
  let n = 0;
  for (const g of geos) n += g.attributes.position.count;
  const mitUv = geos.every((g) => g.attributes.uv);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = mitUv ? new Float32Array(n * 2) : null;
  let o = 0;
  for (const g of geos) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    if (uv) uv.set(g.attributes.uv.array, o * 2);
    o += c;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  m.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (uv) m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  m.computeBoundingSphere();
  return m;
}

/* Herz: Spitze unten, Mitte im Ursprung, etwa 1 breit */
export function herzForm() {
  const h = new THREE.Shape();
  h.moveTo(0, -0.42);
  h.bezierCurveTo(-0.08, -0.32, -0.5, -0.06, -0.5, 0.16);
  h.bezierCurveTo(-0.5, 0.36, -0.36, 0.48, -0.22, 0.48);
  h.bezierCurveTo(-0.1, 0.48, -0.02, 0.4, 0, 0.32);
  h.bezierCurveTo(0.02, 0.4, 0.1, 0.48, 0.22, 0.48);
  h.bezierCurveTo(0.36, 0.48, 0.5, 0.36, 0.5, 0.16);
  h.bezierCurveTo(0.5, -0.06, 0.08, -0.32, 0, -0.42);
  return h;
}

export function sternForm(spitzen = 5, r1 = 0.5, r2 = 0.22) {
  const s = new THREE.Shape();
  for (let i = 0; i <= spitzen * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / spitzen, r = i % 2 ? r2 : r1;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  return s;
}

export function extrudiert(form, tiefe = 0.22, fase = 0.07) {
  const g = new THREE.ExtrudeGeometry(form, { depth: tiefe, bevelEnabled: true, bevelThickness: fase, bevelSize: fase, bevelSegments: 4, curveSegments: 16 });
  g.center();
  g.computeVertexNormals();
  return g;
}

const WEISS = new THREE.Color(1, 1, 1);

export class Sorte {
  constructor(eltern, teile, kap) {
    this.kap = kap;
    this.liste = [];
    this.teile = teile.map((t) => {
      const mesh = new THREE.InstancedMesh(t.geo, t.mat, kap);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      /* Farbe je Exemplar: vor dem ersten Zeichnen anlegen, sonst fehlt sie dem Shader */
      if (t.tint) for (let i = 0; i < kap; i++) mesh.setColorAt(i, WEISS);
      mesh.count = 0;
      if (t.renderOrder != null) mesh.renderOrder = t.renderOrder;
      eltern.add(mesh);
      return { mesh, lokal: t.lokal || null, tint: !!t.tint };
    });
  }
  neu(o) { if (this.liste.length >= this.kap) return null; this.liste.push(o); return o; }
  weg(o) {
    const i = this.liste.indexOf(o);
    if (i < 0) return;
    this.liste[i] = this.liste[this.liste.length - 1];
    this.liste.pop();
  }
  leeren() { this.liste.length = 0; }
  zeichne() {
    const n = this.liste.length;
    for (let i = 0; i < n; i++) {
      const o = this.liste[i];
      _e.set(o.rx || 0, o.ry || 0, o.rz || 0);
      _q.setFromEuler(_e);
      _p.set(o.x, o.y, o.z);
      const s = o.s == null ? 1 : o.s;
      _s.set(o.sx == null ? s : o.sx * s, o.sy == null ? s : o.sy * s, o.sz == null ? s : o.sz * s);
      _m.compose(_p, _q, _s);
      for (const t of this.teile) {
        if (t.lokal) { _m2.multiplyMatrices(_m, t.lokal); t.mesh.setMatrixAt(i, _m2); } else t.mesh.setMatrixAt(i, _m);
        if (t.tint && o.farbe) t.mesh.setColorAt(i, o.farbe);
      }
    }
    for (const t of this.teile) {
      t.mesh.count = n;
      t.mesh.instanceMatrix.needsUpdate = true;
      if (t.tint && t.mesh.instanceColor) t.mesh.instanceColor.needsUpdate = true;
    }
  }
  set sichtbar(v) { for (const t of this.teile) t.mesh.visible = v; }
}

/* Schillernde Seifenblase: Phong mit Regenbogen-Rand (Fresnel) – für die Blase auf der Strecke und das Schild */
export function blasenMaterial({ staerke = 1 } = {}) {
  const m = new THREE.MeshPhongMaterial({ color: 0xf4eeff, transparent: true, opacity: 0.18, shininess: 180, specular: 0xffffff, depthWrite: false, side: THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uStaerke = { value: staerke };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uStaerke;')
      .replace('#include <dithering_fragment>', `
        float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
        vec3 irid = 0.55 + 0.45 * cos(6.2831 * (fr * 1.3 + vec3(0.0, 0.33, 0.67)));
        gl_FragColor.rgb += irid * fr * 0.9 * uStaerke;
        gl_FragColor.a = clamp(gl_FragColor.a + fr * 0.75 * uStaerke, 0.0, 1.0);
        #include <dithering_fragment>`);
  };
  return m;
}

/* Rand-Schimmer: Kanten leuchten in einer Farbe – hebt Weißes vom hellen Hintergrund ab */
export function randLicht(mat, farbe = '#b98cff', staerke = 0.45, potenz = 2.4) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRand = { value: new THREE.Color(farbe) };
    sh.uniforms.uRandStaerke = { value: staerke };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRand; uniform float uRandStaerke;')
      .replace('#include <dithering_fragment>', `
        float randW = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), ${potenz.toFixed(1)});
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uRand, randW * uRandStaerke);
        #include <dithering_fragment>`);
  };
  mat.customProgramCacheKey = () => `rand-${farbe}-${staerke}-${potenz}`;
  return mat;
}
