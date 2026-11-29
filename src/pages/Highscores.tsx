import { useEffect, useMemo, useState } from "react";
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
const medal = (rank: number) => (rank <= 3 ? ["🥇", "🥈", "🥉"][rank - 1] : rank);

export default function Highscores() {
  const { profile } = useAuth();
  const { games: allowed, error: gamesError } = useAllowedGames();
  const games = useMemo(() => allowed?.filter((g) => g.highscore) ?? null, [allowed]);
  const [tab, setTab] = useState<string | null>(null);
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
  if (!games && !err) return <main className="card"><p className="muted">Lade…</p></main>;

  const shown = rows.filter((r) => r.game_key === tab && r.variant === variant);

  return (
    <main className="card">
      <h2>Highscores</h2>
      {err && <p className="error">{err}</p>}

      {games && games.length === 0 && (
        <p className="muted">Für deine Spiele gibt es noch keine Bestenlisten.</p>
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
            <div className="tabs small">
              {config.variants.map((v) => (
                <button key={v.id} className={variant === v.id ? "" : "secondary"} onClick={() => setVariant(v.id)}>
                  {v.label}
                </button>
              ))}
            </div>
          )}
          <p className="muted">{config.rule}</p>
          {shown.length === 0 ? (
            <p className="muted">Noch keine Ergebnisse.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Spieler</th><th>{config.pointsLabel}</th>
                  {config.showTime && <th>Zeit</th>}
                  <th>Datum</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.rank} className={r.is_me ? "me" : undefined}>
                    <td>{medal(r.rank)}</td>
                    <td>
                      {r.username}
                      <div className="player-groups">
                        👥 {r.groups.map((name, i) => <span key={name}>{i > 0 && ", "}<span className="nowrap">{name}</span></span>)}
                      </div>
                    </td>
                    <td>
                      {config.pointsIcon && `${config.pointsIcon} `}
                      {showPoints(r.points, config.pointsDecimals)}{r.max_points !== null && ` / ${r.max_points}`}
                    </td>
                    {config.showTime && <td>{time(r.seconds)}</td>}
                    <td>{date(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </main>
  );
}
