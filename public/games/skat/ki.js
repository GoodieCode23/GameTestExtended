/* Skat – die Computer-Spieler: reizen, Skat drücken, Spiel wählen, Karten spielen.
   Spielstärke: ordentlicher Hobbyspieler – zählt Trümpfe und Spitzen, merkt sich gespielte Karten und Fehlfarben,
   zieht als Alleinspieler Trumpf, schmiert dem Partner, wirft Wertloses ab, spielt Null und Ramsch passend.

   bewerten(hand10, niveau)           → { spiel, maxReiz } – bestes Spiel ohne Skat (maxReiz 0 = passen)
   nachSkat(hand12, reizwert)         → { spiel, druecken: [2 Karten] }
   kontraSagen(hand10, spiel, niveau) → true/false (Gegenspieler) · reSagen(hand10, spiel) → true/false (Alleinspieler)
   karteWaehlen(ctx)                  → Karte; ctx = { ich, hand, stich, spiel, allein, gespielt:Set, fehl:[Set×3], skat:[],
                                         niveau?: 1…5, rnd?: () => 0…1, salz?: Zahl }

   Spielstärke (niveau, Kommazahl 1…5, ohne Angabe 5 = volle Stärke):
   1 = Anfänger: vergisst viele gespielte Karten und Fehlfarben, legt öfter eine zufällige erlaubte Karte,
       reizt mutiger und verliert diese Spiele öfter. 5 = alles wie oben beschrieben.
   Was vergessen wird, hängt von salz ab (fest für ein Spiel) – so bleibt das Gedächtnis innerhalb eines Spiels stimmig. */
import { FARBEN, AUGEN, augen, wert, farbe, istTrumpf, bedienfarbe, staerke, erlaubt, stichGewinner, spitzen, grundwert, spielwert, nullwert } from './regeln.js';

const BUBEN = ['cB', 'sB', 'hB', 'dB'];
const BUBENWERT = { cB: 1.5, sB: 1.25, hB: 1, dB: 1 };
const SCHWELLE = { farbe: 5.6, grand: 5.6 };   // per Simulation: ≈ 6 % Ramsch, Alleinspieler gewinnen ≈ 80 %

/* ---------- Blatt bewerten ---------- */
function staerkeFarbe(hand, t) {
  const buben = hand.filter((k) => wert(k) === 'B');
  const trumpf = hand.filter((k) => wert(k) === 'B' || farbe(k) === t);
  let s = buben.reduce((x, k) => x + BUBENWERT[k], 0);
  for (const k of trumpf) if (wert(k) !== 'B') s += wert(k) === 'A' ? 1.1 : wert(k) === 'Z' ? 0.9 : 0.6;
  for (const g of FARBEN) {
    if (g === t) continue;
    const fk = hand.filter((k) => farbe(k) === g && wert(k) !== 'B');
    if (!fk.length) { s += trumpf.length >= 5 ? 0.45 : 0.2; continue; }
    if (fk.some((k) => wert(k) === 'A')) s += 1.0 + (fk.some((k) => wert(k) === 'Z') ? 0.8 : 0);
    else if (fk.some((k) => wert(k) === 'Z') && fk.length >= 2) s += 0.35;
    if (fk.length >= 3 && !fk.some((k) => wert(k) === 'A')) s -= 0.3;   // lange Farbe ohne Ass: Verlierer
  }
  return { s, n: trumpf.length };
}
function staerkeGrand(hand) {
  const buben = hand.filter((k) => wert(k) === 'B');
  let s = buben.reduce((x, k) => x + BUBENWERT[k] * 1.25, 0);
  for (const g of FARBEN) {
    const fk = hand.filter((k) => farbe(k) === g && wert(k) !== 'B');
    const a = fk.some((k) => wert(k) === 'A'), z = fk.some((k) => wert(k) === 'Z');
    if (a) s += 1.3 + (z ? 1.0 : 0) + (a && z ? Math.max(0, fk.length - 2) * 0.45 : 0);
    else if (z && fk.length >= 2) s += 0.3;
    else if (fk.length >= 2) s -= 0.4 * (fk.length - 1);
  }
  return { s, n: buben.length };
}
/* Null: wie viele Karten sind „gefährlich“ (zu hoch, ohne genug niedrige darunter)? */
function nullGefahr(hand) {
  let g = 0;
  for (const f of FARBEN) {
    const ränge = hand.filter((k) => farbe(k) === f).map((k) => staerke(k, { art: 'null' })).sort((a, b) => a - b);
    ränge.forEach((r, i) => { g += Math.max(0, r - 2 * i - 1); });
  }
  return g;
}

/* alle Spiele mit Stärke und Wert; karten = 10 (ohne Skat) oder 12 Karten (für Spitzen) */
function kandidaten(hand, spitzenKarten = hand, v = 0) {
  const out = [];
  for (const t of FARBEN) {
    const spiel = { art: 'farbe', trumpf: t };
    const { s, n } = staerkeFarbe(hand, t);
    const ok = (n >= 4 && s >= SCHWELLE.farbe + v) || (n >= 5 && s >= SCHWELLE.farbe + v - 0.6);
    out.push({ spiel, s: s - SCHWELLE.farbe, ok, wert: spielwert(spiel, spitzen(spitzenKarten, spiel).n) });
  }
  {
    const spiel = { art: 'grand' };
    const { s, n } = staerkeGrand(hand);
    const ok = (n >= 2 && hand.includes('cB') && s >= SCHWELLE.grand + v) || (n >= 3 && s >= SCHWELLE.grand + v - 0.8);
    out.push({ spiel, s: s - SCHWELLE.grand, ok, wert: spielwert(spiel, spitzen(spitzenKarten, spiel).n) });
  }
  {
    const g = nullGefahr(hand);
    const spiel = { art: 'null' };
    out.push({ spiel, s: 1.5 - g, ok: g === 0, wert: nullwert(spiel) });
  }
  return out;
}

/* 0 (Anfänger) … 1 (volle Stärke) */
export const anteil = (niveau = 5) => Math.min(1, Math.max(0, (niveau - 1) / 4));
/* geringe Stärke reizt mutiger (auch knappe Blätter) – und verliert diese Spiele öfter */
const vorsicht = (niveau) => -0.45 * (1 - anteil(niveau));

export function bewerten(hand10, niveau = 5) {
  const v = vorsicht(niveau);
  const ok = kandidaten(hand10, hand10, v).filter((k) => k.ok);
  if (!ok.length) return { spiel: null, maxReiz: 0 };
  /* das sicherste Spiel; sein Wert ist das höchste Reizgebot (bei „ohne“ kann der Skat den Wert ändern – kleine Reserve) */
  ok.sort((a, b) => b.s - a.s);
  return { spiel: ok[0].spiel, maxReiz: ok[0].wert };
}

/* Kontra: als Gegenspieler mit vielen Trümpfen gegen das angesagte Spiel (nie gegen Null).
   Per Simulation (20 000 Spiele): mit 5 Trümpfen verliert der Alleinspieler etwa jedes zweite Spiel, mit 4 Trümpfen
   und 2 Assen etwa jedes dritte, mit weniger kaum. Geringe Stärke sagt schon mit 4 Trümpfen und einem Ass Kontra. */
export function kontraSagen(hand10, spiel, niveau = 5) {
  if (!spiel || spiel.art === 'null' || spiel.art === 'ramsch') return false;
  const t = hand10.filter((k) => istTrumpf(k, spiel)).length;
  const asse = hand10.filter((k) => wert(k) === 'A' && !istTrumpf(k, spiel)).length;
  return t >= 5 || (t === 4 && asse >= (anteil(niveau) < 0.5 ? 1 : 2));
}
/* Re: der Alleinspieler antwortet auf Kontra, wenn sein Blatt deutlich stärker ist als nötig */
export function reSagen(hand10, spiel) {
  if (!spiel || spiel.art === 'null' || spiel.art === 'ramsch') return false;
  const s = spiel.art === 'grand' ? staerkeGrand(hand10).s - SCHWELLE.grand : staerkeFarbe(hand10, spiel.trumpf).s - SCHWELLE.farbe;
  return s >= 2.2;
}

/* Skat drücken: für jedes Spiel das beste Kartenpaar (alle Paare ausprobieren), dann das beste Spiel ≥ Reizwert */
export function nachSkat(hand12, reizwert) {
  let best = null;
  for (const k of kandidaten(hand12)) {
    const spiel = k.spiel;
    let paar = null, paarS = -Infinity;
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
      const a = hand12[i], b = hand12[j];
      if (spiel.art !== 'null' && (istTrumpf(a, spiel) || istTrumpf(b, spiel))) continue;
      const rest = hand12.filter((_, x) => x !== i && x !== j);
      let s;
      if (spiel.art === 'null') s = -nullGefahr(rest);
      else {
        const e = spiel.art === 'grand' ? staerkeGrand(rest).s : staerkeFarbe(rest, spiel.trumpf).s;
        s = e + (AUGEN[wert(a)] + AUGEN[wert(b)]) * 0.04;   // Augen im Skat zählen für den Alleinspieler
      }
      if (s > paarS) { paarS = s; paar = [a, b]; }
    }
    if (!paar) continue;
    const rest = hand12.filter((x) => !paar.includes(x));
    const e = kandidaten(rest, hand12).find((x) => x.spiel.art === spiel.art && x.spiel.trumpf === spiel.trumpf);
    const w = spiel.art === 'null' ? nullwert(spiel) : spielwert(spiel, spitzen(hand12, spiel).n);
    const kandidat = { spiel, druecken: paar, s: e.s, ok: e.ok, wert: w, reicht: w >= reizwert };
    const rang = (x) => (x.reicht ? 100 : 0) + (x.ok ? 10 : 0) + x.s;
    if (!best || rang(kandidat) > rang(best)) best = kandidat;
  }
  return { spiel: best.spiel, druecken: best.druecken };
}

/* ---------- Karten spielen ---------- */
const team = (ctx, a, b) => ctx.allein >= 0 && a !== ctx.allein && b !== ctx.allein;
const nachMir = (ctx) => (ctx.stich.length === 0 ? [1, 2] : ctx.stich.length === 1 ? [1] : []).map((d) => (ctx.ich + d) % 3);
/* höchste noch nicht gespielte Karte ihrer Bedienfarbe (außer meinen eigenen)? */
function hoechsteDraussen(k, ctx) {
  const fb = bedienfarbe(k, ctx.spiel);
  for (const f of FARBEN) for (const w of ['7', '8', '9', 'Z', 'B', 'D', 'K', 'A']) {
    const x = f + w;
    if (x === k || ctx.hand.includes(x) || ctx.gespielt.has(x) || (ctx.skat || []).includes(x)) continue;
    if (bedienfarbe(x, ctx.spiel) === fb && staerke(x, ctx.spiel) > staerke(k, ctx.spiel)) return false;
  }
  return true;
}
const niedrigste = (karten, spiel) => [...karten].sort((a, b) => AUGEN[wert(a)] - AUGEN[wert(b)] || staerke(a, spiel) - staerke(b, spiel) || (istTrumpf(a, spiel) ? 1 : 0) - (istTrumpf(b, spiel) ? 1 : 0))[0];
const hoechsteAugen = (karten, spiel) => [...karten].sort((a, b) => AUGEN[wert(b)] - AUGEN[wert(a)] || (wert(a) === 'B' ? 1 : 0) - (wert(b) === 'B' ? 1 : 0) || staerke(a, spiel) - staerke(b, spiel))[0];
const gewinnt = (ctx, k) => stichGewinner([...ctx.stich, { spieler: ctx.ich, karte: k }], ctx.spiel).spieler === ctx.ich;
const trumpfDraussen = (ctx) => {
  const alle = [];
  for (const f of FARBEN) for (const w of ['7', '8', '9', 'Z', 'B', 'D', 'K', 'A']) alle.push(f + w);
  return alle.filter((x) => istTrumpf(x, ctx.spiel) && !ctx.hand.includes(x) && !ctx.gespielt.has(x) && !(ctx.skat || []).includes(x)).length;
};

/* Pseudo-Zufall aus Text (für das Vergessen: fest je Karte, Spieler und Spiel) */
function streu(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
/* geringere Stärke: Gedächtnis lückenhaft */
function vergesslich(ctx) {
  const f = anteil(ctx.niveau);
  if (f >= 1) return ctx;
  const merk = 0.3 + 0.7 * f;                   // Anteil der gespielten Karten, die gemerkt werden
  const salz = `${ctx.salz || 0}:${ctx.ich}:`;
  const gespielt = new Set([...ctx.gespielt].filter((k) => ctx.stich.some((s) => s.karte === k) || streu(salz + k) < merk));
  const fehl = ctx.fehl.map((m, p) => new Set([...m].filter((g) => streu(`${salz}f${p}${g}`) < f * 1.2)));
  return { ...ctx, gespielt, fehl };
}
/* Wahrscheinlichkeit für eine zufällige erlaubte Karte */
export const fehlerQuote = (niveau = 5) => 0.5 * (1 - anteil(niveau)) ** 1.3;

export function karteWaehlen(ctx) {
  const legal = erlaubt(ctx.hand, ctx.stich, ctx.spiel);
  if (legal.length === 1) return legal[0];
  if (ctx.niveau != null && anteil(ctx.niveau) < 1) {
    const rnd = ctx.rnd || Math.random;
    if (rnd() < fehlerQuote(ctx.niveau)) return legal[Math.floor(rnd() * legal.length)];
    ctx = vergesslich(ctx);
  }
  if (ctx.spiel.art === 'null') return nullKarte(ctx, legal);
  if (ctx.spiel.art === 'ramsch') return ramschKarte(ctx, legal);
  return ctx.stich.length ? zugeben(ctx, legal) : ausspielen(ctx, legal);
}

function ausspielen(ctx, legal) {
  const { spiel } = ctx;
  const trumpf = legal.filter((k) => istTrumpf(k, spiel));
  const seite = legal.filter((k) => !istTrumpf(k, spiel));
  if (ctx.ich === ctx.allein) {
    /* Trumpf ziehen, solange die Gegner noch welchen haben */
    if (trumpf.length && trumpfDraussen(ctx) > 0) {
      const sicher = trumpf.filter((k) => hoechsteDraussen(k, ctx)).sort((a, b) => staerke(b, spiel) - staerke(a, spiel));
      if (sicher.length) return sicher[0];
      if (trumpf.length >= 3) return [...trumpf].sort((a, b) => staerke(a, spiel) - staerke(b, spiel))[0];
    }
    const sichere = seite.filter((k) => hoechsteDraussen(k, ctx));
    if (sichere.length) return hoechsteAugen(sichere, spiel);
    if (seite.length) return niedrigste(seite, spiel);
    return niedrigste(trumpf, spiel);
  }
  /* Gegenspieler: Asse und blanke Zehnen in Farben, die der Alleinspieler noch bedienen muss */
  const allFehl = ctx.fehl[ctx.allein] || new Set();
  const sichere = seite.filter((k) => hoechsteDraussen(k, ctx) && !allFehl.has(farbe(k)));
  if (sichere.length) return hoechsteAugen(sichere, spiel);
  /* „Kurzer Weg, lange Farbe – langer Weg, kurze Farbe“: sitzt der Alleinspieler direkt hinter mir, die lange Farbe */
  const direktDahinter = (ctx.ich + 1) % 3 === ctx.allein;
  const farben = {};
  for (const k of seite) (farben[farbe(k)] = farben[farbe(k)] || []).push(k);
  const liste = Object.values(farben).sort((a, b) => (direktDahinter ? b.length - a.length : a.length - b.length));
  if (liste.length) return niedrigste(liste[0], spiel);
  return niedrigste(trumpf, spiel);
}

function zugeben(ctx, legal) {
  const { spiel, stich } = ctx;
  const vorne = stichGewinner(stich, spiel);
  const meins = team(ctx, ctx.ich, vorne.spieler);
  const gewinner = legal.filter((k) => gewinnt(ctx, k)).sort((a, b) => staerke(a, spiel) - staerke(b, spiel) || AUGEN[wert(a)] - AUGEN[wert(b)]);
  const imStich = augen(stich.map((s) => s.karte));
  const letzter = stich.length === 2;
  if (letzter) {
    if (meins) return hoechsteAugen(legal.filter((k) => wert(k) !== 'B') .length ? legal.filter((k) => wert(k) !== 'B') : legal, spiel);   // schmieren
    if (gewinner.length) {
      const k = gewinner.find((x) => wert(x) !== 'B') || gewinner[0];
      if (imStich >= 3 || wert(k) !== 'B' || ctx.ich === ctx.allein) return k;
    }
    return niedrigste(legal, spiel);
  }
  /* an zweiter Stelle: hinter mir sitzt noch einer */
  const dahinter = nachMir(ctx)[0];
  if (meins) {
    /* Partner liegt vorn: steht seine Karte sicher, Augen dazu, sonst klein bleiben */
    if (hoechsteDraussen(vorne.karte, ctx) && !(ctx.fehl[dahinter] || new Set()).has(bedienfarbe(vorne.karte, spiel))) return hoechsteAugen(legal.filter((k) => wert(k) !== 'B').length ? legal.filter((k) => wert(k) !== 'B') : legal, spiel);
    return niedrigste(legal, spiel);
  }
  const sicher = gewinner.filter((k) => hoechsteDraussen(k, ctx));
  if (sicher.length) return sicher[0];
  if (gewinner.length && imStich >= 10) return gewinner[0];
  return niedrigste(legal, spiel);
}

/* Null: der Alleinspieler bleibt drunter, die Gegner versuchen, ihm einen Stich anzuhängen */
function nullKarte(ctx, legal) {
  const { spiel, stich } = ctx;
  const auf = (a, b) => staerke(a, spiel) - staerke(b, spiel);
  if (ctx.ich === ctx.allein) {
    if (!stich.length) return [...legal].sort(auf)[0];
    const vorne = stichGewinner(stich, spiel);
    const drunter = legal.filter((k) => !gewinnt(ctx, k)).sort(auf);
    if (drunter.length) return drunter[drunter.length - 1];   // die höchste, die noch verliert
    return [...legal].sort(auf)[0];
  }
  const allSchon = stich.find((s) => s.spieler === ctx.allein);
  if (!stich.length) return [...legal].sort(auf)[0];
  if (allSchon && stichGewinner(stich, spiel).spieler === ctx.allein) {
    const drunter = legal.filter((k) => !gewinnt(ctx, k)).sort(auf);
    return drunter.length ? drunter[drunter.length - 1] : [...legal].sort(auf)[0];
  }
  return [...legal].sort(auf)[0];
}

/* Ramsch: möglichst wenig Augen und Stiche – drunter bleiben, Volle in fremde Stiche werfen */
function ramschKarte(ctx, legal) {
  const { spiel, stich } = ctx;
  if (!stich.length) {
    const ohneBuben = legal.filter((k) => wert(k) !== 'B');
    return [...(ohneBuben.length ? ohneBuben : legal)].sort((a, b) => staerke(a, spiel) - staerke(b, spiel))[0];
  }
  const drunter = legal.filter((k) => !gewinnt(ctx, k));
  if (drunter.length) return hoechsteAugen(drunter, spiel);
  /* muss stechen: als Letzter mit der höchsten (wird sie los), sonst mit der niedrigsten */
  const s = [...legal].sort((a, b) => staerke(a, spiel) - staerke(b, spiel));
  return stich.length === 2 ? s[s.length - 1] : s[0];
}
