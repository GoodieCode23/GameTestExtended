/* Spürnase auf Weltreise – Detektivspiel für die 3. Klasse (Regeln: docs/GAME_STANDARD.md).

   Ablauf eines Falls: In einer Stadt wurde etwas gestohlen. In jeder Stadt drei Orte besuchen und die Leute fragen →
   zwei Hinweise auf das nächste Land (Sehenswürdigkeit, Essen, Tier, Fahne, Sprache …) und einer auf den Dieb
   (Hut, Hobby, Fahrzeug) → aus vier Ländern das richtige wählen und hinfliegen (falsches Land: niemand hat etwas
   gesehen, zurückfliegen) → nach 4 Flügen ist der Dieb im 5. Land. In der Akte die Merkmale wählen, bis nur noch
   eine Person passt, und den Haftbefehl ausstellen. Am Ort, an dem sich der Dieb versteckt, wird er geschnappt.

   Bestenliste: Fehlversuche = falsche Flüge + falsche Haftbefehle (weniger ist besser), bei Gleichstand die Zeit.
   Kein Zeitlimit. Spielstand pro Spieler: gelöste Fälle und Rang (saveKey). */
import { startKit, createLoop } from '../shared/kit/kit.js';
import { createSzene, flaggeURL } from './szene.js';
import { LAENDER, LAND_HINWEISE, MERKMALE, BANDE, ORTE, BEUTE, NICHTS, RAENGE } from './daten.js';

const $ = (id) => document.getElementById(id);
const SPUR_LAENGE = 5;   // Länder je Fall: 4 Flüge, im 5. Land wird der Dieb geschnappt
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wert = (art, id) => MERKMALE.find((m) => m.art === art).werte.find((w) => w.id === id);

/* ---------- Kit ---------- */
const kit = startKit({
  key: 'spuernase-weltreise', orientation: 'any', saveKey: 'spuernase_weltreise_v1',
  pause: () => { S.pausiertSeit = performance.now(); loop.pause(); },
  resume: () => { S.start += performance.now() - S.pausiertSeit; loop.resume(); },
});
const { sound, storage } = kit;

/* ---------- Zustand ---------- */
const S = {
  phase: 'menu',      // menu | fall | stadt | flug | ende
  fall: null,
  fehler: 0,
  start: 0,
  pausiertSeit: 0,
  faelle: 0,          // gelöste Fälle (Spielstand)
};

function ladeStand() {
  const s = storage.loadProgress();
  S.faelle = s && Number.isFinite(s.faelle) ? s.faelle : 0;
}
const rang = (n = S.faelle) => RAENGE.filter((r) => n >= r.ab).pop();

/* ---------- Ein neuer Fall ---------- */
function neuerFall() {
  /* Route: 5 verschiedene Länder, möglichst nicht zweimal hintereinander auf demselben Kontinent */
  const route = [pick(LAENDER)];
  while (route.length < SPUR_LAENGE) {
    const frei = LAENDER.filter((l) => !route.includes(l));
    const anders = frei.filter((l) => l.kont !== route[route.length - 1].kont);
    route.push(pick(anders.length && Math.random() < 0.75 ? anders : frei));
  }
  const taeter = pick(BANDE);
  const P = taeter.er ? 'Er' : 'Sie';
  const satz = (s) => s.replace(/\{P\}/g, P);
  const merkmalOrder = shuffle(MERKMALE.map((m) => m.art));

  const staedte = route.map((land, i) => {
    const orte = shuffle(ORTE).slice(0, 3);
    if (i === SPUR_LAENGE - 1) {
      /* letztes Land: zwei Leute haben den Dieb gesehen, am dritten Ort versteckt er sich */
      const versteck = Math.floor(Math.random() * 3);
      const arten = shuffle(merkmalOrder).slice(0, 2);
      let k = 0;
      return {
        land, orte, versteck,
        aussagen: orte.map((o, j) => (j === versteck ? null : {
          art: 'taeter', text: `Schnell! ${P === 'Er' ? 'Er ist' : 'Sie ist'} noch hier in der Stadt! ${satz(wert(arten[k], taeter[arten[k++]]).satz)}`,
        })),
        ziele: [],
      };
    }
    const next = route[i + 1];
    const passende = shuffle(LAND_HINWEISE.filter((h) => h.ok(next)));
    /* Ort, Sehenswürdigkeit, Essen, Tier, Fahne zuerst; Sprache und Kontinent nur manchmal */
    const zwei = passende.sort((a, b) => (/sprache|kont|stadt/.test(a.art) ? 1 : 0) - (/sprache|kont|stadt/.test(b.art) ? 1 : 0) + (Math.random() - 0.5) * 0.9).slice(0, 2);
    const art = i < 3 ? merkmalOrder[i] : pick(merkmalOrder);
    const aussagen = shuffle([
      ...zwei.map((h) => ({ art: h.art, text: satz(h.f(next)) })),
      { art: 'taeter', merkmal: art, text: satz(wert(art, taeter[art]).satz) },
    ]);
    /* drei falsche Länder, auf die keiner der Hinweise passt */
    const falsche = shuffle(LAENDER.filter((l) => l !== next && l !== land && !route.slice(0, i).includes(l)
      && !zwei.some((h) => h.gleich && h.gleich(l, next)))).slice(0, 3);
    return { land, orte, aussagen, ziele: shuffle([next, ...falsche]) };
  });

  S.fall = {
    route, taeter, P, staedte, beute: pick(BEUTE),
    idx: 0,              // Stadt auf der richtigen Spur
    hier: route[0],      // wo wir gerade sind (kann ein falsches Land sein)
    falsch: null,        // { orte, aussagen } in einem falschen Land
    besucht: route.map(() => new Set()),
    falschBesucht: new Set(),
    auswahl: { hut: null, hobby: null, fahrzeug: null },
    haftbefehl: null,
    gefasst: false,
  };
  S.fehler = 0;
}

/* ---------- Szene und Schleife ---------- */
let szene = null;
const loop = createLoop({
  update(dt) { if (szene) szene.update(dt); },
  render() { if (szene) szene.render(); },
});

function setPhase(p) {
  S.phase = p;
  kit.setState(p === 'menu' ? 'menu' : p === 'ende' ? 'end' : 'play');
  /* Fliegen: flüssig. In der Stadt lebt die Szene ruhig weiter, hinter Fenstern noch ruhiger – spart Akku */
  loop.setMaxFps(p === 'flug' ? 0 : p === 'stadt' ? 30 : 15);
  $('hud').hidden = p === 'menu' || p === 'ende';
  const zeige = p === 'stadt';
  $('panel').hidden = false;
  $('panel').classList.toggle('sp-weg', !zeige);
  $('panel').inert = !zeige;
  insetAnpassen();
}

function insetAnpassen() {
  if (!szene) return;
  const p = $('panel');
  if (p.classList.contains('sp-weg') || p.hidden) { szene.setInset(0, 0); return; }
  const r = p.getBoundingClientRect();
  if (r.left > innerWidth * 0.3) szene.setInset(innerWidth - r.left, 0);
  else szene.setInset(0, innerHeight - r.top);
}
new ResizeObserver(insetAnpassen).observe($('panel'));

/* ---------- Anzeigen ---------- */
function hud() {
  const f = S.fall;
  $('spur').textContent = `🕵️ ${Math.min(f.idx + 1, SPUR_LAENGE)}/${SPUR_LAENGE}`;
  $('spur').title = 'Station auf der Spur';
  $('fehler').textContent = `❌ ${S.fehler}`;
  $('fehler').title = 'Fehlversuche';
}

function stadtZeigen() {
  const f = S.fall, land = f.hier;
  $('p-flagge').src = flaggeURL(land);
  $('p-flagge').alt = `Flagge: ${land.land}`;
  $('p-stadt').textContent = land.stadt;
  $('p-land').textContent = land.land;
  const info = $('p-info');
  info.classList.toggle('sp-warn', !!f.falsch);
  info.textContent = f.falsch ? `🤔 ${land.info} Aber von der Bande ist hier keine Spur …` : `ℹ️ ${land.info}`;
  const orte = f.falsch ? f.falsch.orte : f.staedte[f.idx].orte;
  const box = $('orte');
  box.innerHTML = '';
  orte.forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sp-ort';
    b.dataset.ort = String(i);
    b.innerHTML = '<span class="sp-icon" aria-hidden="true"></span><span><b></b><span class="sp-sagt"></span></span>';
    b.querySelector('.sp-icon').textContent = o.icon;
    b.querySelector('b').textContent = o.name;
    b.addEventListener('click', () => ortBesuchen(i));
    box.appendChild(b);
    ortAnzeigen(i);
  });
  $('b-flug').textContent = f.falsch ? `✈️ Zurück nach ${f.staedte[f.idx].land.stadt}` : '✈️ Fliegen';
  $('b-flug').hidden = f.idx === SPUR_LAENGE - 1 && !f.falsch;
  hud();
}

function ortAnzeigen(i) {
  const f = S.fall, b = $('orte').children[i];
  const besucht = f.falsch ? f.falschBesucht.has(i) : f.besucht[f.idx].has(i);
  const o = (f.falsch ? f.falsch.orte : f.staedte[f.idx].orte)[i];
  b.classList.toggle('sp-besucht', besucht);
  b.querySelector('.sp-sagt').textContent = besucht ? `${o.zeuge} „${aussage(i)}“` : `${o.zeuge} ${o.wer} – tippe zum Fragen`;
}

function aussage(i) {
  const f = S.fall;
  if (f.falsch) return f.falsch.aussagen[i];
  const a = f.staedte[f.idx].aussagen[i];
  return a ? a.text : '';
}

function ortBesuchen(i) {
  const f = S.fall;
  if (S.phase !== 'stadt') return;
  if (f.falsch) { f.falschBesucht.add(i); ortAnzeigen(i); sound.beep(330, 0.12, 'triangle'); return; }
  const st = f.staedte[f.idx];
  if (f.idx === SPUR_LAENGE - 1 && i === st.versteck) { festnehmen(i); return; }
  f.besucht[f.idx].add(i);
  ortAnzeigen(i);
  sound.melody([[523, 0.08], [659, 0.1]]);
}

/* ---------- Am Ziel: der Dieb versteckt sich an einem Ort ---------- */
function festnehmen(i) {
  const f = S.fall, b = $('orte').children[i];
  b.classList.add('sp-alarm');
  const sagt = b.querySelector('.sp-sagt');
  if (!f.haftbefehl) {
    sagt.textContent = '😱 Da rennt jemand weg! Schnell – du brauchst einen Haftbefehl. Öffne die 📁 Akte!';
    sound.beep(220, 0.2, 'square', 0.12);
    return;
  }
  if (f.haftbefehl !== f.taeter.id) {
    S.fehler++;
    hud();
    sagt.textContent = '🤔 Oh nein, dein Haftbefehl passt nicht zu dieser Person! Schau dir die Hinweise in der Akte noch einmal an.';
    f.haftbefehl = null;
    sound.falsch();
    return;
  }
  f.gefasst = true;
  sagt.textContent = `🚔 Geschnappt! Es war ${f.taeter.name}!`;
  beenden();
}

/* ---------- Fliegen ---------- */
function notizenHtml(liste) {
  return liste.length ? `<b>📝 Deine Hinweise:</b>${liste.map((t) => `<p>• ${t}</p>`).join('')}` : '<p>💡 Tipp: Frag zuerst die Leute in der Stadt!</p>';
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function flugWaehlen() {
  const f = S.fall;
  if (f.falsch) { fliegen(f.staedte[f.idx].land); return; }
  const st = f.staedte[f.idx];
  const liste = [...f.besucht[f.idx]].map((i) => st.aussagen[i]).filter((a) => a && a.art !== 'taeter').map((a) => esc(a.text));
  $('flug-notizen').innerHTML = notizenHtml(liste);
  const box = $('ziele');
  box.innerHTML = '';
  st.ziele.forEach((l) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gt-option';
    b.dataset.land = l.id;
    b.innerHTML = `<img alt="" src="${flaggeURL(l)}"><span></span>`;
    b.querySelector('span').textContent = l.land;
    b.addEventListener('click', () => fliegen(l));
    box.appendChild(b);
  });
  S.phase = 'stadt';
  kit.show('flug');
}

async function fliegen(ziel) {
  const f = S.fall;
  kit.show(null);
  const von = f.hier;
  const richtig = !f.falsch && ziel === f.route[f.idx + 1];
  const zurueck = !!f.falsch;
  setPhase('flug');
  sound.melody([[392, 0.1], [523, 0.1], [659, 0.16]]);
  await szene.fliege(von, ziel, { falsch: !richtig && !zurueck });
  f.hier = ziel;
  if (zurueck) {
    f.falsch = null;
    kit.toast(`🛬 Zurück in ${ziel.stadt}. Wohin ist der Dieb wirklich geflogen?`, 2600);
  } else if (richtig) {
    f.idx++;
    if (f.idx === SPUR_LAENGE - 1) kit.toast(`🛬 ${ziel.stadt}! Die Spur ist ganz frisch – der Dieb ist hier!`, 3000);
    else kit.toast(`🛬 Willkommen in ${ziel.stadt}! Du bist auf der richtigen Spur.`, 2600);
    sound.richtig();
  } else {
    S.fehler++;
    f.falsch = { orte: shuffle(ORTE).slice(0, 3), aussagen: shuffle(NICHTS).slice(0, 3) };
    f.falschBesucht = new Set();
    kit.toast(`🛬 ${ziel.stadt}. Hm, ob der Dieb wirklich hier ist?`, 2600);
    sound.falsch();
  }
  stadtZeigen();
  setPhase('stadt');
}

/* ---------- Akte und Haftbefehl ---------- */
const passend = () => BANDE.filter((g) => MERKMALE.every((m) => !S.fall.auswahl[m.art] || g[m.art] === S.fall.auswahl[m.art]));

function akteOeffnen() {
  const f = S.fall;
  const liste = [];
  f.staedte.forEach((st, k) => f.besucht[k].forEach((i) => { const a = st.aussagen[i]; if (a && a.art === 'taeter') liste.push(esc(a.text)); }));
  $('akte-notizen').innerHTML = liste.length ? `<b>🔎 Das weißt du über den Dieb:</b>${liste.map((t) => `<p>• ${t}</p>`).join('')}`
    : '<p>💡 Noch keine Hinweise auf den Dieb. Frag die Leute in der Stadt!</p>';
  const box = $('merkmale');
  box.innerHTML = '';
  MERKMALE.forEach((m) => {
    const d = document.createElement('div');
    d.className = 'sp-merkmal';
    d.innerHTML = `<h3>${m.titel}</h3><div class="sp-chips"></div>`;
    m.werte.forEach((w) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sp-chip';
      b.dataset.art = m.art; b.dataset.wert = w.id;
      b.textContent = `${w.icon} ${w.name}`;
      b.addEventListener('click', () => { f.auswahl[m.art] = f.auswahl[m.art] === w.id ? null : w.id; f.haftbefehl = null; akteAktualisieren(); });
      d.lastChild.appendChild(b);
    });
    box.appendChild(d);
  });
  const bande = $('bande');
  bande.innerHTML = '';
  BANDE.forEach((g) => {
    const c = document.createElement('div');
    c.className = 'sp-gauner';
    c.dataset.id = g.id;
    c.innerHTML = `<span class="sp-tier" aria-hidden="true">${g.icon}</span>${esc(g.name)}<br><span class="sp-dinge">${MERKMALE.map((m) => wert(m.art, g[m.art]).icon).join('')}</span>`;
    bande.appendChild(c);
  });
  akteAktualisieren();
  kit.show('akte');
}

function akteAktualisieren() {
  const f = S.fall, ok = passend();
  document.querySelectorAll('.sp-chip').forEach((b) => b.setAttribute('aria-pressed', String(f.auswahl[b.dataset.art] === b.dataset.wert)));
  document.querySelectorAll('.sp-gauner').forEach((c) => {
    const drin = ok.some((g) => g.id === c.dataset.id);
    c.classList.toggle('sp-aus', !drin);
    c.classList.toggle('sp-treffer', ok.length === 1 && drin);
  });
  const haft = $('haft'), btn = $('b-haft');
  if (f.haftbefehl) {
    const g = BANDE.find((x) => x.id === f.haftbefehl);
    haft.textContent = `✅ Haftbefehl für ${g.icon} ${g.name}`;
    btn.hidden = true;
  } else if (ok.length === 1) {
    haft.textContent = `Nur noch eine Person passt: ${ok[0].icon} ${ok[0].name}!`;
    btn.hidden = false;
    btn.textContent = `📜 Haftbefehl für ${ok[0].name}`;
  } else {
    haft.textContent = ok.length ? `Noch ${ok.length} Personen passen. Wähle die Merkmale aus deinen Hinweisen.` : '🤔 Niemand passt – nimm ein Merkmal wieder weg.';
    btn.hidden = true;
  }
}

function haftbefehlAusstellen() {
  const ok = passend();
  if (ok.length !== 1) return;
  S.fall.haftbefehl = ok[0].id;
  sound.melody([[523, 0.08], [784, 0.14]]);
  akteAktualisieren();
}

/* ---------- Ende ---------- */
function beenden() {
  const f = S.fall;
  const sekunden = Math.max(1, Math.round((performance.now() - S.start) / 1000));
  /* Ergebnis für die Bestenliste: weniger Fehlversuche sind besser, bei Gleichstand zählt die Zeit */
  storage.saveScore({ points: S.fehler, seconds: sekunden });
  const vorher = rang();
  S.faelle++;
  storage.saveProgress({ faelle: S.faelle });
  const jetzt = rang();
  $('ende-tier').textContent = `🚔${f.taeter.icon}`;
  $('ende-text').textContent = `Du hast ${f.taeter.name} in ${f.hier.stadt} geschnappt! ${f.beute.charAt(0).toUpperCase()}${f.beute.slice(1)} ist wieder da. Super Spürnase!`;
  const min = Math.floor(sekunden / 60), s = sekunden % 60;
  $('ergebnis').textContent = `Fehlversuche: ${S.fehler} · Zeit: ${min ? `${min} min ` : ''}${s} s`;
  $('ende-rang').textContent = jetzt !== vorher ? `🎉 Neuer Rang: ${jetzt.icon} ${jetzt.name}!` : `${jetzt.icon} ${jetzt.name} · ${S.faelle} ${S.faelle === 1 ? 'Fall' : 'Fälle'} gelöst`;
  sound.gewonnen();
  setTimeout(() => { document.querySelector('.gt-toast')?.classList.remove('gt-show'); setPhase('ende'); kit.show('ende'); }, 900);
}

/* ---------- Ablauf ---------- */
function startbild() {
  const r = rang();
  $('rang').textContent = `${r.icon} Dein Rang: ${r.name} · ${S.faelle} ${S.faelle === 1 ? 'Fall' : 'Fälle'} gelöst`;
  setPhase('menu');
  kit.show('start');
}

function fallZeigen() {
  neuerFall();
  szene.neueRunde();
  szene.uebersicht();
  const f = S.fall;
  $('fall-text').innerHTML = `In <b>${esc(f.route[0].stadt)}</b> (${esc(f.route[0].land)}) wurde <b>${esc(f.beute)}</b> gestohlen!`;
  setPhase('fall');
  kit.show('fall');
}

function ermitteln() {
  const f = S.fall;
  kit.show(null);
  szene.zeigeStadt(f.route[0]);
  S.start = performance.now();
  stadtZeigen();
  setPhase('stadt');
}

document.querySelector('[data-action="start"]').addEventListener('click', fallZeigen);
document.querySelector('[data-action="nochmal"]').addEventListener('click', fallZeigen);
document.querySelector('[data-action="ermitteln"]').addEventListener('click', ermitteln);
document.querySelector('[data-action="bleiben"]').addEventListener('click', () => kit.show(null));
document.querySelector('[data-action="akte-zu"]').addEventListener('click', () => kit.show(null));
$('b-flug').addEventListener('click', () => { if (S.phase === 'stadt') flugWaehlen(); });
$('b-akte').addEventListener('click', () => { if (S.phase === 'stadt') akteOeffnen(); });
$('b-haft').addEventListener('click', haftbefehlAusstellen);

/* Tastatur: 1–3 = Orte, F = fliegen, A = Akte */
addEventListener('keydown', (e) => {
  if (S.phase !== 'stadt' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[data-screen]:not([hidden])')) return;
  if (/^Digit[123]$/.test(e.code)) ortBesuchen(Number(e.code.slice(5)) - 1);
  else if (e.code === 'KeyF') flugWaehlen();
  else if (e.code === 'KeyA') akteOeffnen();
});

kit.viewport.onResize(() => { if (szene) { szene.resize(); insetAnpassen(); loop.renderOnce(); } });

/* Zugang für den Durchspiel-Test (tools/spieltests/spuernase-weltreise.js) – ändert nichts am Spiel */
window.SPIEL = {
  loop,
  state: () => ({ phase: S.phase, fehler: S.fehler, idx: S.fall?.idx, falsch: !!S.fall?.falsch, hier: S.fall?.hier.id, fliegt: !!szene?.fliegt, flugT: szene ? szene.flugT : 0, faelle: S.faelle }),
  fall: () => S.fall && {
    route: S.fall.route.map((l) => l.id), taeter: S.fall.taeter.id,
    ziele: S.fall.staedte[S.fall.idx].ziele.map((l) => l.id), versteck: S.fall.staedte[S.fall.idx].versteck,
    merkmale: Object.fromEntries(MERKMALE.map((m) => [m.art, S.fall.taeter[m.art]])),
  },
  daten: { LAENDER, LAND_HINWEISE: LAND_HINWEISE.map((h) => h.art), BANDE, MERKMALE },
  neuerFall: () => { neuerFall(); return SPIEL.fall(); },
};

/* ---------- Start ---------- */
ladeStand();
try {
  if (!window.THREE) throw new Error('THREE fehlt');
  szene = createSzene({ canvas: $('szene'), laender: LAENDER });
  $('laden').hidden = true;
} catch {
  $('laden').textContent = 'Dein Browser kann leider kein 3D (WebGL). Bitte probiere einen anderen Browser.';
}
neuerFall();
startbild();
loop.start();
