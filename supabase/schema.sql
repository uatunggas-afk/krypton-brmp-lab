-- ============================================================================
-- KRYPTON v4 — Skema PostgreSQL / Supabase untuk Produksi Multi-Perangkat
-- Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas)
-- ============================================================================

create table if not exists public.krypton_state_kv (
  key text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.krypton_files (
  file_id text primary key,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null default 0,
  data_url text not null,
  uploaded_by text not null,
  uploaded_at timestamptz not null default now()
);

alter table public.krypton_state_kv enable row level security;
alter table public.krypton_files enable row level security;

-- Kebijakan akses aplikasi publik/terautentikasi untuk deployment cepat
create policy "Allow app read write state"
  on public.krypton_state_kv
  for all
  using (true)
  with check (true);

create policy "Allow app read write files"
  on public.krypton_files
  for all
  using (true)
  with check (true);
