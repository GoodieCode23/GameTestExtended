-- Platte für Platte: zusätzlich für die Gruppe „Alle“ freigeben
insert into public.game_groups (game_key, group_id)
select 'platte-fuer-platte', g.id from public.groups g
where g.name = 'Alle'
on conflict do nothing;
