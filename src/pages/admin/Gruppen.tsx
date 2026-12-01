import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase, type Category } from "../../lib/supabase";
import { GAMES, type GameInfo as Game } from "../../games/catalog";
import { check, pairKey, useAdmin } from "./data";
import { Dialog, Kopf, Laden, Schalter, Segment, Zeile } from "./ui";

export const katLabel = (c: Category) => `${c.emoji ? c.emoji + " " : ""}${c.name}`;
/** Erwachsenen-Spiele bekommen ein Altersschild – damit sie nicht aus Versehen bei einer Kinder-Gruppe landen */
export const Altersschild = ({ g }: { g: Game }) =>
  g.zielgruppe === "erwachsene" ? <span className="age-pill" title="Spiel für Erwachsene">Erwachsene</span> : null;

/** Spiele nach Kategorie, in der Reihenfolge der Kategorien, „Ohne Kategorie“ zuletzt */
export function nachKategorie(categories: Category[], gameCategory: Map<string, number>) {
  const teile = categories.map((c) => ({ id: String(c.id), titel: katLabel(c), spiele: GAMES.filter((g) => gameCategory.get(g.key) === c.id) }));
  teile.push({ id: "ohne", titel: "Ohne Kategorie", spiele: GAMES.filter((g) => !gameCategory.has(g.key)) });
  return teile.filter((t) => t.spiele.length);
}

/** /admin/gruppen – Liste und neue Gruppe */
export function GruppenListe() {
  const { groups, membersOf, groupsForGame, loaded, run } = useAdmin();
  const [name, setName] = useState("");
  const anlegen = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    void run(() => check(supabase.from("groups").insert({ name: n })), `Gruppe „${n}“ angelegt`).then((ok) => ok && setName(""));
  };
  return (
    <main className="page admin">
      <Kopf titel="Gruppen" zurueck="/admin" lead="Ein Spieler sieht ein Spiel, wenn es für eine seiner Gruppen freigegeben ist." />
      <form onSubmit={anlegen} className="inline-form">
        <input aria-label="Neue Gruppe" placeholder="Neue Gruppe, z. B. Klasse 3c" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
        <button>Anlegen</button>
      </form>
      {!loaded ? <Laden /> : (
        <ul className="list spaced">
          {groups.map((g) => {
            const m = membersOf(g.id).length, s = GAMES.filter((x) => groupsForGame(x.key).some((y) => y.id === g.id)).length;
            return <Zeile key={g.id} to={`/admin/gruppen/${g.id}`} icon="👥" titel={g.name} unter={`${m} Mitglied${m === 1 ? "" : "er"} · ${s} Spiel${s === 1 ? "" : "e"}`} />;
          })}
          {!groups.length && <li className="row empty-row">Noch keine Gruppen.</li>}
        </ul>
      )}
    </main>
  );
}

/** /admin/gruppen/:id – Spiele | Mitglieder, umbenennen, löschen */
export function GruppeDetail() {
  const { id } = useParams();
  const { groups, users, categories, gameCategory, gameGroups, userGroups, loaded, setGameGroups, setUserGroup, run } = useAdmin();
  const navigate = useNavigate();
  const [ansicht, setAnsicht] = useState<"spiele" | "mitglieder">("spiele");
  const [dialog, setDialog] = useState<"umbenennen" | "loeschen" | null>(null);
  const [neuerName, setNeuerName] = useState("");
  const g = groups.find((x) => String(x.id) === id);
  if (!loaded) return <main className="page admin"><Kopf titel="Gruppe" zurueck="/admin/gruppen" zurueckText="Gruppen" /><Laden /></main>;
  if (!g) return <main className="page admin"><Kopf titel="Nicht gefunden" zurueck="/admin/gruppen" zurueckText="Gruppen" /></main>;
  const freigegeben = (key: string) => gameGroups.has(pairKey(key, g.id));

  const umbenennen = async (e: FormEvent) => {
    e.preventDefault();
    const n = neuerName.trim();
    if (!n) return;
    if (await run(() => check(supabase.from("groups").update({ name: n }).eq("id", g.id)), `Heißt jetzt „${n}“`)) setDialog(null);
  };
  const loeschen = async () => {
    const ok = await run(() => check(supabase.from("groups").delete().eq("id", g.id)), `Gruppe „${g.name}“ gelöscht`);
    setDialog(null);
    if (ok) navigate("/admin/gruppen", { replace: true });
  };

  return (
    <main className="page admin">
      <Kopf titel={g.name} zurueck="/admin/gruppen" zurueckText="Gruppen" />
      <Segment label="Ansicht" werte={[{ id: "spiele", text: "Spiele" }, { id: "mitglieder", text: "Mitglieder" }]} wert={ansicht} onChange={setAnsicht} />

      {ansicht === "spiele" ? (
        <>
          <p className="footnote">{GAMES.filter((x) => freigegeben(x.key)).length} von {GAMES.length} Spielen freigegeben.</p>
          {nachKategorie(categories, gameCategory).map((t) => (
            <section key={t.id}>
              <div className="list-header with-actions">
                <h2>{t.titel}</h2>
                <span>
                  <button type="button" className="link-btn" onClick={() => void setGameGroups(t.spiele.map((x) => x.key), g.id, true)}>Alle</button>
                  <button type="button" className="link-btn" onClick={() => void setGameGroups(t.spiele.map((x) => x.key), g.id, false)}>Keine</button>
                </span>
              </div>
              <ul className="list">
                {t.spiele.map((x) => (
                  <Schalter key={x.key} titel={<>{x.emoji} {x.title}</>} extra={<Altersschild g={x} />} unter={x.age}
                    an={freigegeben(x.key)} onChange={(an) => void setGameGroups([x.key], g.id, an)} />
                ))}
              </ul>
            </section>
          ))}
        </>
      ) : (
        <>
          <p className="footnote">Admins sehen ohnehin alle Spiele.</p>
          <ul className="list spaced">
            {users.filter((u) => u.role !== "admin").map((u) => (
              <Schalter key={u.id} titel={u.username} an={userGroups.has(pairKey(u.id, g.id))} onChange={(an) => void setUserGroup(u.id, g.id, an)} />
            ))}
          </ul>
        </>
      )}

      <h2 className="list-header">Gruppe</h2>
      <ul className="list">
        <li className="row"><button type="button" className="list-button" onClick={() => { setNeuerName(g.name); setDialog("umbenennen"); }}>Umbenennen …</button></li>
        <li className="row"><button type="button" className="list-button danger" onClick={() => setDialog("loeschen")}>Gruppe löschen …</button></li>
      </ul>

      {dialog === "umbenennen" && (
        <Dialog titel="Gruppe umbenennen" onClose={() => setDialog(null)}>
          <form onSubmit={umbenennen}>
            <input aria-label="Name der Gruppe" value={neuerName} onChange={(e) => setNeuerName(e.target.value)} maxLength={40} required />
            <div className="sheet-buttons">
              <button type="button" className="secondary" onClick={() => setDialog(null)}>Abbrechen</button>
              <button>Speichern</button>
            </div>
          </form>
        </Dialog>
      )}
      {dialog === "loeschen" && (
        <Dialog titel={`„${g.name}“ löschen?`} onClose={() => setDialog(null)}>
          <p>Die Spieler bleiben erhalten, verlieren aber diese Gruppe und damit ihre Spiele daraus.</p>
          <div className="sheet-buttons">
            <button type="button" className="secondary" onClick={() => setDialog(null)}>Abbrechen</button>
            <button type="button" className="danger" onClick={() => void loeschen()}>Löschen</button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
