import { nikSah } from './data';
export const KOLOM = [['nama', 'Nama lengkap sesuai KTP'], ['wa', 'Nomor WhatsApp'], ['nik', 'NIK (16 digit)'], ['lahir', 'Tanggal lahir'], ['kota', 'Kota domisili'], ['alamat', 'Alamat lengkap']];
export const sah = {
  nama: (v) => v.length >= 3, wa: (v) => /^(\+?62|0)8[0-9]{8,12}$/.test(v), nik: (v) => nikSah(v),
  lahir: (v) => /^\d{4}-\d{2}-\d{2}$/.test(v), kota: (v) => v.length >= 3, alamat: (v) => v.length >= 10,
};
export const nilai = (u) => ({ ...(u?.profil || {}), nama: u?.profil?.nama || u?.nama || '', wa: u?.profil?.wa || u?.wa || '' });
export const persen = (u) => { const v = nilai(u); return Math.round(100 * KOLOM.filter(([k]) => sah[k](String(v[k] || ''))).length / KOLOM.length); };
