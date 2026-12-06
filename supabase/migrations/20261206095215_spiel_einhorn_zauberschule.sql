-- =====================================================================
-- Spiel einhorn-zauberschule („Einhorn Zauberschule“)
--   highscore: 'high' = mehr Punkte sind besser, 'low' = weniger sind besser,
--              'none' = Spiel ohne Highscores (muss zu src/games/games.json passen)
-- Einspielen: Claude via Supabase-MCP apply_migration (siehe CLAUDE.md)
-- =====================================================================

insert into public.games (key, highscore) values ('einhorn-zauberschule', 'high');

-- Freigabe für Gruppen: im Tab Admin (Spiel für die 1. Klasse – passende Gruppe dort einschalten).


-- Kategorie in der Übersicht (ändern im Tab Admin)
insert into public.game_categories (game_key, category_id)
select 'einhorn-zauberschule', c.id from public.categories c
where c.name in ('Mathe', 'Deutsch')
on conflict do nothing;

