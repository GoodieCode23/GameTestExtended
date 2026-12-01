import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../auth/AuthProvider";

// Profil: Name, eigene Gruppen und Abmelden (früher oben rechts in der Kopfzeile).
// Ein Spieler liest nur seine eigenen Gruppen (RLS), ein Admin sieht ohnehin alle – darum für Admins keine Liste.
export default function Profile() {
  const { profile, signOut } = useAuth();
  const isAdmin = profile?.role === "admin";
  const [groups, setGroups] = useState<string[] | null>(null);

  useEffect(() => {
    if (!profile || isAdmin) return;
    let active = true;
    supabase.from("groups").select("name").order("name").then(({ data, error }) => {
      if (active && !error) setGroups((data ?? []).map((g) => g.name as string));
    });
    return () => { active = false; };
  }, [profile, isAdmin]);

  const abmelden = () => {
    if (window.confirm("Wirklich abmelden? Zum Weiterspielen brauchst du dann wieder Name und Passwort.")) void signOut();
  };

  return (
    <main className="page">
      <h1 className="large-title">Profil</h1>
      <section className="profile-head">
        <div className="avatar" aria-hidden="true">{profile?.username.slice(0, 1)}</div>
        <h2>{profile?.username}</h2>
        <span className="muted">{isAdmin ? "Admin" : "Spieler"}</span>
      </section>

      {isAdmin ? (
        <p className="footnote center">Als Admin siehst du alle Spiele und alle Gruppen.</p>
      ) : groups && (
        <>
          <h2 className="list-header">Deine Gruppen</h2>
          {groups.length ? (
            <ul className="list">{groups.map((g) => <li key={g}>{g}</li>)}</ul>
          ) : (
            <p className="footnote">Du bist noch in keiner Gruppe. Frag den Admin.</p>
          )}
        </>
      )}

      <h2 className="list-header">Konto</h2>
      <ul className="list">
        <li><button type="button" className="list-button danger" onClick={abmelden}>Abmelden</button></li>
      </ul>
    </main>
  );
}
