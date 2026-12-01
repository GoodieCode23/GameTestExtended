// Bilder-Passwort für Kinder: 4 Bilder in fester Reihenfolge aus 16.
// Jedes Bild steht für ein Wort; das Passwort für Supabase ist die Wortfolge, z. B. "Fuchs-Rakete-Mond-Eule".
// So bleibt der Login unverändert (signInWithPassword), nur die Eingabe ist kindgerecht.
// Wörter ohne Umlaute und ohne Leerzeichen; Bilder ohne Varianten-Zeichen (sehen überall gleich aus).
// Die Liste nie umsortieren oder Wörter ändern – sonst passen gespeicherte Passwörter nicht mehr.

export const BILDER: readonly { e: string; w: string }[] = [
  { e: "🦊", w: "Fuchs" }, { e: "🌙", w: "Mond" }, { e: "🚀", w: "Rakete" }, { e: "🍎", w: "Apfel" },
  { e: "🐢", w: "Schildkroete" }, { e: "⚡", w: "Blitz" }, { e: "🐬", w: "Delfin" }, { e: "🦉", w: "Eule" },
  { e: "🌵", w: "Kaktus" }, { e: "🦁", w: "Loewe" }, { e: "🐼", w: "Panda" }, { e: "⭐", w: "Stern" },
  { e: "🌈", w: "Regenbogen" }, { e: "🦓", w: "Zebra" }, { e: "🐧", w: "Pinguin" }, { e: "🍓", w: "Erdbeere" },
];
export const BILDER_ANZAHL = 4;

export const bilderZuPasswort = (ids: number[]) => ids.map((i) => BILDER[i].w).join("-");

/** Passwort → Bilder (Indizes), wenn es ein Bilder-Passwort ist; sonst null */
export function passwortZuBildern(pw: string): number[] | null {
  const teile = pw.split("-");
  if (teile.length !== BILDER_ANZAHL) return null;
  const ids = teile.map((w) => BILDER.findIndex((b) => b.w === w));
  return ids.every((i) => i >= 0) ? ids : null;
}

export const bilderText = (ids: number[]) => ids.map((i) => BILDER[i].e).join(" ");

/** Zufälliger Vorschlag: 4 verschiedene Bilder (verschiedene sind für Kinder leichter zu merken) */
export function bilderVorschlag(): number[] {
  const r = new Uint32Array(BILDER_ANZAHL);
  crypto.getRandomValues(r);
  const frei = BILDER.map((_, i) => i);
  return [...r].map((x) => frei.splice(x % frei.length, 1)[0]);
}
