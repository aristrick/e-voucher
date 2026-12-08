// DATA CONTOH (fiktif) — dipakai sebagai isi awal database (lihat lib/db.js) dan helper bersama.
// type: 'cafe' = tayang di cafe/ruang komunitas, 'bioskop' = sineas sewa bioskop, 'event' = acara lokal lain
export const TIPE = {
  cafe: 'Nobar di Cafe',
  bioskop: 'Screening Bioskop',
  event: 'Luar Bioskop',
};
export const JENIS_ACARA = {
  kantor: 'Gathering Kantor',
  komunitas: 'Gathering Komunitas',
  keluarga: 'Family Gathering',
  sekolah: 'Reuni & Acara Sekolah',
  lainnya: 'Acara Lainnya',
};

export const FILMS = [
  { slug: 'kala-di-tepi-sungai', title: 'Kala di Tepi Sungai', type: 'bioskop', genre: 'Drama', durasi: 94, tahun: 2026, sutradara: 'Rani Pratiwi', kota: 'Bekasi', hue: 218,
    sinopsis: 'Seorang pemuda kembali ke kampung halamannya di tepi sungai dan menemukan rumah masa kecilnya akan digusur. Film panjang debut sineas Bekasi.',
    shows: [
      { id: 'k1', tempat: 'Bioskop Grand Mall, Studio 2', kota: 'Bekasi', tanggal: '2026-12-19', jam: '15:00', harga: 45000, kuota: 120, sisa: 37 },
      { id: 'k2', tempat: 'Bioskop Grand Mall, Studio 2', kota: 'Bekasi', tanggal: '2026-12-19', jam: '19:00', harga: 45000, kuota: 120, sisa: 82 },
    ] },
  { slug: 'lingsem', title: 'Lingsem', type: 'cafe', genre: 'Dokumenter', durasi: 38, tahun: 2025, sutradara: 'Dito Anggara', kota: 'Bandung', hue: 160,
    sinopsis: 'Dokumenter pendek tentang ingatan yang menempel pada tembok-tembok kota. Diputar bersama diskusi bareng sutradara.',
    shows: [
      { id: 'l1', tempat: 'Kopi Tanpa Nama', kota: 'Bandung', tanggal: '2026-12-12', jam: '19:30', harga: 25000, kuota: 40, sisa: 11 },
    ] },
  { slug: 'sinyal-hilang', title: 'Sinyal Hilang', type: 'cafe', genre: 'Thriller', durasi: 22, tahun: 2026, sutradara: 'Maya Kusuma', kota: 'Jakarta', hue: 280,
    sinopsis: 'Satu malam di desa tanpa sinyal, empat teman, dan satu pesan yang tidak seharusnya terkirim.',
    shows: [
      { id: 's1', tempat: 'Ruang Tengah Coffee', kota: 'Jakarta', tanggal: '2026-12-14', jam: '20:00', harga: 20000, kuota: 35, sisa: 20 },
      { id: 's2', tempat: 'Ruang Tengah Coffee', kota: 'Jakarta', tanggal: '2026-12-15', jam: '20:00', harga: 20000, kuota: 35, sisa: 35 },
    ] },
  { slug: 'ndelik', title: 'Ndelik', type: 'bioskop', genre: 'Horor', durasi: 88, tahun: 2026, sutradara: 'Bagas Wicaksono', kota: 'Yogyakarta', hue: 0,
    sinopsis: 'Horor folklor Jawa tentang sebuah rumah yang menyembunyikan lebih dari satu rahasia keluarga.',
    shows: [
      { id: 'n1', tempat: 'Bioskop Malioboro, Studio 3', kota: 'Yogyakarta', tanggal: '2026-12-27', jam: '16:30', harga: 50000, kuota: 150, sisa: 64 },
    ] },
  { slug: 'meneng', title: 'Meneng', type: 'cafe', genre: 'Drama', durasi: 27, tahun: 2025, sutradara: 'Sekar Ayu', kota: 'Surabaya', hue: 38,
    sinopsis: 'Tiga generasi satu rumah, dan hal-hal yang tidak pernah dibicarakan di meja makan.',
    shows: [
      { id: 'm1', tempat: 'Warung Sinema', kota: 'Surabaya', tanggal: '2026-12-20', jam: '18:30', harga: 20000, kuota: 30, sisa: 5 },
    ] },
  { slug: 'malam-festival-film-pendek', title: 'Malam Festival Film Pendek Bekasi', type: 'event', genre: 'Kompilasi', durasi: 120, tahun: 2026, sutradara: 'Panitia FFP Bekasi', kota: 'Bekasi', hue: 330,
    sinopsis: 'Pemutaran 8 film pendek terpilih karya sineas Bekasi, penghargaan penonton, dan sesi tanya jawab.',
    shows: [
      { id: 'e1', tempat: 'Aula Kreatif Bekasi', kota: 'Bekasi', tanggal: '2026-12-28', jam: '18:00', harga: 30000, kuota: 200, sisa: 143 },
    ] },
  { slug: 'lockdown', title: 'Lockdown', type: 'cafe', genre: 'Komedi', durasi: 25, tahun: 2025, sutradara: 'Fajar Nugraha', kota: 'Semarang', hue: 195,
    sinopsis: 'Dua sahabat terjebak di kosan saat pembatasan dan mencoba bertahan tanpa saling membunuh.',
    shows: [
      { id: 'o1', tempat: 'Kedai Pojok Tembok', kota: 'Semarang', tanggal: '2026-12-16', jam: '19:00', harga: 15000, kuota: 30, sisa: 18 },
    ] },
  { slug: 'rosa', title: 'Rosa', type: 'bioskop', genre: 'Romansa', durasi: 91, tahun: 2026, sutradara: 'Intan Permata', kota: 'Malang', hue: 345,
    sinopsis: 'Surat-surat lama yang ditemukan di toko buku bekas mempertemukan dua orang asing.',
    shows: [
      { id: 'r1', tempat: 'Bioskop Dinoyo, Studio 1', kota: 'Malang', tanggal: '2027-01-10', jam: '14:00', harga: 40000, kuota: 100, sisa: 100 },
    ] },
];

export const rupiah = (n) => 'Rp' + n.toLocaleString('id-ID');
export const tgl = (s) => new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const hargaMulai = (f) => Math.min(...f.shows.map((s) => s.harga));

export const BIAYA_LAYANAN = 2500; // per transaksi (contoh)
export const hueDari = (str) => { let h = 0; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };

// Jadwal masih dibuka bila waktunya (WIB) belum lewat.
export const masihBuka = (s) => new Date(`${s.tanggal}T${s.jam}:00+07:00`).getTime() > Date.now();
// Untuk halaman publik: hanya jadwal yang masih buka; film tanpa jadwal buka disembunyikan.
export const filmTayang = (films, { buangKursi = false } = {}) => films
  .map((f) => ({ ...f, shows: f.shows.filter(masihBuka).map((s) => { if (!buangKursi) return s; const { terisi, ...r } = s; return r; }) }))
  .filter((f) => f.shows.length > 0);

// ---- Denah kursi bioskop ----
// Baris A tepat di bawah layar, huruf I dilewati: A B C D E F G H J K L ...
// Jumlah baris mengikuti kapasitas (kolom 8-16 yang membagi pas, paling dekat 12).
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('');
export function kursiShow(show) {
  let kolom = 12, terbaik = Infinity;
  for (let k = 8; k <= 16; k++) {
    const rows = Math.ceil(show.kuota / k), sisa = rows * k - show.kuota;
    const skor = (rows < 5 || rows > 14 ? 1000 : 0) + sisa * 10 + Math.abs(k - 12);
    if (skor < terbaik) { terbaik = skor; kolom = k; }
  }
  const jmlBaris = Math.ceil(show.kuota / kolom);
  const baris = HURUF.slice(0, jmlBaris).map((r, bi) => {
    const n = bi === jmlBaris - 1 ? show.kuota - kolom * (jmlBaris - 1) : kolom;
    return { r, kursi: Array.from({ length: n }, (_, i) => r + (i + 1)) };
  });
  return { baris, kolom };
}

// ---- Trailer (YouTube) ----
// Menerima tautan youtube.com/watch?v=..., youtu.be/..., /shorts/, /embed/, /live/, atau ID video (11 karakter). Mengembalikan ID atau ''.
// ID YouTube selalu 11 karakter; ID Dailymotion lama (x8abcd, maks. 9 karakter) tetap dikenali supaya trailer yang sudah tersimpan tetap tampil.
const ID_YT = /^[A-Za-z0-9_-]{11}$/;
const ID_DM = /^x[a-z0-9]{4,10}$/i;
// Menerima kode embed hasil "Copy embed" (<iframe src="...">, atau <script ... data-video="...">) lalu mengambil tautan/ID di dalamnya.
export function dariEmbed(v) {
  const s = String(v || '').trim(); if (!s || !s.includes('<')) return s;
  const dv = s.match(/data-video\s*=\s*["']([^"']+)["']/i); if (dv) return dv[1].trim();
  const m = s.match(/\bsrc\s*=\s*["']([^"']+)["']/i); if (!m) return s;
  const u = m[1].trim().replace(/&amp;/g, '&');
  return u.startsWith('//') ? 'https:' + u : u;
}
export function trailerId(v) {
  const s = dariEmbed(v); if (!s) return '';
  if (s !== String(v).trim() && !ID_YT.test(s) && ID_DM.test(s)) return '';   // kode embed Dailymotion bukan untuk trailer
  if (ID_YT.test(s)) return s;
  if (ID_DM.test(s)) return s.toLowerCase();
  try {
    const u = new URL(s); const h = u.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';
    if (h === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (h === 'youtube.com' || h.endsWith('.youtube.com') || h === 'youtube-nocookie.com') id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/) || [])[1] || '';
    return ID_YT.test(id) ? id : '';
  } catch { return ''; }
}
export const trailerYT = (id) => ID_YT.test(id || '');

// ---- Film penuh (Dailymotion) ----
// Menerima dailymotion.com/video/xc1vttm (boleh dengan _judul-slug), dai.ly/xc1vttm, /embed/video/xc1vttm,
// geo.dailymotion.com/player.html?video=xc1vttm, atau ID-nya saja. Mengembalikan ID huruf kecil atau ''.
export function dailymotionId(v) {
  const s = dariEmbed(v); if (!s) return '';
  if (ID_DM.test(s)) return s.toLowerCase();
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
    const h = u.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';
    if (h === 'dai.ly') id = u.pathname.slice(1).split(/[/_?#]/)[0];
    else if (h === 'dailymotion.com' || h.endsWith('.dailymotion.com')) {
      id = u.searchParams.get('video') || (u.pathname.match(/\/video\/([A-Za-z0-9]+)/) || [])[1] || '';
    }
    return ID_DM.test(id) ? id.toLowerCase() : '';
  } catch { return ''; }
}
export const filmPenuhUrl = (id) => `https://www.dailymotion.com/video/${id}`;
export const trailerUrl = (id) => (trailerYT(id) ? `https://www.youtube.com/watch?v=${id}` : `https://www.dailymotion.com/video/${id}`);

// ---- Verifikasi sineas ----
export const BANK = ['BCA', 'BNI', 'BRI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'Danamon', 'BTN', 'Jago', 'SeaBank', 'Lainnya'];
// NIK: 16 digit; 2 digit pertama kode provinsi, digit 7-8 tanggal lahir (perempuan +40), digit 9-10 bulan.
export function nikSah(v) {
  const n = String(v || '').replace(/\s/g, '');
  if (!/^\d{16}$/.test(n)) return false;
  const prov = +n.slice(0, 2), tg = +n.slice(6, 8), bln = +n.slice(8, 10);
  return prov >= 11 && prov <= 99 && bln >= 1 && bln <= 12 && ((tg >= 1 && tg <= 31) || (tg >= 41 && tg <= 71));
}
export const samarkan = (s, n = 4) => (s ? '•••• ' + String(s).slice(-n) : '');

// ---- Jendela rilis online ----
// Film penuh (Dailymotion) tampil di "Tonton online" bila online_mulai sudah lewat dan online_sampai belum lewat (tanggal WIB, boleh kosong).
const tglWib = (t, akhir) => new Date(`${t}T${akhir ? '23:59:59' : '00:00:00'}+07:00`).getTime();
export function statusOnline(f, sekarang = Date.now()) {
  if (!dailymotionId(f.film_penuh)) return 'tidak';
  if (f.online_mulai && sekarang < tglWib(f.online_mulai, false)) return 'segera';
  if (f.online_sampai && sekarang > tglWib(f.online_sampai, true)) return 'berakhir';
  return 'buka';
}
export const onlineBuka = (f) => statusOnline(f) === 'buka';
