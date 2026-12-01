import { Link, useParams } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { GAMES } from "../../games/catalog";
import { check, pairKey, useAdmin } from "./data";
import { Altersschild, katLabel, nachKategorie } from "./Gruppen";
import { Kopf, Laden, Schalter, Zeile } from "./ui";

const STATUS: Record<string, string> = { beta: "Beta", entwurf: "Entwurf" };

/** /admin/spiele – nach Kategorie, mit Anzahl der Gruppen */
export function SpieleListe() {
  const { categories, gameCategory, groupsForGame, loaded } = useAdmin();
  return (
    <main className="page admin">
      <Kopf titel="Spiele" zurueck="/admin" />
      {!loaded ? <Laden /> : nachKategorie(categories, gameCategory).map((t) => (
        <section key={t.id}>
          <h2 className="list-header">{t.titel}</h2>
          <ul className="list">
            {t.spiele.map((g) => {
              const n = groupsForGame(g.key).length;
              return (
                <Zeile key={g.key} to={`/admin/spiele/${g.key}`} icon={g.emoji} titel={g.title}
                  unter={n ? groupsForGame(g.key).map((x) => x.name).join(", ") : undefined}
                  warn={n ? undefined : "Für keine Gruppe sichtbar"}>
                  <Altersschild g={g} />
                  {STATUS[g.status] && <span className="badge">{STATUS[g.status]}</span>}
                </Zeile>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}

/** /admin/spiele/:key – Kategorie, Sichtbar für, öffnen, Bestenliste */
export function SpielDetail() {
  const { key } = useParams();
  const { groups, categories, gameCategory, gameGroups, loaded, setGameGroups, run } = useAdmin();
  const g = GAMES.find((x) => x.key === key);
  if (!g) return <main className="page admin"><Kopf titel="Nicht gefunden" zurueck="/admin/spiele" zurueckText="Spiele" /></main>;

  const setKategorie = (value: string) => {
    const cat = categories.find((c) => String(c.id) === value);
    void run(() => check(cat
      ? supabase.from("game_categories").upsert({ game_key: g.key, category_id: cat.id })
      : supabase.from("game_categories").delete().eq("game_key", g.key)),
    cat ? `Kategorie: ${cat.name}` : "Keine Kategorie mehr");
  };

  return (
    <main className="page admin">
      <Kopf titel={`${g.emoji} ${g.title}`} zurueck="/admin/spiele" zurueckText="Spiele" lead={g.description} />
      <p className="footnote tags">
        <span className="badge">{g.age}</span><Altersschild g={g} />{STATUS[g.status] && <span className="badge">{STATUS[g.status]}</span>}
      </p>

      <h2 className="list-header">Kategorie</h2>
      <div className="list-box">
        <select aria-label={`Kategorie für ${g.title}`} value={gameCategory.get(g.key) ?? ""} onChange={(e) => setKategorie(e.target.value)} disabled={!loaded}>
          <option value="">– keine –</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{katLabel(c)}</option>)}
        </select>
      </div>

      <h2 className="list-header">Sichtbar für</h2>
      {!loaded ? <Laden /> : groups.length ? (
        <ul className="list">
          {groups.map((gr) => (
            <Schalter key={gr.id} titel={gr.name} an={gameGroups.has(pairKey(g.key, gr.id))} onChange={(an) => void setGameGroups([g.key], gr.id, an)} />
          ))}
        </ul>
      ) : <p className="footnote">Noch keine Gruppen angelegt.</p>}
      <p className="footnote">Admins sehen jedes Spiel.</p>

      <h2 className="list-header">Spiel</h2>
      <ul className="list">
        <li className="row"><Link className="list-button" to={g.path}>Spiel öffnen</Link></li>
        {g.highscore && <li className="row"><Link className="list-button" to={`/highscores?spiel=${g.key}`}>Bestenliste</Link></li>}
      </ul>
    </main>
  );
}
