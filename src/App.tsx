import { Suspense, createElement, lazy, useEffect, useState, type ComponentType } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthProvider";
import Login, { KartenWechsel } from "./pages/Login";
import { leseZugang } from "./lib/zugang";
import Overview from "./pages/Overview";
import Highscores from "./pages/Highscores";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";
import TabBar from "./TabBar";
import GameGate from "./games/GameGate";
import HtmlGame from "./games/HtmlGame";
import { GAMES } from "./games/catalog";

// React-Spiele: src/games/<key>/index.tsx, werden erst beim Öffnen geladen.
// HTML-Spiele (type "html" in games.json) laufen im iframe (HtmlGame).
const REACT_GAMES = Object.fromEntries(
  Object.entries(import.meta.glob<{ default: ComponentType }>("./games/*/index.tsx")).map(
    ([file, load]) => [file.split("/")[2], lazy(load)],
  ),
);

function GameView({ game }: { game: (typeof GAMES)[number] }) {
  if (game.html) return <HtmlGame game={game} />;
  const component = REACT_GAMES[game.key];
  if (!component) return <p className="center error">Spiel „{game.key}“ fehlt (src/games/{game.key}/index.tsx).</p>;
  return <Suspense fallback={<p className="center muted">Lade…</p>}>{createElement(component)}</Suspense>;
}

export default function App() {
  const { session, profile, loading } = useAuth();
  // Zugangskarte (#/login?z=…) bei schon angemeldetem Gerät: erst nachfragen (KartenWechsel)
  const [karte, setKarte] = useState(() => leseZugang(location.hash));
  const karteFertig = () => { history.replaceState(null, "", location.pathname + location.search + "#/"); setKarte(null); };
  const gleicherName = !!(karte && profile && karte.u === profile.username);
  useEffect(() => { if (gleicherName) karteFertig(); }, [gleicherName]);

  if (loading) return <p className="center muted">Lade…</p>;
  if (!session) return <Login />;
  if (karte && profile && karte.u !== profile.username) return <KartenWechsel jetzt={profile.username} neu={karte} onWeiter={karteFertig} />;

  const isAdmin = profile?.role === "admin";

  // HashRouter: GitHub Pages kennt keine SPA-Fallbacks, mit #/pfad klappt
  // das Neuladen jeder Seite trotzdem.
  return (
    <HashRouter>
      <div className="statusbar" aria-hidden="true" />
      <Routes>
        <Route path="/" element={<Overview />} />
        {GAMES.map((g) => (
          <Route
            key={g.key}
            path={g.path}
            element={<GameGate gameKey={g.key}><GameView game={g} /></GameGate>}
          />
        ))}
        <Route path="/highscores" element={<Highscores />} />
        <Route path="/profil" element={<Profile />} />
        <Route path="/admin/*" element={isAdmin ? <Admin /> : <Navigate to="/" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <TabBar isAdmin={isAdmin} />
    </HashRouter>
  );
}
