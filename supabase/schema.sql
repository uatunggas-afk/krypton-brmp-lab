-- ============================================================================
-- KRYPTON BRMP Unggas — Skema Database Cloud Terpusat (Supabase PostgreSQL)
-- Jalankan seluruh skrip ini di menu "SQL Editor" pada dashboard Supabase Anda.
-- Menyimpan: Akun Pelanggan/Admin, Pengajuan Uji, Pengaduan F 7.9, dan Semua
-- File Upload Dokumen (Surat Permohonan, Billing SIMPONI, Bukti Bayar, LHU PDF).
-- ============================================================================

create table if not exists public.krypton_users (
  id text primary key,
  username text not null,
  role text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.krypton_submissions (
  id text primary key,
  kode_order text not null,
  pelanggan_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.krypton_complaints (
  id text primary key,
  submission_id text not null,
  pelanggan_id text not null,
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

alter table public.krypton_users enable row level security;
alter table public.krypton_submissions enable row level security;
alter table public.krypton_complaints enable row level security;
alter table public.krypton_files enable row level security;

drop policy if exists "Allow app access users" on public.krypton_users;
create policy "Allow app access users" on public.krypton_users for all using (true) with check (true);

drop policy if exists "Allow app access submissions" on public.krypton_submissions;
create policy "Allow app access submissions" on public.krypton_submissions for all using (true) with check (true);

drop policy if exists "Allow app access complaints" on public.krypton_complaints;
create policy "Allow app access complaints" on public.krypton_complaints for all using (true) with check (true);

drop policy if exists "Allow app access files" on public.krypton_files;
create policy "Allow app access files" on public.krypton_files for all using (true) with check (true);
