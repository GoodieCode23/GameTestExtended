-- =====================================================================
-- Verwaltung: Rolle eines Spielers ändern (Spieler ↔ Admin).
-- Bisher ging das nur beim Anlegen (Edge Function admin-users, app_metadata.role).
-- profiles bleibt für Clients schreibgeschützt; nur diese Funktion ändert die Rolle:
--   - nur Admins dürfen sie aufrufen (is_admin())
--   - die eigene Rolle nicht (so bleibt immer mindestens ein Admin übrig: der Aufrufer)
-- Die Rolle in app_metadata wird mitgeändert, damit beide Stellen übereinstimmen.
-- Rückwärtskompatibel: nur eine neue Funktion, die veröffentlichte App nutzt sie noch nicht.
-- =====================================================================

create function public.admin_set_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Nur für Admins' using errcode = '42501';
  end if;
  if p_user = (select auth.uid()) then
    raise exception 'Die eigene Rolle kannst du nicht ändern' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'user') then
    raise exception 'Unbekannte Rolle' using errcode = '22023';
  end if;

  update public.profiles set role = p_role where id = p_user;
  if not found then
    raise exception 'Spieler nicht gefunden' using errcode = 'P0002';
  end if;

  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', p_role)
   where id = p_user;
end;
$$;

revoke execute on function public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
