/* Skat – Thomas (unten) spielt gegen Lisa (links) und Max (rechts), eine Liste mit 12 Spielen nach Seeger-Fabian.
   Regeln: regeln.js (Internationale Skatordnung, Ramsch wenn alle passen) · Computer-Spieler: ki.js · Karten: karten.js
   Regeln für Spiele: docs/GAME_STANDARD.md · Briefing und Entscheidungen: readme.md

   Ablauf eines Spiels: geben → reizen → Skat aufnehmen und drücken oder Hand → Spiel ansagen → 10 Stiche → Abrechnung.
   Spieler 0 = Thomas, 1 = Lisa, 2 = Max; im Uhrzeigersinn 0 → 1 → 2. Der Geber wechselt jedes Spiel.
   Bestenliste: Summe der Liste nach 12 Spielen (mehr ist besser; eine Liste im Minus zählt als 0).
   Spielstand (saveKey skat_v1): die laufende Liste – sie lässt sich später fortsetzen – und die Spielstärke der Computer.
   Spielstärke (niveau 1…5, Start 1): passt sich nach jedem Spiel an – gewinnst du, werden Lisa und Max stärker. */
import { startKit } from '../shared/kit/kit.js';
import * as R from './regeln.js';
import * as KI from './ki.js';
import { karteEl, SYMBOL, setzeThema } from './karten.js';
import * as W from './weihnachten.js';
import { rueckenSvg, gesichtSvg, FIGUREN, OBERTEIL } from './figuren.js';
import * as E from './effekte.js';

const $ = (id) => document.getElementById(id);
const NAMEN = ['Du', 'Lisa', 'Max'];
const DATIV = ['dir', 'Lisa', 'Max'];
const SPIELE = 12;
const TEST = () => window.SPIEL || {};
const schnell = () => !!TEST().schnell;
E.setzeAn(() => !schnell());

const kit = startKit({
  key: 'skat', orientation: 'any', saveKey: 'skat_v1',
  pauseButtons: [{ label: '📋 Liste ansehen', action: () => { kit.resume(); zeigeListe(); } }],
});
const { storage, sound } = kit;

/* ---------- Spielstand: die laufende Liste ---------- */
let liste = null;      // { nr, geber, zeilen: [{ nr, allein, spiel, wert, gewonnen, punkte }], summe: [3], start }
let niveau = 1;        // Spielstärke von Lisa und Max, 1 (Anfänger) … 5 (volle Stärke)
const einstellungen = { kontra: true, bock: true };   // Stammtisch-Regeln, im Start-Fenster abschaltbar
const spieler = { figur: 'glatze', farbe: 'hell' };   // eigene Figur von hinten, im Fenster „Dein Spieler“ wählbar
{
  const s = storage.loadProgress();
  if (s && s.liste && Array.isArray(s.liste.zeilen) && s.liste.zeilen.length < SPIELE) liste = s.liste;
  if (s && Number.isFinite(s.niveau)) niveau = Math.min(5, Math.max(1, s.niveau));
  if (s && s.einstellungen) for (const k of Object.keys(einstellungen)) if (typeof s.einstellungen[k] === 'boolean') einstellungen[k] = s.einstellungen[k];
  if (liste) liste.bock = liste.bock || 0;
  const sp = s && s.spieler;
  if (sp && FIGUREN.some((f) => f.id === sp.figur)) spieler.figur = sp.figur;
  if (sp && OBERTEIL[sp.farbe]) spieler.farbe = sp.farbe;
}
const speichern = () => storage.saveProgress({ liste, niveau, einstellungen, spieler });

/* ---------- Spielstärke anpassen ---------- */
const NIVEAU_NAME = ['', 'Anfänger', 'Gelegenheitsspieler', 'Stammtisch', 'Vereinsspieler', 'Meister'];
const stufe = (n = niveau) => Math.min(5, Math.max(1, Math.round(n)));
const sterne = (n = niveau) => '★'.repeat(stufe(n)) + '☆'.repeat(5 - stufe(n));
/* nach jedem Spiel: gut gespielt → stärker, schlecht gespielt → schwächer; gibt die Meldung für das Ergebnis zurück */
function niveauAnpassen(delta) {
  const vorher = stufe();
  niveau = Math.round(Math.min(5, Math.max(1, niveau + delta)) * 100) / 100;
  const nachher = stufe();
  if (nachher > vorher) return `⬆️ Lisa und Max spielen jetzt stärker: ${sterne()} ${NIVEAU_NAME[nachher]}`;
  if (nachher < vorher) return `⬇️ Lisa und Max spielen jetzt etwas leichter: ${sterne()} ${NIVEAU_NAME[nachher]}`;
  return '';
}
function niveauNachSpiel(zeile) {
  if (zeile.allein === 0) return niveauAnpassen(zeile.gewonnen ? 0.3 : -0.3);
  if (zeile.allein > 0) return niveauAnpassen(zeile.gewonnen ? -0.15 : 0.2);   // du hast gut verteidigt
  return niveauAnpassen(zeile.punkte[0] < 0 ? -0.1 : 0.1);                    // Ramsch
}

/* ---------- Warten (Pause beachten, im Test ohne Wartezeit) ---------- */
const schlafen = (ms) => new Promise((r) => setTimeout(r, ms));
async function warte(ms) {
  await schlafen(schnell() ? 0 : ms);
  while (kit.paused) await schlafen(150);
}

/* ---------- Töne ---------- */
const ton = {
  karte() { sound.beep(1300 + Math.random() * 200, 0.03, 'triangle', 0.06); },
  stich() { sound.beep(440, 0.05, 'sine', 0.08); setTimeout(() => sound.beep(660, 0.06, 'sine', 0.06), 60); },
  dran() { sound.beep(880, 0.07, 'sine', 0.06); },
};

/* ---------- Zustand eines Spiels ---------- */
let D = null;
function neuesSpiel() {
  const rnd = TEST().seed != null ? R.zufallsquelle(TEST().seed + liste.zeilen.length * 7919) : Math.random;
  const b = R.mischen(R.neuesBlatt(), rnd);
  const kiRnd = TEST().seed != null ? R.zufallsquelle(TEST().seed * 31 + liste.zeilen.length) : Math.random;
  const geber = liste.geber;
  D = {
    hand: [b.slice(0, 10), b.slice(10, 20), b.slice(20, 30)], skat: b.slice(30),
    geber, vh: (geber + 1) % 3, mh: (geber + 2) % 3, hh: geber,
    reizwert: 0, allein: -1, spiel: null, karten12: null, druecken: null,
    stich: [], stiche: [0, 0, 0], augen: [0, 0, 0], gespielt: new Set(), fehl: [new Set(), new Set(), new Set()],
    amZug: -1, offen: -1, gepasst: [false, false, false],
    kontra: 0,                                         // 1 = Kontra, 2 = Kontra und Re
    bock: einstellungen.bock && liste.bock > 0,        // Spiel in einer Bockrunde: zählt doppelt
    kiRnd, salz: Math.floor(kiRnd() * 1e6),
  };
  const vorgabe = TEST().naechsteHand && TEST().naechsteHand();
  if (vorgabe) {
    D.hand = vorgabe.hand.map((h) => [...h]); D.skat = [...vorgabe.skat];
    if (vorgabe.geber != null) Object.assign(D, { geber: vorgabe.geber, vh: (vorgabe.geber + 1) % 3, mh: (vorgabe.geber + 2) % 3, hh: vorgabe.geber });
  }
}
const rolle = (p) => (p === D.vh ? 'Vorhand' : p === D.mh ? 'Mittelhand' : 'Hinterhand');

/* ---------- Darstellung ---------- */
function spielSortierung() { return D.spiel && D.spiel.art !== 'ramsch' ? D.spiel : { art: 'grand' }; }
let handKlick = null;   // gesetzt, solange auf eine Karte gewartet wird: (karte) => …
let auswahl = null;     // Set beim Drücken
function zeichneHand() {
  const el = $('hand');
  el.classList.add('ruhig');   // neu gezeichnet: Bogen und Zoom ohne Übergang setzen (sonst federt der Fächer bei jedem Zeichnen)
  el.innerHTML = '';
  const sortiert = R.sortiere(D.hand[0], spielSortierung());
  const legal = handKlick && D.spiel ? R.erlaubt(D.hand[0], D.stich, D.spiel) : null;
  el.classList.toggle('dran', !!legal);
  for (const k of sortiert) {
    const c = karteEl(k);
    if (legal) c.classList.add(legal.includes(k) ? 'spielbar' : 'gesperrt');
    if (auswahl) { c.classList.add('spielbar'); if (auswahl.has(k)) c.classList.add('gewaehlt'); }
    /* Maus und Finger laufen über die Fächer-Steuerung (Zeiger-Ereignisse); hier nur die Tastatur (Enter/Leertaste) */
    c.addEventListener('click', (ev) => { if (ev.detail === 0 && handKlick) handKlick(k); });
    el.appendChild(c);
  }
  /* Fächer: so viel Überlappung, dass alle Karten auf den Bildschirm passen */
  const kw = sortiert.length ? el.firstChild.offsetWidth : 60;
  const platz = Math.min(innerWidth - 20 - kw * 0.8, kw * 7.4);   // Rand für die Drehung außen
  const schritt = sortiert.length > 1 ? Math.min(kw * 0.92, (platz - kw) / (sortiert.length - 1)) : kw;
  el.style.setProperty('--ueberlapp', `${(schritt - kw).toFixed(1)}px`);
  /* leicht gebogen: außen etwas gedreht und tiefer */
  const n = sortiert.length, winkel = n > 1 ? Math.min(3.2, 26 / (n - 1)) : 0;
  [...el.children].forEach((c, i) => {
    const off = i - (n - 1) / 2;
    c.style.setProperty('--r', `${(off * winkel).toFixed(2)}deg`);
    c.style.setProperty('--y', `${(off * off * kw * 0.012).toFixed(1)}px`);
  });
  /* durch Bogen und Drehung ragen die äußeren Karten nach unten: so weit anheben, dass alle ganz im Bild sind */
  if (n) {
    const alt = parseFloat(el.style.getPropertyValue('--hebung')) || 0;
    const unten = Math.max(...[...el.children].map((c) => c.getBoundingClientRect().bottom));
    const frei = innerHeight - 4;
    el.style.setProperty('--hebung', `${Math.max(0, alt + unten - frei).toFixed(1)}px`);
  }
  zeigeFokus(faecher.id != null || faecher.maus ? faecher.karte : null);
  void el.offsetWidth;
  el.classList.remove('ruhig');
}

/* ---------- Fächer: mit dem Daumen drüberfahren, Karte wird groß; nach oben schnippen zum Werfen ----------
   Antippen spielt die Karte wie bisher. Mit gedrücktem Finger seitlich fahren: die Karte unter dem Daumen wird groß,
   die Nachbarn etwas (wie ein Dock). Nach oben ziehen greift die Karte, loslassen nach oben (weit oder schnell) wirft sie.
   Mit der Maus: Überfahren vergrößert, Klick spielt, Ziehen nach oben wirft ebenso. */
const faecher = { id: null, start: null, karte: null, tippKarte: null, bewegt: false, gegriffen: false, spur: [], maus: false };
const fokusKarten = () => [...$('hand').children];
/* welche Karte liegt unter x? Jede Karte liegt auf der linken: die letzte, deren linke Kante links von x ist (ohne Zoom gerechnet) */
function karteUnter(x) {
  const karten = fokusKarten();
  if (!karten.length) return null;
  const links = $('hand').getBoundingClientRect().left;
  let wahl = karten[0];
  for (const c of karten) if (links + c.offsetLeft <= x) wahl = c;
  return wahl.dataset.k;
}
function zeigeFokus(k) {
  const karten = fokusKarten();
  const i = karten.findIndex((c) => c.dataset.k === k);
  karten.forEach((c, j) => {
    const d = i < 0 ? 99 : Math.abs(j - i);
    const zoom = d === 0 ? 1.4 : d === 1 ? 1.13 : d === 2 ? 1.04 : 1;
    const hebe = (d === 0 ? -34 : d === 1 ? -12 : d === 2 ? -4 : 0) + (c.classList.contains('gewaehlt') ? -22 : 0);
    c.style.setProperty('--zoom', zoom);
    c.style.setProperty('--hebe', `${hebe}%`);
    c.classList.toggle('fokus', d === 0);
  });
}
const kartenEl = (k) => $('hand').querySelector(`.karte[data-k="${k}"]`);
function loslassen(el) {
  if (!el) return;
  el.classList.remove('gegriffen');
  el.style.setProperty('--zieh', '0px');
  el.style.setProperty('--kipp', '0deg');
}
function fingerAb(ev) {
  if (ev.button > 0 || faecher.id != null) return;
  const unter = document.elementFromPoint(ev.clientX, ev.clientY);
  const ziel = unter && unter.closest('#hand .karte');
  /* Maus: die Karte, die schon unter dem Zeiger vergrößert ist (während der Zoom-Übergang läuft, kann noch eine andere darüber liegen) */
  const k = ev.pointerType === 'mouse' && faecher.maus && faecher.karte && kartenEl(faecher.karte) ? faecher.karte : ziel ? ziel.dataset.k : null;
  Object.assign(faecher, { id: ev.pointerId, start: { x: ev.clientX, y: ev.clientY }, bewegt: false, gegriffen: false,
    tippKarte: k, karte: k || karteUnter(ev.clientX), spur: [{ y: ev.clientY, t: ev.timeStamp }] });
  try { $('hand').setPointerCapture(ev.pointerId); } catch { /* ältere Browser */ }
  zeigeFokus(faecher.karte);
}
function fingerZieht(ev) {
  if (faecher.id !== ev.pointerId) {
    if (ev.pointerType === 'mouse' && !ev.buttons) {   // Maus ohne Taste: die Karte unter dem Zeiger vergrößern (ein Klick trifft genau sie)
      const unter = document.elementFromPoint(ev.clientX, ev.clientY);
      const c = unter && unter.closest('#hand .karte');
      if (!c) return;
      const k = c.dataset.k;
      faecher.maus = true;
      if (k !== faecher.karte) { faecher.karte = k; zeigeFokus(k); }
    }
    return;
  }
  const dx = ev.clientX - faecher.start.x, dy = ev.clientY - faecher.start.y;
  if (Math.hypot(dx, dy) > 8) faecher.bewegt = true;
  faecher.spur.push({ y: ev.clientY, t: ev.timeStamp });
  if (faecher.spur.length > 8) faecher.spur.shift();
  /* nach oben: die Karte greifen (nur wenn du dran bist) */
  if (!faecher.gegriffen && handKlick && !auswahl && dy < -22 && -dy > Math.abs(dx) * 1.1) {
    faecher.gegriffen = true;
    if (navigator.vibrate) navigator.vibrate(8);
  }
  const el = kartenEl(faecher.karte);
  if (faecher.gegriffen && el) {
    el.classList.add('gegriffen');
    el.style.setProperty('--zieh', `${Math.min(0, dy + 22).toFixed(0)}px`);
    el.style.setProperty('--kipp', `${Math.max(-12, Math.min(12, dx * 0.12)).toFixed(1)}deg`);
    return;
  }
  const k = karteUnter(ev.clientX);
  if (k !== faecher.karte) {
    faecher.karte = k;
    zeigeFokus(k);
    if (navigator.vibrate) navigator.vibrate(4);
    sound.beep(1700 + Math.random() * 300, 0.012, 'triangle', 0.025);
  }
}
function fingerAuf(ev, abbruch = false) {
  if (faecher.id !== ev.pointerId) return;
  const { gegriffen, bewegt, karte, tippKarte, spur } = faecher;
  faecher.id = null;
  const dy = ev.clientY - faecher.start.y;
  const alt = spur.find((p) => ev.timeStamp - p.t < 110) || spur[0];
  const tempo = (ev.clientY - alt.y) / Math.max(16, ev.timeStamp - alt.t);   // px/ms, negativ = nach oben
  const el = kartenEl(karte);
  if (!abbruch && gegriffen && handKlick && (dy < -70 || tempo < -0.55)) {
    const legal = R.erlaubt(D.hand[0], D.stich, D.spiel);
    if (legal.includes(karte)) {
      if (navigator.vibrate) navigator.vibrate(14);
      sound.beep(520, 0.08, 'sine', 0.05);
      handKlick(karte);    // fliegt von der gezogenen Stelle in die Mitte (legen → kartenOrt)
      return;
    }
    loslassen(el);
    if (el) { el.classList.remove('wackeln'); void el.offsetWidth; el.classList.add('wackeln'); }
    handKlick(karte);      // zeigt „Du musst … bedienen“
  } else {
    loslassen(el);
    if (!abbruch && !bewegt && tippKarte && handKlick) { handKlick(tippKarte); return; }
  }
  if (ev.pointerType !== 'mouse') setTimeout(() => { if (faecher.id == null) { faecher.karte = null; zeigeFokus(null); } }, 260);
}
{
  const h = $('hand');
  h.addEventListener('pointerdown', fingerAb);
  h.addEventListener('pointermove', fingerZieht);
  h.addEventListener('pointerup', (ev) => fingerAuf(ev));
  h.addEventListener('pointercancel', (ev) => fingerAuf(ev, true));
  h.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse' && faecher.id == null) { faecher.maus = false; faecher.karte = null; zeigeFokus(null); } });
  h.addEventListener('contextmenu', (ev) => ev.preventDefault());
}
function zeichneSitze() {
  $('thomas').classList.toggle('am-zug', D.amZug === 0);
  for (const p of [0, 1, 2]) {
    const s = $(`sitz${p}`);
    s.classList.toggle('am-zug', D.amZug === p);
    const r = s.querySelector('.rolle');
    r.innerHTML = `${p === D.allein ? '<span class="krone">👑</span> ' : ''}${rolle(p)}`;
    s.querySelector('.stiche').textContent = D.spiel && D.stiche[p] ? `${D.stiche[p]} ${D.stiche[p] === 1 ? 'Stich' : 'Stiche'}` : '';
    if (p === 0) continue;
    const rs = s.querySelector('.rueckseiten');
    rs.innerHTML = '';
    rs.className = D.offen === p ? 'rueckseiten offen' : 'rueckseiten';
    const karten = D.offen === p ? R.sortiere(D.hand[p], spielSortierung()) : D.hand[p];
    for (const k of karten) rs.appendChild(karteEl(k, { verdeckt: D.offen !== p }));
  }
}
function zeichneStand() {
  $('hud').hidden = false;
  $('spielnr').textContent = `🃏 ${Math.min(SPIELE, liste.zeilen.length + 1)}/${SPIELE}`;
  $('stand').innerHTML = [0, 1, 2].map((p) => `${NAMEN[p]} <b>${liste.summe[p]}</b>`).join(' · ');
  $('niveau').textContent = sterne();
  $('bock').hidden = !(einstellungen.bock && liste.bock > 0);
  $('bock').textContent = `🐐 ${liste.bock}`;
  $('bock').title = `Bockrunde: noch ${liste.bock} Spiele zählen doppelt`;
  $('niveau').title = `Spielstärke von Lisa und Max: ${NIVEAU_NAME[stufe()]}`;
}
function zeigeSkat(offen = false) {
  const el = $('skat');
  el.innerHTML = '';
  for (const k of D.skat) el.appendChild(karteEl(k, { verdeckt: !offen }));
}
const symbolText = (spiel) => (spiel.art === 'farbe' ? `<span class="sym" style="color:var(--${spiel.trumpf})">${SYMBOL[spiel.trumpf]}</span> ` : spiel.art === 'grand' ? '<span class="sym">🂠</span> ' : spiel.art === 'null' ? '<span class="sym">⭘</span> ' : '<span class="sym">🔀</span> ');
function zeigeSpielinfo() {
  const bock = D.bock ? '<span class="bock-mark" title="Bockrunde: zählt doppelt">🐐</span> ' : '';
  if (!D.spiel) { $('spielinfo').innerHTML = D.reizwert ? `${bock}Gereizt: <b>${D.reizwert}</b>` : bock; return; }
  if (D.spiel.art === 'ramsch') { $('spielinfo').innerHTML = `${bock}${symbolText(D.spiel)}Ramsch – jeder für sich`; return; }
  const kontra = D.kontra ? ` · <b class="kontra-mark">${D.kontra === 2 ? 'Re' : 'Kontra'}</b>` : '';
  $('spielinfo').innerHTML = `${bock}${symbolText(D.spiel)}${R.spielname(D.spiel)} · ${NAMEN[D.allein]} ${D.allein === 0 ? 'spielst' : 'spielt'} · ${D.reizwert}${kontra}`;
}

/* ---------- Kontra und Re: vor der ersten Karte; Kontra verdoppelt, Re noch einmal ---------- */
async function kontraRe() {
  if (!einstellungen.kontra || D.spiel.art === 'ramsch' || D.spiel.art === 'null') return;
  const gegner = [D.vh, D.mh, D.hh].filter((p) => p !== D.allein);
  let wer = -1;
  for (const p of gegner) {
    D.amZug = p; zeichneSitze();
    let ja;
    if (p === 0 && !TEST().auto) {
      ja = await frage('Kontra?', `${NAMEN[D.allein]} spielt ${R.spielname(D.spiel)}. Glaubst du, das Spiel geht verloren? Kontra verdoppelt den Wert.`,
        [{ text: '💥 Kontra!', wert: true }, { text: 'Kein Kontra', wert: false, alt: true }]);
    } else { await warte(450); ja = KI.kontraSagen(D.hand[p], D.spiel, kiNiveau(p)); }
    if (ja) { wer = p; break; }
  }
  D.amZug = -1; zeichneSitze();
  if (wer < 0) return;
  D.kontra = 1;
  blase(wer, 'Kontra!', 1800);
  E.ansage(`<span class="sym">💥</span><b>Kontra!</b><small>${wer === 0 ? 'Du sagst' : `${NAMEN[wer]} sagt`} Kontra · Wert × 2</small>`);
  sound.beep(220, 0.12, 'sawtooth', 0.06);
  zeigeSpielinfo();
  await warte(E.bewegung() ? 1500 : 500);
  let re;
  if (D.allein === 0 && !TEST().auto) {
    re = await frage('Re?', `${NAMEN[wer]} ${wer === 0 ? 'sagst' : 'sagt'} Kontra. Mit Re verdoppelst du noch einmal – wenn du dir sicher bist.`,
      [{ text: '🔥 Re!', wert: true }, { text: 'Kein Re', wert: false, alt: true }]);
  } else { await warte(450); re = KI.reSagen(D.hand[D.allein], D.spiel); }
  if (!re) return;
  D.kontra = 2;
  blase(D.allein, 'Re!', 1800);
  E.ansage(`<span class="sym">🔥</span><b>Re!</b><small>${D.allein === 0 ? 'Du sagst' : `${NAMEN[D.allein]} sagt`} Re · Wert × 4</small>`);
  sound.beep(330, 0.12, 'sawtooth', 0.06);
  zeigeSpielinfo();
  await warte(E.bewegung() ? 1500 : 500);
}
const blasenTimer = {};
function blase(p, text, ms = 1300) {
  const s = $(`sitz${p}`);
  s.querySelectorAll('.blase').forEach((b) => b.remove());
  const b = document.createElement('div');
  b.className = 'blase'; b.textContent = text;
  (p === 0 ? s : s.querySelector('.avatar')).appendChild(b);
  clearTimeout(blasenTimer[p]);
  blasenTimer[p] = setTimeout(() => b.remove(), schnell() ? 50 : ms);
}

/* Bedienfeld: Titel, Text, Inhalt; gibt das Element zurück */
function panel(html) {
  const a = $('aktion');
  a.innerHTML = html;
  a.hidden = false;
  document.body.classList.add('panel');
  return a;
}
function panelZu() { $('aktion').hidden = true; document.body.classList.remove('panel'); }
/* Frage mit Knöpfen → Promise mit dem Wert des gedrückten Knopfs */
function frage(titel, text, knoepfe) {
  return new Promise((fertig) => {
    const a = panel(`<h2>${titel}</h2>${text ? `<p>${text}</p>` : ''}<div class="reihe">${knoepfe.map((k, i) => `<button type="button" class="gt-btn${k.alt ? ' gt-alt' : ''}" data-i="${i}">${k.text}</button>`).join('')}</div>`);
    a.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { panelZu(); fertig(knoepfe[Number(b.dataset.i)].wert); }));
    ton.dran();
  });
}

/* ---------- Reizen ---------- */
/* Thomas spielt im Test (auto) mit voller Stärke, Lisa und Max mit der aktuellen Spielstärke */
const kiNiveau = (p) => (p === 0 ? 5 : niveau);
const kiMax = (p) => KI.bewerten(D.hand[p], kiNiveau(p)).maxReiz;
async function sagen(p, w) {
  D.amZug = p; zeichneSitze();
  let ja;
  if (p === 0 && !TEST().auto) ja = await frage(`Reizen: ${w}?`, `Du bist ${rolle(0)} und sagst ${DATIV[hoererAktuell]}.`, [{ text: `${w} sagen`, wert: true }, { text: 'Passe', wert: false, alt: true }]);
  else { await warte(650); ja = (p === 0 ? kiMax(0) : kiMax(p)) >= w; }
  blase(p, ja ? `${w}` : 'Passe');
  if (!ja) D.gepasst[p] = true;
  return ja;
}
async function hoeren(p, w) {
  D.amZug = p; zeichneSitze();
  let ja;
  if (p === 0 && !TEST().auto) ja = await frage(`${w} – hältst du?`, `${NAMEN[sagerAktuell]} sagt ${w}.`, [{ text: `Ja (${w})`, wert: true }, { text: 'Passe', wert: false, alt: true }]);
  else { await warte(650); ja = (p === 0 ? kiMax(0) : kiMax(p)) >= w; }
  blase(p, ja ? 'Ja' : 'Passe');
  if (!ja) D.gepasst[p] = true;
  return ja;
}
let sagerAktuell = 0, hoererAktuell = 0;
async function reizrunde(sager, hoerer) {
  sagerAktuell = sager; hoererAktuell = hoerer;
  for (;;) {
    const nx = R.naechsterReizwert(D.reizwert);
    if (!(await sagen(sager, nx))) return hoerer;
    if (!(await hoeren(hoerer, nx))) { D.reizwert = nx; zeigeSpielinfo(); return sager; }
    D.reizwert = nx; zeigeSpielinfo();
  }
}
async function reizen() {
  const w1 = await reizrunde(D.mh, D.vh);
  let allein = await reizrunde(D.hh, w1);
  if (D.reizwert === 0) {
    /* niemand hat gesagt: Vorhand darf 18 spielen oder passen (dann Ramsch) */
    D.amZug = D.vh; zeichneSitze();
    let ja;
    if (D.vh === 0 && !TEST().auto) ja = await frage('Alle haben gepasst', 'Du bist Vorhand: Willst du 18 spielen?', [{ text: '18 spielen', wert: true }, { text: 'Passe (Ramsch)', wert: false, alt: true }]);
    else { await warte(650); ja = kiMax(D.vh) >= 18; }
    blase(D.vh, ja ? '18' : 'Passe');
    if (ja) { D.reizwert = 18; allein = D.vh; } else allein = -1;
  }
  D.allein = allein;
  D.amZug = -1;
  zeichneSitze(); zeigeSpielinfo();
}

/* ---------- Skat und Spielansage ---------- */
async function alleinspielerEntscheidet() {
  const p = D.allein;
  if (p !== 0 || TEST().auto) {
    await warte(800);
    const k12 = [...D.hand[p], ...D.skat];
    const e = KI.nachSkat(k12, D.reizwert);
    D.karten12 = k12; D.druecken = e.druecken;
    D.hand[p] = k12.filter((k) => !e.druecken.includes(k));
    D.skat = [...e.druecken];
    D.spiel = R.ansagenErgaenzen(e.spiel);
    if (p !== 0) { blase(p, 'Ich nehme den Skat'); zeigeSkat(false); await warte(900); }
    return;
  }
  const hand = await frage('Du spielst! 👑', `Gereizt bis ${D.reizwert}. Skat aufnehmen oder Hand spielen?`, [{ text: '🂠 Skat aufnehmen', wert: false }, { text: '✋ Hand spielen', wert: true, alt: true }]);
  D.karten12 = [...D.hand[0], ...D.skat];
  if (!hand) {
    /* Skat aufnehmen: 12 Karten, zwei drücken */
    D.hand[0] = [...D.karten12];
    $('skat').innerHTML = '';
    auswahl = new Set();
    await new Promise((fertig) => {
      const zeige = () => {
        const a = panel(`<h2>Zwei Karten drücken</h2><p>Tippe zwei Karten an – ihre Augen zählen für dich.</p><div class="reihe"><button type="button" class="gt-btn" data-ok ${auswahl.size === 2 ? '' : 'disabled'}>✓ Drücken (${auswahl.size}/2)</button></div>`);
        a.querySelector('[data-ok]').addEventListener('click', () => { if (auswahl.size === 2) fertig(); });
      };
      handKlick = (k) => { if (auswahl.has(k)) auswahl.delete(k); else if (auswahl.size < 2) auswahl.add(k); zeichneHand(); zeige(); };
      zeichneHand(); zeige();
    });
    handKlick = null;
    D.druecken = [...auswahl];
    D.skat = [...auswahl];
    D.hand[0] = D.hand[0].filter((k) => !auswahl.has(k));
    auswahl = null;
    zeichneHand();
  }
  D.spiel = await spielWaehlen(hand);
}

/* Spielwahl mit Wertvorschau (Spitzen zählen mit dem Skat – bei Hand kennst du ihn nicht, darum „mindestens“) */
function spielWaehlen(hand) {
  return new Promise((fertig) => {
    let spiel = { art: 'farbe', trumpf: 'c', hand };
    const knopf = (art, trumpf, html) => `<button type="button" class="gt-btn ${trumpf || ''}" data-art="${art}" data-trumpf="${trumpf || ''}">${html}</button>`;
    const zeige = () => {
      const s = R.ansagenErgaenzen(spiel);
      const wert = s.art === 'null' ? R.spielwert(s) : R.spielwert(s, R.spitzen(hand ? D.hand[0] : D.karten12, s).n);
      const reicht = wert >= D.reizwert;
      const a = panel(`<h2>Welches Spiel?</h2>
        <div class="reihe spielarten">
          ${knopf('farbe', 'c', `♣<small>Kreuz</small>`)}${knopf('farbe', 's', `♠<small>Pik</small>`)}${knopf('farbe', 'h', `♥<small>Herz</small>`)}${knopf('farbe', 'd', `♦<small>Karo</small>`)}
          ${knopf('grand', '', `G<small>Grand</small>`)}${knopf('null', '', `0<small>Null</small>`)}
        </div>
        <div>${hand && s.art !== 'null' ? `<label><input type="checkbox" data-opt="schneiderAngesagt" ${s.schneiderAngesagt ? 'checked' : ''}>Schneider</label><label><input type="checkbox" data-opt="schwarzAngesagt" ${s.schwarzAngesagt ? 'checked' : ''}>Schwarz</label>` : ''}
          ${s.art === 'null' || hand ? `<label><input type="checkbox" data-opt="ouvert" ${s.ouvert ? 'checked' : ''}>Ouvert</label>` : ''}</div>
        <div class="wert ${reicht ? '' : 'warnung'}">Wert: ${hand && s.art !== 'null' ? 'mindestens ' : ''}${wert}${reicht ? ` – reicht (gereizt ${D.reizwert})` : ` – überreizt! Gereizt: ${D.reizwert}`}</div>
        <div class="reihe"><button type="button" class="gt-btn" data-ok>▶ ${R.spielname(s)} spielen</button></div>`);
      a.querySelectorAll('[data-art]').forEach((b) => {
        const gleich = b.dataset.art === s.art && (s.art !== 'farbe' || b.dataset.trumpf === s.trumpf);
        b.setAttribute('aria-pressed', String(gleich));
        b.addEventListener('click', () => { spiel = { art: b.dataset.art, hand, ...(b.dataset.art === 'farbe' ? { trumpf: b.dataset.trumpf } : {}) }; zeige(); });
      });
      a.querySelectorAll('[data-opt]').forEach((c) => c.addEventListener('change', () => { spiel = { ...spiel, [c.dataset.opt]: c.checked }; if (!c.checked && c.dataset.opt === 'schneiderAngesagt') spiel.schwarzAngesagt = false; if (!c.checked && c.dataset.opt !== 'ouvert') spiel.ouvert = false; zeige(); }));
      a.querySelector('[data-ok]').addEventListener('click', () => { panelZu(); fertig(R.ansagenErgaenzen(spiel)); });
    };
    zeige();
  });
}

/* ---------- Stiche ---------- */
/* wo liegt die Karte vorher? (für den Flug in die Mitte) */
function kartenOrt(p, k) {
  if (!E.bewegung()) return null;
  const el = p === 0 ? $('hand').querySelector(`[data-k="${k}"]`)
    : D.offen === p ? $(`sitz${p}`).querySelector(`.rueckseiten [data-k="${k}"]`)
      : [...$(`sitz${p}`).querySelectorAll('.rueckseiten .karte')].pop();
  return el ? el.getBoundingClientRect() : null;
}
function legen(p, k) {
  const von = kartenOrt(p, k);
  D.hand[p] = D.hand[p].filter((x) => x !== k);
  if (D.stich.length && R.bedienfarbe(k, D.spiel) !== R.bedienfarbe(D.stich[0].karte, D.spiel)) D.fehl[p].add(R.bedienfarbe(D.stich[0].karte, D.spiel));
  D.stich.push({ spieler: p, karte: k });
  D.gespielt.add(k);
  const slot = document.createElement('div');
  slot.className = `slot p${p}`;
  const c = karteEl(k);
  slot.appendChild(c);
  $('mitte').appendChild(slot);
  if (von) E.flug(slot, von, p === 1 ? -35 : p === 2 ? 35 : 0); else c.classList.add('neu');
  ton.karte();
  if (p === 0) zeichneHand(); else zeichneSitze();
}
function karteVonThomas() {
  if (TEST().auto) return Promise.resolve(KI.karteWaehlen(kiKontext(0)));
  return new Promise((fertig) => {
    handKlick = (k) => {
      const legal = R.erlaubt(D.hand[0], D.stich, D.spiel);
      if (!legal.includes(k)) {
        const fb = R.bedienfarbe(D.stich[0].karte, D.spiel);
        kit.toast(`Du musst ${fb === 'T' ? 'Trumpf' : R.FARBNAME[fb]} bedienen.`);
        return;
      }
      handKlick = null;
      fertig(k);
    };
    zeichneHand();
    ton.dran();
  });
}
function kiKontext(p) {
  return { ich: p, hand: D.hand[p], stich: D.stich, spiel: D.spiel, allein: D.allein, gespielt: D.gespielt, fehl: D.fehl, skat: p === D.allein ? D.skat : [],
    niveau: kiNiveau(p), rnd: D.kiRnd, salz: D.salz };
}
async function stichEinsammeln(g) {
  await warte(650);
  /* die stechende Karte leuchtet auf, dann fliegt der Stich zum Gewinner */
  const sieger = document.querySelector(`#mitte .slot.p${g}`);
  if (sieger && E.bewegung()) sieger.classList.add('sieger');
  await warte(330);
  document.querySelectorAll('#mitte .slot').forEach((s) => s.classList.add(`weg-${g}`));
  const n = R.augen(D.stich.map((x) => x.karte));
  if (n > 0) E.punkteFlug(g === 0 ? $('thomas') : $(`sitz${g}`).querySelector('.avatar'), `+${n}`, g === 0 ? 'meins' : '');
  ton.stich();
  await warte(420);
  document.querySelectorAll('#mitte .slot').forEach((s) => s.remove());
}
async function spielen() {
  $('skat').innerHTML = '';
  if (D.spiel.ouvert && D.allein > 0) D.offen = D.allein;
  zeichneHand(); zeichneSitze(); zeigeSpielinfo();
  let aus = D.vh;
  for (let n = 0; n < 10; n++) {
    D.stich = [];
    for (let i = 0; i < 3; i++) {
      const p = (aus + i) % 3;
      D.amZug = p; zeichneSitze();
      let k;
      if (p === 0) k = await karteVonThomas();
      else { await warte(600); k = KI.karteWaehlen(kiKontext(p)); }
      legen(p, k);
    }
    D.amZug = -1;
    const g = R.stichGewinner(D.stich, D.spiel).spieler;
    D.stiche[g]++;
    D.augen[g] += R.augen(D.stich.map((s) => s.karte));
    TEST().stiche && TEST().stiche.push(D.stich.map((s) => s.karte));
    await stichEinsammeln(g);
    aus = g;
    zeichneSitze();
    /* Null: macht der Alleinspieler einen Stich, ist das Spiel sofort verloren */
    if (D.spiel.art === 'null' && g === D.allein) break;
  }
  if (D.spiel.art === 'ramsch') D.augen[aus] += R.augen(D.skat);   // Skat an den letzten Stich
}

/* ---------- Abrechnung ---------- */
function abrechnen() {
  const zeile = { nr: liste.zeilen.length + 1, allein: D.allein, spiel: R.spielname(D.spiel), art: D.spiel.art };
  let text, titel, klasse;
  if (D.spiel.art === 'ramsch') {
    const r = R.abrechnenRamsch({ augenJe: D.augen, sticheJe: D.stiche });
    if (D.bock) r.punkte = r.punkte.map((v) => v * 2);
    zeile.punkte = R.listenPunkte({ ramsch: r });
    zeile.wert = 0; zeile.gewonnen = null;
    const verl = r.verlierer.map((v) => NAMEN[v]).join(' und ');
    titel = r.durchmarsch >= 0 ? `Durchmarsch von ${DATIV[r.durchmarsch]}!` : r.verlierer.length === 1 && r.verlierer[0] === 0 ? 'Ramsch: Du hast die meisten Augen' : `Ramsch: ${verl} ${r.verlierer.length > 1 ? 'haben' : 'hat'} die meisten Augen`;
    klasse = r.verlierer.includes(0) ? 'verloren' : 'gewonnen';
    text = `Augen: Du ${D.augen[0]} · Lisa ${D.augen[1]} · Max ${D.augen[2]}${r.jungfrauen ? ` · ${r.jungfrauen === 1 ? 'eine Jungfrau' : 'zwei Jungfrauen'} (×${2 ** r.jungfrauen})` : ''}${D.bock ? ' · Bock × 2' : ''}`;
    zeile.erg = { titel, text };
  } else {
    const augenAllein = D.augen[D.allein] + (D.spiel.art === 'null' ? 0 : R.augen(D.skat));
    const e = R.verdoppeln(R.abrechnen({ spiel: D.spiel, reizwert: D.reizwert, karten12: D.karten12 || [...D.hand[D.allein]], augenAllein, sticheAllein: D.stiche[D.allein] }),
      { kontra: D.kontra, bock: D.bock ? 1 : 0 });
    zeile.augenAllein = augenAllein;
    zeile.punkte = R.listenPunkte({ alleinspieler: D.allein, ergebnis: e });
    zeile.wert = e.wert; zeile.gewonnen = e.gewonnen;
    const wer = D.allein === 0 ? 'Du hast' : `${NAMEN[D.allein]} hat`;
    titel = `${wer} ${R.spielname(D.spiel)} ${e.gewonnen ? 'gewonnen' : 'verloren'}${e.ueberreizt ? ' (überreizt)' : ''}`;
    klasse = (D.allein === 0) === e.gewonnen ? 'gewonnen' : 'verloren';
    text = D.spiel.art === 'null'
      ? `Null: ${D.stiche[D.allein] ? 'ein Stich – verloren' : 'kein Stich – gewonnen'} · Wert ${e.wert}${e.faktor > 1 ? ` (${e.faktorText})` : ''}`
      : `${e.faktorText} = ${e.wert} · Augen ${augenAllein} : ${120 - augenAllein}`;
    zeile.erg = { titel, text };
  }
  zeile.skat = [...D.skat];
  zeile.kontra = D.kontra; zeile.bock = D.bock;
  /* Bockrunde: dieses Spiel verbraucht eins, Kontra/Re, 60:60 oder Grand Hand lösen 3 neue aus */
  if (D.bock) liste.bock = Math.max(0, liste.bock - 1);
  if (einstellungen.bock) {
    const ausloeser = R.bockAusloeser({ spiel: D.spiel, kontra: D.kontra, augenAllein: zeile.augenAllein });
    if (ausloeser.length) { liste.bock += R.BOCKSPIELE; zeile.bockNeu = ausloeser; }
  }
  liste.zeilen.push(zeile);
  for (let p = 0; p < 3; p++) liste.summe[p] += zeile.punkte[p];
  liste.geber = (liste.geber + 1) % 3;
  const meldung = niveauNachSpiel(zeile);
  speichern();
  return { zeile, klasse, meldung };
}
function zeigeErgebnis({ zeile, klasse, meldung }) {
  $('spielinfo').innerHTML = '';
  $('erg-titel').textContent = zeile.erg.titel;
  $('erg-titel').className = `ergebnis-titel ${klasse}`;
  $('erg-spiel').textContent = zeile.erg.text;
  $('erg-augen').textContent = meldung || `Lisa und Max: ${sterne()} ${NIVEAU_NAME[stufe()]}`;
  $('erg-augen').className = `ergebnis-zeile niveau${meldung ? ' neu' : ''}`;
  $('erg-bock').innerHTML = zeile.bockNeu ? `🐐 <b>Bockrunde!</b> (${zeile.bockNeu.join(', ')}) – die nächsten ${liste.bock} Spiele zählen doppelt.` : '';
  $('erg-bock').hidden = !zeile.bockNeu;
  $('erg-skat').innerHTML = `Skat: <span class="mini-skat">${zeile.skat.map((k) => karteEl(k).outerHTML).join('')}</span>`;
  $('erg-punkte').innerHTML = [0, 1, 2].map((p) => {
    const v = zeile.punkte[p];
    return `<span class="${v > 0 ? 'plus' : v < 0 ? 'minus' : ''}">${NAMEN[p]} ${v > 0 ? '+' : ''}${v}</span>`;
  }).join('');
  const letztes = liste.zeilen.length >= SPIELE;
  $('erg-weiter').textContent = letztes ? '🏁 Liste abschließen' : '▶ Nächstes Spiel';
  if (zeile.bockNeu) E.ansage('<span class="sym">🐐</span><b>Bockrunde!</b><small>3 Spiele zählen doppelt</small>');
  if (klasse === 'gewonnen') { sound.gewonnen(); E.konfetti(zeile.allein === 0 ? 70 : 35); } else sound.falsch();
  if (meldung && E.bewegung()) { $('niveau').classList.remove('blitz'); void $('niveau').offsetWidth; $('niveau').classList.add('blitz'); }
  kit.show('ergebnis');
}
function listenTabelle(el) {
  const kopf = `<thead><tr><th>#</th><th>Spiel</th><th>Du</th><th>Lisa</th><th>Max</th></tr></thead>`;
  const zeilen = liste.zeilen.map((z) => `<tr><td>${z.nr}</td><td>${z.allein >= 0 ? `${['🙂', '👩‍🦰', '🧔'][z.allein]} ` : ''}${z.bock ? '🐐 ' : ''}${z.spiel}${z.kontra ? ` <b class="kontra-mark">${z.kontra === 2 ? 'Re' : 'K'}</b>` : ''}${z.wert ? ` ${z.wert}` : ''}${z.gewonnen === false ? ' ✗' : ''}</td>${z.punkte.map((v, p) => `<td class="${p === 0 ? 'ich' : ''}">${v || ''}</td>`).join('')}</tr>`).join('');
  el.innerHTML = `${kopf}<tbody>${zeilen || '<tr><td colspan="5">Noch kein Spiel</td></tr>'}</tbody><tfoot><tr><td></td><td>Summe</td>${liste.summe.map((v, p) => `<td class="${p === 0 ? 'ich' : ''}">${v}</td>`).join('')}</tr></tfoot>`;
}
let listeZurueck = 'ergebnis';
/* aus dem Pause-Fenster: Liste ansehen, „Zurück“ führt ins laufende Spiel */
function zeigeListe() {
  if (!liste) return;
  listenTabelle($('liste-tabelle'));
  listeZurueck = document.querySelector('[data-screen="ergebnis"]').hidden ? null : 'ergebnis';
  kit.show('liste');
}

/* ---------- eine Liste ---------- */
let laeuft = false;
async function spieleListe() {
  if (laeuft) return;
  laeuft = true;
  kit.show(null);
  kit.setState('play');
  zeichneStand();
  while (liste.zeilen.length < SPIELE) {
    neuesSpiel();
    $('mitte').querySelectorAll('.slot').forEach((s) => s.remove());
    zeichneHand(); zeichneSitze(); zeigeSkat(false); zeigeSpielinfo(); zeichneStand();
    await warte(Math.max(500, austeilen()));
    await reizen();
    if (D.allein < 0) {
      D.spiel = { art: 'ramsch' };
      kit.toast('Alle haben gepasst – Ramsch!', 2200);
      E.ansage(`${symbolText(D.spiel)}<b>Ramsch</b><small>jeder für sich</small>`);
      await warte(E.bewegung() ? 1450 : 900);   // Ansage ausklingen lassen
    } else {
      await alleinspielerEntscheidet();
      zeigeSpielinfo();
      blase(D.allein, R.spielname(D.spiel), 2000);
      E.ansage(`${symbolText(D.spiel)}<b>${R.spielname(D.spiel)}</b><small>${D.allein === 0 ? 'Du spielst' : `${NAMEN[D.allein]} spielt`}</small>`);
      await warte(E.bewegung() ? 1450 : 700);
      await kontraRe();
    }
    zeichneHand();
    await spielen();
    const erg = abrechnen();
    zeichneStand();
    zeigeErgebnis(erg);
    await new Promise((r) => { weiterNachErgebnis = r; });
    if (TEST().stopNach != null && liste.zeilen.length >= TEST().stopNach) { laeuft = false; return; }
  }
  laeuft = false;
  listeBeenden();
}
let weiterNachErgebnis = null;

function listeBeenden() {
  const summe = liste.summe[0];
  const sekunden = Math.max(1, Math.round((Date.now() - liste.start) / 1000));
  storage.saveScore({ points: Math.max(0, summe), seconds: sekunden });
  const platz = 1 + liste.summe.filter((v, p) => p > 0 && v > summe).length;
  $('ende-bild').textContent = platz === 1 ? '🏆' : platz === 2 ? '🥈' : '🃏';
  $('ende-titel').textContent = platz === 1 ? 'Du hast die Liste gewonnen!' : `Platz ${platz}`;
  $('ende-text').textContent = `Deine Liste: ${summe} Punkte${summe < 0 ? ' (für die Bestenliste zählt 0)' : ''}.`;
  listenTabelle($('ende-tabelle'));
  const rekordVorher = rekord;
  $('ende-rekord').innerHTML = summe > rekordVorher && summe > 0 ? '<b>🎉 Neuer Rekord!</b>' : rekordVorher ? `Dein Rekord: ${rekordVorher}` : '';
  if (summe > rekord) rekord = summe;
  /* ganze Liste: Platz 1 → stärker, Platz 3 → leichter */
  const meldung = niveauAnpassen(platz === 1 ? 0.4 : platz === 3 ? -0.4 : 0);
  $('ende-niveau').textContent = meldung || `Lisa und Max: ${sterne()} ${NIVEAU_NAME[stufe()]}`;
  liste = null;
  speichern();
  kit.setState('end');
  kit.show('ende');
  if (platz === 1) E.konfetti(120);
  $('hud').hidden = true; $('spielinfo').innerHTML = ''; panelZu();
}

/* ---------- Start ---------- */
let rekord = 0;
async function zeigeStart() {
  kit.setState('menu');
  kit.show('start');
  $('hud').hidden = true;
  $('weiter-knopf').hidden = !liste;
  if (liste) $('weiter-knopf').textContent = `▶ Liste fortsetzen (Spiel ${liste.zeilen.length + 1}/${SPIELE})`;
  try { rekord = (await storage.getScores()).reduce((m, s) => Math.max(m, s.points || 0), 0); } catch { rekord = 0; }
  $('rekord').textContent = rekord ? `🏆 Dein Rekord: ${rekord} Punkte` : '';
  $('opt-kontra').checked = einstellungen.kontra;
  $('opt-bock').checked = einstellungen.bock;
  $('start-niveau').innerHTML = `Lisa und Max: <b class="sterne">${sterne()}</b> ${NIVEAU_NAME[stufe()]}<br><span class="gt-small">Sie passen sich deinem Spiel an.</span>`;
}
function neueListe() {
  liste = { nr: 1, geber: 2, zeilen: [], summe: [0, 0, 0], start: Date.now(), bock: 0 };   // Geber Max: du bist im ersten Spiel Vorhand
  speichern();
  spieleListe();
}
const knopf = (sel, fn) => document.querySelectorAll(sel).forEach((b) => b.addEventListener('click', fn));
knopf('[data-action="neu"]', neueListe);
knopf('[data-action="weiter"]', () => { if (liste) { liste.start = Date.now() - 1000; spieleListe(); } });
knopf('[data-action="regeln"]', () => kit.show('regeln'));
knopf('[data-action="spieler"]', spielerFenster);
for (const k of ['kontra', 'bock']) $(`opt-${k}`).addEventListener('change', (ev) => { einstellungen[k] = ev.target.checked; speichern(); });
knopf('[data-action="zurueck"]', zeigeStart);
knopf('[data-action="naechstes"]', () => { kit.show(null); if (weiterNachErgebnis) { const r = weiterNachErgebnis; weiterNachErgebnis = null; r(); } });
knopf('[data-action="liste"]', () => { listenTabelle($('liste-tabelle')); listeZurueck = 'ergebnis'; kit.show('liste'); });
knopf('[data-action="liste-zu"]', () => kit.show(listeZurueck || null));
addEventListener('resize', () => { if (D) zeichneHand(); });

/* Austeilen: Pakete 3 – Skat – 4 – 3, beginnend bei Vorhand; die Karten fliegen vom Geber */
function austeilen() {
  const karten = [[...$('hand').children], [...$('sitz1').querySelectorAll('.rueckseiten .karte')], [...$('sitz2').querySelectorAll('.rueckseiten .karte')]];
  const reihe = [D.vh, D.mh, D.hh];
  const packen = [];
  [[0, 3], [3, 7], [7, 10]].forEach(([a, b], i) => {
    packen.push(reihe.flatMap((p) => karten[p].slice(a, b)));
    if (i === 0) packen.push([...$('skat').children]);
  });
  return E.austeilen(D.geber === 0 ? $('thomas') : $(`sitz${D.geber}`).querySelector('.avatar'), packen, ton.karte);
}

/* Staub im Lampenlicht */
E.staub($('tisch'));

/* Figuren: der eigene Spieler von hinten, Lisa und Max als Brustbild */
/* Der Account-Name (Benutzername aus der App) steht im Tattoo-Stil auf dem Rücken, erster Buchstabe groß */
let kontoName = '';
const figurMitName = (sp) => ({ ...sp, name: kontoName });
function zeigeSpieler() { $('thomas').innerHTML = rueckenSvg(figurMitName(spieler)); }
storage.getPlayer().then((n) => {
  kontoName = String(n || '').trim().replace(/^./, (c) => c.toLocaleUpperCase('de'));
  zeigeSpieler();
  if (!$('spieler-vorschau').closest('[hidden]')) zeichneAuswahl();
});
zeigeSpieler();

/* Fenster „Dein Spieler“: Figur und Farbe des Oberteils, große Vorschau von hinten */
function spielerFenster() {
  zeichneAuswahl();
  kit.show('spieler');
}
function zeichneAuswahl() {
  $('spieler-vorschau').innerHTML = rueckenSvg(figurMitName(spieler), 'vg');
  $('figuren').innerHTML = FIGUREN.map((f, i) => `<button type="button" class="wahl figur${f.id === spieler.figur ? ' an' : ''}" data-figur-wahl="${f.id}" aria-pressed="${f.id === spieler.figur}" aria-label="${f.name}">${rueckenSvg({ ...spieler, figur: f.id, name: '' }, `v${i}`)}</button>`).join('');
  $('farben').innerHTML = Object.entries(OBERTEIL).map(([id, o]) => `<button type="button" class="wahl farbe${id === spieler.farbe ? ' an' : ''}" data-farbe-wahl="${id}" aria-pressed="${id === spieler.farbe}" aria-label="Oberteil ${o.name}" style="--f1:${o.farben[0]};--f2:${o.farben[1]}"></button>`).join('');
}
$('figuren').addEventListener('click', (ev) => { const b = ev.target.closest('[data-figur-wahl]'); if (b) { spieler.figur = b.dataset.figurWahl; zeichneAuswahl(); sound.beep(660, 0.05); } });
$('farben').addEventListener('click', (ev) => { const b = ev.target.closest('[data-farbe-wahl]'); if (b) { spieler.farbe = b.dataset.farbeWahl; zeichneAuswahl(); sound.beep(720, 0.05); } });
$('spieler-form').addEventListener('submit', (ev) => { ev.preventDefault(); spielerFertig(); });
function spielerFertig() { speichern(); zeigeSpieler(); zeigeStart(); }
document.querySelectorAll('[data-figur]').forEach((a) => { a.innerHTML = gesichtSvg(a.dataset.figur); });

/* Weihnachten: nur im Dezember (Mützen, Eiskristalle, Schnee, Lichterkette, festliche Karten) */
function weihnachten(an) {
  setzeThema(an ? 'weihnachten' : '');
  E.setzeFestlich(an);
  if (an) W.weihnachtAn($('tisch')); else W.weihnachtAus();
  $('start-karten').innerHTML = '';
  for (const k of ['cB', 'sB', 'hB', 'dB']) $('start-karten').appendChild(karteEl(k));
  if (D) { zeichneHand(); zeichneSitze(); }
}
weihnachten(W.istDezember());

/* Fächer auf dem Start-Bildschirm: die vier Buben */

/* ---------- Zugang für den Durchspiel-Test (tools/spieltests/skat.js) ---------- */
window.SPIEL = {
  schnell: false, auto: false, seed: null, stopNach: null, stiche: null, naechsteHand: null,
  regeln: R, ki: KI, weihnachten,
  state: () => ({
    liste: liste && { spiele: liste.zeilen.length, summe: [...liste.summe], zeilen: liste.zeilen.map((z) => ({ ...z })) },
    spiel: D && D.spiel, allein: D ? D.allein : -1, reizwert: D ? D.reizwert : 0, hand: D ? [...D.hand[0]] : [], stich: D ? D.stich.map((s) => ({ ...s })) : [],
    stiche: D ? [...D.stiche] : [], augen: D ? [...D.augen] : [], amZug: D ? D.amZug : -1, wartetAufKarte: !!handKlick && !auswahl, drueckt: !!auswahl,
    panel: $('aktion').hidden ? '' : $('aktion').textContent,
    niveau, kontra: D ? D.kontra : 0, bock: liste ? liste.bock : 0, einstellungen: { ...einstellungen }, spieler: { ...spieler },
  }),
};

zeigeStart();
