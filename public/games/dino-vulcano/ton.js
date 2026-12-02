/* Dino Vulcano – Klänge und Vorlesen. Alles wird im Browser erzeugt (Web Audio, keine Tondateien).
   Leise und weich: kein Knall, kein lautes Brüllen, auch der Ausbruch bleibt ein sanftes Grollen.

   const ton = createTon();
   ton.setMuted(m)        gemeinsame Ton-Einstellung des Kits (startKit({ sound: { setMuted } }))
   ton.suspend() / resume()   Pause
   ton.musik(an)          Dschungel-Loop (Akkorde, Vögel, ferne Tierrufe)
   ton.grollen(staerke)   Vulkangrollen 0 … 1, wird langsam lauter
   ton.fluegel()          ein Flügelschlag   ton.bruellen(nah)   gedämpftes Brüllen (nah 0 … 1)
   ton.richtig(), ton.falsch(), ton.gewonnen(), ton.ausbruch(), ton.entdeckt()
   ton.sprich(text)       vorlesen (Deutsch, beste Stimme des Geräts über createSpeech aus dem Kit), ton.stillSprechen() */

import { createSpeech } from '../shared/kit/kit.js';

export function createTon() {
  const sprache = createSpeech({ rate: 0.95 });   // Kinder 6–9: kaum langsamer, sonst klingt es künstlich
  let ctx = null, master = null, musikBus = null, grollGain = null, grollFilter = null;
  let muted = false, musikAn = false, musikTimer = 0, rauschen = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
    musikBus = ctx.createGain(); musikBus.gain.value = 0.32; musikBus.connect(master);
    /* Rauschen für Flügel, Grollen, Brüllen */
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } /* braunes Rauschen: tief und weich */
    rauschen = buf;
    /* Grollen: Dauer-Rauschen, tief gefiltert, Lautstärke folgt der Vulkanstufe */
    const src = ctx.createBufferSource(); src.buffer = rauschen; src.loop = true;
    grollFilter = ctx.createBiquadFilter(); grollFilter.type = 'lowpass'; grollFilter.frequency.value = 90;
    grollGain = ctx.createGain(); grollGain.gain.value = 0;
    src.connect(grollFilter).connect(grollGain).connect(master); src.start();
    return ctx;
  }
  const bereit = () => { const c = ensure(); return c && c.state === 'running' && !muted ? c : null; };
  const unlock = () => { const c = ensure(); if (c && c.state === 'suspended') c.resume().catch(() => {}); };
  addEventListener('pointerdown', unlock, { passive: true });
  addEventListener('keydown', unlock);

  function note(freq, start, dur, { type = 'sine', vol = 0.1, ziel = master, gleiten = 0 } = {}) {
    const c = bereit(); if (!c) return;
    const t = c.currentTime + start, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (gleiten) o.frequency.exponentialRampToValueAtTime(freq * gleiten, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.08, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ziel); o.start(t); o.stop(t + dur + 0.05);
  }
  function rausch(start, dur, { freq = 600, q = 1, vol = 0.2, typ = 'bandpass', ziel = master } = {}) {
    const c = bereit(); if (!c) return;
    const t = c.currentTime + start, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = rauschen; f.type = typ; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(ziel); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  /* Dschungel-Loop: weiche Akkorde (pentatonisch), Vogelzwitschern, ab und zu ein ferner Tierruf */
  const AKKORDE = [[220, 277, 330], [196, 247, 294], [247, 311, 370], [220, 277, 330]];
  let takt = 0;
  function musikSchritt() {
    if (!musikAn) return;
    const c = bereit();
    if (c) {
      const ak = AKKORDE[takt % AKKORDE.length];
      ak.forEach((f, i) => note(f, i * 0.04, 3.6, { type: 'triangle', vol: 0.05, ziel: musikBus }));
      note(ak[0] / 2, 0, 3.8, { vol: 0.07, ziel: musikBus });
      /* Marimba-artige Melodie */
      const PENTA = [440, 494, 554, 659, 740, 880];
      for (let i = 0; i < 4; i++) if (Math.random() < 0.6) note(PENTA[Math.floor(Math.random() * PENTA.length)], i * 0.9 + 0.2, 0.5, { vol: 0.05, ziel: musikBus });
      /* Vögel */
      if (Math.random() < 0.7) { const f = 2200 + Math.random() * 1400, s = Math.random() * 3; for (let i = 0; i < 3; i++) note(f * (1 + i * 0.06), s + i * 0.11, 0.09, { vol: 0.025, ziel: musikBus, gleiten: 1.25 }); }
      /* ferner Tierruf (tiefes Tröten) */
      if (takt % 4 === 2 && Math.random() < 0.6) { note(150, 1.5, 1.1, { type: 'sawtooth', vol: 0.012, ziel: musikBus, gleiten: 0.75 }); rausch(1.5, 1.0, { freq: 300, q: 2, vol: 0.02, ziel: musikBus }); }
      /* Insekten-Zirpen */
      if (Math.random() < 0.5) rausch(Math.random() * 3, 0.5, { freq: 5200, q: 8, vol: 0.012, ziel: musikBus });
    }
    takt++;
    musikTimer = setTimeout(musikSchritt, 3600);
  }

  let sprichAn = true;
  const api = {
    setMuted(m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 0.9;
      if (muted) api.stillSprechen();
    },
    get muted() { return muted; },
    set vorlesen(v) { sprichAn = v; },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); sprache.pause(); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); sprache.resume(); },
    musik(an) {
      if (an === musikAn) return;
      musikAn = an; clearTimeout(musikTimer);
      if (an) { ensure(); musikSchritt(); }
    },
    grollen(staerke) {
      if (!grollGain) return;
      const t = ctx.currentTime;
      grollGain.gain.setTargetAtTime(Math.max(0, Math.min(1, staerke)) * 0.5, t, 1.5);
      grollFilter.frequency.setTargetAtTime(70 + staerke * 60, t, 1.5);
    },
    fluegel() { rausch(0, 0.32, { freq: 380, q: 0.8, vol: 0.06, typ: 'lowpass' }); },
    bruellen(nah = 0.5) {
      const v = 0.015 + 0.03 * nah;
      note(110 + Math.random() * 40, 0, 1.0, { type: 'sawtooth', vol: v, gleiten: 0.7 });
      rausch(0, 0.9, { freq: 260, q: 1.5, vol: v * 2, typ: 'lowpass' });
    },
    entdeckt() { [523, 659, 784].forEach((f, i) => note(f, i * 0.09, 0.3, { type: 'triangle', vol: 0.09 })); },
    richtig() { note(660, 0, 0.14, { type: 'triangle', vol: 0.12 }); note(880, 0.1, 0.22, { type: 'triangle', vol: 0.12 }); },
    /* Ring durchflogen: Ton steigt mit jedem Ring */
    ring(n = 1) { const f = 523 * Math.pow(1.122, n); note(f, 0, 0.18, { type: 'triangle', vol: 0.1 }); note(f * 1.5, 0.08, 0.25, { type: 'triangle', vol: 0.08 }); },
    /* Bernstein eingesammelt: helles Pling */
    bernstein() { note(1175, 0, 0.12, { type: 'sine', vol: 0.09 }); note(1568, 0.06, 0.2, { type: 'sine', vol: 0.07 }); },
    /* Aufwind: warmes Rauschen */
    aufwind() { rausch(0, 1.6, { freq: 520, q: 0.6, vol: 0.08, typ: 'bandpass' }); },
    falsch() { note(330, 0, 0.2, { vol: 0.07 }); note(262, 0.16, 0.3, { vol: 0.07 }); },
    gewonnen() { [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.13, 0.4, { type: 'triangle', vol: 0.1 })); },
    /* Ausbruch: kein Knall – ein tiefes, langsames An- und Abschwellen */
    ausbruch() { rausch(0, 4.5, { freq: 120, q: 0.7, vol: 0.18, typ: 'lowpass' }); note(55, 0.2, 4, { vol: 0.06 }); },

    /* sprich(text, { onEnd }) → true, wenn vorgelesen wird (onEnd kommt am Ende); false bei Ton aus / ohne Stimme */
    sprich(text, opt = {}) {
      if (muted || !sprichAn) return false;
      return sprache.speak(text, opt) !== false;
    },
    /* Fakt angehört: fröhliches Zwei-Ton-Pling */
    ziel() { [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.08, 0.28, { type: 'triangle', vol: 0.1 })); },
    stern(i = 0) { const f = 880 * Math.pow(1.26, i); note(f, 0, 0.16, { type: 'sine', vol: 0.1 }); note(f * 2, 0.04, 0.2, { type: 'sine', vol: 0.04 }); },
    feuerwerk() { rausch(0, 0.5, { freq: 900, q: 0.5, vol: 0.05, typ: 'bandpass' }); [1319, 1568, 1976].forEach((f, i) => note(f, 0.05 + i * 0.05, 0.3, { type: 'sine', vol: 0.035 })); },
    fakt() { note(784, 0, 0.14, { type: 'triangle', vol: 0.11 }); note(1047, 0.1, 0.26, { type: 'triangle', vol: 0.11 }); },
    stillSprechen() { sprache.stop(); },
  };
  return api;
}
