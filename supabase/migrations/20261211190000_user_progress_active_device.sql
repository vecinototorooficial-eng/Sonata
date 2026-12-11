-- Un solo dispositivo activo por cuenta: el último que inicia sesión reclama la cuenta.
-- Se guarda en la misma fila de user_progress (RLS y privilegios ya estrictos: solo authenticated y solo su propia fila).
alter table public.user_progress
  add column if not exists active_device_id text,
  add column if not exists active_device_updated_at timestamptz;

alter table public.user_progress drop constraint if exists user_progress_active_device_id_len;
alter table public.user_progress
  add constraint user_progress_active_device_id_len check (active_device_id is null or char_length(active_device_id) between 8 and 80);
