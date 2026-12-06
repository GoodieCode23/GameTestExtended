/* Einhorn-Spiele – Klänge und Spieluhr-Musik, alles mit Web Audio erzeugt (keine Tondateien).
   Hell, weich und freundlich: Glöckchen beim Sammeln, Harfe im Portal, ein lustiges „Platsch“ im Schlamm.

   const ton = createTon();
   ton.setMuted(m)                 gemeinsame Ton-Einstellung des Kits
   ton.suspend() / resume()        Pause
   ton.musik(an, { turbo, art, stufe })  Musik; im Turbo mit funkelnden Arpeggios.
                                   art: 'spieluhr' (Standard, Einhorn Regenbogen) · 'galopp' (flott und verspielt,
                                   mit Hufschlag-Rhythmus; stufe 0 … 6 macht sie schneller und voller) ·
                                   'denken' (langsam und ruhig, zum Überlegen)
   ton.sammeln(art, serie)         Klang je Gegenstand; serie = wie viele kurz hintereinander (Tonleiter steigt)
   ton.portal(serie), ton.schlamm(), ton.blasePlatzt(), ton.sprung(), ton.landen(), ton.spur(), ton.turbo(),
   ton.zaehlen(letzter), ton.ziel(), ton.schade(), ton.stern(i), ton.rekord(), ton.huf()
   Zauberschule: ton.tor() (Zauber-Tor erscheint), ton.richtig(), ton.fast() (falsch, aber freundlich),
   ton.leise(an) – Musik leiser, solange vorgelesen wird */

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
/* Pentatonik (C-Dur), damit alles zusammen klingt */
const LEITER = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];

export function createTon() {
  let ctx = null, master = null, hall = null, musikBus = null, rauschen = null;
  let muted = false, musikAn = false, turboAn = false, musikTimer = 0, naechste = 0, schritt = 0, art = 'spieluhr', stufe = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85;
    const komp = ctx.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 4;
    master.connect(komp).connect(ctx.destination);
    /* Echo für den verträumten Glöckchen-Klang */
    hall = ctx.createGain(); hall.gain.value = 0.3;
    const verz = ctx.createDelay(1); verz.delayTime.value = 0.19;
    const rueck = ctx.createGain(); rueck.gain.value = 0.32;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 3200;
    hall.connect(verz); verz.connect(filter); filter.connect(rueck); rueck.connect(verz); filter.connect(master);
    musikBus = ctx.createGain(); musikBus.gain.value = 0.26; musikBus.connect(master);
    const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    rauschen = buf;
    return ctx;
  }
  const bereit = () => { const c = ensure(); return c && c.state === 'running' && !muted ? c : null; };
  const unlock = () => { const c = ensure(); if (c && c.state === 'suspended') c.resume().catch(() => {}); };
  addEventListener('pointerdown', unlock, { passive: true });
  addEventListener('keydown', unlock);

  function ton(freq, start, dauer, { typ = 'sine', vol = 0.1, ziel, gleiten = 0, angriff = 0.005, echo = 0 } = {}) {
    const c = bereit(); if (!c) return;
    const t = c.currentTime + start, o = c.createOscillator(), g = c.createGain();
    o.type = typ; o.frequency.setValueAtTime(freq, t);
    if (gleiten) o.frequency.exponentialRampToValueAtTime(freq * gleiten, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + angriff); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(ziel || master);
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e); e.connect(hall); }
    o.start(t); o.stop(t + dauer + 0.05);
  }
  /* Glöckchen: Grundton mit zwei Obertönen, schnell verklingend */
  function glocke(freq, start = 0, vol = 0.12, dauer = 0.6, ziel) {
    ton(freq, start, dauer, { vol, ziel, echo: 0.6 });
    ton(freq * 2.01, start, dauer * 0.6, { vol: vol * 0.35, ziel, echo: 0.4 });
    ton(freq * 3.98, start, dauer * 0.3, { vol: vol * 0.15, ziel });
  }
  function rausch(start, dauer, { freq = 1000, q = 1, vol = 0.2, typ = 'bandpass', bis = 0 } = {}) {
    const c = bereit(); if (!c) return;
    const t = c.currentTime + start, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = rauschen; f.type = typ; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (bis) f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dauer / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dauer + 0.05);
  }

  /* ---------- Spieluhr-Musik ---------- */
  const TEMPO = 0.25; // Sekunden je Achtel (120 Schläge/min)
  const MELODIE = [
    76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 81, 84, 81, 79, 76, 0,
    74, 76, 79, 76, 74, 72, 69, 72, 74, 76, 74, 72, 72, 0, 0, 0,
    79, 81, 84, 81, 79, 76, 79, 81, 84, 86, 84, 81, 79, 0, 76, 79,
    81, 79, 76, 74, 76, 74, 72, 69, 72, 74, 76, 74, 72, 0, 0, 0,
  ];
  const AKKORDE = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  /* Galopp: flotte Melodie, darunter Hufschlag „ta-ta-TAM“ und hüpfender Bass */
  const GALOPP = [
    79, 0, 76, 79, 81, 0, 79, 76, 74, 0, 76, 79, 76, 0, 72, 0,
    79, 0, 81, 84, 86, 0, 84, 81, 79, 0, 76, 74, 72, 0, 0, 0,
    76, 0, 79, 81, 84, 0, 81, 79, 81, 0, 84, 86, 88, 0, 86, 0,
    84, 0, 81, 79, 76, 0, 79, 81, 79, 0, 76, 74, 72, 0, 0, 0,
  ];
  const G_AKKORDE = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  function galopp(s, start, tempo) {
    const takt = Math.floor(s / 8) % G_AKKORDE.length, ak = G_AKKORDE[takt], m = GALOPP[s % GALOPP.length];
    if (m) glocke(NOTE(m + 12), start, 0.062, 0.32, musikBus);
    if (s % 4 === 0) ton(NOTE(ak[0] - 12), start, tempo * 1.6, { typ: 'sine', vol: 0.09, ziel: musikBus, angriff: 0.01 });
    if (s % 4 === 2) ton(NOTE(ak[2] - 12), start, tempo * 1.4, { typ: 'sine', vol: 0.07, ziel: musikBus, angriff: 0.01 });
    if (s % 8 === 0) for (const n of ak) ton(NOTE(n), start, tempo * 3, { typ: 'triangle', vol: 0.024, ziel: musikBus, angriff: 0.02 });
    /* Hufschlag */
    const h = s % 4;
    if (h === 0 || h === 1) rausch(start, 0.035, { freq: 2200, q: 5, vol: 0.022 });
    if (h === 2) rausch(start, 0.05, { freq: 900, q: 3, vol: 0.04 });
    /* ab Stufe 2: Klatscher, ab 3: Glöckchen-Arpeggio, ab 5: zweite Stimme */
    if (stufe >= 2 && s % 8 === 4) rausch(start, 0.08, { freq: 1500, q: 0.8, vol: 0.035 });
    if (stufe >= 3 && s % 2 === 1) glocke(NOTE(ak[(s >> 1) % 3] + 24), start, 0.026, 0.22, musikBus);
    if (stufe >= 5 && m && s % 4 === 0) glocke(NOTE(m + 7), start, 0.03, 0.3, musikBus);
  }
  /* Nachdenken: langsame, weiche Akkorde und ein paar Spieluhr-Töne */
  const D_AKKORDE = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]];
  function denken(s, start, tempo) {
    const ak = D_AKKORDE[Math.floor(s / 8) % D_AKKORDE.length];
    if (s % 8 === 0) {
      for (const n of ak) ton(NOTE(n), start, tempo * 8.5, { typ: 'triangle', vol: 0.022, ziel: musikBus, angriff: 0.6 });
      ton(NOTE(ak[0] - 12), start, tempo * 7.5, { typ: 'sine', vol: 0.05, ziel: musikBus, angriff: 0.3 });
    }
    const k = s % 8;
    if (k === 0 || k === 3 || k === 5) glocke(NOTE(ak[[3, 2, 1][[0, 3, 5].indexOf(k)]] + 12), start, 0.04, 1.4, musikBus);
  }

  function planen() {
    const c = bereit();
    if (!c || !musikAn) return;
    if (naechste < c.currentTime) naechste = c.currentTime + 0.05;
    if (art !== 'spieluhr') {
      const tempo = art === 'denken' ? 0.42 : 0.15 / (1 + 0.035 * stufe) * (turboAn ? 0.85 : 1);
      while (naechste < c.currentTime + 0.25) {
        const start = naechste - c.currentTime;
        if (art === 'denken') denken(schritt, start, tempo);
        else {
          galopp(schritt, start, tempo);
          if (turboAn) glocke(NOTE(G_AKKORDE[Math.floor(schritt / 8) % 4][schritt % 3] + 36), start, 0.03, 0.2, musikBus);
        }
        naechste += tempo;
        schritt++;
      }
      return;
    }
    while (naechste < c.currentTime + 0.25) {
      const s = schritt % MELODIE.length, start = naechste - c.currentTime, takt = Math.floor(s / 8) % AKKORDE.length;
      const m = MELODIE[s];
      if (m) glocke(NOTE(m + 12), start, 0.07, 0.5, musikBus);
      if (s % 8 === 0) for (const n of AKKORDE[takt]) ton(NOTE(n), start, TEMPO * 7.5, { typ: 'triangle', vol: 0.035, ziel: musikBus, angriff: 0.08 });
      if (s % 4 === 0) ton(NOTE(AKKORDE[takt][0] - 12), start, TEMPO * 3, { typ: 'sine', vol: 0.08, ziel: musikBus, angriff: 0.02 });
      if (s % 2 === 1) rausch(start, 0.04, { freq: 7000, q: 2, vol: 0.012 });
      if (turboAn) {
        const ak = AKKORDE[takt];
        glocke(NOTE(ak[s % 3] + 24 + (s % 6 > 2 ? 12 : 0)), start, 0.04, 0.25, musikBus);
        glocke(NOTE(ak[(s + 1) % 3] + 24), start + TEMPO / 2, 0.03, 0.2, musikBus);
      }
      naechste += TEMPO * (turboAn ? 0.8 : 1);
      schritt++;
    }
  }

  return {
    get musikArt() { return musikAn ? (turboAn ? `${art}+turbo` : art) : 'aus'; },
    setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.85; },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    musik(an, { turbo = false, art: neueArt = 'spieluhr', stufe: neueStufe = 0 } = {}) {
      turboAn = turbo; stufe = neueStufe;
      if (neueArt !== art) { art = neueArt; schritt = 0; }
      if (an === musikAn) return;
      musikAn = an;
      clearInterval(musikTimer);
      if (an) { schritt = 0; naechste = 0; planen(); musikTimer = setInterval(planen, 60); }
    },
    sammeln(art, serie = 0) {
      const n = LEITER[Math.min(LEITER.length - 1, serie)];
      switch (art) {
        case 'herz': glocke(NOTE(n), 0, 0.12, 0.45); break;
        case 'stern': glocke(NOTE(n + 7), 0, 0.1, 0.4); glocke(NOTE(n + 12), 0.06, 0.08, 0.5); rausch(0, 0.25, { freq: 9000, q: 3, vol: 0.03 }); break;
        case 'cupcake': ton(320, 0, 0.14, { typ: 'sine', vol: 0.16, gleiten: 2.4 }); glocke(NOTE(n), 0.08, 0.1, 0.4); break;
        case 'lolli': rausch(0, 0.05, { freq: 1800, q: 4, vol: 0.18 }); glocke(NOTE(n), 0.03, 0.1, 0.4); glocke(NOTE(n + 4), 0.1, 0.08, 0.4); break;
        case 'diamant': [0, 4, 7, 12, 16].forEach((k, i) => glocke(NOTE(91 + k), i * 0.045, 0.06, 0.5)); break;
        case 'krone': [72, 76, 79, 84].forEach((k, i) => ton(NOTE(k), i * 0.08, 0.22, { typ: 'triangle', vol: 0.12, echo: 0.4 })); glocke(NOTE(96), 0.32, 0.08, 0.8); break;
        case 'magnet': ton(300, 0, 0.5, { typ: 'sine', vol: 0.12, gleiten: 3 }); ton(310, 0.05, 0.45, { typ: 'triangle', vol: 0.05, gleiten: 3.2 }); break;
        case 'blase': ton(220, 0, 0.12, { vol: 0.14, gleiten: 3 }); ton(330, 0.1, 0.12, { vol: 0.12, gleiten: 3 }); glocke(NOTE(88), 0.2, 0.06, 0.4); break;
        default: glocke(NOTE(n), 0, 0.1, 0.4);
      }
    },
    portal(serie = 0) {
      const basis = 72 + Math.min(serie, 5) * 2;
      [0, 2, 4, 7, 9, 12, 14, 16, 19].forEach((k, i) => { ton(NOTE(basis + k), i * 0.035, 0.6, { typ: 'triangle', vol: 0.07, echo: 0.5 }); ton(NOTE(basis + k + 12), i * 0.035, 0.3, { vol: 0.04 }); });
      rausch(0, 0.45, { freq: 600, bis: 6000, q: 0.8, vol: 0.08 });
    },
    schlamm() {
      rausch(0, 0.4, { freq: 900, bis: 150, typ: 'lowpass', q: 1, vol: 0.4 });
      ton(240, 0, 0.3, { typ: 'sine', vol: 0.22, gleiten: 0.35 });
      ton(900, 0.25, 0.55, { typ: 'sine', vol: 0.08, gleiten: 0.35 });   /* Rutsch-Pfeife: „uiiii“ */
      ton(150, 0.05, 0.12, { typ: 'triangle', vol: 0.12 });
    },
    blasePlatzt() { rausch(0, 0.06, { freq: 2500, q: 2, vol: 0.25 }); glocke(NOTE(91), 0.04, 0.08, 0.5); glocke(NOTE(96), 0.1, 0.06, 0.5); },
    sprung() { ton(300, 0, 0.2, { typ: 'sine', vol: 0.12, gleiten: 2.2 }); rausch(0, 0.12, { freq: 3000, q: 1, vol: 0.03 }); },
    landen() { rausch(0, 0.09, { freq: 250, typ: 'lowpass', vol: 0.12 }); },
    spur() { rausch(0, 0.12, { freq: 1200, bis: 2600, q: 1.5, vol: 0.05 }); },
    huf() { rausch(0, 0.03, { freq: 1700, q: 6, vol: 0.025 }); },
    turbo() {
      [0, 4, 7, 12, 16, 19, 24, 28].forEach((k, i) => glocke(NOTE(72 + k), i * 0.05, 0.09, 0.6));
      rausch(0, 0.9, { freq: 400, bis: 8000, q: 0.7, vol: 0.09 });
    },
    zaehlen(letzter) { if (letzter) { glocke(NOTE(84), 0, 0.14, 0.7); glocke(NOTE(88), 0, 0.1, 0.7); glocke(NOTE(91), 0, 0.08, 0.7); } else glocke(NOTE(72), 0, 0.12, 0.4); },
    ziel() {
      [[72, 0], [76, 0.14], [79, 0.28], [84, 0.42], [79, 0.62], [84, 0.76]].forEach(([n, t], i) => ton(NOTE(n), t, i === 5 ? 0.9 : 0.2, { typ: 'triangle', vol: 0.13, echo: 0.4 }));
      [60, 64, 67, 72].forEach((n) => ton(NOTE(n), 0.76, 1.2, { typ: 'triangle', vol: 0.05, angriff: 0.05 }));
      [96, 100, 103].forEach((n, i) => glocke(NOTE(n), 0.9 + i * 0.07, 0.06, 0.8));
    },
    schade() { [[67, 0], [66, 0.22], [65, 0.44], [64, 0.66]].forEach(([n, t], i) => ton(NOTE(n), t, i === 3 ? 0.7 : 0.24, { typ: 'triangle', vol: 0.1, gleiten: i === 3 ? 0.97 : 0 })); },
    stern(i) { glocke(NOTE([84, 88, 91][i] || 91), 0, 0.12, 0.7); },
    rekord() { [79, 84, 88, 91, 96].forEach((n, i) => glocke(NOTE(n), i * 0.07, 0.1, 0.8)); },
    tor() { [84, 88, 91, 96, 100].forEach((n, i) => glocke(NOTE(n), i * 0.09, 0.07, 0.9)); rausch(0, 0.8, { freq: 3000, bis: 9000, q: 1, vol: 0.03 }); },
    richtig() {
      [72, 76, 79, 84].forEach((n, i) => ton(NOTE(n), i * 0.09, 0.35, { typ: 'triangle', vol: 0.12, echo: 0.5 }));
      [91, 96, 100].forEach((n, i) => glocke(NOTE(n), 0.36 + i * 0.06, 0.08, 0.8));
    },
    fast() { ton(NOTE(76), 0, 0.22, { typ: 'triangle', vol: 0.1 }); ton(NOTE(72), 0.2, 0.4, { typ: 'triangle', vol: 0.1, gleiten: 1.03 }); },
    leise(an) { if (musikBus && ctx) musikBus.gain.setTargetAtTime(an ? 0.08 : 0.26, ctx.currentTime, 0.15); },
  };
}
