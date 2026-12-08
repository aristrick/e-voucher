-- Migrasi v4: pembayaran nyata (menunggu -> lunas), trailer Dailymotion, verifikasi sineas (KTP, NIK, rekening).
-- Jalankan SEKALI di Supabase > SQL Editor. Aman diulang, tidak menghapus data.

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
