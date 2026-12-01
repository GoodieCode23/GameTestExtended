/* Dino Vulcano – die Urzeitinsel: Gelände mit Höhenfunktion, Meer, drei Vulkane mit Rauch und Glut,
   Flüsse, Palmen, Farne, Nadelbäume, Felsen, Skelette, das Nest und die Minikarte.
   Gleiche Dinge sind als InstancedMesh zusammengefasst (wenige Zeichenaufrufe, siehe GAME_STANDARD 9).
   Die Insel ist immer gleich (fester Zufall) – so finden Kinder ihre Dinos wieder.

   const insel = baueInsel(scene, { mobil, windZeit, wind });   windZeit/wind aus himmel.js (Pflanzen wiegen sich, Rauch weht)
   insel.hoehe(x, z)            Bodenhöhe (Meer = 0)
   insel.plaetze                15 feste Plätze für die Dinos [{ x, z }]
   insel.NEST, insel.VULKANE, insel.R (Radius der Insel), insel.minikarte (Canvas)
   insel.update(t, dt, { stufe, ausbruch, erloschen, kamera })   Rauch, Glut, Lava, Asche, Wellen
   Neu: Gesteinsschichten und Lavarinnen an den Vulkanen, Schaum und Glitzern an der Küste, Schachtelhalme an den
   Flüssen, Blumen, Palmen und Farne wiegen sich im Wind (im Vertex-Shader, kostet fast nichts).
   Landschaft: Lagune (Bucht im Südosten), kleine Nachbarinsel, Hochplateau mit Bach und Wasserfall in einen See,
   Bergrücken mit Schlucht – darüber legt abenteuer.js das Höhlendach (Höhle zum Durchfliegen).
   insel.PLATEAU, insel.FALL { oben, see, dir }, insel.BERG, insel.sonder(x, z) (dort keine Pflanzen/Dinos) */

const THREE = window.THREE;

/* ---------- fester Zufall und Rauschen ---------- */
export function zufall(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function rauschen(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
const fbm = (x, y) => rauschen(x, y) * 0.55 + rauschen(x * 2.1, y * 2.1) * 0.3 + rauschen(x * 4.3, y * 4.3) * 0.15;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const R = 135;
export const VULKANE = [
  { x: -58, z: -48, h: 32, r: 30 },
  { x: 64, z: -50, h: 26, r: 24 },
  { x: 12, z: 72, h: 28, r: 26 },
];
export const NEST = { x: 4, z: -2 };
/* Lagune: das Meer schneidet eine runde Bucht ins Land; Nachbarinsel draußen im Meer */
export const LAGUNE = { x: 96, z: 92, r: 46 };
export const INSEL2 = { x: -150, z: -95, r: 18 };
/* Hochplateau mit Wasserfall: der Bach fällt an der Kante zum Nest hin in einen See */
export const PLATEAU = { x: -92, z: 22, r: 26, h: 13 };
const FDIR = (() => { const dx = NEST.x - PLATEAU.x, dz = NEST.z - PLATEAU.z, l = Math.hypot(dx, dz); return { x: dx / l, z: dz / l }; })();
export const FALL = {
  dir: FDIR,
  oben: { x: PLATEAU.x + FDIR.x * PLATEAU.r * 0.8, z: PLATEAU.z + FDIR.z * PLATEAU.r * 0.8 },
  see: { x: PLATEAU.x + FDIR.x * (PLATEAU.r + 7), z: PLATEAU.z + FDIR.z * (PLATEAU.r + 7) },
  quelle: { x: PLATEAU.x - FDIR.x * PLATEAU.r * 0.3, z: PLATEAU.z - FDIR.z * PLATEAU.r * 0.3 },
};
/* Bergrücken (Ost-West) mit einer Schlucht von Nord nach Süd bei x = BERG.x: dort wird die Höhle gebaut */
export const BERG = { x: 14, z: -100, ax: 32, az: 18, h: 24, schlucht: 5, wand: 7.5 };
/* Flüsse: vom Wasserfall-See und von den Vulkanen zur Küste */
const FLUESSE = [
  [[FALL.see.x, FALL.see.z], [-52, 30], [-58, 52], [-74, 74], [-94, 98]],
  [[46, -34], [58, -10], [80, 10], [104, 26], [136, 34]],
  [[-4, 48], [-12, 26], [-3, 12]],
];

function abstandZuLinie(px, pz, lin) {
  let best = 1e9;
  for (let i = 0; i < lin.length - 1; i++) {
    const [ax, az] = lin[i], [bx, bz] = lin[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
    const ex = ax + dx * t - px, ez = az + dz * t - pz;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return Math.sqrt(best);
}
const flussNaehe = (x, z) => Math.min(...FLUESSE.map((l) => abstandZuLinie(x, z, l)));
const BACH = [[FALL.quelle.x, FALL.quelle.z], [FALL.oben.x + FDIR.x * 3, FALL.oben.z + FDIR.z * 3]];

/* Plateau: 1 = oben, 0 = außerhalb, dazwischen die steile Felskante */
function plateauFaktor(x, z) {
  const d = Math.hypot(x - PLATEAU.x, z - PLATEAU.z) / PLATEAU.r;
  return 1 - smooth(0.78, 1.0, d + (fbm(x * 0.12 + 7, z * 0.12) - 0.5) * 0.1);
}
/* Bergrücken: Höhe über dem Gelände; in der Schlucht (|x - BERG.x| < schlucht) bleibt der Boden */
function bergHoehe(x, z) {
  const u = (x - BERG.x) / BERG.ax, w = (z - BERG.z) / BERG.az, d2 = u * u + w * w;
  if (d2 >= 1) return 0;
  const h = BERG.h * Math.pow(1 - d2, 1.2) * (0.88 + 0.24 * fbm(x * 0.07 + 3, z * 0.07 + 9));
  return h * smooth(BERG.schlucht, BERG.wand, Math.abs(x - BERG.x));
}
/* ohne Schlucht – für das Höhlendach (abenteuer.js) */
export function bergOhneSchlucht(x, z) {
  const u = (x - BERG.x) / BERG.ax, w = (z - BERG.z) / BERG.az, d2 = u * u + w * w;
  if (d2 >= 1) return 0;
  return BERG.h * Math.pow(1 - d2, 1.2) * (0.88 + 0.24 * fbm(x * 0.07 + 3, z * 0.07 + 9));
}
/* Bereiche ohne Pflanzen und Dinos: Berg mit Schlucht, Plateaukante, Wasserfall-See */
export function sonder(x, z) {
  const u = (x - BERG.x) / BERG.ax, w = (z - BERG.z) / BERG.az;
  /* Berg und die Anflugschneise vor beiden Höhleneingängen */
  if (u * u + w * w < 1.15 || (Math.abs(x - BERG.x) < 10 && Math.abs(w) < 2.2)) return true;
  const pf = plateauFaktor(x, z);
  if (pf > 0.02 && pf < 0.97) return true;
  return Math.hypot(x - FALL.see.x, z - FALL.see.z) < 10 || abstandZuLinie(x, z, BACH) < 3;
}

/* Höhe ohne Vulkane und Flüsse (für die Färbung) */
function grund(x, z) {
  const ang = Math.atan2(z, x);
  const rand = R * (0.84 + 0.1 * Math.sin(ang * 3 + 1) + 0.06 * Math.sin(ang * 7 + 2) + 0.05 * (fbm(Math.cos(ang) * 2 + 5, Math.sin(ang) * 2 + 5) - 0.5));
  const d = Math.hypot(x, z) / rand;
  const land = (1 - smooth(0.78, 1.04, d)) * smooth(0.8, 1.15, Math.hypot(x - LAGUNE.x, z - LAGUNE.z) / LAGUNE.r);
  const huegel = 1.6 + fbm(x * 0.035 + 10, z * 0.035 + 3) * 5.5;
  let h = land * huegel - (1 - land) * 4;
  /* Nachbarinsel: kleiner Sandhügel */
  const di = Math.hypot(x - INSEL2.x, z - INSEL2.z) / INSEL2.r;
  if (di < 1.3) { const l2 = 1 - smooth(0.5, 1.0, di); h = Math.max(h, l2 * (1.2 + (1 - di) * 4) - (1 - l2) * 4); }
  /* Hochplateau */
  const pf = plateauFaktor(x, z);
  if (pf > 0) h = h + (PLATEAU.h + fbm(x * 0.2, z * 0.2) * 0.8 - h) * pf;
  /* Bach auf dem Plateau: flache Rinne */
  if (pf > 0.9) { const b = abstandZuLinie(x, z, BACH); if (b < 2.4) h -= 0.9 * (1 - smooth(1.0, 2.4, b)); }
  /* Nest-Plateau in der Mitte */
  const dn = Math.hypot(x - NEST.x, z - NEST.z);
  h = h + (6.5 - h) * (1 - smooth(5, 11, dn));
  return h;
}
function vulkanHoehe(x, z) {
  let h = 0, krater = 0;
  for (const v of VULKANE) {
    const d = Math.hypot(x - v.x, z - v.z) / v.r;
    if (d < 1) {
      const k = Math.pow(1 - d, 1.25) * v.h * (0.92 + 0.08 * Math.sin(Math.atan2(z - v.z, x - v.x) * 5));
      const kr = d < 0.14 ? (0.14 - d) / 0.14 * v.h * 0.22 : 0;
      if (k - kr > h) { h = k - kr; krater = d < 0.14 ? 1 : 0; }
    }
  }
  return { h, krater };
}
export function hoehe(x, z) {
  const g = grund(x, z);
  let h = Math.max(g, vulkanHoehe(x, z).h, g + bergHoehe(x, z));
  const f = flussNaehe(x, z);
  if (f < 4.5 && h > -0.5 && h < 9) h = h + (-0.45 - h) * (1 - smooth(1.6, 4.5, f));
  /* See unter dem Wasserfall */
  const ds = Math.hypot(x - FALL.see.x, z - FALL.see.z);
  if (ds < 8) h = h + (-0.6 - h) * (1 - smooth(4.5, 8, ds));
  return h;
}

/* ---------- Bausteine ---------- */
/* Weicher Fleck (Rauch, Glut, Asche) als DataTexture: weiß mit Alpha-Verlauf. Kein Canvas – iOS zeigte bei
   Canvas-Texturen mit durchsichtigen Rändern bunte Pixel im Rauch. */
export function weichTextur(farbe = '255,255,255', mitte = 0.55) {
  const [r, g, b] = farbe.split(',').map(Number), n = 64, d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = Math.hypot(i - n / 2 + 0.5, j - n / 2 + 0.5) / (n / 2), a = q >= 1 ? 0 : (q < 0.5 ? 1 - (1 - mitte) * q * 2 : mitte * (1 - smooth(0.5, 1, q)));
    d.set([r, g, b, Math.round(a * 255)], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/* Pflanzen wiegen im Wind: Verschiebung wächst mit der Höhe über dem Boden (quadratisch: Stamm biegt sich).
   Gleicher Shader-Code für alle (Programm-Cache), Stärke als Uniform je Material. */
function wiegen(material, windZeit, staerke, wind) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uWindZeit = windZeit;
    sh.uniforms.uStaerke = { value: staerke };
    sh.uniforms.uWindDir = { value: new THREE.Vector2(wind.x, wind.z) };
    sh.vertexShader = 'uniform float uWindZeit;uniform float uStaerke;uniform vec2 uWindDir;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
      '#include <begin_vertex>',
      'float wPh = 0.0;',
      '#ifdef USE_INSTANCING',
      'wPh = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;',
      '#endif',
      'float wH = max(transformed.y, 0.0);',
      'float wB = (sin(uWindZeit * 1.6 + wPh) * 0.6 + sin(uWindZeit * 2.7 + wPh * 1.7) * 0.25 + 0.35) * wH * wH * uStaerke;',
      'transformed.x += uWindDir.x * wB; transformed.z += uWindDir.y * wB;',
    ].join('\n'));
  };
  material.customProgramCacheKey = () => 'wiegen';
  return material;
}

export function baueInsel(scene, { mobil = false, windZeit = { value: 0 }, wind = { x: 1, z: 0 } } = {}) {
  const rnd = zufall(20261130);
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });

  /* ---------- Gelände ---------- */
  const S = 400, N = mobil ? 140 : 190;
  const geo = new THREE.PlaneGeometry(S, S, N, N);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, farben = new Float32Array(pos.count * 3);
  const C = {
    sand: new THREE.Color(0xe8d29a), nass: new THREE.Color(0xc9b088), gras: new THREE.Color(0x6fa64a), wald: new THREE.Color(0x467f38),
    hell: new THREE.Color(0x93b552), fels: new THREE.Color(0x8a6a58), dunkel: new THREE.Color(0x4d3b36), asche: new THREE.Color(0x5a4c4a),
    flussbett: new THREE.Color(0x9ab8a0), schicht: new THREE.Color(0xb08a6e), basalt: new THREE.Color(0x3b2f2e),
  };
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = hoehe(x, z);
    pos.setY(i, h);
    const gr = grund(x, z), v = Math.max(vulkanHoehe(x, z).h, gr + bergHoehe(x, z)), n = fbm(x * 0.08, z * 0.08);
    const pfx = plateauFaktor(x, z);
    if (h < 0.15) col.copy(C.nass);
    else if (h < 0.9 && v < gr + 0.5) col.copy(C.sand);
    else {
      col.copy(C.gras).lerp(C.wald, smooth(0.35, 0.7, n)).lerp(C.hell, smooth(0.75, 0.95, n) * 0.6);
      if (v > gr + 0.3) {
        const k = smooth(gr + 0.3, gr + 3.5, v); col.lerp(C.fels, k); col.lerp(C.dunkel, smooth(10, 24, h) * k);
        /* Gesteinsschichten: helle und dunkle Bänder, leicht gewellt */
        const band = Math.sin(h * 1.25 + fbm(x * 0.15, z * 0.15) * 4);
        col.lerp(band > 0.35 ? C.schicht : C.basalt, k * 0.35 * smooth(0.35, 0.9, Math.abs(band)));
      }
      /* Plateaukante: Fels mit Schichten, oben Gras */
      if (pfx > 0.03 && pfx < 0.97) {
        const k = 1 - Math.abs(pfx - 0.5) * 1.6;
        col.lerp(C.schicht, Math.min(1, k * 1.4)); col.lerp(C.basalt, Math.max(0, Math.sin(h * 1.6)) * 0.3 * k);
      }
      if (pfx >= 0.97 && abstandZuLinie(x, z, BACH) < 2.6) col.lerp(C.flussbett, 0.6);
    }
    if (flussNaehe(x, z) < 3.2 && h < 1.2 && h > -0.2) col.lerp(C.flussbett, 0.5);
    col.multiplyScalar(0.94 + hash(Math.round(x * 3), Math.round(z * 3)) * 0.1);
    farben[i * 3] = col.r; farben[i * 3 + 1] = col.g; farben[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
  geo.computeVertexNormals();
  const boden = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  boden.receiveShadow = true;
  scene.add(boden);

  /* Höhenkarte fürs Meer (Schaum an der Küste): 128² über das Gelände, Höhe -6 … +6 → 0 … 255 */
  const HK = 192, landDaten = new Uint8Array(HK * HK * 4);
  for (let j = 0; j < HK; j++) for (let i = 0; i < HK; i++) {
    const qx = (i / (HK - 1) - 0.5) * S, qz = (j / (HK - 1) - 0.5) * S, hq = hoehe(qx, qz);
    const gq = grund(qx, qz);
    /* im Meer echte Tiefe (hoehe() ist dort 0); Flüsse im Land gelten als tief – dort kein Schaum */
    const hh = hq > 0.05 ? hq : (gq > 0.2 ? -4 : Math.min(0, gq));
    const v = Math.max(0, Math.min(255, Math.round((hh + 6) / 12 * 255)));
    landDaten.set([v, v, v, 255], (j * HK + i) * 4);
  }
  const landTex = new THREE.DataTexture(landDaten, HK, HK, THREE.RGBAFormat);
  landTex.magFilter = landTex.minFilter = THREE.LinearFilter; landTex.needsUpdate = true;

  /* ---------- Meer: durchsichtig, hell an der Küste, kleine Wellen ---------- */
  const uniforms = {
    uTime: { value: 0 }, uFog: { value: scene.fog.color }, uNear: { value: scene.fog.near }, uFar: { value: scene.fog.far },
    uLand: { value: landTex }, uS: { value: S }, uR: { value: R }, uSonne: { value: new THREE.Vector3(-0.45, 0.72, 0.53).normalize() },
  };
  const meer = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: [
      'varying vec3 vW;uniform float uTime;uniform vec3 uFog;uniform float uNear;uniform float uFar;',
      'uniform sampler2D uLand;uniform float uS;uniform float uR;uniform vec3 uSonne;',
      'void main(){',
      ' float d=length(vW.xz);',
      ' float flach=1.0-smoothstep(uR*0.7,uR*1.25,d);',
      ' vec3 c=mix(vec3(0.11,0.47,0.74),vec3(0.33,0.83,0.86),flach);',
      /* Wellen: zwei Richtungen, daraus eine Normale fürs Glitzern */
      ' float a1=vW.x*0.35+uTime*1.2, a2=vW.z*0.28+uTime*0.9, a3=(vW.x+vW.z)*0.12-uTime*0.6;',
      ' float w=sin(a1)*sin(a2)+0.5*sin(a3);',
      ' vec3 n=normalize(vec3(-(0.35*cos(a1)*sin(a2)+0.06*cos(a3))*0.5,1.0,-(0.28*sin(a1)*cos(a2)+0.06*cos(a3))*0.5));',
      ' c+=0.05*w+0.06*smoothstep(0.85,1.2,w);',
      ' vec3 v=normalize(cameraPosition-vW);',
      ' float glanz=pow(max(dot(n,normalize(v+uSonne)),0.0),90.0);',
      ' c+=vec3(1.0,0.95,0.8)*glanz*0.7;',
      /* Wassertiefe aus der Höhenkarte: Schaumbänder laufen auf den Strand zu */
      ' vec2 uv=vW.xz/uS+0.5;',
      ' float h=texture2D(uLand,uv).r*12.0-6.0;',
      ' float tiefe=max(-h,0.0);',
      ' float rand=1.0-smoothstep(0.0,0.14,tiefe);',
      ' float baender=smoothstep(0.7,0.98,sin(tiefe*4.0-uTime*1.6+sin(vW.x*0.2)*0.8))*(1.0-smoothstep(0.3,1.6,tiefe));',
      ' float schaum=clamp(rand*0.75+baender*0.45,0.0,0.85);',
      ' c=mix(c,vec3(0.97,0.99,1.0),schaum);',
      ' float a=mix(0.92,0.62,flach);',
      ' a=max(a,schaum*0.95);',
      ' float f=smoothstep(uNear,uFar,distance(cameraPosition,vW));',
      ' gl_FragColor=vec4(mix(c,uFog,f),mix(a,1.0,f));',
      '}'].join('\n'),
  }));
  meer.rotation.x = -Math.PI / 2; meer.position.y = 0.02; meer.renderOrder = 1;
  scene.add(meer);

  /* ---------- Pflanzen, Felsen, Skelette (InstancedMesh) ---------- */
  const dm = new THREE.Object3D();
  const instanzen = (geom, material, liste, setze) => {
    const m = new THREE.InstancedMesh(geom, material, liste.length);
    liste.forEach((p, i) => { setze(p); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); });
    m.frustumCulled = false; scene.add(m); return m;
  };
  const punkte = (n, pruefe) => {
    const out = [];
    for (let k = 0; k < n * 30 && out.length < n; k++) {
      const x = (rnd() - 0.5) * 2.9 * R, z = (rnd() - 0.5) * 2.9 * R, h = hoehe(x, z);
      if (!sonder(x, z) && pruefe(x, z, h)) out.push({ x, z, h, r: rnd(), s: rnd() });
    }
    return out;
  };
  const steil = (x, z) => vulkanHoehe(x, z).h > grund(x, z) + 1.2;
  const nestFrei = (x, z) => Math.hypot(x - NEST.x, z - NEST.z) > 12;
  const k = (mobil ? 0.65 : 1) * 1.3;   // größere Insel: etwas mehr Pflanzen (nicht ganz flächengleich – Leistung)
  const oben = (x, z) => plateauFaktor(x, z) >= 0.97;
  /* Wedel (Farn, Palme): n schmale Blätter, die vom Mittelpunkt nach außen und unten hängen */
  function wedel(n, laenge, breite, heben, haengen) {
    const p = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (i % 2) * 0.2, c = Math.cos(a), si = Math.sin(a);
      const pt = (r, y, q) => [c * r - si * q, y, si * r + c * q];
      const m = pt(laenge * 0.5, heben, 0), l = pt(laenge * 0.45, heben * 0.9, breite), rr = pt(laenge * 0.45, heben * 0.9, -breite), sp = pt(laenge, heben - haengen, 0), b = [0, 0, 0];
      p.push(...b, ...l, ...m, ...b, ...m, ...rr, ...l, ...sp, ...m, ...m, ...sp, ...rr);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    return g;
  }

  /* Palmen am Strand und im Flachland */
  const palmen = punkte(Math.round(150 * k), (x, z, h) => h > 0.5 && h < 4 && !steil(x, z) && nestFrei(x, z) && flussNaehe(x, z) > 3);
  const stamm = new THREE.CylinderGeometry(0.12, 0.2, 3.2, 5); stamm.translate(0, 1.6, 0);
  const stammMesh = instanzen(stamm, wiegen(lam(0x9a6b45), windZeit, 0.012, wind), palmen, (p) => { dm.position.set(p.x, p.h, p.z); dm.rotation.set((p.r - 0.5) * 0.4, p.s * 6, (p.s - 0.5) * 0.4); dm.scale.setScalar(0.8 + p.s * 0.6); });
  const krone = wedel(7, 2.2, 0.38, 0.5, 1.4); krone.translate(0, 3.15, 0);
  const kronenMesh = instanzen(krone, wiegen(lam(0x3f9a45, { side: THREE.DoubleSide }), windZeit, 0.012, wind), palmen, (p) => { dm.position.set(p.x, p.h, p.z); dm.rotation.set((p.r - 0.5) * 0.4, p.s * 6, (p.s - 0.5) * 0.4); dm.scale.set(0.8 + p.s * 0.6, (0.8 + p.s * 0.6) * 0.9, 0.8 + p.s * 0.6); });

  /* Farne: flache, breite Büschel */
  const farne = punkte(Math.round(360 * k), (x, z, h) => h > 0.9 && (h < 9 || oben(x, z)) && !steil(x, z) && nestFrei(x, z) && flussNaehe(x, z) > 2.5);
  const farn = wedel(9, 1.3, 0.22, 0.9, 0.6);
  const farnMesh = instanzen(farn, wiegen(lam(0x5cb04a, { side: THREE.DoubleSide }), windZeit, 0.09, wind), farne, (p) => { dm.position.set(p.x, p.h - 0.1, p.z); dm.rotation.set(0, p.r * 6, 0); dm.scale.set(0.7 + p.s * 0.6, 0.7 + p.s * 0.5, 0.7 + p.s * 0.6); });
  farne.forEach((p, i) => farnMesh.setColorAt(i, new THREE.Color().setHSL(0.26 + p.s * 0.07, 0.5, 0.32 + p.r * 0.12)));

  /* Nadelbäume (Urzeit-Wald) im Hügelland */
  const baeume = punkte(Math.round(120 * k), (x, z, h) => h > 2.5 && (h < 10 || oben(x, z)) && !steil(x, z) && nestFrei(x, z) && flussNaehe(x, z) > 4 && fbm(x * 0.08, z * 0.08) > 0.5);
  const baum = new THREE.ConeGeometry(1.1, 3.4, 6); baum.translate(0, 2.4, 0);
  const baumMesh = instanzen(baum, lam(0x2f7d4a), baeume, (p) => { dm.position.set(p.x, p.h, p.z); dm.rotation.set(0, p.r * 6, 0); dm.scale.setScalar(0.7 + p.s * 0.5); });
  baeume.forEach((p, i) => baumMesh.setColorAt(i, new THREE.Color().setHSL(0.36 + p.s * 0.05, 0.5, 0.26 + p.r * 0.1)));
  /* zweite, kleinere Kegel-Etage: Nadelbäume sehen gestuft aus statt wie ein Hütchen */
  const baum2 = new THREE.ConeGeometry(0.8, 2.2, 6); baum2.translate(0, 3.9, 0);
  const baum2Mesh = instanzen(baum2, lam(0x3a8a55), baeume, (p) => { dm.position.set(p.x, p.h, p.z); dm.rotation.set(0, p.r * 6 + 0.5, 0); dm.scale.setScalar(0.7 + p.s * 0.5); });
  baeume.forEach((p, i) => baum2Mesh.setColorAt(i, new THREE.Color().setHSL(0.35 + p.s * 0.05, 0.5, 0.3 + p.r * 0.1)));
  [stammMesh, kronenMesh, baumMesh, baum2Mesh].forEach((m) => { m.castShadow = true; });
  const baumstamm = new THREE.CylinderGeometry(0.18, 0.25, 1.2, 5); baumstamm.translate(0, 0.6, 0);
  instanzen(baumstamm, lam(0x6b4a32), baeume, (p) => { dm.position.set(p.x, p.h, p.z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(0.7 + p.s * 0.5); });

  /* Felsen */
  const felsen = punkte(Math.round(70 * k), (x, z, h) => h > 0.3 && nestFrei(x, z));
  instanzen(new THREE.DodecahedronGeometry(1, 0), lam(0x9a8f86), felsen, (p) => { dm.position.set(p.x, p.h, p.z); dm.rotation.set(p.r * 3, p.s * 3, 0); dm.scale.set(0.6 + p.s * 1.3, 0.4 + p.r * 0.8, 0.6 + p.r); });

  /* Schachtelhalme an den Flüssen: dünne, hohe Stängel in Büscheln (gab es schon bei den Dinos) */
  const halme = punkte(Math.round(200 * k), (x, z, h) => h > 0.2 && h < 5 && flussNaehe(x, z) > 1.4 && flussNaehe(x, z) < 6 && nestFrei(x, z));
  const halm = new THREE.CylinderGeometry(0.09, 0.15, 2.2, 6); halm.translate(0, 1.1, 0);
  const halmMesh = instanzen(halm, wiegen(lam(0x9ccc58), windZeit, 0.05, wind), halme, (p) => { dm.position.set(p.x, p.h - 0.05, p.z); dm.rotation.set((p.r - 0.5) * 0.3, 0, (p.s - 0.5) * 0.3); dm.scale.set(1, 0.6 + p.s * 0.8, 1); });
  halme.forEach((p, i) => halmMesh.setColorAt(i, new THREE.Color().setHSL(0.22 + p.s * 0.06, 0.5, 0.45 + p.r * 0.1)));
  /* kleine Blüten (die ersten Blumen gab es in der Kreidezeit) – bunte Tupfen im Gras */
  const blumen = punkte(Math.round(320 * k), (x, z, h) => h > 1 && (h < 7 || oben(x, z)) && !steil(x, z) && nestFrei(x, z) && flussNaehe(x, z) > 2);
  const bluete = new THREE.IcosahedronGeometry(0.22, 0); bluete.translate(0, 0.35, 0);
  const blumenMesh = instanzen(bluete, wiegen(lam(0xffffff), windZeit, 0.4, wind), blumen, (p) => { dm.position.set(p.x, p.h, p.z); dm.rotation.set(0, p.r * 6, 0); dm.scale.setScalar(0.7 + p.s * 0.7); });
  const BLUETEN = [0xffd23f, 0xff7aa8, 0xffffff, 0xc58cff, 0xff8a3d];
  blumen.forEach((p, i) => blumenMesh.setColorAt(i, new THREE.Color(BLUETEN[Math.floor(p.r * BLUETEN.length)])));

  /* Skelette: Wirbelsäule, Rippen, Schädel – alle Skelette zusammen in 3 InstancedMesh */
  const skelette = punkte(7, (x, z, h) => h > 0.4 && h < 5 && !steil(x, z) && nestFrei(x, z) && flussNaehe(x, z) > 5);
  const wirbel = [], rippen = [], schaedel = [];
  skelette.forEach((s) => {
    const a = s.r * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), gr = 0.8 + s.s * 0.8;
    for (let i = -6; i <= 6; i++) wirbel.push({ x: s.x + ca * i * 0.42 * gr, z: s.z + sa * i * 0.42 * gr, y: s.h + 0.12 + 0.05 * Math.cos(i / 6 * 1.5), a, g: gr * (1 - Math.abs(i) / 9) });
    for (let i = -2; i <= 2; i++) rippen.push({ x: s.x + ca * i * 0.42 * gr, z: s.z + sa * i * 0.42 * gr, y: s.h, a, g: gr * (1 - Math.abs(i) / 6) });
    schaedel.push({ x: s.x + ca * 3.0 * gr, z: s.z + sa * 3.0 * gr, y: s.h + 0.25 * gr, a, g: gr });
  });
  const knochen = lam(0xf4ecd8);
  instanzen(new THREE.SphereGeometry(0.2, 6, 4), knochen, wirbel, (p) => { dm.position.set(p.x, p.y, p.z); dm.rotation.set(0, -p.a, 0); dm.scale.set(p.g * 1.2, p.g, p.g); });
  instanzen(new THREE.TorusGeometry(0.8, 0.07, 4, 10, Math.PI), knochen, rippen, (p) => { dm.position.set(p.x, p.y, p.z); dm.rotation.set(0, -p.a + Math.PI / 2, 0); dm.scale.setScalar(p.g); });
  const sg = new THREE.BoxGeometry(0.9, 0.5, 0.55);
  instanzen(sg, knochen, schaedel, (p) => { dm.position.set(p.x, p.y, p.z); dm.rotation.set(0, -p.a, 0.15); dm.scale.setScalar(p.g); });

  /* ---------- Nest ---------- */
  const nest = new THREE.Group();
  const nh = hoehe(NEST.x, NEST.z);
  nest.add(new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.65, 6, 14), lam(0x9b7448)));
  nest.children[0].rotation.x = Math.PI / 2;
  nest.add(new THREE.Mesh(new THREE.CircleGeometry(2.0, 14), lam(0xc89c62)));
  nest.children[1].rotation.x = -Math.PI / 2; nest.children[1].position.y = -0.1;
  const ei = new THREE.SphereGeometry(0.5, 10, 8);
  [[-0.6, 0.2, 0xfff4e0], [0.5, -0.4, 0xffe3c2], [0.3, 0.7, 0xf6f0ff]].forEach(([x, z, c]) => { const e = new THREE.Mesh(ei, lam(c)); e.scale.set(1, 1.3, 1); e.position.set(x, 0.35, z); nest.add(e); });
  nest.position.set(NEST.x, nh + 0.3, NEST.z);
  scene.add(nest);

  /* ---------- Vulkane: Glut im Krater, Rauch, Funken ---------- */
  const rauchTex = weichTextur(), glutTex = weichTextur('255,170,60');
  const vulkane = VULKANE.map((v) => {
    const top = vulkanHoehe(v.x, v.z).h;
    const glut = new THREE.Mesh(new THREE.CircleGeometry(v.r * 0.12, 12), new THREE.MeshBasicMaterial({ color: 0xff7a1a, fog: false }));
    glut.rotation.x = -Math.PI / 2; glut.position.set(v.x, top + 0.25, v.z); scene.add(glut);
    const schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: glutTex, transparent: true, depthWrite: false, opacity: 0.4, fog: false }));
    schein.position.set(v.x, top + 2.5, v.z); schein.scale.setScalar(v.r * 0.8); scene.add(schein);
    const rauch = [];
    for (let i = 0; i < 16; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: rauchTex, transparent: true, depthWrite: false, color: 0xdddddd, opacity: 0 }));
      sp.userData = { t: i / 16, dx: (hash(i, v.x) - 0.5) * 2, dz: (hash(v.z, i) - 0.5) * 2 };
      scene.add(sp); rauch.push(sp);
    }
    return { ...v, top, glut, schein, rauch };
  });

  /* Lavarinnen: schmale Bänder vom Kraterrand den Hang hinunter, glühen stärker, je unruhiger der Vulkan ist */
  const lp = [], lc = [], li = [];
  VULKANE.forEach((v, vi) => {
    for (let r = 0; r < 5; r++) {
      const a0 = (r / 5) * Math.PI * 2 + vi * 0.9 + hash(r, vi) * 0.6, laenge = 0.38 + hash(vi, r) * 0.25;
      const start = lp.length / 3, SCHRITTE = 18;
      for (let i = 0; i <= SCHRITTE; i++) {
        const u = i / SCHRITTE, d = (0.13 + u * laenge) * v.r, a = a0 + Math.sin(u * 7 + r) * 0.1;
        const px = v.x + Math.cos(a) * d, pz = v.z + Math.sin(a) * d;
        const breit = (0.9 - u * 0.65) * (0.8 + hash(r, i) * 0.4);
        const qx = -Math.sin(a) * breit, qz = Math.cos(a) * breit;
        for (const sgn of [-1, 1]) {
          const x2 = px + qx * sgn, z2 = pz + qz * sgn;
          lp.push(x2, hoehe(x2, z2) + 0.18, z2);
          const glut = 1 - u * 0.75;
          lc.push(1, 0.35 + 0.45 * glut * glut, 0.08 * glut);
        }
        if (i > 0) { const b = start + i * 2; li.push(b - 2, b - 1, b, b - 1, b + 1, b); }
      }
    }
  });
  const lavaGeo = new THREE.BufferGeometry();
  lavaGeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  lavaGeo.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
  lavaGeo.setIndex(li);
  const lavaMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const lava = new THREE.Mesh(lavaGeo, lavaMat);
  scene.add(lava);

  /* Asche beim Ausbruch: Flocken um die Kamera, nur dann sichtbar */
  const ascheN = mobil ? 300 : 600;
  const ascheGeo = new THREE.BufferGeometry();
  const ap = new Float32Array(ascheN * 3);
  for (let i = 0; i < ascheN; i++) { ap[i * 3] = (rnd() - 0.5) * 60; ap[i * 3 + 1] = rnd() * 30; ap[i * 3 + 2] = (rnd() - 0.5) * 60; }
  ascheGeo.setAttribute('position', new THREE.BufferAttribute(ap, 3));
  const asche = new THREE.Points(ascheGeo, new THREE.PointsMaterial({ color: 0x6d6262, size: 0.45, map: weichTextur(), transparent: true, opacity: 0, depthWrite: false }));
  asche.frustumCulled = false; asche.visible = false; scene.add(asche);
  /* sanfte Lava-Funken (keine Explosion): steigen langsam und sinken zurück */
  const funken = [];
  vulkane.forEach((v) => { for (let i = 0; i < 10; i++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glutTex, transparent: true, depthWrite: false, opacity: 0, fog: false })); f.userData = { v, t: i / 10, a: hash(i, v.z) * 6.28, s: 0.5 + hash(v.x, i) }; scene.add(f); funken.push(f); } });

  /* ---------- Minikarte (einmal vorzeichnen) ---------- */
  const MK = 220;
  const minikarte = document.createElement('canvas'); minikarte.width = minikarte.height = MK;
  const mx = minikarte.getContext('2d'), img = mx.createImageData(MK, MK);
  const ausdehnung = R * 1.45;
  for (let py = 0; py < MK; py++) for (let px = 0; px < MK; px++) {
    const x = (px / MK - 0.5) * 2 * ausdehnung, z = (py / MK - 0.5) * 2 * ausdehnung, h = hoehe(x, z);
    let c;
    if (h < 0.05) c = h > -1.2 ? [96, 200, 220] : [52, 150, 205];
    else if (h < 0.9) c = [242, 220, 160];
    else if (vulkanHoehe(x, z).h > grund(x, z) + 0.3 || bergHoehe(x, z) > 0.3) c = h > 14 ? [92, 70, 64] : [140, 108, 90];
    else if (plateauFaktor(x, z) > 0.03 && plateauFaktor(x, z) < 0.97) c = [176, 138, 110];
    else c = fbm(x * 0.08, z * 0.08) > 0.5 ? [80, 160, 72] : [134, 196, 90];
    const o = (py * MK + px) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  mx.putImageData(img, 0, 0);
  const zuKarte = (x, z) => [(x / ausdehnung / 2 + 0.5) * MK, (z / ausdehnung / 2 + 0.5) * MK];
  VULKANE.forEach((v) => { const [px, py] = zuKarte(v.x, v.z); mx.font = '18px sans-serif'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText('🌋', px, py); });
  { const [px, py] = zuKarte(NEST.x, NEST.z); mx.font = '14px sans-serif'; mx.fillText('🪺', px, py); }

  /* ---------- 15 feste Plätze für die Dinos: verteilt, auf Land, nicht am Vulkanhang ---------- */
  const plaetze = [];
  const pr = zufall(77);
  for (let k2 = 0; k2 < 6000 && plaetze.length < 15; k2++) {
    const x = (pr() - 0.5) * 1.7 * R, z = (pr() - 0.5) * 1.7 * R, h = hoehe(x, z);
    if (h < 1.2 || h > 9 || steil(x, z) || sonder(x, z) || !nestFrei(x, z) || Math.hypot(x - NEST.x, z - NEST.z) < 20 || flussNaehe(x, z) < 4) continue;
    if (plaetze.some((p) => Math.hypot(p.x - x, p.z - z) < 30 - k2 / 600)) continue;
    plaetze.push({ x, z });
  }

  let zeitAusbruch = 0;
  return {
    R, NEST: { ...NEST, y: nh + 0.6 }, VULKANE: vulkane, PLATEAU, FALL, BERG, LAGUNE, INSEL2, skelette: skelette.map((k) => ({ x: k.x, z: k.z, h: k.h })), sonder, grund, bergOhneSchlucht, hoehe, meerboden: (x, z) => Math.min(0, grund(x, z)), plaetze, minikarte, zuKarte, kartenGroesse: MK, flussNaehe,
    update(t, dt, { stufe = 0, ausbruch = false, erloschen = false, kamera }) {
      uniforms.uTime.value = t;
      if (ausbruch) zeitAusbruch += dt; else zeitAusbruch = 0;
      /* Stufe 0–4: mehr, dunklerer Rauch, stärkere Glut */
      const st = erloschen ? -1 : (ausbruch ? 5 : stufe);
      /* Lava: Stufe 0 kaum sichtbar, dann immer heller; erloschen = abgekühlt grau */
      const lavaPuls = 0.5 + 0.5 * Math.sin(t * 2.4);
      if (erloschen) { lavaMat.color.setRGB(0.32, 0.28, 0.27); lavaMat.opacity = 0.7; }
      else { const g2 = Math.min(1, 0.45 + st * 0.13 + lavaPuls * 0.08); lavaMat.color.setRGB(g2, g2 * (0.75 + st * 0.05), g2 * 0.9); lavaMat.opacity = Math.min(1, 0.35 + st * 0.16 + lavaPuls * 0.06); }
      vulkane.forEach((v, vi) => {
        const puls = 0.5 + 0.5 * Math.sin(t * (1.2 + st * 0.6) + vi);
        const glut = erloschen ? 0 : Math.min(1, 0.25 + st * 0.18 + puls * 0.15);
        v.glut.material.color.setRGB(0.35 + 0.65 * glut, 0.2 + 0.3 * glut, 0.15 * (1 - glut) + 0.05);
        v.schein.material.opacity = erloschen ? 0 : 0.15 + st * 0.12 + puls * 0.1;
        v.schein.scale.setScalar(v.r * (0.6 + st * 0.12));
        const menge = erloschen ? 0.15 : 0.5 + st * 0.12;
        v.rauch.forEach((sp, i) => {
          const u = sp.userData;
          u.t += dt * (0.05 + st * 0.012 + (ausbruch ? 0.03 : 0));
          if (u.t > 1) u.t -= 1;
          const aktiv = i / v.rauch.length < menge;
          const hgt = u.t * (14 + st * 4);
          /* der Wind biegt die Rauchsäule: oben weht sie weiter weg */
          const weg = Math.pow(u.t, 1.5) * (16 + st * 3);
          sp.position.set(v.x + u.dx * u.t * 5 + wind.x * weg, v.top + 1 + hgt, v.z + u.dz * u.t * 5 + wind.z * weg);
          sp.scale.setScalar(3 + u.t * (8 + st * 2));
          const grau = erloschen ? 0.95 : Math.max(0.42, 0.9 - st * 0.1);
          sp.material.color.setRGB(grau, grau * 0.97, grau * 0.95);
          sp.material.opacity = aktiv ? Math.sin(u.t * Math.PI) * (erloschen ? 0.3 : 0.6 + st * 0.06) : 0;
        });
      });
      funken.forEach((f) => {
        const u = f.userData;
        if (!ausbruch) { f.material.opacity = 0; return; }
        u.t += dt * 0.35; if (u.t > 1) u.t -= 1;
        const r = u.t * 7 * u.s;
        f.position.set(u.v.x + Math.cos(u.a) * r, u.v.top + 1 + Math.sin(u.t * Math.PI) * 9 * u.s, u.v.z + Math.sin(u.a) * r);
        f.scale.setScalar(1.6 * u.s);
        f.material.opacity = Math.min(1, zeitAusbruch) * Math.sin(u.t * Math.PI) * 0.9;
      });
      asche.visible = ausbruch;
      if (ausbruch && kamera) {
        asche.material.opacity = Math.min(0.8, zeitAusbruch * 0.3);
        asche.position.set(kamera.position.x, kamera.position.y - 15, kamera.position.z);
        const a = ascheGeo.attributes.position;
        for (let i = 0; i < ascheN; i++) { let y = a.getY(i) - dt * (1.2 + (i % 5) * 0.2); if (y < 0) y += 30; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t + i) * dt * 0.3); }
        a.needsUpdate = true;
      }
    },
  };
}
