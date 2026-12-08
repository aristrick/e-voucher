import * as db from '@/lib/db';
import { adminSaatIni } from '@/lib/session';

const tolak = () => Response.json({ ok: false, pesan: 'Khusus admin.' }, { status: 403 });

export async function GET(req) {
  const admin = await adminSaatIni(); if (!admin) return tolak();
  const idAcara = new URL(req.url).searchParams.get('acara');
  if (idAcara) {
    try { return Response.json({ ok: true, ...(await db.detailAcara(idAcara)) }); }
    catch (e) { return Response.json({ ok: false, pesan: e instanceof db.Gagal ? e.message : 'Gagal memuat acara.' }, { status: 400 }); }
  }
  const [films, orders, users, acara, kyc] = await Promise.all([db.daftarFilm({ semuaFilm: true }), db.daftarPesanan(), db.daftarUser(), db.daftarAcara(), db.daftarKyc()]);
  const lunas = orders.filter((o) => o.status === 'lunas');
  const perFilm = films.map((f) => {
    const os = lunas.filter((o) => o.film.slug === f.slug);
    return { slug: f.slug, title: f.title, pesanan: os.length, tiket: os.reduce((n, o) => n + o.qty, 0), pendapatan: os.reduce((n, o) => n + o.total, 0) };
  }).filter((x) => x.pesanan).sort((a, b) => b.pendapatan - a.pendapatan);
  return Response.json({
    saya: admin.id, films, orders, users, acara, kyc: kyc.map(({ produser_ktp, produser_foto, sutradara_ktp, ...k }) => k), perFilm, penyimpanan: db.pakaiSupabase() ? 'Supabase' : 'File lokal (.data/gotik.json)',
    stats: { pendapatan: lunas.reduce((n, o) => n + o.total, 0), tiket: lunas.reduce((n, o) => n + o.qty, 0), pesanan: lunas.length, hadir: lunas.filter((o) => o.checkin_at).reduce((n, o) => n + o.qty, 0), batal: orders.filter((o) => o.status === 'batal').length, menunggu: orders.filter((o) => o.status === 'menunggu').length, refund: orders.filter((o) => o.status === 'refund').length },
  });
}

export async function POST(req) {
  const admin = await adminSaatIni(); if (!admin) return tolak();
  try {
    const b = await req.json();
    switch (b.aksi) {
      case 'simpanFilm': { const f = await db.simpanFilm(b.film || {}); return Response.json({ ok: true, film: f }); }
      case 'hapusFilm': await db.hapusFilm(b.id); break;
      case 'tambahJadwal': await db.tambahJadwal(b.filmId, b.jadwal || {}); break;
      case 'hapusJadwal': await db.hapusJadwal(b.id); break;
      case 'batalkanPesanan': await db.batalkanPesanan(b.id); break;
      case 'checkin': { const r = await db.checkIn(b.kode); return Response.json({ ok: true, ...r }); }
      case 'isiContoh': await db.isiContoh(); break;
      case 'putusanPengajuan': await db.putusanPengajuan(b.id, !!b.setuju, b.alasan); break;
      // --- gathering ---
      case 'buatAcara': { const x = await db.buatAcara(b.acara || {}); return Response.json({ ok: true, id: x.id }); }
      case 'ubahAcara': await db.ubahAcara(b.id, b.acara || {}); break;
      case 'hapusAcara': await db.hapusAcara(b.id); break;
      case 'importPeserta': { const r = await db.importPeserta(b.acaraId, db.bacaPeserta(b.teks)); return Response.json({ ok: true, ...r }); }
      case 'tambahPeserta': { const r = await db.importPeserta(b.acaraId, db.bacaPeserta([b.nik, b.nama, b.cabang].join('\t'))); if (!r.tambah) throw new db.Gagal('NIK ini sudah ada di acara tersebut.'); break; }
      case 'hapusPeserta': await db.hapusPeserta(b.id); break;
      case 'lepasKlaim': await db.lepasKlaim(b.id); break;
      case 'tambahKupon': await db.tambahKupon(b.acaraId, b.nama); break;
      case 'hapusKupon': await db.hapusKupon(b.id); break;
      case 'tambahHadiah': await db.tambahHadiah(b.acaraId, b.nama, b.stok); break;
      case 'hapusHadiah': await db.hapusHadiah(b.id); break;
      case 'checkInPeserta': { const r = await db.checkInPeserta(b.acaraId, b.kunci); return Response.json({ ok: true, sudah: r.sudah, peserta: { nama: r.peserta.nama, nik: r.peserta.nik, cabang: r.peserta.cabang, checkin_at: r.peserta.checkin_at } }); }
      case 'redeemKupon': { const r = await db.redeemKupon(b.acaraId, b.kunci, b.kuponId, b.booth); return Response.json({ ok: true, peserta: { nama: r.peserta.nama, cabang: r.peserta.cabang }, kupon: r.kupon.nama }); }
      case 'undi': { const r = await db.undi(b.acaraId, b.hadiahId); return Response.json({ ok: true, ...r }); }
      case 'batalkanPemenang': await db.batalkanPemenang(b.id); break;
      case 'ubahPeran':
        if (b.id === admin.id) throw new db.Gagal('Peranmu sendiri tidak bisa diubah.');
        await db.ubahPeran(b.id, b.role); break;
      default: throw new db.Gagal('Aksi tidak dikenal.');
    }
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof db.Gagal) return Response.json({ ok: false, pesan: e.message }, { status: 400 });
    console.error(e); return Response.json({ ok: false, pesan: 'Terjadi kesalahan di server.' }, { status: 500 });
  }
}
