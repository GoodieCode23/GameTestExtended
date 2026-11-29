/* Letzter bekannter Stand vom Server, pro Spieler auf diesem Gerät gemerkt – damit die App auch ohne Netz
   startet (Service Worker: public/sw.js). Nur unkritische Daten: Profil (Name, Rolle) und die Keys der
   freigegebenen Spiele. Die Rechte prüft weiter die Datenbank (RLS), ohne Netz wird nichts gespeichert. */
const PREFIX = "game-test-offline:";

export function remember(name: string, userId: string, value: unknown) {
  try { localStorage.setItem(`${PREFIX}${name}:${userId}`, JSON.stringify(value)); } catch { /* egal */ }
}

export function recall<T>(name: string, userId: string): T | null {
  try {
    const v = localStorage.getItem(`${PREFIX}${name}:${userId}`);
    return v ? (JSON.parse(v) as T) : null;
  } catch { return null; }
}

/* Fehler ohne Antwort vom Server (kein Netz, Zeitüberschreitung) – nicht „Zeile fehlt“ oder „keine Rechte“. */
export function isNetworkError(error: { message?: string; code?: string } | null | undefined) {
  if (!error) return false;
  return !error.code && /fetch|network|load failed|offline/i.test(error.message ?? "");
}
