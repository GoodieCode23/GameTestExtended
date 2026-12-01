/* Dino Vulcano – Überraschungen auf der Insel und im Meer. Nur zum Entdecken: keine Punkte, kein Quiz,
   beim ersten Mal je Runde ein kurzer Hinweis (kit.toast in game.js).

   const extra = baueUeberraschungen(scene, insel, { mobil, dinos });
   extra.update(t, dt, { spieler: { x, y, z, yaw }, fliegt }) → Text für einen Hinweis oder null
   extra.neueRunde()     Hinweise wieder erlauben

   - Geysir: alle 16 s schießt eine Wasserfontäne hoch, darüber steht kurz ein Regenbogen
   - Dino-Babys: kleine Triceratops und Parasaurolophus laufen hinter ihrer Mutter her
   - Flugsaurier-Schwarm: kreist über dem höchsten Vulkan; wer hinfliegt, bekommt Begleitung
   - Felsbogen an der Küste (zum Durchfliegen)
   - im Meer: ein Plesiosaurier (Meeresreptil, kein Dino) streckt in einer Bucht den Hals heraus,
     und Fische springen in Bögen aus dem Wasser */

import { baueDino, baueFlugsaurier, bauePlesiosaurier } from './modelle.js';
import { zufall } from './insel.js';

const THREE = window.THREE;

function weich(farbe) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${farbe},1)`); g.addColorStop(0.5, `rgba(${farbe},.6)`); g.addColorStop(1, `rgba(${farbe},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function baueUeberraschungen(scene, insel, { mobil = false, dinos = [] } = {}) {
  const rnd = zufall(4242);
  const { hoehe } = insel;
  const frei = (x, z, abstand) => insel.plaetze.every((p) => Math.hypot(p.x - x, p.z - z) > abstand)
    && Math.hypot(x - insel.NEST.x, z - insel.NEST.z) > 18
    && insel.VULKANE.every((v) => Math.hypot(v.x - x, v.z - z) > v.r * 1.05);
  const suche = (pruefe, versuche = 4000) => {
    for (let i = 0; i < versuche; i++) {
      const x = (rnd() - 0.5) * 1.8 * insel.R, z = (rnd() - 0.5) * 1.8 * insel.R;
      if (pruefe(x, z, hoehe(x, z))) return { x, z, h: hoehe(x, z) };
    }
    return null;
  };
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const gesagt = new Set();
  const melde = (id, text) => { if (gesagt.has(id)) return null; gesagt.add(id); return text; };

  /* ---------- Geysir mit Regenbogen ---------- */
  const gp = suche((x, z, h) => h > 1.5 && h < 5 && insel.flussNaehe(x, z) > 6 && frei(x, z, 14));
  const geysir = new THREE.Group();
  if (gp) {
    const stein = lam(0xb9a88f);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), stein);
      st.position.set(Math.cos(a) * 2.1, 0.1, Math.sin(a) * 2.1); st.scale.set(1, 0.55, 0.9); st.rotation.y = a; st.castShadow = true;
      geysir.add(st);
    }
    const becken = new THREE.Mesh(new THREE.CircleGeometry(1.8, 16), new THREE.MeshBasicMaterial({ color: 0x7fd8e8 }));
    becken.rotation.x = -Math.PI / 2; becken.position.y = 0.15; geysir.add(becken);
    const rand = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.6, 16), lam(0xe8d9b8));
    rand.rotation.x = -Math.PI / 2; rand.position.y = 0.1; geysir.add(rand);
    geysir.position.set(gp.x, gp.h, gp.z);
    scene.add(geysir);
  }
  const wasserTex = weich('235,250,255');
  const fontaene = [];
  for (let i = 0; i < (mobil ? 26 : 40); i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: wasserTex, transparent: true, depthWrite: false, opacity: 0 }));
    sp.userData = { t: i / 40, a: rnd() * 6.28, r: rnd() };
    geysir.add(sp); fontaene.push(sp);
  }
  /* Regenbogen: sechs dünne, durchsichtige Bögen */
  const regenbogen = new THREE.Group();
  [0xff4d4d, 0xff9f3d, 0xffe14d, 0x5fd35f, 0x4da6ff, 0x9a6bff].forEach((c, i) => {
    const b = new THREE.Mesh(new THREE.TorusGeometry(13 - i * 0.55, 0.28, 4, 40, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false }));
    regenbogen.add(b);
  });
  regenbogen.position.set(0, 0, -4); regenbogen.rotation.y = 0.6;
  geysir.add(regenbogen);
  const GEYSIR_TAKT = 16;

  /* ---------- Felsbogen an der Küste ---------- */
  const bp = suche((x, z, h) => h > 0.3 && h < 1.6 && Math.hypot(x, z) > insel.R * 0.62 && frei(x, z, 16));
  if (bp) {
    const bogen = new THREE.Mesh(new THREE.TorusGeometry(5.5, 1.6, 6, 14, Math.PI), lam(0xa38a72));
    bogen.position.set(bp.x, bp.h - 0.6, bp.z); bogen.rotation.y = Math.atan2(bp.x, bp.z);
    bogen.castShadow = true; bogen.receiveShadow = true;
    scene.add(bogen);
    const moos = new THREE.Mesh(new THREE.TorusGeometry(5.5, 1.66, 6, 14, Math.PI * 0.6), lam(0x5f9a44));
    moos.position.copy(bogen.position); moos.rotation.set(0, bogen.rotation.y, Math.PI * 0.2); scene.add(moos);
  }

  /* ---------- Dino-Babys hinter ihrer Mutter ---------- */
  const babys = [];
  for (const [id, n] of [['triceratops', 3], ['parasaurolophus', 2]]) {
    const mutter = dinos.find((z) => z.d.id === id);
    if (!mutter) continue;
    for (let i = 0; i < n; i++) {
      const m = baueDino(mutter.d);
      const gr = mutter.groesse * 0.32;
      m.group.scale.setScalar(gr);
      scene.add(m.group);
      babys.push({ m, mutter, gr, x: mutter.x - 3 - i * 2, z: mutter.z - 2 + i, heading: 0, versatz: i, id });
    }
  }

  /* ---------- Flugsaurier-Schwarm über dem höchsten Vulkan ---------- */
  const hoch = insel.VULKANE.reduce((a, v) => (v.h > a.h ? v : a));
  const schwarm = [];
  for (let i = 0; i < (mobil ? 4 : 6); i++) {
    const f = baueFlugsaurier();
    f.group.scale.setScalar(0.55); f.group.rotation.order = 'YXZ';
    scene.add(f.group);
    schwarm.push({ f, i, x: hoch.x, y: hoch.top + 14, z: hoch.z, yaw: 0 });
  }
  let begleiten = 0;   // Sekunden, die der Schwarm noch mitfliegt

  /* ---------- Plesiosaurier in den Buchten ---------- */
  const buchten = [];
  for (let i = 0; i < 40 && buchten.length < 3; i++) {
    const a = i / 40 * Math.PI * 2 + 0.3;
    for (let r = insel.R * 0.75; r < insel.R * 1.3; r += 2) {
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (insel.meerboden(x, z) < -2.5) { if (buchten.every((b) => Math.hypot(b.x - x, b.z - z) > 60)) buchten.push({ x, z, a }); break; }
    }
  }
  const ples = bauePlesiosaurier();
  ples.group.scale.setScalar(12);
  ples.group.visible = false;
  scene.add(ples.group);
  const PLES_TAKT = 34;

  /* ---------- springende Fische ---------- */
  const fischGeo = new THREE.ConeGeometry(0.25, 1, 5); fischGeo.rotateX(Math.PI / 2);
  const fischMat = lam(0xcfe3ef);
  const fische = [];
  for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(fischGeo, fischMat); f.visible = false; scene.add(f); fische.push({ f, i }); }
  let fischOrt = { x: insel.R * 1.05, z: 0, a: 0 }, fischZeit = -1;

  const tmp = new THREE.Vector3();
  return {
    /* für Tests und Fotos */
    orte: { geysir: gp, bogen: bp, buchten, vulkan: { x: hoch.x, z: hoch.z } },
    neueRunde() { gesagt.clear(); begleiten = 0; },
    update(t, dt, { spieler, fliegt }) {
      let hinweis = null;
      const nah = (x, z, r) => spieler && Math.hypot(spieler.x - x, spieler.z - z) < r;

      /* Geysir: ruhiges Dampfen, dann 3,5 s Fontäne, danach steht 4 s der Regenbogen */
      if (gp) {
        const phase = t % GEYSIR_TAKT, spritzt = phase > GEYSIR_TAKT - 3.5;
        const kraft = spritzt ? Math.sin((phase - (GEYSIR_TAKT - 3.5)) / 3.5 * Math.PI) : 0;
        fontaene.forEach((sp) => {
          const u = sp.userData;
          u.t += dt * (spritzt ? 0.9 : 0.25); if (u.t > 1) u.t -= 1;
          const hoeheF = spritzt ? u.t * 16 * kraft : u.t * 3;
          const weit = spritzt ? Math.sin(u.t * Math.PI) * 1.2 * u.r + u.t * u.t * 2 : u.t * 1.2;
          sp.position.set(Math.cos(u.a) * weit, 0.4 + hoeheF, Math.sin(u.a) * weit);
          const g = spritzt ? 2 + u.t * 2.8 : 1.2 + u.t * 2.5;
          sp.scale.set(g, g, 1);
          sp.material.opacity = spritzt ? Math.sin(u.t * Math.PI) * 0.9 : Math.sin(u.t * Math.PI) * 0.35;
        });
        const bogenSicht = phase > GEYSIR_TAKT - 2.5 ? Math.min(1, (phase - (GEYSIR_TAKT - 2.5)) * 2) : (phase < 4 ? 1 - phase / 4 : 0);
        regenbogen.children.forEach((b) => { b.material.opacity = bogenSicht * 0.32; });
        regenbogen.visible = bogenSicht > 0.01;
        if (fliegt && spritzt && nah(gp.x, gp.z, 34)) hinweis = hinweis || melde('geysir', 'Ein Geysir! Heißes Wasser schießt aus dem Boden. 💦');
      }

      /* Babys: folgen der Mutter in einer kleinen Reihe, tapsen schneller */
      for (const b of babys) {
        const mu = b.mutter, hinten = 2.2 + b.versatz * 1.8;
        const zx = mu.x - Math.sin(mu.heading) * hinten * (mu.groesse / 7) + Math.cos(mu.heading) * (b.versatz % 2 ? 1.2 : -1.2);
        const zz = mu.z - Math.cos(mu.heading) * hinten * (mu.groesse / 7) - Math.sin(mu.heading) * (b.versatz % 2 ? 1.2 : -1.2);
        const dx = zx - b.x, dz = zz - b.z, d = Math.hypot(dx, dz);
        let lauf = 0;
        if (d > 0.4) {
          const soll = Math.atan2(dx, dz), w = Math.atan2(Math.sin(soll - b.heading), Math.cos(soll - b.heading));
          b.heading += w * Math.min(1, dt * 4);
          const v = Math.min(d * 1.5, 3.2);
          b.x += Math.sin(b.heading) * v * dt; b.z += Math.cos(b.heading) * v * dt; lauf = Math.min(1, d);
        }
        b.m.group.position.set(b.x, Math.max(0.2, hoehe(b.x, b.z)), b.z);
        b.m.group.rotation.y = b.heading;
        b.m.laufen(t * 1.6 + b.versatz, lauf);
        b.m.group.position.y += Math.abs(Math.sin(t * 9 + b.versatz)) * 0.05 * lauf;
        if (fliegt && nah(b.x, b.z, 18)) hinweis = hinweis || melde(`babys-${b.id}`, b.id === 'triceratops' ? 'Oh! Triceratops-Babys laufen hinter ihrer Mama her. 🥚' : 'Schau mal: Parasaurolophus-Babys! 🥚');
      }

      /* Schwarm: kreist über dem Vulkan – kommt der Spieler nah, fliegt er 15 s neben ihm her */
      if (fliegt && spieler && begleiten <= 0 && Math.hypot(spieler.x - hoch.x, spieler.z - hoch.z) < hoch.r * 1.2) {
        begleiten = 15;
        hinweis = hinweis || melde('schwarm', 'Ein Flugsaurier-Schwarm fliegt mit dir! 🦅');
      }
      if (!fliegt) begleiten = Math.min(begleiten, 0);
      begleiten -= dt;
      for (const s of schwarm) {
        let zx, zy, zz;
        if (begleiten > 0 && spieler) {
          /* Keilformation neben und hinter dem Spieler */
          const seite = (s.i % 2 ? 1 : -1) * (2.5 + Math.floor(s.i / 2) * 2.2), hinten = 2 + Math.floor(s.i / 2) * 2.2;
          const fx = Math.sin(spieler.yaw), fz = -Math.cos(spieler.yaw);
          zx = spieler.x - fx * hinten - fz * seite; zz = spieler.z - fz * hinten + fx * seite;
          zy = spieler.y + 0.6 + Math.sin(t * 1.3 + s.i) * 0.5;
        } else {
          const a = t * 0.25 + s.i / schwarm.length * Math.PI * 2, r = 10 + (s.i % 3) * 3;
          zx = hoch.x + Math.cos(a) * r; zz = hoch.z + Math.sin(a) * r; zy = hoch.top + 12 + Math.sin(t + s.i) * 1.5;
        }
        const k = 1 - Math.exp(-dt * (begleiten > 0 ? 2.5 : 0.8));
        const nx = s.x + (zx - s.x) * k, nz = s.z + (zz - s.z) * k;
        const vx = nx - s.x, vz = nz - s.z;
        if (Math.hypot(vx, vz) > 0.0005) s.yaw = Math.atan2(vx, -vz);
        s.x = nx; s.z = nz; s.y += (zy - s.y) * k;
        s.f.group.position.set(s.x, s.y, s.z);
        s.f.group.rotation.set(0, -s.yaw, Math.sin(t * 0.8 + s.i) * 0.15);
        s.f.schlagen(t * 1.1 + s.i, 0.5);
      }

      /* Plesiosaurier: taucht in einer Bucht auf, streckt den Hals, schaut zum Spieler, taucht ab */
      if (buchten.length) {
        const runde = Math.floor(t / PLES_TAKT), p = (t % PLES_TAKT) / PLES_TAKT;
        const bucht = buchten[runde % buchten.length];
        const oben = p > 0.45 ? Math.sin((p - 0.45) / 0.55 * Math.PI) : 0;
        ples.group.visible = oben > 0.02;
        if (ples.group.visible) {
          const kreis = t * 0.08;
          const x = bucht.x + Math.cos(kreis) * 6, z = bucht.z + Math.sin(kreis) * 6;
          ples.group.position.set(x, -2.2 + oben * 2.2, z);
          let ziel = kreis + Math.PI / 2;
          if (spieler && nah(x, z, 45)) ziel = Math.atan2(spieler.x - x, spieler.z - z);
          ples.group.rotation.y += Math.atan2(Math.sin(ziel - ples.group.rotation.y), Math.cos(ziel - ples.group.rotation.y)) * Math.min(1, dt * 1.2);
          ples.paddeln(t, oben);
          if (fliegt && oben > 0.4 && nah(x, z, 40)) hinweis = hinweis || melde('ples', 'Ein Plesiosaurier! Ein Meeresreptil mit langem Hals – kein Dino. 🌊');
        }
      }

      /* Fische: alle paar Sekunden springt irgendwo vor der Küste ein kleiner Schwarm */
      if (fischZeit > 2.2) fischZeit = -1;
      if (fischZeit < 0 && spieler && rnd() < dt * 0.5) {
        const a = Math.atan2(spieler.z, spieler.x) + (rnd() - 0.5) * 0.8;
        fischOrt = { x: Math.cos(a) * insel.R * 1.05, z: Math.sin(a) * insel.R * 1.05, a: rnd() * 6.28 };
        if (insel.meerboden(fischOrt.x, fischOrt.z) < -1) fischZeit = 0;
      }
      fische.forEach(({ f, i }) => {
        const u = fischZeit >= 0 ? fischZeit - i * 0.12 : -1;
        f.visible = u > 0 && u < 1;
        if (!f.visible) return;
        const vx = Math.cos(fischOrt.a), vz = Math.sin(fischOrt.a);
        const x = fischOrt.x + vx * (u * 5 - 2.5) + (i - 3) * 0.6 * vz, z = fischOrt.z + vz * (u * 5 - 2.5) - (i - 3) * 0.6 * vx;
        const y = Math.sin(u * Math.PI) * 2.2 - 0.2;
        f.position.set(x, y, z);
        tmp.set(x + vx, y + Math.cos(u * Math.PI) * 1.4, z + vz); f.lookAt(tmp);
      });
      if (fischZeit >= 0) fischZeit += dt;

      return hinweis;
    },
  };
}
