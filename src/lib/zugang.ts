import qrcode from "qrcode-generator";

// Zugangskarte: ein Link (und QR-Code), der direkt anmeldet – z. B. auf dem iPad des Kindes mit der Kamera scannen.
// Name und Passwort stehen im Teil nach # (der wird nie an einen Server geschickt) und sind nur verpackt
// (base64url), nicht verschlüsselt: Wer die Karte hat, kann sich anmelden – wie mit einem Zettel mit dem Passwort.
// Login.tsx liest den Link, meldet an und entfernt ihn sofort aus der Adresszeile.

const PREFIX = "#/login?z=";

const b64url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const vonB64url = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export const appLink = () => `${location.origin}${location.pathname}`;

export const zugangLink = (u: string, p: string) => `${appLink()}${PREFIX}${b64url(JSON.stringify({ u, p }))}`;

/** Zugang aus dem Hash lesen (#/login?z=…), sonst null */
export function leseZugang(hash: string): { u: string; p: string } | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const z = JSON.parse(vonB64url(hash.slice(PREFIX.length)));
    return typeof z?.u === "string" && typeof z?.p === "string" ? { u: z.u, p: z.p } : null;
  } catch {
    return null;
  }
}

/** QR-Code als SVG-Pfad (Module als Rechtecke), Fehlerkorrektur M */
export function qrSvg(text: string): { d: string; n: number } {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return { d, n };
}
