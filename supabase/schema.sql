-- ============================================================
-- SMART CLOSING KASIR — DATABASE SCHEMA (Supabase / PostgreSQL)
-- ============================================================
-- Jalankan file ini di Supabase SQL Editor (Dashboard > SQL Editor > New query)
-- atau via Supabase CLI: supabase db push
-- ============================================================

-- ------------------------------------------------------------
-- EXTENSIONS
-- ------------------------------------------------------------
create extension if not exists "uuid-ossp";

-- ------------------------------------------------------------
-- 1. TABEL: users (profile tambahan di atas Supabase Auth)
-- ------------------------------------------------------------
-- Supabase Auth sudah punya tabel auth.users untuk login (email/password).
-- Tabel ini menyimpan data tambahan: nama kasir, role, toko, dll.
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  nama_kasir text not null,
  email text not null,
  role text not null default 'kasir' check (role in ('kasir', 'admin', 'owner')),
  nama_toko text,
  no_hp text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.users is 'Profil tambahan untuk setiap user (kasir/admin/owner)';

-- ------------------------------------------------------------
-- 2. TABEL: closing_reports (laporan closing harian)
-- ------------------------------------------------------------
create table if not exists public.closing_reports (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  tanggal date not null default current_date,
  nama_kasir text not null,

  -- input utama
  kas_awal numeric(14,2) not null default 0,
  total_penjualan numeric(14,2) not null default 0,
  uang_fisik numeric(14,2) not null default 0,

  -- hasil kalkulasi (disimpan agar histori tidak berubah jika formula berubah di masa depan)
  total_pengeluaran numeric(14,2) not null default 0,
  uang_seharusnya numeric(14,2) not null default 0,
  selisih numeric(14,2) not null default 0,
  status text not null default 'aman' check (status in ('aman', 'plus', 'minus')),

  -- OCR metadata (opsional)
  sumber_input text not null default 'manual' check (sumber_input in ('manual', 'ocr')),
  foto_url text,

  catatan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.closing_reports is 'Satu baris = satu sesi closing kasir pada tanggal tertentu';

create index if not exists idx_closing_reports_user_id on public.closing_reports(user_id);
create index if not exists idx_closing_reports_tanggal on public.closing_reports(tanggal desc);
create index if not exists idx_closing_reports_status on public.closing_reports(status);

-- ------------------------------------------------------------
-- 3. TABEL: expenses (rincian pengeluaran per closing)
-- ------------------------------------------------------------
-- Kategori sudah standar (gas, batu_es, makan, belanja, lainnya) tapi dibuat
-- fleksibel sebagai baris terpisah supaya mudah ditambah kategori baru
-- tanpa migrasi skema, dan supaya algoritma pencocokan nominal bisa
-- membaca rincian per kategori.
create table if not exists public.expenses (
  id uuid primary key default uuid_generate_v4(),
  closing_report_id uuid not null references public.closing_reports(id) on delete cascade,
  kategori text not null check (kategori in ('belanja', 'gas', 'batu_es', 'makan', 'lainnya')),
  label text, -- keterangan bebas, terutama untuk kategori 'lainnya'
  jumlah numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.expenses is 'Rincian pengeluaran (gas, batu es, makan, belanja, lainnya) per sesi closing';

create index if not exists idx_expenses_closing_report_id on public.expenses(closing_report_id);
create index if not exists idx_expenses_kategori on public.expenses(kategori);

-- ------------------------------------------------------------
-- 4. TABEL: discrepancy_reasons (master alasan selisih)
-- ------------------------------------------------------------
create table if not exists public.discrepancy_reasons (
  id uuid primary key default uuid_generate_v4(),
  kode text not null unique, -- e.g. 'gas_belum_dicatat'
  label text not null,       -- e.g. 'Gas belum dicatat'
  kategori_terkait text check (kategori_terkait in ('belanja', 'gas', 'batu_es', 'makan', 'lainnya', null)),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table public.discrepancy_reasons is 'Master daftar alasan/penyebab selisih kas yang bisa dipilih kasir';

-- ------------------------------------------------------------
-- 5. TABEL: discrepancy_history (histori penyebab selisih per closing)
-- ------------------------------------------------------------
create table if not exists public.discrepancy_history (
  id uuid primary key default uuid_generate_v4(),
  closing_report_id uuid not null references public.closing_reports(id) on delete cascade,
  discrepancy_reason_id uuid not null references public.discrepancy_reasons(id),
  user_id uuid not null references public.users(id),
  keterangan_tambahan text,
  created_at timestamptz not null default now()
);

comment on table public.discrepancy_history is 'Catatan penyebab selisih yang dipilih kasir untuk setiap closing yang bermasalah';

create index if not exists idx_discrepancy_history_closing_report_id on public.discrepancy_history(closing_report_id);
create index if not exists idx_discrepancy_history_reason_id on public.discrepancy_history(discrepancy_reason_id);

-- ------------------------------------------------------------
-- TRIGGER: auto-update kolom updated_at
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

drop trigger if exists trg_closing_reports_updated_at on public.closing_reports;
create trigger trg_closing_reports_updated_at
  before update on public.closing_reports
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- TRIGGER: auto-create profile di public.users saat ada signup baru
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, nama_kasir, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nama_kasir', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------
alter table public.users enable row level security;
alter table public.closing_reports enable row level security;
alter table public.expenses enable row level security;
alter table public.discrepancy_reasons enable row level security;
alter table public.discrepancy_history enable row level security;

-- USERS: setiap user bisa lihat & update profil sendiri.
-- Admin/owner bisa lihat semua user (berguna untuk halaman statistik tim).
drop policy if exists "users_select_own_or_admin" on public.users;
create policy "users_select_own_or_admin"
  on public.users for select
  using (
    auth.uid() = id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('admin', 'owner')
    )
  );

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own"
  on public.users for update
  using (auth.uid() = id);

-- CLOSING_REPORTS: kasir hanya bisa lihat & kelola laporan miliknya sendiri.
-- Admin/owner bisa lihat semua laporan (untuk rekap toko).
drop policy if exists "closing_select_own_or_admin" on public.closing_reports;
create policy "closing_select_own_or_admin"
  on public.closing_reports for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('admin', 'owner')
    )
  );

drop policy if exists "closing_insert_own" on public.closing_reports;
create policy "closing_insert_own"
  on public.closing_reports for insert
  with check (auth.uid() = user_id);

drop policy if exists "closing_update_own_or_admin" on public.closing_reports;
create policy "closing_update_own_or_admin"
  on public.closing_reports for update
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('admin', 'owner')
    )
  );

drop policy if exists "closing_delete_own_or_admin" on public.closing_reports;
create policy "closing_delete_own_or_admin"
  on public.closing_reports for delete
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role in ('admin', 'owner')
    )
  );

-- EXPENSES: ikut akses closing_reports induknya
drop policy if exists "expenses_select_via_report" on public.expenses;
create policy "expenses_select_via_report"
  on public.expenses for select
  using (
    exists (
      select 1 from public.closing_reports cr
      where cr.id = closing_report_id
        and (
          cr.user_id = auth.uid()
          or exists (select 1 from public.users u where u.id = auth.uid() and u.role in ('admin','owner'))
        )
    )
  );

drop policy if exists "expenses_insert_via_report" on public.expenses;
create policy "expenses_insert_via_report"
  on public.expenses for insert
  with check (
    exists (
      select 1 from public.closing_reports cr
      where cr.id = closing_report_id and cr.user_id = auth.uid()
    )
  );

drop policy if exists "expenses_delete_via_report" on public.expenses;
create policy "expenses_delete_via_report"
  on public.expenses for delete
  using (
    exists (
      select 1 from public.closing_reports cr
      where cr.id = closing_report_id
        and (
          cr.user_id = auth.uid()
          or exists (select 1 from public.users u where u.id = auth.uid() and u.role in ('admin','owner'))
        )
    )
  );

-- DISCREPANCY_REASONS: semua user yang login boleh baca (master data publik internal)
drop policy if exists "reasons_select_all_authenticated" on public.discrepancy_reasons;
create policy "reasons_select_all_authenticated"
  on public.discrepancy_reasons for select
  using (auth.role() = 'authenticated');

-- DISCREPANCY_HISTORY: ikut akses closing_reports induknya
drop policy if exists "history_select_via_report" on public.discrepancy_history;
create policy "history_select_via_report"
  on public.discrepancy_history for select
  using (
    exists (
      select 1 from public.closing_reports cr
      where cr.id = closing_report_id
        and (
          cr.user_id = auth.uid()
          or exists (select 1 from public.users u where u.id = auth.uid() and u.role in ('admin','owner'))
        )
    )
  );

drop policy if exists "history_insert_via_report" on public.discrepancy_history;
create policy "history_insert_via_report"
  on public.discrepancy_history for insert
  with check (
    exists (
      select 1 from public.closing_reports cr
      where cr.id = closing_report_id and cr.user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- SEED DATA: master alasan selisih (discrepancy_reasons)
-- ------------------------------------------------------------
insert into public.discrepancy_reasons (kode, label, kategori_terkait) values
  ('gas_belum_dicatat', 'Gas belum dicatat', 'gas'),
  ('batu_es_belum_dicatat', 'Batu es belum dicatat', 'batu_es'),
  ('belanja_belum_dicatat', 'Belanja belum dicatat', 'belanja'),
  ('makan_belum_dicatat', 'Makan belum dicatat', 'makan'),
  ('salah_hitung_uang', 'Salah hitung uang fisik', null),
  ('kembalian_salah', 'Ada kembalian yang salah', null),
  ('uang_belum_diterima', 'Ada uang yang belum diterima dari customer', null),
  ('uang_tercecer', 'Ada uang yang tercecer/tertinggal', null),
  ('nota_belum_masuk', 'Ada nota yang belum masuk', null),
  ('lainnya', 'Lainnya', 'lainnya')
on conflict (kode) do nothing;

-- ------------------------------------------------------------
-- SEED DATA DUMMY (opsional, untuk testing)
-- ------------------------------------------------------------
-- NOTE: Seed user dummy TIDAK dibuat di sini karena auth.users harus dibuat
-- melalui Supabase Auth (signup), bukan insert langsung. Setelah Anda
-- signup minimal 1 akun lewat aplikasi, jalankan blok di bawah ini dengan
-- mengganti 'GANTI_DENGAN_USER_ID' dengan id dari akun yang baru dibuat
-- (lihat di Supabase Dashboard > Authentication > Users).
--
-- Contoh seed 5 closing_reports dummy untuk testing statistik & grafik:
--
-- do $$
-- declare
--   v_user_id uuid := 'GANTI_DENGAN_USER_ID';
--   v_report_id uuid;
-- begin
--   -- Closing 1: selisih plus karena gas belum dicatat
--   insert into public.closing_reports
--     (user_id, tanggal, nama_kasir, kas_awal, total_penjualan, uang_fisik,
--      total_pengeluaran, uang_seharusnya, selisih, status)
--   values
--     (v_user_id, current_date - 4, 'Dummy Kasir', 500000, 2000000, 2510000,
--      160000, 2340000, 170000, 'plus')
--   returning id into v_report_id;
--
--   insert into public.expenses (closing_report_id, kategori, jumlah) values
--     (v_report_id, 'belanja', 90000),
--     (v_report_id, 'gas', 50000),
--     (v_report_id, 'batu_es', 20000);
--
--   -- Closing 2: selisih minus
--   insert into public.closing_reports
--     (user_id, tanggal, nama_kasir, kas_awal, total_penjualan, uang_fisik,
--      total_pengeluaran, uang_seharusnya, selisih, status)
--   values
--     (v_user_id, current_date - 3, 'Dummy Kasir', 500000, 1800000, 2150000,
--      130000, 2170000, -20000, 'minus')
--   returning id into v_report_id;
--
--   insert into public.expenses (closing_report_id, kategori, jumlah) values
--     (v_report_id, 'gas', 50000),
--     (v_report_id, 'makan', 80000);
--
--   -- Closing 3: aman (tidak ada selisih)
--   insert into public.closing_reports
--     (user_id, tanggal, nama_kasir, kas_awal, total_penjualan, uang_fisik,
--      total_pengeluaran, uang_seharusnya, selisih, status)
--   values
--     (v_user_id, current_date - 2, 'Dummy Kasir', 500000, 2200000, 2580000,
--      120000, 2580000, 0, 'aman');
-- end $$;

-- ============================================================
-- SELESAI. Setelah menjalankan file ini:
-- 1. Buka Supabase Dashboard > Authentication > Providers, pastikan
--    Email provider aktif.
-- 2. Buka Storage, buat bucket baru bernama "closing-photos" (public)
--    untuk menyimpan foto closing yang diupload untuk OCR.
-- 3. Lanjut ke README.md untuk setup environment variable .env.local
-- ============================================================
