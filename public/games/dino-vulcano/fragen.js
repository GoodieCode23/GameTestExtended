/* Dino Vulcano – Quizfragen aus den Steckbriefen (dinos.js). Je Dino 3 Fragen in wechselnden Formaten.

   baueQuiz(d, alle, { bild, schatten, zuletzt }) → [{ typ, t, sprich, antworten: [{ text, icon, bild }], r, e, bildFrage? }]
     bild(d) / schatten(d)  liefern ein Bild (data-URL) des Dino-Modells bzw. seines Schattens
     zuletzt                Fragetypen des letzten Quiz – die kommen möglichst nicht gleich wieder

   Ablauf im Spiel: Frage 1 → Lernkarte → Frage 2 → kartenFrage(d) (Antwort steht auf der Karte).

   Formate: name (Bild, 3 Namen) · essen (Bildsymbole) · zeit (Zeitleiste Trias – Jura – Kreide) · groesse (Auto / Bus /
   zwei Busse) · gewicht (Elefant) · tempo (schnell / langsam) · wahr (wahr oder falsch) · schatten (3 Schatten).
   Größe und Gewicht werden nur gefragt, wenn der Wert klar in eine Klasse fällt (sonst wäre die Antwort Ansichtssache). */
import { ZEITALTER } from './dinos.js';

export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const zahl = (n) => String(n).replace('.', ',');

/* Größenklassen: ein Auto ist etwa 4 m lang, ein Bus etwa 12 m */
export function groessenKlasse(d) {
  if (d.laenge < 3.5) return 'klein';
  if (d.laenge >= 8.5 && d.laenge <= 15) return 'bus';
  if (d.laenge >= 20) return 'zweibusse';
  return null;
}
const GROESSE = {
  klein: { text: 'kürzer als ein Auto', icon: '🚗' },
  bus: { text: 'ungefähr so lang wie ein Bus', icon: '🚌' },
  zweibusse: { text: 'so lang wie zwei Busse', icon: '🚌🚌' },
};
/* Elefant: etwa 6 Tonnen. Nur fragen, wenn klar leichter (unter 3 t) oder klar schwerer (über 12 t) */
export function gewichtsKlasse(d) {
  if (d.gewicht == null) return null;
  if (d.gewicht < 3000) return 'leichter';
  if (d.gewicht > 12000) return 'schwerer';
  return null;
}
const GEWICHT = {
  leichter: { text: 'leichter als ein Elefant', icon: '🪶' },
  gleich: { text: 'genauso schwer wie ein Elefant', icon: '⚖️' },
  schwerer: { text: 'schwerer als ein Elefant', icon: '🐘' },
};
export function gewichtText(kg) {
  if (kg < 1000) return `${kg} Kilogramm`;
  const t = Math.round(kg / 1000);
  return `${t} Tonne${t === 1 ? '' : 'n'}`;
}
const ESSEN = {
  pflanzen: { text: 'Pflanzen', icon: '🌿', wer: 'ein Pflanzenfresser' },
  fleisch: { text: 'Fleisch', icon: '🍖', wer: 'ein Fleischfresser' },
  fisch: { text: 'Fische', icon: '🐟', wer: 'ein Fischfresser' },
  fruechte: { text: 'Früchte', icon: '🍓' },
};

export function verfuegbareTypen(d) {
  const t = ['name', 'zeit', 'wahr', 'schatten'];
  if (d.essen) t.push('essen');
  if (groessenKlasse(d)) t.push('groesse');
  if (gewichtsKlasse(d)) t.push('gewicht');
  if (d.tempo) t.push('tempo');
  return t;
}

function frage(typ, d, alle, h) {
  const n = d.name;
  const andere = shuffle(alle.filter((x) => x.id !== d.id));
  switch (typ) {
    case 'name': {
      const opts = shuffle([d, ...andere.slice(0, 2)]);
      return {
        typ, t: 'Wie heißt dieser Dino?', bildFrage: h.bild(d),
        antworten: opts.map((x) => ({ text: x.name })), r: opts.indexOf(d),
        e: `Das ist ${n}.`,
      };
    }
    case 'essen': {
      const keys = d.essen === 'fisch' ? ['fisch', 'pflanzen', 'fruechte'] : ['pflanzen', 'fleisch', 'fisch'];
      const opts = shuffle(keys);
      return {
        typ, t: d.essen === 'fisch' ? `Was hat ${n} vor allem gefressen?` : `Was hat ${n} gefressen?`,
        antworten: opts.map((k) => ({ text: ESSEN[k].text, icon: ESSEN[k].icon })), r: opts.indexOf(d.essen),
        e: `${n} war ${ESSEN[d.essen].wer}. ${d.essenText}`,
      };
    }
    case 'zeit': {
      const keys = ['trias', 'jura', 'kreide'];
      return {
        typ, t: `Wann hat ${n} gelebt?`, zeitleiste: true,
        antworten: keys.map((k) => ({ text: ZEITALTER[k].name })), r: keys.indexOf(d.zeit),
        e: `${n} lebte ${ZEITALTER[d.zeit].text}: ${d.zeitText}.`,
      };
    }
    case 'groesse': {
      const k = groessenKlasse(d), keys = ['klein', 'bus', 'zweibusse'];
      return {
        typ, t: `Wie lang war ${n}?`,
        antworten: keys.map((x) => ({ text: GROESSE[x].text, icon: GROESSE[x].icon })), r: keys.indexOf(k),
        e: `${n} war etwa ${zahl(d.laenge)} Meter lang – ${GROESSE[k].text}.`,
      };
    }
    case 'gewicht': {
      const k = gewichtsKlasse(d), keys = ['leichter', 'gleich', 'schwerer'];
      return {
        typ, t: `War ${n} leichter oder schwerer als ein Elefant?`,
        antworten: keys.map((x) => ({ text: GEWICHT[x].text, icon: GEWICHT[x].icon })), r: keys.indexOf(k),
        e: `${n} wog etwa ${gewichtText(d.gewicht)}. Ein großer Elefant wiegt etwa 6 Tonnen.`,
      };
    }
    case 'tempo': {
      const keys = ['schnell', 'langsam'];
      return {
        typ, t: `War ${n} schnell oder langsam?`,
        antworten: [{ text: 'schnell', icon: '🐆' }, { text: 'langsam', icon: '🐢' }], r: keys.indexOf(d.tempo),
        e: d.tempo === 'schnell' ? `${n} war schnell. Er konnte flink laufen.` : `${n} war langsam. Er bewegte sich meistens gemächlich.`,
      };
    }
    case 'wahr': {
      const stimmt = Math.random() < 0.5;
      const satz = stimmt ? d.wahr[Math.floor(Math.random() * d.wahr.length)] : d.falsch[Math.floor(Math.random() * d.falsch.length)];
      return {
        typ, t: 'Wahr oder falsch?', satz, sprichZusatz: satz,
        antworten: [{ text: 'Wahr', icon: '✅' }, { text: 'Falsch', icon: '❌' }], r: stimmt ? 0 : 1,
        e: stimmt ? `Wahr! ${satz}` : `Falsch! „${satz}“ stimmt nicht. Aber das stimmt: ${d.wahr[0]}`,
      };
    }
    case 'schatten': default: {
      /* andere Bauform, damit die Schatten gut zu unterscheiden sind */
      const fremd = andere.filter((x) => x.form !== d.form);
      const opts = shuffle([d, ...(fremd.length >= 2 ? fremd : andere).slice(0, 2)]);
      return {
        typ: 'schatten', t: `Welcher Schatten gehört zu ${n}?`, bildFrage: h.bild(d),
        antworten: opts.map((x) => ({ bild: h.schatten(x), text: '' })), r: opts.indexOf(d),
        e: `Dieser Schatten gehört zu ${n}.`,
      };
    }
  }
}

export function baueQuiz(d, alle, h) {
  const zuletzt = h.zuletzt || [];
  let typen = shuffle(verfuegbareTypen(d));
  /* zuerst Typen, die im letzten Quiz nicht dran waren */
  typen.sort((a, b) => (zuletzt.includes(a) ? 1 : 0) - (zuletzt.includes(b) ? 1 : 0));
  /* Name erkennen und Schatten sind beide „Bild erkennen“ – nur eins davon */
  const wahl = [];
  for (const t of typen) {
    if (wahl.length === 3) break;
    if ((t === 'name' && wahl.includes('schatten')) || (t === 'schatten' && wahl.includes('name'))) continue;
    wahl.push(t);
  }
  /* „Wie heißt dieser Dino?“ kommt zuerst – sonst verraten die anderen Fragen den Namen */
  wahl.sort((a, b) => (b === 'name') - (a === 'name'));
  return wahl.map((t) => {
    const q = frage(t, d, alle, h);
    q.sprich = [q.t, q.satz, q.typ === 'schatten' ? '' : q.antworten.map((a) => a.text).join(', oder ')].filter(Boolean).join(' ');
    return q;
  });
}

/* Frage zur Lernkarte („Hast du genau gelesen?“) – kommt als letzte Frage, die Antwort steht nur auf der Karte */
export function kartenFrage(d) {
  const k = d.karte, opts = shuffle(k.a.map((text, i) => ({ text, richtig: i === 0 })));
  return {
    typ: 'karte', t: k.t, antworten: opts.map((o) => ({ text: o.text })), r: opts.findIndex((o) => o.richtig),
    e: `Auf der Karte stand: ${d.fakten[k.f]}`,
    sprich: `Hast du genau gelesen? ${k.t} ${opts.map((o) => o.text).join(', oder ')}`,
  };
}
