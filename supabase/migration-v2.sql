-- Tambahan untuk yang SUDAH menjalankan gotik-schema.sql versi sebelumnya (login + admin).
-- Aman dijalankan: hanya menambah kolom dan tabel baru, tidak menghapus atau mengubah data yang ada.
-- Film yang sudah ada otomatis berstatus 'disetujui' sehingga tetap tampil.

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

-- ===== Peran sineas =====
alter table gotik_users drop constraint if exists gotik_users_role_check;
alter table gotik_users add constraint gotik_users_role_check check (role in ('user','sineas','admin'));
