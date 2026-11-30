-- Jalankan sekali di Supabase SQL Editor (setelah migration-v14.sql)
-- Peserta yang sudah menyatakan tidak ikut: admin menandainya di halaman Peserta (tombol "Tidak ikut").
-- Peserta yang ditandai tidak ikut tidak dihitung sebagai "belum dapat kamar" di halaman Kamar.

alter table employees add column if not exists tidak_ikut_at timestamptz;   -- kapan ditandai tidak ikut (kosong = ikut)
alter table employees add column if not exists tidak_ikut_ket text;        -- alasan atau keterangan (opsional)
create index if not exists employees_tidak_ikut_idx on employees(tidak_ikut_at);

grant all on all tables in schema public to service_role;
notify pgrst, 'reload schema';
