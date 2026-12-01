/* Dino Vulcano – Auftrag pro Runde: 3 Teilziele, passend zur Stufe. Alle erfüllt → Sternschnuppen-Finale.

   const a = baueAuftrag(stufe, { dinos: DINOS, fossilOffen, rnd })   → { ziele: [Ziel] }
   fortschritt(ziel, stand) → Zahl (wie viel schon geschafft), fertig = fortschritt >= ziel.n
   stand = { quizze: [{ d, ohneFehler }], bernstein, ei, fossil, ringe, hoehle }   (game.js führt ihn)
   passt(ziel, d)         true, wenn Dino d für ein offenes Wissensziel zählt (Pfeil und Minikarte zeigen dorthin)

   Ziel-Arten:
     Wissen      zeit (Dinos aus einem Zeitalter) · essen (Pflanzen-/Fleisch-/Fischfresser) · groesse (Auto, Bus, zwei Busse)
                 – zählt, wenn das Quiz des Dinos gelöst ist (auch mit Fehler: entdeckt ist entdeckt)
     Quiz        ohneFehler (Quizze ganz ohne Fehler)
     Entdecken   ei · fossil · bernstein · ringe · hoehle
   Die Mengen sind so gewählt, dass es auf der Insel immer genug passende Dinos gibt. */

import { ZEITALTER } from './dinos.js';
import { groessenKlasse } from './fragen.js';

const ZEIT_ICON = { trias: '🦎', jura: '🌴', kreide: '🌸' };
const ESSEN = { pflanzen: { icon: '🌿', wer: 'Pflanzenfresser' }, fleisch: { icon: '🍖', wer: 'Fleischfresser' }, fisch: { icon: '🐟', wer: 'Fischfresser' } };
const GROESSE = { klein: { icon: '🚗', text: 'kürzer als ein Auto' }, bus: { icon: '🚌', text: 'so lang wie ein Bus' }, zweibusse: { icon: '🚌🚌', text: 'so lang wie zwei Busse' } };
const zahlWort = (n) => ['keinen', 'einen', 'zwei', 'drei', 'vier', 'fünf'][n] || String(n);

export function zielText(z) {
  switch (z.art) {
    case 'zeit': return { icon: ZEIT_ICON[z.zeit], text: `Finde ${z.n === 1 ? 'einen Dino' : `${zahlWort(z.n)} Dinos`} aus der ${ZEITALTER[z.zeit].name}${z.zeit === 'trias' ? '' : 'zeit'}` };
    case 'essen': return { icon: ESSEN[z.essen].icon, text: `Finde einen ${ESSEN[z.essen].wer}` };
    case 'groesse': return { icon: GROESSE[z.klasse].icon, text: `Finde einen Dino, ${GROESSE[z.klasse].text}` };
    case 'ohneFehler': return { icon: '⭐', text: `Löse ${zahlWort(z.n)} Quizze ohne Fehler` };
    case 'ei': return { icon: '🥚', text: 'Finde das versteckte Dino-Ei' };
    case 'fossil': return { icon: '🦴', text: 'Grab ein Fossil aus' };
    case 'bernstein': return { icon: '🟠', text: `Sammle ${z.n} Bernstein` };
    case 'ringe': return { icon: '⭕', text: 'Flieg durch alle goldenen Ringe' };
    case 'hoehle': return { icon: '⛰️', text: 'Flieg durch die Kristallhöhle' };
    default: return { icon: '❓', text: z.art };
  }
}

export function passt(z, d) {
  if (z.art === 'zeit') return d.zeit === z.zeit;
  if (z.art === 'essen') return d.essen === z.essen;
  if (z.art === 'groesse') return groessenKlasse(d) === z.klasse;
  return false;
}

export function fortschritt(z, stand) {
  switch (z.art) {
    case 'zeit': case 'essen': case 'groesse': return stand.quizze.filter((q) => passt(z, q.d)).length;
    case 'ohneFehler': return stand.quizze.filter((q) => q.ohneFehler).length;
    case 'bernstein': return stand.bernstein;
    default: return stand[z.art] ? 1 : 0;
  }
}

export function baueAuftrag(stufe, { dinos, fossilOffen = true, rnd = Math.random } = {}) {
  const eins = (liste) => liste[Math.floor(rnd() * liste.length)];
  const anzahl = (f) => dinos.filter(f).length;
  /* Wissensziele, die es auf der Insel sicher gibt */
  const essen = Object.keys(ESSEN).filter((e) => anzahl((d) => d.essen === e) >= 1).map((e) => ({ art: 'essen', essen: e, n: 1 }));
  const groesse = Object.keys(GROESSE).filter((k) => anzahl((d) => groessenKlasse(d) === k) >= 1).map((k) => ({ art: 'groesse', klasse: k, n: 1 }));
  const zeit = Object.keys(ZEITALTER).map((t) => ({ art: 'zeit', zeit: t, n: Math.min(t === 'trias' ? 1 : 2, anzahl((d) => d.zeit === t)) }));
  const entdecken = [{ art: 'ei', n: 1 }, { art: 'bernstein', n: 5 }, { art: 'ringe', n: 1 }, { art: 'hoehle', n: 1 }, ...(fossilOffen ? [{ art: 'fossil', n: 1 }] : [])];

  let ziele;
  if (stufe === 'vorlesen') {
    const a = eins([...essen.filter((z) => z.essen === 'pflanzen'), ...groesse]);
    const b = eins([...essen.filter((z) => z.essen !== a.essen && z.essen !== 'fisch'), { art: 'ohneFehler', n: 2 }]);
    ziele = [a, b, eins(entdecken)];
  } else if (stufe === 'kl34') {
    ziele = [eins(zeit), { art: 'ohneFehler', n: 3 }, eins(entdecken)];
  } else {
    ziele = [eins([...essen, ...groesse, ...zeit.filter((z) => z.zeit === 'kreide').map((z) => ({ ...z, n: 1 }))]), { art: 'ohneFehler', n: 2 }, eins(entdecken)];
  }
  return { ziele: ziele.map((z, i) => ({ ...z, id: i, ...zielText(z) })) };
}
