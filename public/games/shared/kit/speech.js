/* Vorlesen mit der Sprachausgabe des Geräts (speechSynthesis) – möglichst natürlich und flüssig.

   import { createSpeech } from '../shared/kit/kit.js';
   const sprache = createSpeech();              // Optionen: { rate: 1, pitch: 1, lang: 'de-DE' }
   sprache.speak('Wie heißt dieser Dino?');      // bricht Laufendes ab; { rate: 0.8 } z. B. für Lernwörter
   sprache.speak(text, { onEnd })               // onEnd: wenn der ganze Text gesprochen ist (nicht nach Abbruch);
                                                // Rückgabe false = konnte nicht vorlesen (dann kommt kein onEnd)
   sprache.stop(); sprache.pause(); sprache.resume();
   sprache.available()                          // false: Gerät kann nicht (Deutsch) vorlesen → Knopf verstecken
   sprache.voice()                              // gewählte Stimme (zum Testen)

   Was es besser macht als speechSynthesis direkt:
   - wählt die beste deutsche Stimme statt der ersten: Premium/Erweitert (iPhone, iPad, Mac), „Natural“ (Edge),
     Google (Android, Chrome) vor einfachen Stimmen; Spaß- und Roboterstimmen (Eddy, Flo, Grandma, Zarvox …) nie
   - natürliche Geschwindigkeit und Tonhöhe (1,0) – langsamer/höher klingt künstlich
   - liest Satz für Satz: Chrome bricht lange Texte sonst nach etwa 15 Sekunden ab, und die Pausen klingen natürlicher
   - schreibt vorher um, was Stimmen falsch lesen: Emojis weg, „–“ und „·“ als Pause, „3,5 m“ → „3,5 Meter“,
     „z. B.“ → „zum Beispiel“, „ca.“ → „circa“
   Die Stimmen laden manche Browser erst später (voiceschanged) – darum wird bei jedem speak() neu gewählt, bis eine da ist.
   Tipp für Eltern (readme): Auf iPhone/iPad klingen die Stimmen „Anna (Premium)“ oder „Helena (Premium)“ am besten –
   Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch, dort laden. */

const GUT = /premium|enhanced|erweitert|natural|neural|wavenet|google/i;
const BEKANNT = /\b(anna|petra|helena|katja|conrad|amala|seraphina|florian|markus|yannick|viktor|marlene|hedda|stefan|martin)\b/i;
const SCHLECHT = /compact|espeak|eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bahh|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|good news|bad news)\b/i;

/** Punkte für eine Stimme: höher = natürlicher. Exportiert für Tests. */
export function voiceScore(v, lang = 'de-DE') {
  const l = (v.lang || '').replace('_', '-').toLowerCase();
  if (!l.startsWith(lang.slice(0, 2).toLowerCase())) return -Infinity;
  let s = l === lang.toLowerCase() ? 3 : 1;
  if (GUT.test(v.name)) s += 6;
  if (BEKANNT.test(v.name)) s += 2;
  if (SCHLECHT.test(v.name)) s -= 10;
  if (v.default) s += 1;
  return s;
}

export function pickVoice(voices, lang = 'de-DE') {
  let best = null, bestScore = -Infinity;
  for (const v of voices) {
    const s = voiceScore(v, lang);
    if (s > bestScore) { best = v; bestScore = s; }
  }
  return best;
}

const EINHEIT = { m: 'Meter', km: 'Kilometer', cm: 'Zentimeter', kg: 'Kilogramm', t: 'Tonnen', 'km/h': 'Kilometer pro Stunde', '%': 'Prozent' };

/** Text so umschreiben, wie ein Mensch ihn vorlesen würde. Exportiert für Tests. */
export function speakable(text) {
  return String(text)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s*[–—·•|]\s*/g, ', ')
    .replace(/\s*[→⇒]\s*/g, ', ')
    .replace(/\bz\.\s?B\./g, 'zum Beispiel').replace(/\bca\./g, 'circa').replace(/\bu\.\s?a\./g, 'unter anderem')
    .replace(/(\d)\s?(km\/h|km|cm|kg|m|t|%)(?![\wäöüß])/g, (_, d, e) => `${d} ${EINHEIT[e]}`)
    .replace(/\s+([,.!?])/g, '$1').replace(/,\s*,/g, ',').replace(/^\s*,\s*/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** In Sätze teilen – aber nicht hinter Abkürzungen wie „T.“ oder Zahlen wie „3.“ –, sehr lange Sätze an Kommas. */
export function chunks(text, max = 180) {
  const saetze = [];
  let start = 0;
  const re = /[.!?…]+(?=\s|$)/g;
  for (let m; (m = re.exec(text));) {
    const vorher = text.slice(start, m.index).split(/\s+/).pop();
    if (m[0] === '.' && /^(\d+|[A-Za-zÄÖÜ])$/.test(vorher)) continue;   // „3.“, „T.“
    saetze.push(text.slice(start, m.index + m[0].length)); start = m.index + m[0].length;
  }
  saetze.push(text.slice(start));
  const out = [];
  for (let s of saetze.map((x) => x.trim()).filter(Boolean)) {
    while (s.length > max) {
      const cut = s.lastIndexOf(',', max);
      if (cut < 20) break;
      out.push(s.slice(0, cut + 1)); s = s.slice(cut + 1).trim();
    }
    out.push(s);
  }
  return out;
}

export function createSpeech(options = {}) {
  const { lang = 'de-DE', rate = 1, pitch = 1 } = options;
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const ok = !!(synth && window.SpeechSynthesisUtterance);
  let stimme = null, auftraege = 0;
  const waehle = () => {
    if (!ok) return null;
    try { stimme = pickVoice(synth.getVoices(), lang) || stimme; } catch { /* egal */ }
    return stimme;
  };
  if (ok) {
    waehle();
    try { synth.addEventListener('voiceschanged', waehle); } catch { /* ältere Safari */ }
  }

  return {
    /** false, wenn das Gerät gar nicht vorlesen kann oder (bei geladener Liste) keine deutsche Stimme hat */
    available() {
      if (!ok) return false;
      const alle = synth.getVoices();
      return !alle.length || !!waehle();
    },
    voice: () => waehle(),
    speak(text, opt = {}) {
      if (!ok) return false;
      try {
        synth.cancel();
        if (synth.paused) synth.resume();   // Chrome bleibt nach langer Stille manchmal „pausiert“ hängen
        const v = stimme || waehle();
        const auftrag = ++auftraege;        // abgebrochene Texte melden kein Ende
        const teile = chunks(speakable(text));
        teile.forEach((teil, i) => {
          const u = new SpeechSynthesisUtterance(teil);
          u.lang = v ? v.lang : lang;
          if (v) u.voice = v;
          u.rate = opt.rate ?? rate;
          u.pitch = opt.pitch ?? pitch;
          if (opt.onEnd && i === teile.length - 1) u.onend = () => { if (auftrag === auftraege) opt.onEnd(); };
          synth.speak(u);
        });
        return teile.length > 0;
      } catch { return false; }
    },
    stop() { auftraege++; try { if (ok) synth.cancel(); } catch { /* egal */ } },
    pause() { try { if (ok) synth.pause(); } catch { /* egal */ } },
    resume() { try { if (ok) synth.resume(); } catch { /* egal */ } },
  };
}
