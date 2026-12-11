-- Progreso de práctica sincronizado entre dispositivos (una fila por usuario).
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_progress enable row level security;

-- Los privilegios por defecto de Supabase abren la tabla a anon: se cierran y se concede solo lo necesario.
revoke all on public.user_progress from anon, authenticated;
grant select, insert, update on public.user_progress to authenticated;

drop policy if exists user_progress_own_select on public.user_progress;
create policy user_progress_own_select on public.user_progress
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists user_progress_own_insert on public.user_progress;
create policy user_progress_own_insert on public.user_progress
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists user_progress_own_update on public.user_progress;
create policy user_progress_own_update on public.user_progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
