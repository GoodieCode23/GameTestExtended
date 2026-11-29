-- =====================================================================
-- Gruppen, Freigaben und Highscores neu geregelt (Teil 2 von 2)
--
-- ERST NACH DEM DEPLOY einspielen: Die neue App liest Bestenlisten nur
-- noch ueber highscore_list() (20261129120000_gruppen_rechte.sql). Die
-- alte App braucht die View game_highscores, die hier entfernt wird.
--
-- Danach sieht ein Spieler direkt aus den Tabellen nur noch:
--   profiles    : sein eigenes Profil
--   user_groups : seine eigenen Mitgliedschaften
--   game_scores : seine eigenen Ergebnisse
--   (Admins: alles)
-- Mitspieler erscheinen ausschliesslich in highscore_list() – mit Name,
-- Ergebnis und den gemeinsamen Gruppen, nie mit fremden Gruppen.
--
-- Ausserdem weg: die alten Labyrinth-Ergebnisse (seit
-- 20261121140000_game_scores.sql nach game_scores kopiert, von der App
-- nicht mehr benutzt) und die Hilfsfunktionen can_see_score /
-- shares_group_with.
-- =====================================================================

-- ---------- alte Views und Tabellen -----------------------------------
drop view public.game_highscores;
drop view public.labyrinth_highscores;
drop table public.labyrinth_scores;

-- ---------- game_scores: nur eigene lesen -----------------------------
drop policy "game_scores: read same group" on public.game_scores;
create policy "game_scores: read own or admin"
  on public.game_scores for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop function public.can_see_score(uuid, text);

-- ---------- user_groups: nur eigene Mitgliedschaften ------------------
drop policy "user_groups: read own groups" on public.user_groups;
create policy "user_groups: read own or admin"
  on public.user_groups for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- profiles: nur das eigene Profil ---------------------------
drop policy "profiles: read self, group mates or admin" on public.profiles;
create policy "profiles: read own or admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop function public.shares_group_with(uuid);
