import { useState, type FormEvent } from "react";
import { supabase, type Category } from "../../lib/supabase";
import { GAMES } from "../../games/catalog";
import { check, useAdmin } from "./data";
import { katLabel } from "./Gruppen";
import { Dialog, Kopf, Laden } from "./ui";

/** /admin/kategorien – Liste, anlegen, löschen */
export default function Kategorien() {
  const { categories, gameCategory, loaded, run } = useAdmin();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [loeschen, setLoeschen] = useState<Category | null>(null);

  const anlegen = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    const sort_order = Math.max(0, ...categories.map((c) => c.sort_order)) + 10;
    void run(() => check(supabase.from("categories").insert({ name: n, emoji: emoji.trim(), sort_order })), `Kategorie „${n}“ angelegt`)
      .then((ok) => { if (ok) { setName(""); setEmoji(""); } });
  };
  const weg = async (c: Category) => {
    await run(() => check(supabase.from("categories").delete().eq("id", c.id)), `Kategorie „${c.name}“ gelöscht`);
    setLoeschen(null);
  };

  return (
    <main className="page admin">
      <Kopf titel="Kategorien" zurueck="/admin" lead="Die Übersicht zeigt die Spiele nach Kategorien (z. B. Schulfächer)." />
      <form onSubmit={anlegen} className="inline-form">
        <input aria-label="Emoji" placeholder="🎨" value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={10} className="emoji-input" />
        <input aria-label="Neue Kategorie" placeholder="Neue Kategorie, z. B. Kunst" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
        <button>Anlegen</button>
      </form>
      {!loaded ? <Laden /> : (
        <ul className="list spaced">
          {categories.map((c) => {
            const spiele = GAMES.filter((g) => gameCategory.get(g.key) === c.id);
            return (
              <li key={c.id} className="row">
                <span className="row-text">
                  <span className="row-title">{katLabel(c)}</span>
                  <span className="row-sub">{spiele.length ? spiele.map((g) => g.title).join(", ") : "noch keine Spiele"}</span>
                </span>
                <button type="button" className="icon-btn ghost-danger" aria-label={`${c.name} löschen`} onClick={() => setLoeschen(c)}>🗑️</button>
              </li>
            );
          })}
          {!categories.length && <li className="row empty-row">Noch keine Kategorien.</li>}
        </ul>
      )}
      <p className="footnote">Die Kategorie eines Spiels stellst du unter Spiele ein.</p>
      {loeschen && (
        <Dialog titel={`„${loeschen.name}“ löschen?`} onClose={() => setLoeschen(null)}>
          <p>Ihre Spiele stehen danach unter „Weitere Spiele“.</p>
          <div className="sheet-buttons">
            <button type="button" className="secondary" onClick={() => setLoeschen(null)}>Abbrechen</button>
            <button type="button" className="danger" onClick={() => void weg(loeschen)}>Löschen</button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
