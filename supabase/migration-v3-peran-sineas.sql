-- Perbaikan: izinkan peran 'sineas' di tabel pengguna (sebelumnya hanya 'user' dan 'admin').
-- Aman dijalankan berulang, tidak menghapus data.
alter table gotik_users drop constraint if exists gotik_users_role_check;
alter table gotik_users add constraint gotik_users_role_check check (role in ('user','sineas','admin'));
