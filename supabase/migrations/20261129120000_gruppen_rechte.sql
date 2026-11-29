-- =====================================================================
-- Gruppen, Freigaben und Highscores neu geregelt (Teil 1 von 2)
--
-- Datenmodell (unveraendert, schon n:m):
--   groups      : Gruppen, z. B. Klasse-3c, Fisser-Flitzer
--   user_groups : Spieler <-> Gruppe (ein Spieler in beliebig vielen Gruppen)
--   game_groups : Spiel   <-> Gruppe (ein Spiel in beliebig vielen Gruppen)
--
-- Regeln:
--   1) Ein Spieler sieht und spielt nur Spiele, die mindestens einer seiner
--      Gruppen zugewiesen sind (can_play; Admins: alle).
--   2) Pro Spiel (und Variante) gibt es genau EINE Bestenliste. Sie enthaelt
--      nur Spieler, die mit dem Betrachter eine Gruppe teilen, der das Spiel
--      zugewiesen ist. Jeder Spieler steht einmal darin (bestes Ergebnis),
--      mit genau diesen gemeinsamen Gruppen – fremde Gruppen sieht man nie.
--      -> Funktion highscore_list() unten. Admins zaehlen als Mitglied
--         aller Gruppen (my_group_ids).
--   3) Gruppen anlegen/aendern/loeschen und alle Zuordnungen: nur Admins.
--   4) Ergebnisse: jeder nur eigene eintragen; Aendern/Loeschen gar nicht
--      (kein GRANT, keine Policy).
--
-- Lesen per RLS ab jetzt nur noch so weit wie noetig:
--   groups      : eigene Gruppen (Admin: alle)            – vorher: alle
--   game_groups : Freigaben eigener Gruppen (Admin: alle)  – vorher: alle
--   profiles    : sich selbst, Mitspieler aus eigenen Gruppen, Admin: alle
--                                                          – vorher: alle
--
-- Rueckwaertskompatibel: Die veroeffentlichte App liest groups/game_groups
-- nur fuer die eigenen Gruppen und die alte View game_highscores laeuft
-- weiter (sie braucht Mitspieler-Profile, Mitspieler-Ergebnisse und
-- user_groups der eigenen Gruppen). Nach dem Deploy raeumt
-- 20261129120100_gruppen_rechte_nach_deploy.sql auf und schraenkt
-- profiles, user_groups und game_scores weiter ein.
-- =====================================================================

-- ---------- groups: nur eigene Gruppen sichtbar -----------------------
-- my_group_ids() (20261121120000_group_highscores.sql): eigene Gruppen,
-- fuer Admins alle Gruppen.
drop policy "groups: authenticated can read" on public.groups;
create policy "groups: read own or admin"
  on public.groups for select to authenticated
  using (id in (select public.my_group_ids()));

-- ---------- game_groups: nur Freigaben eigener Gruppen sichtbar -------
drop policy "game_groups: authenticated can read" on public.game_groups;
create policy "game_groups: read own or admin"
  on public.game_groups for select to authenticated
  using (group_id in (select public.my_group_ids()));

-- ---------- profiles: keine fremden Spieler mehr sichtbar -------------
-- Uebergang: Mitspieler aus eigenen Gruppen bleiben sichtbar, solange die
-- alte View game_highscores noch benutzt wird (entfaellt nach dem Deploy).
create function public.shares_group_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_groups theirs
    where theirs.user_id = p_user_id
      and theirs.group_id in (select public.my_group_ids())
  );
$$;

revoke execute on function public.shares_group_with(uuid) from public, anon;
grant execute on function public.shares_group_with(uuid) to authenticated;

drop policy "profiles: authenticated can read" on public.profiles;
create policy "profiles: read self, group mates or admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()) or public.shares_group_with(id));

-- ---------- Bestenliste ------------------------------------------------
-- highscore_list(p_game_key, p_limit)
--   p_game_key : ein Spiel, oder null = alle Spiele des Betrachters
--   p_limit    : Plaetze je Liste (Spiel + Variante), 1–100, Standard 10
-- Ergebnis: eine Zeile je Platz, sortiert nach Spiel, Variante, Platz.
--   groups : gemeinsame Gruppen von Betrachter und Spieler, denen das Spiel
--            zugewiesen ist (alphabetisch)
--   is_me  : Zeile des Betrachters
-- Reihenfolge: bessere Punkte ('high' = mehr, 'low' = weniger), bei
-- Gleichstand kuerzere Zeit, dann frueheres Datum. Pro Spieler zaehlt nur
-- das beste Ergebnis.
-- security definer: rechnet direkt mit auth.uid() und gibt nur die
-- erlaubten Spalten heraus – Spieler brauchen dafuer keine Leserechte auf
-- fremde Ergebnisse, Profile oder Mitgliedschaften.
create function public.highscore_list(p_game_key text default null, p_limit integer default 10)
returns table (
  game_key   text,
  variant    text,
  rank       integer,
  username   text,
  groups     text[],
  points     integer,
  max_points integer,
  seconds    integer,
  created_at timestamptz,
  is_me      boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with viewer_groups as (            -- Gruppen des Betrachters (Admin: alle)
    select gr.id, gr.name
    from public.groups gr
    where gr.id in (select public.my_group_ids())
  ),
  players as (                       -- Spieler je Spiel mit den gemeinsamen Gruppen
    select gg.game_key, ug.user_id, array_agg(vg.name order by vg.name) as groups
    from viewer_groups vg
    join public.game_groups gg on gg.group_id = vg.id
    join public.user_groups ug on ug.group_id = vg.id
    where p_game_key is null or gg.game_key = p_game_key
    group by gg.game_key, ug.user_id
  ),
  scored as (
    select s.game_key, s.variant, s.user_id, s.points, s.max_points, s.seconds, s.created_at,
           pl.groups,
           case when g.highscore = 'high' then -s.points else s.points end as sort_points
    from players pl
    join public.game_scores s on s.game_key = pl.game_key and s.user_id = pl.user_id
    join public.games g on g.key = s.game_key and g.highscore <> 'none'
  ),
  best as (                          -- bestes Ergebnis je Spieler, Spiel und Variante
    select distinct on (sc.game_key, sc.variant, sc.user_id) sc.*
    from scored sc
    order by sc.game_key, sc.variant, sc.user_id,
             sc.sort_points, sc.seconds asc nulls last, sc.created_at asc
  ),
  ranked as (
    select b.*,
           row_number() over (
             partition by b.game_key, b.variant
             order by b.sort_points, b.seconds asc nulls last, b.created_at asc
           )::integer as rank
    from best b
  )
  select r.game_key, r.variant, r.rank, p.username, r.groups,
         r.points, r.max_points, r.seconds, r.created_at,
         r.user_id = (select auth.uid()) as is_me
  from ranked r
  join public.profiles p on p.id = r.user_id
  where r.rank <= least(greatest(coalesce(p_limit, 10), 1), 100)
  order by r.game_key, r.variant, r.rank;
$$;

revoke execute on function public.highscore_list(text, integer) from public, anon;
grant execute on function public.highscore_list(text, integer) to authenticated;

-- ---------- Index ------------------------------------------------------
-- Ergebnisse je Spieler und Spiel: Bestenliste (Join ueber user_id +
-- game_key) und Plausibilitaetspruefung score_problem (+ created_at).
create index game_scores_user_game_idx on public.game_scores (user_id, game_key, created_at);
-- Der neue Index beginnt mit user_id und ersetzt game_scores_user_id_idx.
drop index public.game_scores_user_id_idx;
