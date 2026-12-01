import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../auth/AuthProvider";
import { useAllowedGames } from "../games/catalog";

// Bestenlisten aller Spiele mit Highscore (Datenbank-Funktion highscore_list).
// Pro Spiel und Variante gibt es genau eine Liste. Sie enthält nur Spieler, die
// mit mir eine Gruppe teilen, der das Spiel zugewiesen ist – jeder einmal, mit
// seinem besten Ergebnis und den gemeinsamen Gruppen (andere Gruppen liefert
// die Datenbank gar nicht erst).
// Spiele ohne Highscore (highscore: null im Katalog) erscheinen hier nicht.

interface Row {
  game_key: string;
  variant: string;
  rank: number;
  username: string;
  groups: string[];
  points: number;
  max_points: number | null;
  seconds: number | null;
  created_at: string;
  is_me: boolean;
}

const date = (s: string) => new Date(s).toLocaleDateString("de-DE");
/** Punkte mit Nachkommastellen: gespeichert als ganze Zahl × 10^decimals (games.json pointsDecimals). */
const showPoints = (p: number, decimals = 0) =>
  decimals > 0 ? (p / 10 ** decimals).toLocaleString("de-DE", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : p;

const time = (s: number | null) =>
  s === null ? "–" : s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min` : `${s} s`;
const POKAL = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7.5 3.5h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 5.5H4.5v1.2a3.4 3.4 0 0 0 3.3 3.4M16.5 5.5h3v1.2a3.4 3.4 0 0 1-3.3 3.4M12 13.5v3.5M8.5 20.5h7M9.5 17h5v3.5h-5z" />
  </svg>
);
const medal = (rank: number) => (rank <= 3 ? ["🥇", "🥈", "🥉"][rank - 1] : rank);

export default function Highscores() {
  const { profile } = useAuth();
  const { games: allowed, error: gamesError } = useAllowedGames();
  const games = useMemo(() => allowed?.filter((g) => g.highscore) ?? null, [allowed]);
  // #/highscores?spiel=<key> (z. B. aus der Verwaltung) wählt das Spiel vor
  const [params] = useSearchParams();
  const [tab, setTab] = useState<string | null>(params.get("spiel"));
  const [variant, setVariant] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      const { data, error: e } = await supabase.rpc("highscore_list");
      if (e) throw e;
      if (active) setRows((data ?? []) as Row[]);
    })().catch((e) => active && setError((e as Error).message));
    return () => { active = false; };
  }, [profile]);

  // Erstes Spiel mit Highscore vorauswählen
  useEffect(() => {
    if (games && !games.some((g) => g.key === tab)) setTab(games[0]?.key ?? null);
  }, [games, tab]);

  const game = games?.find((g) => g.key === tab) ?? null;
  const config = game?.highscore ?? null;

  // Erste Variante vorauswählen ('' = Spiel ohne Varianten)
  useEffect(() => {
    const ids = config?.variants?.map((v) => v.id) ?? [""];
    if (!ids.includes(variant)) setVariant(ids[0]);
  }, [config, variant]);

  const err = error ?? gamesError;
  if (!games && !err) return <main className="page"><h1 className="large-title">Bestenliste</h1><p className="muted">Lade…</p></main>;

  const shown = rows.filter((r) => r.game_key === tab && r.variant === variant);

  return (
    <main className="page">
      <h1 className="large-title">Bestenliste</h1>
      {err && <p className="error">{err}</p>}

      {games && games.length === 0 && (
        <div className="empty">{POKAL}<h3>Noch keine Bestenliste</h3><p>Für deine Spiele gibt es noch keine Bestenlisten.</p></div>
      )}

      {games && games.length > 0 && (
        <div className="tabs">
          {games.map((g) => (
            <button key={g.key} className={tab === g.key ? "" : "secondary"} onClick={() => setTab(g.key)}>
              {g.emoji} {g.title}
            </button>
          ))}
        </div>
      )}

      {config && (
        <>
          {config.variants && (
            <div className="segmented" role="group" aria-label="Stufe">
              {config.variants.map((v) => (
                <button key={v.id} type="button" aria-pressed={variant === v.id} onClick={() => setVariant(v.id)}>
                  {v.label}
                </button>
              ))}
            </div>
          )}
          {shown.length === 0 ? (
            <div className="rank-card empty">{POKAL}<h3>Noch keine Ergebnisse</h3><p>Spiel eine Runde – dann stehst du hier.</p></div>
          ) : (
            <div className="rank-card">
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Spieler</th><th>{config.pointsLabel}</th>
                  {config.showTime && <th>Zeit</th>}
                  <th className="col-date">Datum</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.rank} className={r.is_me ? "me" : undefined}>
                    <td className="rank">{medal(r.rank)}</td>
                    <td className="name">
                      {r.username}
                      <div className="player-groups">
                        👥 {r.groups.map((name, i) => <span key={name}>{i > 0 && ", "}<span className="nowrap">{name}</span></span>)}
                      </div>
                    </td>
                    <td className="points">
                      {config.pointsIcon && `${config.pointsIcon} `}
                      {showPoints(r.points, config.pointsDecimals)}{r.max_points !== null && ` / ${r.max_points}`}
                    </td>
                    {config.showTime && <td className="time">{time(r.seconds)}</td>}
                    <td className="date col-date">{date(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
          <p className="footnote">{config.rule}</p>
        </>
      )}
    </main>
  );
}
