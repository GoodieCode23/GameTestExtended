import { GAMES } from "../../games/catalog";
import { useAdmin } from "./data";
import { Kopf, Zeile } from "./ui";

/** /admin – Navigation zum Antippen, je mit Anzahl */
export default function Home() {
  const { users, groups, categories, groupsOf, loaded } = useAdmin();
  const ohneGruppe = users.filter((u) => u.role !== "admin" && !groupsOf(u.id).length).length;
  const n = (x: number) => (loaded ? x : "…");
  return (
    <main className="page admin">
      <Kopf titel="Verwaltung" />
      <ul className="list">
        <Zeile to="/admin/spieler/neu" icon={<span className="icon-plus">＋</span>} titel={<span className="accent">Neuen Spieler anlegen</span>} />
      </ul>
      <h2 className="list-header">Verwalten</h2>
      <ul className="list">
        <Zeile to="/admin/spieler" icon="👤" titel="Spieler" wert={n(users.length)} warn={ohneGruppe ? `${ohneGruppe} ohne Gruppe` : undefined} />
        <Zeile to="/admin/gruppen" icon="👥" titel="Gruppen" wert={n(groups.length)} />
        <Zeile to="/admin/spiele" icon="🎮" titel="Spiele" wert={GAMES.length} />
        <Zeile to="/admin/kategorien" icon="🗂️" titel="Kategorien" wert={n(categories.length)} />
      </ul>
      <h2 className="list-header">Auswerten</h2>
      <ul className="list">
        <Zeile to="/admin/statistik" icon="📊" titel="Statistik" />
      </ul>
    </main>
  );
}
