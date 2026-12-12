-- Borrado de la cuenta desde la app (requisito de Google Play).
-- El usuario autenticado borra sus datos en la nube y su usuario de auth.
-- entitlements y user_progress ya tienen ON DELETE CASCADE; se borran explícitamente igualmente.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.user_progress where user_id = v_uid;
  delete from public.entitlements where user_id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
