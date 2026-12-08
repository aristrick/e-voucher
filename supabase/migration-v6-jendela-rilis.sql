-- Migrasi v6: jendela rilis tayangan online. Jalankan SEKALI di Supabase > SQL Editor. Aman diulang.
alter table gotik_films add column if not exists online_mulai date;    -- kosong = langsung tersedia
alter table gotik_films add column if not exists online_sampai date;   -- kosong = tanpa batas akhir
