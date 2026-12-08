-- Skema LENGKAP Gotik — jalankan SEKALI di Supabase > SQL Editor (pakai project Supabase BARU untuk Gotik).
-- Sudah terlanjur menjalankan versi sebelumnya? Jangan jalankan file ini lagi, jalankan migration-v2.sql saja.
-- Semua akses lewat server (service role key). Tabel dikunci RLS tanpa policy, jadi tidak bisa dibaca dari browser.

create table if not exists gotik_users (
  id uuid primary key,
  nama text not null,
  email text unique not null,
  wa text,
  pass_hash text not null,
  role text not null default 'user' check (role in ('user','sineas','admin')),
  dibuat timestamptz not null default now()
);

create table if not exists gotik_films (
  id uuid primary key,
  slug text unique not null,
  title text not null,
  type text not null check (type in ('cafe','bioskop','event')),
  genre text, durasi int, tahun int, sutradara text, kota text,
  sinopsis text, poster text,
  published boolean not null default false,
  dibuat timestamptz not null default now()
);

create table if not exists gotik_shows (
  id uuid primary key,
  film_id uuid not null references gotik_films(id) on delete cascade,
  tempat text not null, kota text,
  tanggal date not null,
  jam text not null,                       -- format 'HH:MM' (WIB)
  harga int not null check (harga >= 0),
  kuota int not null check (kuota > 0)
);

create table if not exists gotik_orders (
  id uuid primary key,
  kode text unique not null,               -- contoh GTK-AB12CD, isi QR tiket
  user_id uuid references gotik_users(id),
  show_id uuid not null references gotik_shows(id),
  nama text not null, wa text not null, email text not null,
  qty int not null check (qty between 1 and 6),
  kursi text[] not null default '{}',      -- kursi bioskop, contoh {A1,A2}
  total int not null,
  status text not null default 'menunggu' check (status in ('menunggu','lunas','batal','refund')),
  checkin_at timestamptz,
  dibuat timestamptz not null default now()
);

-- Pengaman dobel-pesan: satu kursi hanya bisa dipegang satu pesanan per jadwal.
create table if not exists gotik_order_seats (
  show_id uuid not null references gotik_shows(id),
  kursi text not null,
  order_id uuid not null references gotik_orders(id) on delete cascade,
  primary key (show_id, kursi)
);

alter table gotik_users enable row level security;
alter table gotik_films enable row level security;
alter table gotik_shows enable row level security;
alter table gotik_orders enable row level security;
alter table gotik_order_seats enable row level security;

-- ============================================================
-- BAGIAN TAMBAHAN: pengajuan sineas + acara gathering
-- ============================================================
-- ===== Pengajuan sineas =====
alter table gotik_films add column if not exists owner_id uuid references gotik_users(id) on delete set null;
alter table gotik_films add column if not exists status text not null default 'disetujui';
alter table gotik_films add column if not exists alasan_tolak text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'gotik_films_status_check') then
    alter table gotik_films add constraint gotik_films_status_check check (status in ('menunggu','disetujui','ditolak'));
  end if;
end $$;

-- ===== Acara gathering =====
create table if not exists gotik_acara (
  id uuid primary key,
  nama text not null,
  tanggal date not null,
  lokasi text, deskripsi text,
  dibuat timestamptz not null default now()
);
create table if not exists gotik_peserta (
  id uuid primary key,
  acara_id uuid not null references gotik_acara(id) on delete cascade,
  nik text not null, nama text not null, cabang text,
  user_id uuid references gotik_users(id) on delete set null,   -- akun yang sudah mengklaim tiket
  kode text unique not null,                                    -- GTH-XXXXXX, isi QR tiket
  checkin_at timestamptz,
  dibuat timestamptz not null default now(),
  unique (acara_id, nik)
);
create table if not exists gotik_kupon (
  id uuid primary key,
  acara_id uuid not null references gotik_acara(id) on delete cascade,
  nama text not null, urutan int not null default 0
);
create table if not exists gotik_redeem (
  id uuid primary key,
  acara_id uuid not null references gotik_acara(id) on delete cascade,
  peserta_id uuid not null references gotik_peserta(id) on delete cascade,
  kupon_id uuid not null references gotik_kupon(id) on delete cascade,
  booth text,
  dibuat timestamptz not null default now(),
  unique (peserta_id, kupon_id)                                 -- satu jenis kupon hanya sekali per peserta
);
create table if not exists gotik_hadiah (
  id uuid primary key,
  acara_id uuid not null references gotik_acara(id) on delete cascade,
  nama text not null, stok int not null check (stok > 0)
);
create table if not exists gotik_pemenang (
  id uuid primary key,
  acara_id uuid not null references gotik_acara(id) on delete cascade,
  hadiah_id uuid not null references gotik_hadiah(id) on delete cascade,
  peserta_id uuid not null references gotik_peserta(id) on delete cascade,
  status text not null default 'menang' check (status in ('menang','batal')),
  dibuat timestamptz not null default now(),
  unique (acara_id, peserta_id)                                 -- satu peserta hanya menang sekali per acara
);
alter table gotik_acara enable row level security;
alter table gotik_peserta enable row level security;
alter table gotik_kupon enable row level security;
alter table gotik_redeem enable row level security;
alter table gotik_hadiah enable row level security;
alter table gotik_pemenang enable row level security;

-- ============================================================
-- BAGIAN v4: pembayaran nyata, trailer, verifikasi sineas
-- ============================================================
-- 1) Pesanan: siklus pembayaran
alter table gotik_orders add column if not exists metode text;
alter table gotik_orders add column if not exists bayar jsonb;            -- nomor VA / data QRIS
alter table gotik_orders add column if not exists kedaluwarsa timestamptz;
alter table gotik_orders add column if not exists dibayar_at timestamptz;
alter table gotik_orders add column if not exists alasan_batal text;
alter table gotik_orders alter column status set default 'menunggu';
alter table gotik_orders drop constraint if exists gotik_orders_status_check;
alter table gotik_orders add constraint gotik_orders_status_check check (status in ('menunggu','lunas','batal','refund'));

-- 2) Film: trailer (ID video Dailymotion)
alter table gotik_films add column if not exists trailer text;

-- 3) Verifikasi sineas (data pribadi: HANYA diakses lewat server dengan service role)
create table if not exists gotik_kyc (
  id uuid primary key,
  film_id uuid not null references gotik_films(id) on delete cascade,
  owner_id uuid references gotik_users(id) on delete set null,
  produser_nama text not null, produser_nik text not null,
  produser_alamat_ktp text not null, produser_alamat_domisili text not null,
  produser_ktp text not null, produser_foto text not null,          -- path berkas di bucket gotik-kyc
  sutradara_nama text not null, sutradara_nik text not null, sutradara_alamat text not null,
  sutradara_ktp text not null,
  bank text not null, no_rek text not null, nama_rek text not null,
  diverifikasi_at timestamptz,
  dibuat timestamptz not null default now()
);
alter table gotik_kyc enable row level security;                    -- tanpa policy: tidak bisa dibaca dari browser

-- 4) Bucket PRIVAT untuk foto KTP / foto produser (jangan dijadikan public!)
insert into storage.buckets (id, name, public) values ('gotik-kyc', 'gotik-kyc', false) on conflict (id) do update set public = false;

-- ============================================================
-- BAGIAN v5: film penuh (Dailymotion)
-- ============================================================
alter table gotik_films add column if not exists film_penuh text;

-- BAGIAN v6: jendela rilis tayangan online
alter table gotik_films add column if not exists online_mulai date;
alter table gotik_films add column if not exists online_sampai date;
