import { NavLink, useLocation } from "react-router-dom";

// Tab-Leiste unten wie in iOS-Apps: Spiele · Bestenliste · Profil (+ Verwaltung für Admins).
// Während ein Spiel läuft (#/spiele/<key>) liegt das Spiel bildschirmfüllend darüber – dann ganz weg.
const ICONS = {
  spiele: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path className="fill" d="M7.2 7h9.6a5 5 0 0 1 4.9 6.1l-.7 3.2a2.4 2.4 0 0 1-4.2 1L14.6 15H9.4l-2.2 2.3a2.4 2.4 0 0 1-4.2-1l-.7-3.2A5 5 0 0 1 7.2 7z" />
      <path d="M7.5 9.8v3.6M5.7 11.6h3.6" />
      <circle cx="15.8" cy="10.6" r=".5" />
      <circle cx="17.6" cy="12.6" r=".5" />
    </svg>
  ),
  bestenliste: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path className="fill" d="M7.5 3.5h9v5.5a4.5 4.5 0 0 1-9 0z" />
      <path d="M7.5 5.5H4.5v1.2a3.4 3.4 0 0 0 3.3 3.4M16.5 5.5h3v1.2a3.4 3.4 0 0 1-3.3 3.4M12 13.5v3.5M8.5 20.5h7M9.5 17h5v3.5h-5z" />
    </svg>
  ),
  profil: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle className="fill" cx="12" cy="8" r="4" />
      <path className="fill" d="M4.5 20.5a7.5 7.5 0 0 1 15 0z" />
    </svg>
  ),
  verwaltung: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h9M19 7h1M4 17h3M13 17h7" />
      <circle className="fill" cx="16" cy="7" r="2.5" />
      <circle className="fill" cx="10" cy="17" r="2.5" />
    </svg>
  ),
};

export default function TabBar({ isAdmin }: { isAdmin: boolean }) {
  const { pathname } = useLocation();
  if (pathname.startsWith("/spiele/")) return null;
  return (
    <>
      <div className="tabbar-spacer" />
      <nav className="tabbar" aria-label="Hauptmenü">
        <NavLink to="/" end>{ICONS.spiele}Spiele</NavLink>
        <NavLink to="/highscores">{ICONS.bestenliste}Bestenliste</NavLink>
        {isAdmin && <NavLink to="/admin" className={() => (pathname.startsWith("/admin") ? "active" : "")}>{ICONS.verwaltung}Verwaltung</NavLink>}
        <NavLink to="/profil">{ICONS.profil}Profil</NavLink>
      </nav>
    </>
  );
}
