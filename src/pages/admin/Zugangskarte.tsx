import { useMemo } from "react";
import { BILDER, passwortZuBildern } from "../../lib/bilder";
import { qrSvg, zugangLink } from "../../lib/zugang";
import { useAdmin, zugangTeilen } from "./data";
import { Dialog } from "./ui";

/** Zugangskarte nach dem Anlegen bzw. neuem Passwort: Name, Bilder (oder Passwort) und QR-Code zum direkten Anmelden.
    „Teilen“ und „Drucken“ sind eigene Knöpfe – iOS öffnet das Teilen-Menü nur direkt nach einem Tipp. */
export default function Zugangskarte({ u, p, onClose }: { u: string; p: string; onClose: () => void }) {
  const { toast } = useAdmin();
  const link = zugangLink(u, p);
  const qr = useMemo(() => qrSvg(link), [link]);
  const bilder = passwortZuBildern(p);

  const teilen = async () => {
    const r = await zugangTeilen(u, p);
    if (r === "kopiert") toast("Zugang kopiert – jetzt z. B. in eine Nachricht einfügen");
    if (r === "fehler") toast("Teilen ging nicht – bitte die Karte drucken oder abschreiben", false);
  };

  return (
    <Dialog titel="Zugang bereit" onClose={onClose}>
      <div className="zugangskarte" data-testid="zugangskarte">
        <div className="zk-kopf">
          <img src="icons/icon-192.png" alt="" width={40} height={40} />
          <b>Game-Test</b>
        </div>
        <div className="zk-zeile"><span>Name</span><b>{u}</b></div>
        <div className="zk-zeile">
          <span>{bilder ? "Bilder" : "Passwort"}</span>
          {bilder
            ? <b className="zk-bilder" aria-label={bilder.map((i) => BILDER[i].w).join(", ")}>{bilder.map((i, k) => <span key={k}>{BILDER[i].e}</span>)}</b>
            : <b className="mono">{p}</b>}
        </div>
        <svg className="zk-qr" viewBox={`-2 -2 ${qr.n + 4} ${qr.n + 4}`} role="img" aria-label="QR-Code zum Anmelden" shapeRendering="crispEdges">
          <rect x="-2" y="-2" width={qr.n + 4} height={qr.n + 4} fill="#fff" />
          <path d={qr.d} fill="#000" />
        </svg>
        <p className="zk-hinweis">Mit der Kamera scannen – dann bist du direkt angemeldet.{bilder ? " Oder Namen eingeben und die Bilder der Reihe nach antippen." : ""}</p>
      </div>
      <p className="footnote">Wer die Karte hat, kann sich damit anmelden – gut aufbewahren.</p>
      <div className="sheet-buttons">
        <button type="button" className="secondary" onClick={() => window.print()}>Drucken</button>
        <button type="button" onClick={() => void teilen()}>Teilen</button>
      </div>
      <button type="button" className="secondary block-sm" onClick={onClose}>Fertig</button>
    </Dialog>
  );
}
