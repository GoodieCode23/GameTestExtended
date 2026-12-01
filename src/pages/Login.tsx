import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { BILDER, BILDER_ANZAHL, bilderZuPasswort } from "../lib/bilder";
import { leseZugang } from "../lib/zugang";

// Login: Kinder tippen ihren Namen und dann 4 Bilder in der richtigen Reihenfolge (Bilder-Passwort, src/lib/bilder.ts).
// „Passwort“ bleibt für Admins und ältere Zugänge. Die zuletzt benutzte Art merkt sich das Gerät.
// Zugangskarte: Ein Link #/login?z=… (QR-Code) meldet direkt an und wird sofort aus der Adresszeile entfernt.
type Art = "bilder" | "passwort";
const ART_KEY = "game-test-login-art";
const mischen = () => {
  const a = BILDER.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export default function Login() {
  const { signIn } = useAuth();
  const [art, setArtState] = useState<Art>(() => (localStorage.getItem(ART_KEY) === "passwort" ? "passwort" : "bilder"));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [gewaehlt, setGewaehlt] = useState<number[]>([]);
  const [reihenfolge, setReihenfolge] = useState<number[]>(() => BILDER.map((_, i) => i));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /* Zugangskarte (QR-Code/Link): einmal beim Öffnen anmelden */
  const [karte, setKarte] = useState(false);
  const karteGelesen = useRef(false);
  useEffect(() => {
    if (karteGelesen.current) return;
    karteGelesen.current = true;
    const z = leseZugang(location.hash);
    if (!z) return;
    history.replaceState(null, "", location.pathname + location.search);   // Zugang nicht in der Adresszeile lassen
    setUsername(z.u); setKarte(true); setBusy(true);
    void signIn(z.u, z.p).then((fehler) => {
      setBusy(false); setKarte(false);
      if (fehler) setError("Diese Zugangskarte passt nicht mehr. Frag den Admin nach einer neuen.");
    });
  }, [signIn]);

  const setArt = (a: Art) => { setArtState(a); setError(null); try { localStorage.setItem(ART_KEY, a); } catch { /* egal */ } };

  const einloggen = async (pw: string) => {
    if (!username.trim()) { setError("Schreib zuerst deinen Namen."); return false; }
    setBusy(true);
    const fehler = await signIn(username, pw);
    setBusy(false);
    if (fehler) {
      setError(art === "bilder" ? "Hmm, das waren nicht deine Bilder. Probier's nochmal!" : fehler);
      return false;
    }
    return true;
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (art === "passwort") void einloggen(password);
  };

  const tippe = async (i: number) => {
    if (busy || gewaehlt.length >= BILDER_ANZAHL) return;
    setError(null);
    const neu = [...gewaehlt, i];
    setGewaehlt(neu);
    if (neu.length === BILDER_ANZAHL && !(await einloggen(bilderZuPasswort(neu)))) {
      setGewaehlt([]);
      setReihenfolge(mischen());   // nach einem Fehler neu gemischt
    }
  };

  return (
    <main className="login">
      <div className="login-head">
        <img className="app-icon" src="icons/icon-192.png" alt="" width={88} height={88} />
        <h1>Game-Test</h1>
        <p>{karte ? "Einen Moment – du wirst angemeldet …" : "Deinen Zugang bekommst du vom Admin."}</p>
      </div>
      <form className="card" onSubmit={onSubmit}>
        <label>
          Dein Name
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
          />
        </label>

        <div className="segmented login-art" role="group" aria-label="Wie meldest du dich an?">
          <button type="button" aria-pressed={art === "bilder"} onClick={() => setArt("bilder")}>Bilder</button>
          <button type="button" aria-pressed={art === "passwort"} onClick={() => setArt("passwort")}>Passwort</button>
        </div>

        {art === "bilder" ? (
          <div className="bilder-login">
            <p className="bilder-hinweis">Tipp deine {BILDER_ANZAHL} Bilder an:</p>
            <div className="bilder-gewaehlt" aria-live="polite" aria-label={`${gewaehlt.length} von ${BILDER_ANZAHL} Bildern gewählt`}>
              {Array.from({ length: BILDER_ANZAHL }, (_, k) => (
                <span key={k} className={k < gewaehlt.length ? "slot voll" : "slot"} aria-hidden="true">{k < gewaehlt.length ? "●" : ""}</span>
              ))}
              <button type="button" className="secondary zurueck" aria-label="Letztes Bild löschen" disabled={!gewaehlt.length || busy}
                onClick={() => setGewaehlt((g) => g.slice(0, -1))}>⌫</button>
            </div>
            <div className="bilder-raster">
              {reihenfolge.map((i) => (
                <button key={i} type="button" className="bild" aria-label={BILDER[i].w} disabled={busy} onClick={() => void tippe(i)}>
                  <span aria-hidden="true">{BILDER[i].e}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <label>
              Passwort
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </label>
            <button className="big" disabled={busy}>{busy ? "…" : "Einloggen"}</button>
          </>
        )}
        {error && <p className="error login-fehler" role="alert">{error}</p>}
      </form>
    </main>
  );
}

/** Zugangskarte gescannt, aber schon jemand anderes angemeldet: nachfragen statt still zu wechseln */
export function KartenWechsel({ jetzt, neu, onWeiter }: { jetzt: string; neu: { u: string; p: string }; onWeiter: () => void }) {
  const { signIn } = useAuth();
  const [fehler, setFehler] = useState<string | null>(null);
  const wechseln = async () => {
    /* signIn ersetzt die Sitzung – vorher abmelden würde die Login-Seite zeigen */
    const f = await signIn(neu.u, neu.p);
    if (f) setFehler("Diese Zugangskarte passt nicht mehr. Frag den Admin nach einer neuen.");
    else onWeiter();
  };
  return (
    <main className="login">
      <div className="login-head">
        <img className="app-icon" src="icons/icon-192.png" alt="" width={88} height={88} />
        <h1>Zugangskarte</h1>
        <p>Hier ist schon <b>{jetzt}</b> angemeldet.</p>
      </div>
      <div className="card login-wechsel">
        <button className="big" onClick={() => void wechseln()}>Als {neu.u} anmelden</button>
        <button className="big secondary" onClick={onWeiter}>Als {jetzt} weiterspielen</button>
        {fehler && <p className="error login-fehler" role="alert">{fehler}</p>}
      </div>
    </main>
  );
}
