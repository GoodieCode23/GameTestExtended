import { useEffect, useId, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAdmin } from "./data";

// Bausteine der Verwaltung im iOS-Stil: Zurück-Leiste, Listenzeilen, Schalter, Segmente, Dialog, Toasts.

/** Kopf einer Unterseite: „‹ Zurück“ und großer Titel */
export function Kopf({ titel, zurueck, zurueckText = "Verwaltung", lead }: { titel: string; zurueck?: string; zurueckText?: string; lead?: ReactNode }) {
  return (
    <>
      {zurueck && (
        <Link className="nav-back" to={zurueck}>
          <svg viewBox="0 0 12 20" width="12" height="20" aria-hidden="true"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {zurueckText}
        </Link>
      )}
      <h1 className="large-title">{titel}</h1>
      {lead && <p className="lead">{lead}</p>}
    </>
  );
}

const Chevron = () => (
  <svg className="chevron" viewBox="0 0 8 14" width="8" height="14" aria-hidden="true"><path d="m1 1 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Listenzeile zum Antippen (führt auf eine Unterseite) */
export function Zeile({ to, icon, titel, unter, wert, warn, children }: {
  to: string; icon?: ReactNode; titel: ReactNode; unter?: ReactNode; wert?: ReactNode; warn?: ReactNode; children?: ReactNode;
}) {
  return (
    <li className="row">
      <Link to={to} className="row-link">
        {icon && <span className="row-icon" aria-hidden="true">{icon}</span>}
        <span className="row-text">
          <span className="row-title">{titel}{children}</span>
          {unter && <span className="row-sub">{unter}</span>}
          {warn && <span className="warn-pill">{warn}</span>}
        </span>
        {wert != null && <span className="row-value">{wert}</span>}
        <Chevron />
      </Link>
    </li>
  );
}

/** Listenzeile mit iOS-Schalter */
export function Schalter({ titel, unter, an, onChange, disabled, extra }: {
  titel: ReactNode; unter?: ReactNode; an: boolean; onChange: (an: boolean) => void; disabled?: boolean; extra?: ReactNode;
}) {
  const id = useId();
  return (
    <li className="row">
      <label className="row-switch" htmlFor={id}>
        <span className="row-text">
          <span className="row-title">{titel}{extra}</span>
          {unter && <span className="row-sub">{unter}</span>}
        </span>
        <input id={id} type="checkbox" role="switch" className="switch" checked={an} disabled={disabled}
          onChange={(e) => onChange(e.target.checked)} />
      </label>
    </li>
  );
}

/** Segment-Umschalter */
export function Segment<T extends string>({ werte, wert, onChange, label, disabled }: {
  werte: { id: T; text: string }[]; wert: T; onChange: (w: T) => void; label: string; disabled?: boolean;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {werte.map((w) => (
        <button key={w.id} type="button" aria-pressed={w.id === wert} disabled={disabled} onClick={() => onChange(w.id)}>{w.text}</button>
      ))}
    </div>
  );
}

/** Eigener Dialog (statt window.confirm/prompt): Hintergrund abgedunkelt, unten auf dem Handy, Mitte am Computer */
export function Dialog({ titel, children, onClose }: { titel: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vorher = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("input, button")?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", esc);
    return () => { removeEventListener("keydown", esc); vorher?.focus?.(); };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={titel} ref={ref}>
        <h2>{titel}</h2>
        {children}
      </div>
    </div>
  );
}

/** Rückmeldungen als Toast über der Tab-Leiste */
export function Toasts() {
  const { toasts } = useAdmin();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => <div key={t.id} className={t.ok ? "toast" : "toast error"}>{t.text}</div>)}
    </div>
  );
}

export const Laden = () => <p className="center muted">Lade…</p>;
