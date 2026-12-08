import { JENIS_ACARA } from './data';
// Lapisan data Gotik. Dua penyimpanan, otomatis dipilih:
//  - Ada SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY  -> Supabase (untuk Vercel / produksi)
//  - Tidak ada                                      -> file .data/gotik.json (untuk uji di komputer sendiri)
// Semua logika bisnis ada di bawah; penyimpanan hanya lima operasi sederhana (semua, sisip, ubah, hapus, hapusDi).
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID, randomInt } from 'node:crypto';
import { FILMS as CONTOH, TIPE, BIAYA_LAYANAN, masihBuka, kursiShow, trailerId, dailymotionId, onlineBuka, nikSah, BANK } from './data';

export class Gagal extends Error {}                 // pesan aman untuk ditampilkan ke pengguna
const DUP = Symbol('dup');
export const pakaiSupabase = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/* ---------- penyimpanan: file JSON ---------- */
const FILE = path.join(process.cwd(), '.data', 'gotik.json');
function barisContoh() {
  const films = [], shows = [];
  for (const f of CONTOH) {
    const id = randomUUID();
    const { shows: js, hue, sisa, ...rest } = f;
    films.push({ id, slug: f.slug, title: f.title, type: f.type, genre: f.genre, durasi: f.durasi, tahun: f.tahun, sutradara: f.sutradara, kota: f.kota, sinopsis: f.sinopsis, poster: '', published: true, dibuat: new Date().toISOString() });
    for (const s of js) shows.push({ id: randomUUID(), film_id: id, tempat: s.tempat, kota: s.kota, tanggal: s.tanggal, jam: s.jam, harga: s.harga, kuota: s.kuota });
  }
  return { films, shows };
}
function bacaJson() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
  if (globalThis.__gotikMem) return globalThis.__gotikMem;
  const db = { users: [], orders: [], seats: [], ...barisContoh() };
  tulisJson(db); return db;
}
function tulisJson(db) {
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db, null, 1)); globalThis.__gotikMem = null; }
  catch { globalThis.__gotikMem = db; }             // folder tidak bisa ditulis (mis. Vercel): simpan sementara di memori
}
const jsonOps = {
  async semua(t) { return bacaJson()[t] || []; },
  async sisip(t, row) {
    const db = bacaJson(); db[t] ||= [];
    const ada = (f) => db[t].some(f);
    const bentrok = (t === 'seats' && ada((r) => r.show_id === row.show_id && r.kursi === row.kursi))
      || (t === 'users' && ada((r) => r.email === row.email))
      || (t === 'orders' && ada((r) => r.kode === row.kode))
      || (t === 'films' && ada((r) => r.slug === row.slug))
      || (t === 'peserta' && (ada((r) => r.acara_id === row.acara_id && r.nik === row.nik) || ada((r) => r.kode === row.kode)))
      || (t === 'redeem' && ada((r) => r.peserta_id === row.peserta_id && r.kupon_id === row.kupon_id))
      || (t === 'pemenang' && ada((r) => r.acara_id === row.acara_id && r.peserta_id === row.peserta_id));
    if (bentrok) throw DUP;
    db[t].push(row); tulisJson(db); return row;
  },
  async sisipBanyak(t, rows) { const db = bacaJson(); db[t] ||= []; db[t].push(...rows); tulisJson(db); },
  async ubah(t, id, patch) { const db = bacaJson(); const r = (db[t] || []).find((x) => x.id === id); if (!r) throw new Gagal('Data tidak ditemukan.'); Object.assign(r, patch); tulisJson(db); return r; },
  async hapus(t, id) { const db = bacaJson(); db[t] = (db[t] || []).filter((x) => x.id !== id); tulisJson(db); },
  async hapusDi(t, col, val) { const db = bacaJson(); db[t] = (db[t] || []).filter((x) => x[col] !== val); tulisJson(db); },
};

/* ---------- penyimpanan: Supabase ---------- */
let _sb;
async function sb() {
  if (!_sb) { const { createClient } = await import('@supabase/supabase-js'); _sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }); }
  return _sb;
}
const tabel = (t) => 'gotik_' + (t === 'seats' ? 'order_seats' : t);
const cek = (error) => { if (error) { if (error.code === '23505') throw DUP; throw new Error(error.message); } };
const supaOps = {
  async semua(t) {
    const c = await sb(); let out = [], dari = 0;
    for (;;) { const { data, error } = await c.from(tabel(t)).select('*').range(dari, dari + 999); cek(error); out = out.concat(data); if (data.length < 1000) break; dari += 1000; }
    return out;
  },
  async sisip(t, row) { const c = await sb(); const { error } = await c.from(tabel(t)).insert(row); cek(error); return row; },
  async sisipBanyak(t, rows) { const c = await sb(); for (let i = 0; i < rows.length; i += 500) { const { error } = await c.from(tabel(t)).insert(rows.slice(i, i + 500)); cek(error); } },
  async ubah(t, id, patch) { const c = await sb(); const { data, error } = await c.from(tabel(t)).update(patch).eq('id', id).select().single(); cek(error); return data; },
  async hapus(t, id) { const c = await sb(); const { error } = await c.from(tabel(t)).delete().eq('id', id); cek(error); },
  async hapusDi(t, col, val) { const c = await sb(); const { error } = await c.from(tabel(t)).delete().eq(col, val); cek(error); },
};
const op = () => (pakaiSupabase() ? supaOps : jsonOps);
const semua = (t) => op().semua(t);

/* ---------- film & jadwal ---------- */
const aktif = (o) => o.status === 'lunas' || (o.status === 'menunggu' && new Date(o.kedaluwarsa || 0).getTime() > Date.now());
const urutJadwal = (a, b) => (a.tanggal + a.jam).localeCompare(b.tanggal + b.jam);
const hitung = (s, pakai) => {
  const os = pakai.filter((o) => o.show_id === s.id);
  return { ...s, terisi: os.flatMap((o) => o.kursi || []), sisa: Math.max(0, s.kuota - os.reduce((n, o) => n + o.qty, 0)) };
};
export async function daftarFilm({ semuaFilm = false } = {}) {
  const [films, shows, orders] = await Promise.all([semua('films'), semua('shows'), semua('orders')]);
  const pakai = orders.filter(aktif);
  return films.filter((f) => semuaFilm || (f.published && (f.status || 'disetujui') === 'disetujui'))
    .map((f) => ({ ...f, shows: shows.filter((s) => s.film_id === f.id).sort(urutJadwal).map((s) => hitung(s, pakai)) }))
    .sort((a, b) => a.title.localeCompare(b.title));
}
export async function cariFilm(slug, opsi) { return (await daftarFilm(opsi)).find((f) => f.slug === slug) || null; }

const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'film';
const teks = (v, maks = 2000) => String(v ?? '').trim().slice(0, maks);
const angka = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.round(n) : null; };

function normFilm(d) {
  const title = teks(d.title, 120);
  if (title.length < 2) throw new Gagal('Judul film wajib diisi.');
  if (!TIPE[d.type]) throw new Gagal('Jenis tayangan tidak valid.');
  const poster = teks(d.poster, 500);
  if (poster && !/^(https?:\/\/|\/)/.test(poster)) throw new Gagal('Alamat poster harus diawali https:// atau /');
  const trailer = trailerId(d.trailer);
  if (teks(d.trailer, 300) && !trailer) throw new Gagal('Tautan trailer harus dari YouTube (film penuh diisi di kolom Dailymotion), contoh https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const film_penuh = dailymotionId(d.film_penuh);
  if (teks(d.film_penuh, 300) && !film_penuh) throw new Gagal('Tautan film penuh harus dari Dailymotion, contoh https://www.dailymotion.com/video/xc1vttm');
  const tglOk = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '').trim()) ? String(v).trim() : null);
  const online_mulai = tglOk(d.online_mulai), online_sampai = tglOk(d.online_sampai);
  if (String(d.online_mulai || '').trim() && !online_mulai) throw new Gagal('Tanggal mulai tayang online tidak valid.');
  if (String(d.online_sampai || '').trim() && !online_sampai) throw new Gagal('Tanggal akhir tayang online tidak valid.');
  if (online_mulai && online_sampai && online_sampai < online_mulai) throw new Gagal('Tanggal akhir tayang online tidak boleh sebelum tanggal mulai.');
  const data = { title, type: d.type, trailer, film_penuh, online_mulai, online_sampai, genre: teks(d.genre, 40), durasi: angka(d.durasi), tahun: angka(d.tahun), sutradara: teks(d.sutradara, 80), kota: teks(d.kota, 60), sinopsis: teks(d.sinopsis), poster, published: !!d.published };
  return data;
}
export async function simpanFilm(d) {
  const data = normFilm(d);
  if (d.id) { return op().ubah('films', d.id, data); }
  const ada = new Set((await semua('films')).map((f) => f.slug));
  let slug = slugify(d.slug || data.title), n = 2; const dasar = slug;
  while (ada.has(slug)) slug = `${dasar}-${n++}`;
  return op().sisip('films', { id: randomUUID(), slug, ...data, status: 'disetujui', owner_id: null, dibuat: new Date().toISOString() });
}
function normJadwal(d) {
  const harga = angka(d.harga), kuota = angka(d.kuota);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '') || !/^\d{2}:\d{2}$/.test(d.jam || '')) throw new Gagal('Tanggal dan jam wajib diisi.');
  if (teks(d.tempat).length < 2) throw new Gagal('Nama tempat wajib diisi.');
  if (harga === null || harga < 0) throw new Gagal('Harga tidak valid.');
  if (kuota === null || kuota < 1 || kuota > 500) throw new Gagal('Kuota harus 1 sampai 500.');
  return { tempat: teks(d.tempat, 120), kota: teks(d.kota, 60), tanggal: d.tanggal, jam: d.jam, harga, kuota };
}
export async function tambahJadwal(filmId, d) {
  return op().sisip('shows', { id: randomUUID(), film_id: filmId, ...normJadwal(d) });
}
export async function hapusJadwal(id) {
  if ((await semua('orders')).some((o) => o.show_id === id)) throw new Gagal('Jadwal ini sudah punya pesanan, tidak bisa dihapus.');
  await op().hapus('shows', id);
}
export async function hapusFilm(id) {
  const ids = (await semua('shows')).filter((s) => s.film_id === id).map((s) => s.id);
  if ((await semua('orders')).some((o) => ids.includes(o.show_id))) throw new Gagal('Film ini sudah punya pesanan. Sembunyikan saja (hapus centang "Tampilkan").');
  await hapusKycFilm(id);
  await op().hapusDi('shows', 'film_id', id); await op().hapus('films', id);
}
export async function isiContoh() {
  if ((await semua('films')).length) throw new Gagal('Sudah ada film, data contoh tidak ditambahkan.');
  const { films, shows } = barisContoh();
  for (const f of films) await op().sisip('films', f);
  for (const s of shows) await op().sisip('shows', s);
}

/* ---------- pesanan ---------- */
const KARAKTER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const kodeBaru = () => 'GTK-' + Array.from({ length: 6 }, () => KARAKTER[Math.floor(Math.random() * KARAKTER.length)]).join('');

export async function buatPesanan({ userId, showId, qty, kursi, nama, wa, email, metode }) {
  await bersihkanKedaluwarsa();
  const films = await daftarFilm();
  const film = films.find((f) => f.shows.some((s) => s.id === showId));
  const show = film?.shows.find((s) => s.id === showId);
  if (!film || !show) throw new Gagal('Jadwal tidak ditemukan.');
  if (!masihBuka(show)) throw new Gagal('Jadwal ini sudah lewat.');
  if (onlineBuka(film)) throw new Gagal('Film ini sudah bisa ditonton online, jadi tidak perlu pesan tiket.');
  let pilih = [], jumlah;
  if (film.type === 'bioskop') {
    pilih = [...new Set(Array.isArray(kursi) ? kursi : [])];
    const sah = new Set(kursiShow(show).baris.flatMap((b) => b.kursi));
    if (!pilih.length) throw new Gagal('Pilih minimal 1 kursi.');
    if (pilih.length > 6) throw new Gagal('Maksimal 6 kursi per pesanan.');
    if (pilih.some((k) => !sah.has(k))) throw new Gagal('Kursi tidak valid.');
    const diambil = pilih.filter((k) => show.terisi.includes(k));
    if (diambil.length) throw new Gagal(`Kursi ${diambil.join(', ')} baru saja diambil orang lain. Pilih kursi lain.`);
    jumlah = pilih.length;
  } else {
    jumlah = angka(qty);
    if (!jumlah || jumlah < 1 || jumlah > 6) throw new Gagal('Jumlah tiket harus 1 sampai 6.');
  }
  if (jumlah > show.sisa) throw new Gagal(show.sisa ? `Sisa tiket tinggal ${show.sisa}.` : 'Tiket habis.');
  // Pesanan dibuat berstatus 'menunggu': kursi/kuota DITAHAN sampai batas waktu, tiket baru terbit setelah pembayaran lunas.
  const id = randomUUID(); let order;
  const kedaluwarsa = new Date(Date.now() + BATAS_TAHAN_MENIT * 60000).toISOString();
  for (let i = 0; i < 4 && !order; i++) {
    try {
      order = await op().sisip('orders', { id, kode: kodeBaru(), user_id: userId, show_id: showId, nama: teks(nama, 80), wa: teks(wa, 20), email: teks(email, 120).toLowerCase(),
        qty: jumlah, kursi: pilih, total: show.harga * jumlah + BIAYA_LAYANAN, status: 'menunggu', metode: teks(metode, 20), bayar: null, kedaluwarsa, checkin_at: null, dibuat: new Date().toISOString() });
    } catch (e) { if (e !== DUP || i === 3) throw e; }
  }
  // Pengaman dobel-pesan: satu kursi hanya bisa dipegang satu pesanan (kunci unik di tabel kursi).
  try { for (const k of pilih) await op().sisip('seats', { show_id: showId, kursi: k, order_id: id }); }
  catch (e) { await op().hapusDi('seats', 'order_id', id); await op().hapus('orders', id); if (e === DUP) throw new Gagal('Kursi baru saja diambil orang lain. Muat ulang denah lalu pilih lagi.'); throw e; }
  return { order, film, show };
}

/* ---------- siklus pembayaran ---------- */
export const BATAS_TAHAN_MENIT = 30;
export async function simpanBayar(id, bayar) { return op().ubah('orders', id, { bayar }); }
// Pesanan 'menunggu' yang lewat batas waktu dibatalkan dan kursinya dibuka lagi (jeda 1 menit untuk pembayaran yang baru masuk).
export async function bersihkanKedaluwarsa() {
  const batas = Date.now() - 60000;
  for (const o of (await semua('orders')).filter((x) => x.status === 'menunggu' && new Date(x.kedaluwarsa || 0).getTime() < batas)) {
    await op().ubah('orders', o.id, { status: 'batal', alasan_batal: 'kedaluwarsa' }); await op().hapusDi('seats', 'order_id', o.id);
  }
}
export async function pesananByKode(kode) { return (await semua('orders')).find((o) => o.kode === String(kode || '').trim().toUpperCase()) || null; }
export async function pesananMilik(kode, userId) {
  await bersihkanKedaluwarsa();
  const o = await pesananByKode(kode);
  if (!o || o.user_id !== userId) return null;
  return (await perkaya([o]))[0];
}
// Dipanggil saat pembayaran terkonfirmasi (webhook / cek status / simulasi). Aman dipanggil berulang.
export async function tandaiLunas(kode) {
  const o = await pesananByKode(kode); if (!o) throw new Gagal('Pesanan tidak ditemukan.');
  if (o.status === 'lunas') return o;
  const lunas = { status: 'lunas', dibayar_at: new Date().toISOString() };
  if (o.status === 'menunggu') return op().ubah('orders', o.id, lunas);
  // Uang masuk setelah pesanan kedaluwarsa: coba ambil kembali kursinya. Pesanan yang dibatalkan admin/gateway tidak dihidupkan lagi.
  if (o.status === 'batal' && o.alasan_batal === 'kedaluwarsa') {
    const film = (await daftarFilm({ semuaFilm: true })).find((f) => f.shows.some((s) => s.id === o.show_id));
    const show = film?.shows.find((s) => s.id === o.show_id);
    try {
      if (!show || o.qty > show.sisa) throw DUP;
      for (const k of o.kursi || []) await op().sisip('seats', { show_id: o.show_id, kursi: k, order_id: o.id });
      return await op().ubah('orders', o.id, { ...lunas, alasan_batal: null });
    } catch (e) {
      if (e !== DUP) throw e;
      await op().hapusDi('seats', 'order_id', o.id);
      return op().ubah('orders', o.id, { status: 'refund', dibayar_at: new Date().toISOString() });   // dibayar tapi kursi sudah terjual: admin harus refund
    }
  }
  return o;
}
export async function batalDariGateway(kode) {
  const o = await pesananByKode(kode);
  if (!o || o.status !== 'menunggu') return o;
  await op().ubah('orders', o.id, { status: 'batal', alasan_batal: 'gateway' }); await op().hapusDi('seats', 'order_id', o.id);
  return o;
}
async function perkaya(orders) {
  const [films, shows] = await Promise.all([semua('films'), semua('shows')]);
  return orders.map((o) => {
    const show = shows.find((s) => s.id === o.show_id) || {}; const film = films.find((f) => f.id === show.film_id) || {};
    return { ...o, film: { title: film.title || '(film dihapus)', slug: film.slug, type: film.type }, show: { tempat: show.tempat, kota: show.kota, tanggal: show.tanggal, jam: show.jam, harga: show.harga } };
  }).sort((a, b) => b.dibuat.localeCompare(a.dibuat));
}
export async function daftarPesanan({ userId } = {}) {
  const o = await semua('orders'); return perkaya(userId ? o.filter((x) => x.user_id === userId) : o);
}
export async function batalkanPesanan(id, alasan = 'admin') {
  const o = (await semua('orders')).find((x) => x.id === id);
  if (!o) throw new Gagal('Pesanan tidak ditemukan.');
  if (o.status === 'batal') throw new Gagal('Pesanan sudah dibatalkan.');
  await op().ubah('orders', id, { status: 'batal', alasan_batal: alasan }); await op().hapusDi('seats', 'order_id', id);   // kursi & kuota kembali tersedia
}
export async function checkIn(kode) {
  const o = (await semua('orders')).find((x) => x.kode === String(kode || '').trim().toUpperCase());
  if (!o) throw new Gagal('Kode tiket tidak ditemukan.');
  const [det] = await perkaya([o]);
  if (o.status === 'batal') throw new Gagal('Tiket ini sudah dibatalkan.');
  if (o.status !== 'lunas') throw new Gagal('Tiket ini belum dibayar lunas, tidak bisa check-in.');
  if (o.checkin_at) return { sudah: true, order: { ...det, checkin_at: o.checkin_at } };
  const baru = await op().ubah('orders', o.id, { checkin_at: new Date().toISOString() });
  return { sudah: false, order: { ...det, checkin_at: baru.checkin_at } };
}

/* ---------- pengguna ---------- */
export async function cariUserEmail(email) { return (await semua('users')).find((u) => u.email === String(email).toLowerCase()) || null; }
export async function ambilUser(id) { return (await semua('users')).find((u) => u.id === id) || null; }
export async function buatUser({ nama, email, wa, pass_hash, role = 'user' }) {
  try { return await op().sisip('users', { id: randomUUID(), nama: teks(nama, 80), email: String(email).toLowerCase(), wa: teks(wa, 20), pass_hash, role, dibuat: new Date().toISOString() }); }
  catch (e) { if (e === DUP) throw new Gagal('Email ini sudah terdaftar. Silakan masuk.'); throw e; }
}
export async function daftarUser() { return (await semua('users')).map(({ pass_hash, ...u }) => u).sort((a, b) => b.dibuat.localeCompare(a.dibuat)); }
export async function ubahPeran(id, role) {
  if (!['user', 'sineas', 'admin'].includes(role)) throw new Gagal('Peran tidak valid.');
  return op().ubah('users', id, { role });
}

/* ---------- pengajuan screening oleh sineas ---------- */
async function slugUnik(title) {
  const ada = new Set((await semua('films')).map((f) => f.slug));
  let slug = slugify(title), n = 2; const dasar = slug;
  while (ada.has(slug)) slug = `${dasar}-${n++}`;
  return slug;
}
/* ---------- verifikasi sineas (data pribadi sensitif: KTP, NIK, rekening) ---------- */
// Berkas KTP disimpan PRIVAT: bucket Supabase non-publik (produksi) atau folder .data/kyc (lokal). Hanya admin yang bisa membukanya lewat /api/kyc.
const BUCKET = 'gotik-kyc';
const BERKAS = ['produser_ktp', 'produser_foto', 'sutradara_ktp'];
const MAKS_BERKAS = 1.2 * 1024 * 1024;
function jenisGambar(b) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return ['png', 'image/png'];
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return ['webp', 'image/webp'];
  return null;
}
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
async function simpanBerkas(rel, buf, mime) {
  try {
    if (pakaiSupabase()) { const { error } = await (await sb()).storage.from(BUCKET).upload(rel, buf, { contentType: mime, upsert: false }); if (error) throw error; return; }
    const f = path.join(process.cwd(), '.data', 'kyc', rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf);
  } catch (e) { console.error('Gagal menyimpan berkas', e); throw new Gagal('Berkas verifikasi gagal disimpan di server. Hubungi admin Gotik.'); }
}
export async function bacaBerkas(rel) {
  if (!/^[\w-]+\/[\w-]+\.(jpg|png|webp)$/.test(rel)) return null;
  const mime = MIME[rel.split('.').pop()];
  try {
    if (pakaiSupabase()) { const { data, error } = await (await sb()).storage.from(BUCKET).download(rel); if (error) return null; return { buf: Buffer.from(await data.arrayBuffer()), mime }; }
    return { buf: fs.readFileSync(path.join(process.cwd(), '.data', 'kyc', rel)), mime };
  } catch { return null; }
}
async function hapusBerkas(rels) {
  rels = rels.filter(Boolean); if (!rels.length) return;
  try {
    if (pakaiSupabase()) await (await sb()).storage.from(BUCKET).remove(rels);
    else for (const r of rels) fs.rmSync(path.join(process.cwd(), '.data', 'kyc', r), { force: true });
  } catch (e) { console.error('Gagal menghapus berkas', e); }
}
async function hapusKycFilm(filmId) {
  const rows = (await semua('kyc')).filter((k) => k.film_id === filmId);
  await hapusBerkas(rows.flatMap((k) => BERKAS.map((b) => k[b])));
  await op().hapusDi('kyc', 'film_id', filmId);
}
function normKyc(k = {}) {
  const t = (v, m) => teks(v, m);
  const d = {
    produser_nama: t(k.produser_nama, 80), produser_nik: t(k.produser_nik, 20).replace(/\s/g, ''), produser_alamat_ktp: t(k.produser_alamat_ktp, 300), produser_alamat_domisili: t(k.produser_alamat_domisili, 300),
    sutradara_nama: t(k.sutradara_nama, 80), sutradara_nik: t(k.sutradara_nik, 20).replace(/\s/g, ''), sutradara_alamat: t(k.sutradara_alamat, 300),
    bank: t(k.bank, 30), no_rek: t(k.no_rek, 30).replace(/[\s-]/g, ''), nama_rek: t(k.nama_rek, 80),
  };
  if (d.produser_nama.length < 3) throw new Gagal('Nama produser sesuai KTP wajib diisi.');
  if (!nikSah(d.produser_nik)) throw new Gagal('NIK produser tidak valid (harus 16 digit sesuai KTP).');
  if (d.produser_alamat_ktp.length < 10) throw new Gagal('Alamat produser sesuai KTP wajib diisi lengkap.');
  if (d.produser_alamat_domisili.length < 10) throw new Gagal('Alamat domisili produser wajib diisi lengkap.');
  if (d.sutradara_nama.length < 3) throw new Gagal('Nama sutradara sesuai KTP wajib diisi.');
  if (!nikSah(d.sutradara_nik)) throw new Gagal('NIK sutradara tidak valid (harus 16 digit sesuai KTP).');
  if (d.sutradara_alamat.length < 10) throw new Gagal('Alamat sutradara sesuai KTP wajib diisi lengkap.');
  if (!BANK.includes(d.bank)) throw new Gagal('Pilih bank untuk rekening pencairan.');
  if (!/^\d{5,20}$/.test(d.no_rek)) throw new Gagal('Nomor rekening harus berupa angka (5-20 digit).');
  if (d.nama_rek.length < 3) throw new Gagal('Nama pemilik rekening wajib diisi.');
  if (!k.setuju) throw new Gagal('Centang pernyataan bahwa data yang diisi benar dan kamu menyetujui pemrosesannya.');
  return d;
}
export async function ajukanScreening(userId, film, jadwal, kyc, berkas = {}) {
  const pending = (await semua('films')).filter((f) => f.owner_id === userId && f.status === 'menunggu').length;
  if (pending >= 5) throw new Gagal('Kamu masih punya 5 pengajuan yang menunggu persetujuan. Tunggu dulu ya.');
  const data = normFilm({ ...film, published: false });
  const jadwalKosong = !jadwal || !['tempat', 'tanggal', 'jam'].some((x) => teks(jadwal[x]));
  const j = data.film_penuh && jadwalKosong ? null : normJadwal(jadwal);   // film online saja: jadwal bioskop boleh kosong
  const k = normKyc(kyc);
  const nama = { produser_ktp: 'foto KTP produser', produser_foto: 'foto produser', sutradara_ktp: 'foto KTP sutradara' };
  const siap = {};
  for (const b of BERKAS) {
    const buf = berkas[b];
    if (!buf || !buf.length) throw new Gagal(`Unggah ${nama[b]}.`);
    if (buf.length > MAKS_BERKAS) throw new Gagal(`Ukuran ${nama[b]} terlalu besar (maks. 1,2 MB). Foto yang dipilih dikecilkan otomatis, coba pilih ulang.`);
    const jenis = jenisGambar(buf);
    if (!jenis) throw new Gagal(`${nama[b][0].toUpperCase() + nama[b].slice(1)} harus berupa gambar JPG, PNG, atau WEBP.`);
    siap[b] = { buf, ext: jenis[0], mime: jenis[1] };
  }
  const kycId = randomUUID(), rel = {};
  for (const b of BERKAS) rel[b] = `${kycId}/${b}.${siap[b].ext}`;
  for (const b of BERKAS) await simpanBerkas(rel[b], siap[b].buf, siap[b].mime);
  const row = { id: randomUUID(), slug: await slugUnik(data.title), ...data, published: false, status: 'menunggu', owner_id: userId, alasan_tolak: null, dibuat: new Date().toISOString() };
  try {
    await op().sisip('films', row);
    if (j) await op().sisip('shows', { id: randomUUID(), film_id: row.id, ...j });
    await op().sisip('kyc', { id: kycId, film_id: row.id, owner_id: userId, ...k, ...rel, diverifikasi_at: null, dibuat: new Date().toISOString() });
  } catch (e) {
    await hapusBerkas(Object.values(rel));
    await op().hapusDi('kyc', 'film_id', row.id); await op().hapusDi('shows', 'film_id', row.id); await op().hapus('films', row.id).catch(() => {});
    throw e;
  }
  return row;
}
export async function putusanPengajuan(id, setuju, alasan) {
  const f = (await semua('films')).find((x) => x.id === id);
  if (!f) throw new Gagal('Film tidak ditemukan.');
  if (setuju) {
    const k = (await semua('kyc')).find((x) => x.film_id === id);
    if (k) await op().ubah('kyc', k.id, { diverifikasi_at: new Date().toISOString() });
    return op().ubah('films', id, { status: 'disetujui', published: true, alasan_tolak: null });
  }
  return op().ubah('films', id, { status: 'ditolak', published: false, alasan_tolak: teks(alasan, 300) || 'Tidak memenuhi syarat.' });
}
// Data verifikasi untuk panel admin (lengkap) dan untuk mengisi otomatis formulir pengajuan berikutnya (tanpa berkas).
export async function daftarKyc() { return semua('kyc'); }
export async function kycTerakhir(userId) {
  const k = (await semua('kyc')).filter((x) => x.owner_id === userId).sort((a, b) => b.dibuat.localeCompare(a.dibuat))[0];
  if (!k) return null;
  const { id, film_id, owner_id, dibuat, diverifikasi_at, produser_ktp, produser_foto, sutradara_ktp, sutradara_nama, sutradara_nik, sutradara_alamat, ...rest } = k;
  return rest;
}
export async function kycPunya(kycId, kunci) { const k = (await semua('kyc')).find((x) => x.id === kycId); return k && BERKAS.includes(kunci) ? k[kunci] : null; }
// Film milik sineas + ringkasan penjualannya.
export async function filmSaya(userId) {
  const [films, orders, kyc] = await Promise.all([daftarFilm({ semuaFilm: true }), daftarPesanan(), semua('kyc')]);
  const lunas = orders.filter((o) => o.status === 'lunas');
  return films.filter((f) => f.owner_id === userId).map((f) => {
    const os = lunas.filter((o) => o.film.slug === f.slug);
    const k = kyc.find((x) => x.film_id === f.id);
    return { ...f, tiket: os.reduce((n, o) => n + o.qty, 0), pendapatan: os.reduce((n, o) => n + o.total - BIAYA_LAYANAN, 0),   // biaya layanan milik platform, bukan pendapatan sineas
      rekening: k ? `${k.bank} •••• ${String(k.no_rek).slice(-4)} a.n. ${k.nama_rek}` : null, diverifikasi: !!k?.diverifikasi_at };
  }).sort((a, b) => b.dibuat.localeCompare(a.dibuat));
}

/* ---------- ACARA GATHERING ---------- */
const kodeGath = () => 'GTH-' + Array.from({ length: 6 }, () => KARAKTER[Math.floor(Math.random() * KARAKTER.length)]).join('');
const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

export async function daftarAcara() {
  const [acara, peserta] = await Promise.all([semua('acara'), semua('peserta')]);
  return acara.map((a) => {
    const ps = peserta.filter((p) => p.acara_id === a.id);
    return { ...a, jumlahPeserta: ps.length, hadir: ps.filter((p) => p.checkin_at).length };
  }).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}
function normAcara(d) {
  const nama = teks(d.nama, 120);
  if (nama.length < 3) throw new Gagal('Nama acara wajib diisi (min. 3 huruf).');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '')) throw new Gagal('Tanggal acara wajib diisi.');
  const jenis = Object.hasOwn(JENIS_ACARA, d.jenis) ? d.jenis : 'kantor';
  return { nama, jenis, tanggal: d.tanggal, lokasi: teks(d.lokasi, 160), deskripsi: teks(d.deskripsi, 1000) };
}
export async function buatAcara(d) { return op().sisip('acara', { id: randomUUID(), ...normAcara(d), dibuat: new Date().toISOString() }); }
export async function ubahAcara(id, d) { return op().ubah('acara', id, normAcara(d)); }
export async function hapusAcara(id) {
  for (const t of ['redeem', 'pemenang', 'peserta', 'kupon', 'hadiah']) await op().hapusDi(t, 'acara_id', id);
  await op().hapus('acara', id);
}

// Baca tempelan dari Excel/CSV: kolom NIK, Nama, Cabang (pemisah tab, koma, atau titik koma). Baris judul otomatis dilewati.
export function bacaPeserta(teksMentah) {
  return String(teksMentah || '').split(/\r?\n/).map((b) => b.split(/\t|;|,/).map((x) => x.trim())).filter((c) => c.length >= 2 && c[0] && c[1])
    .filter((c, i) => !(i === 0 && /^nik$/i.test(c[0]))).map((c) => ({ nik: c[0].slice(0, 30), nama: c[1].slice(0, 80), cabang: (c[2] || '').slice(0, 60) }));
}
export async function importPeserta(acaraId, baris) {
  if (!(await semua('acara')).some((a) => a.id === acaraId)) throw new Gagal('Acara tidak ditemukan.');
  if (!baris.length) throw new Gagal('Tidak ada baris yang terbaca. Format: NIK, Nama, Cabang (satu peserta per baris).');
  if (baris.length > 2000) throw new Gagal('Maksimal 2000 peserta sekali impor.');
  const ada = await semua('peserta');
  const nikAda = new Set(ada.filter((p) => p.acara_id === acaraId).map((p) => p.nik));
  const kodePakai = new Set(ada.map((p) => p.kode)); const baru = []; let lewati = 0;
  for (const b of baris) {
    if (nikAda.has(b.nik)) { lewati++; continue; }
    nikAda.add(b.nik);
    let kode; do kode = kodeGath(); while (kodePakai.has(kode)); kodePakai.add(kode);
    baru.push({ id: randomUUID(), acara_id: acaraId, nik: b.nik, nama: b.nama, cabang: b.cabang, user_id: null, kode, checkin_at: null, dibuat: new Date().toISOString() });
  }
  if (baru.length) await op().sisipBanyak('peserta', baru);
  return { tambah: baru.length, lewati };
}
export async function hapusPeserta(id) {
  await op().hapusDi('redeem', 'peserta_id', id); await op().hapusDi('pemenang', 'peserta_id', id); await op().hapus('peserta', id);
}
export async function lepasKlaim(id) { return op().ubah('peserta', id, { user_id: null }); }

export async function tambahKupon(acaraId, nama) {
  nama = teks(nama, 60); if (nama.length < 2) throw new Gagal('Nama kupon wajib diisi.');
  const urutan = (await semua('kupon')).filter((k) => k.acara_id === acaraId).length + 1;
  return op().sisip('kupon', { id: randomUUID(), acara_id: acaraId, nama, urutan });
}
export async function hapusKupon(id) { await op().hapusDi('redeem', 'kupon_id', id); await op().hapus('kupon', id); }
export async function tambahHadiah(acaraId, nama, stok) {
  nama = teks(nama, 80); stok = angka(stok);
  if (nama.length < 2) throw new Gagal('Nama hadiah wajib diisi.');
  if (!stok || stok < 1 || stok > 1000) throw new Gagal('Stok hadiah harus 1 sampai 1000.');
  return op().sisip('hadiah', { id: randomUUID(), acara_id: acaraId, nama, stok });
}
export async function hapusHadiah(id) { await op().hapusDi('pemenang', 'hadiah_id', id); await op().hapus('hadiah', id); }

export async function detailAcara(acaraId) {
  const [acara, peserta, kupon, redeem, hadiah, pemenang] = await Promise.all(['acara', 'peserta', 'kupon', 'redeem', 'hadiah', 'pemenang'].map(semua));
  const a = acara.find((x) => x.id === acaraId); if (!a) throw new Gagal('Acara tidak ditemukan.');
  const ps = peserta.filter((p) => p.acara_id === acaraId).sort((x, y) => x.nama.localeCompare(y.nama));
  const hd = hadiah.filter((h) => h.acara_id === acaraId), kp = kupon.filter((k) => k.acara_id === acaraId).sort((x, y) => x.urutan - y.urutan);
  const pm = pemenang.filter((w) => w.acara_id === acaraId);
  return {
    acara: a, kupon: kp,
    hadiah: hd.map((h) => ({ ...h, terpakai: pm.filter((w) => w.hadiah_id === h.id && w.status !== 'batal').length })),
    peserta: ps.map(({ user_id, ...p }) => ({ ...p, terklaim: !!user_id, kuponIds: redeem.filter((r) => r.peserta_id === p.id).map((r) => r.kupon_id), menang: pm.filter((w) => w.peserta_id === p.id && w.status !== 'batal').map((w) => hd.find((h) => h.id === w.hadiah_id)?.nama).filter(Boolean)[0] || null })),
    pemenang: pm.map((w) => { const p = ps.find((x) => x.id === w.peserta_id) || {}; return { id: w.id, status: w.status, dibuat: w.dibuat, nama: p.nama, nik: p.nik, cabang: p.cabang, hadiah: hd.find((h) => h.id === w.hadiah_id)?.nama }; }).sort((x, y) => y.dibuat.localeCompare(x.dibuat)),
  };
}
async function cariPeserta(acaraId, kunci) {
  const k = String(kunci || '').trim(); if (!k) throw new Gagal('Isi kode tiket atau NIK.');
  const p = (await semua('peserta')).find((x) => x.acara_id === acaraId && (x.kode === k.toUpperCase() || x.nik === k));
  if (!p) throw new Gagal('Peserta tidak ditemukan (cek kode atau NIK).');
  return p;
}
export async function checkInPeserta(acaraId, kunci) {
  const p = await cariPeserta(acaraId, kunci);
  if (p.checkin_at) return { sudah: true, peserta: p };
  return { sudah: false, peserta: await op().ubah('peserta', p.id, { checkin_at: new Date().toISOString() }) };
}
export async function redeemKupon(acaraId, kunci, kuponId, booth) {
  const p = await cariPeserta(acaraId, kunci);
  const kp = (await semua('kupon')).find((k) => k.id === kuponId && k.acara_id === acaraId);
  if (!kp) throw new Gagal('Pilih jenis kupon dulu.');
  if (!p.checkin_at) throw new Gagal(`${p.nama} belum check-in.`);
  try { await op().sisip('redeem', { id: randomUUID(), acara_id: acaraId, peserta_id: p.id, kupon_id: kuponId, booth: teks(booth, 40), dibuat: new Date().toISOString() }); }
  catch (e) { if (e === DUP) throw new Gagal(`Kupon ${kp.nama} sudah diambil oleh ${p.nama}.`); throw e; }
  return { peserta: p, kupon: kp };
}
export async function undi(acaraId, hadiahId) {
  for (let coba = 0; coba < 3; coba++) {
    const [peserta, pemenang, hadiah] = await Promise.all([semua('peserta'), semua('pemenang'), semua('hadiah')]);
    const h = hadiah.find((x) => x.id === hadiahId && x.acara_id === acaraId);
    if (!h) throw new Gagal('Pilih hadiah dulu.');
    const pm = pemenang.filter((w) => w.acara_id === acaraId);
    if (pm.filter((w) => w.hadiah_id === h.id && w.status !== 'batal').length >= h.stok) throw new Gagal(`Stok hadiah "${h.nama}" sudah habis.`);
    const sudah = new Set(pm.map((w) => w.peserta_id));
    const pool = peserta.filter((p) => p.acara_id === acaraId && p.checkin_at && !sudah.has(p.id));
    if (!pool.length) throw new Gagal('Tidak ada peserta tersisa (hanya peserta yang sudah check-in dan belum menang yang ikut diundi).');
    const w = pool[randomInt(pool.length)];
    try { await op().sisip('pemenang', { id: randomUUID(), acara_id: acaraId, hadiah_id: h.id, peserta_id: w.id, status: 'menang', dibuat: new Date().toISOString() }); }
    catch (e) { if (e === DUP) continue; throw e; }
    return { pemenang: { nama: w.nama, nik: w.nik, cabang: w.cabang }, hadiah: h.nama };
  }
  throw new Gagal('Gagal mengundi, coba lagi.');
}
export async function batalkanPemenang(id) { return op().ubah('pemenang', id, { status: 'batal' }); }   // hangus: stok hadiah kembali, orangnya tidak ikut diundi lagi

// Peserta mengklaim tiket gathering ke akunnya dengan NIK + nama sesuai daftar.
export async function klaimTiket(userId, nik, nama) {
  const cocok = (await semua('peserta')).filter((p) => p.nik === String(nik || '').trim() && norm(p.nama) === norm(nama));
  if (!cocok.length) throw new Gagal('NIK dan nama tidak cocok dengan daftar peserta.');
  if (cocok.some((p) => p.user_id && p.user_id !== userId)) throw new Gagal('Tiket ini sudah diklaim akun lain. Hubungi panitia.');
  for (const p of cocok) if (!p.user_id) await op().ubah('peserta', p.id, { user_id: userId });
  return cocok.length;
}
export async function tiketGathering(userId) {
  const [peserta, acara, kupon, redeem, hadiah, pemenang] = await Promise.all(['peserta', 'acara', 'kupon', 'redeem', 'hadiah', 'pemenang'].map(semua));
  return peserta.filter((p) => p.user_id === userId).map((p) => {
    const w = pemenang.find((x) => x.peserta_id === p.id && x.status !== 'batal');
    return { id: p.id, kode: p.kode, nama: p.nama, nik: p.nik, cabang: p.cabang, checkin_at: p.checkin_at, acara: acara.find((a) => a.id === p.acara_id) || {},
      kupon: kupon.filter((k) => k.acara_id === p.acara_id).sort((a, b) => a.urutan - b.urutan).map((k) => ({ nama: k.nama, diambil: redeem.some((r) => r.peserta_id === p.id && r.kupon_id === k.id) })),
      hadiah: w ? hadiah.find((h) => h.id === w.hadiah_id)?.nama || null : null };
  });
}

export async function simpanProfil(id, profil) { return op().ubah('users', id, { nama: profil.nama, wa: profil.wa, profil }); }
