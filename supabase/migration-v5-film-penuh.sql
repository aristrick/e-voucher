-- Migrasi v5: film penuh (Dailymotion) di samping trailer (YouTube). Jalankan SEKALI di Supabase > SQL Editor. Aman diulang.
alter table gotik_films add column if not exists film_penuh text;   -- ID video Dailymotion, mis. xc1vttm
