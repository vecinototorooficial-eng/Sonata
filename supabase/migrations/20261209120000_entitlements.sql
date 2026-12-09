create table if not exists public.entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null default 'none',
  plan text,
  customer_id text,
  subscription_id text,
  price_id text,
  trial_end timestamptz,
  current_period_end timestamptz,
  reminder_sent_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.entitlements enable row level security;

drop policy if exists entitlements_own_read on public.entitlements;
create policy entitlements_own_read on public.entitlements
  for select using (auth.uid() = user_id);

-- Recordatorio del día 5 (dos días antes del cargo).
-- Actívalo cuando pg_cron y pg_net estén disponibles, y sustituye la URL y la service role:
-- select cron.schedule(
--   'sonata-trial-reminders',
--   '0 8 * * *',
--   $$select net.http_post(
--       url := 'https://TU-PROYECTO.supabase.co/functions/v1/send-trial-reminders',
--       headers := jsonb_build_object('Authorization', 'Bearer TU_SERVICE_ROLE')
--     );$$
-- );
