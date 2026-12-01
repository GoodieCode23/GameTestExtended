import { useMemo, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase, type Role } from "../../lib/supabase";
import { useAuth } from "../../auth/AuthProvider";
import { callAdmin, check, kindPasswort, useAdmin, zugangTeilen } from "./data";
import { Dialog, Kopf, Laden, Schalter, Segment, Zeile } from "./ui";

const ROLLEN: { id: Role; text: string }[] = [{ id: "user", text: "Spieler" }, { id: "admin", text: "Admin" }];
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

/** Rückmeldung nach dem Teilen */
function teilenToast(toast: (t: string, ok?: boolean) => void, r: Awaited<ReturnType<typeof zugangTeilen>>) {
  if (r === "kopiert") toast("Zugang kopiert – jetzt z. B. in eine Nachricht einfügen");
  if (r === "fehler") toast("Teilen ging nicht – Name und Passwort bitte selbst weitergeben", false);
}

/** Passwortfeld mit Würfel (neuer Vorschlag) – sichtbar, damit man es abschreiben kann */
function PasswortFeld({ wert, onChange }: { wert: string; onChange: (w: string) => void }) {
  return (
    <div className="field-row">
      <input
        aria-label="Passwort" value={wert} onChange={(e) => onChange(e.target.value)} minLength={8} required
        autoComplete="off" autoCapitalize="none" spellCheck={false} className="mono"
      />
      <button type="button" className="secondary icon-btn" onClick={() => onChange(kindPasswort())} aria-label="Neues Passwort würfeln" title="Neues Passwort würfeln">🎲</button>
    </div>
  );
}

/** /admin/spieler – Suche, Filter, Gruppen als Untertitel */
export function SpielerListe() {
  const { users, groupsOf, loaded } = useAdmin();
  const [suche, setSuche] = useState("");
  const [filter, setFilter] = useState<"alle" | "ohne">("alle");
  const liste = useMemo(() => users.filter((u) =>
    u.username.includes(suche.trim().toLowerCase()) &&
    (filter === "alle" || (u.role !== "admin" && !groupsOf(u.id).length))), [users, suche, filter, groupsOf]);
  return (
    <main className="page admin">
      <Kopf titel="Spieler" zurueck="/admin" />
      <input type="search" className="search" placeholder="Suchen" aria-label="Spieler suchen" value={suche}
        onChange={(e) => setSuche(e.target.value)} autoCapitalize="none" spellCheck={false} />
      <Segment label="Filter" werte={[{ id: "alle", text: "Alle" }, { id: "ohne", text: "Ohne Gruppe" }]} wert={filter} onChange={setFilter} />
      <ul className="list spaced">
        <Zeile to="/admin/spieler/neu" icon={<span className="icon-plus">＋</span>} titel={<span className="accent">Neuen Spieler anlegen</span>} />
      </ul>
      {!loaded ? <Laden /> : (
        <ul className="list spaced">
          {liste.map((u) => {
            const gs = groupsOf(u.id);
            return (
              <Zeile key={u.id} to={`/admin/spieler/${u.id}`} icon={<span className="avatar small">{u.username.slice(0, 1)}</span>}
                titel={u.username} unter={u.role === "admin" ? "Admin · sieht alle Spiele" : gs.map((g) => g.name).join(", ") || undefined}
                warn={u.role !== "admin" && !gs.length ? "Ohne Gruppe – sieht keine Spiele" : undefined} />
            );
          })}
          {!liste.length && <li className="row empty-row">Keine Spieler gefunden.</li>}
        </ul>
      )}
    </main>
  );
}

/** /admin/spieler/neu */
export function SpielerNeu() {
  const { groups, run, toast } = useAdmin();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState(kindPasswort);
  const [role, setRole] = useState<Role>("user");
  const [auswahl, setAuswahl] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const name = username.trim().toLowerCase();

  const anlegen = async (e: FormEvent) => {
    e.preventDefault();
    if (!USERNAME_RE.test(name)) { toast("Name: 3–20 Zeichen, nur a–z, 0–9 und _", false); return; }
    setBusy(true);
    let id = "";
    const ok = await run(async () => {
      const { user } = await callAdmin<{ user: { id: string } }>({ action: "create", username: name, password, role });
      id = user.id;
      if (auswahl.size) await check(supabase.from("user_groups").insert([...auswahl].map((group_id) => ({ user_id: user.id, group_id }))));
    }, `${name} angelegt`);
    setBusy(false);
    if (!ok) return;
    teilenToast(toast, await zugangTeilen(name, password));
    navigate(`/admin/spieler/${id}`, { replace: true });
  };

  return (
    <main className="page admin">
      <Kopf titel="Neuer Spieler" zurueck="/admin/spieler" zurueckText="Spieler" />
      <form onSubmit={anlegen} className="admin-form">
        <h2 className="list-header">Benutzername</h2>
        <div className="list-box">
          <input aria-label="Benutzername" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="z. B. sternenfuchs"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} required maxLength={20} />
        </div>
        <p className="footnote">Am besten ein Fantasiename – nicht der echte Name des Kindes. 3–20 Zeichen: a–z, 0–9, _</p>

        <h2 className="list-header">Passwort</h2>
        <div className="list-box"><PasswortFeld wert={password} onChange={setPassword} /></div>
        <p className="footnote">Vorschlag zum leichten Merken. 🎲 würfelt einen neuen. Mindestens 8 Zeichen.</p>

        <h2 className="list-header">Rolle</h2>
        <Segment label="Rolle" werte={ROLLEN} wert={role} onChange={setRole} />

        {groups.length > 0 && <>
          <h2 className="list-header">Gruppen</h2>
          <ul className="list">
            {groups.map((g) => (
              <Schalter key={g.id} titel={g.name} an={auswahl.has(g.id)} onChange={(an) => setAuswahl((s) => {
                const n = new Set(s); if (an) n.add(g.id); else n.delete(g.id); return n;
              })} />
            ))}
          </ul>
          <p className="footnote">Ein Spieler sieht die Spiele seiner Gruppen.</p>
        </>}

        <button className="big block" disabled={busy}>{busy ? "Lege an…" : "Anlegen und Zugang teilen"}</button>
      </form>
    </main>
  );
}

/** /admin/spieler/:id */
export function SpielerDetail() {
  const { id = "" } = useParams();
  const { profile } = useAuth();
  const { users, groups, loaded, userGroups, setUserGroup, setRole, run, toast } = useAdmin();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<"passwort" | "loeschen" | null>(null);
  const [neuesPw, setNeuesPw] = useState("");
  const u = users.find((x) => x.id === id);
  if (!loaded) return <main className="page admin"><Kopf titel="Spieler" zurueck="/admin/spieler" zurueckText="Spieler" /><Laden /></main>;
  if (!u) return <main className="page admin"><Kopf titel="Nicht gefunden" zurueck="/admin/spieler" zurueckText="Spieler" /></main>;
  const ich = u.id === profile?.id;

  const passwortSpeichern = async (e: FormEvent) => {
    e.preventDefault();
    const pw = neuesPw;
    const ok = await run(() => callAdmin({ action: "resetPassword", userId: u.id, password: pw }), "Neues Passwort gespeichert");
    if (!ok) return;
    setDialog(null);
    teilenToast(toast, await zugangTeilen(u.username, pw));
  };
  const loeschen = async () => {
    const ok = await run(() => callAdmin({ action: "delete", userId: u.id }), `${u.username} gelöscht`);
    setDialog(null);
    if (ok) navigate("/admin/spieler", { replace: true });
  };

  return (
    <main className="page admin">
      <Kopf titel={u.username} zurueck="/admin/spieler" zurueckText="Spieler"
        lead={`Angelegt am ${new Date(u.created_at).toLocaleDateString("de-DE")}`} />

      <h2 className="list-header">Rolle</h2>
      <Segment label="Rolle" werte={ROLLEN} wert={u.role} disabled={ich} onChange={(r) => { if (!ich && r !== u.role) void setRole(u.id, r); }} />
      {ich && <p className="footnote">Das bist du. Deine eigene Rolle kannst du hier nicht ändern.</p>}

      <h2 className="list-header">Gruppen</h2>
      {groups.length ? (
        <ul className="list">
          {groups.map((g) => (
            <Schalter key={g.id} titel={g.name} an={userGroups.has(`${u.id}|${g.id}`)} onChange={(an) => void setUserGroup(u.id, g.id, an)} />
          ))}
        </ul>
      ) : <p className="footnote">Noch keine Gruppen angelegt.</p>}
      {u.role !== "admin" && !groups.some((g) => userGroups.has(`${u.id}|${g.id}`)) &&
        <p className="footnote warn-text">Ohne Gruppe sieht {u.username} keine Spiele.</p>}

      <h2 className="list-header">Zugang</h2>
      <ul className="list">
        <li className="row"><button type="button" className="list-button" onClick={() => { setNeuesPw(kindPasswort()); setDialog("passwort"); }}>Neues Passwort …</button></li>
        {!ich && <li className="row"><button type="button" className="list-button danger" onClick={() => setDialog("loeschen")}>Spieler löschen …</button></li>}
      </ul>

      {dialog === "passwort" && (
        <Dialog titel={`Neues Passwort für ${u.username}`} onClose={() => setDialog(null)}>
          <form onSubmit={passwortSpeichern}>
            <PasswortFeld wert={neuesPw} onChange={setNeuesPw} />
            <p className="footnote">Danach kannst du den Zugang teilen. Das alte Passwort gilt dann nicht mehr.</p>
            <div className="sheet-buttons">
              <button type="button" className="secondary" onClick={() => setDialog(null)}>Abbrechen</button>
              <button>Speichern und teilen</button>
            </div>
          </form>
        </Dialog>
      )}
      {dialog === "loeschen" && (
        <Dialog titel={`${u.username} löschen?`} onClose={() => setDialog(null)}>
          <p>Der Spieler, seine Ergebnisse und Spielstände werden gelöscht. Das lässt sich nicht rückgängig machen.</p>
          <div className="sheet-buttons">
            <button type="button" className="secondary" onClick={() => setDialog(null)}>Abbrechen</button>
            <button type="button" className="danger" onClick={() => void loeschen()}>Löschen</button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
