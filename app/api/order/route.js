import { persen } from '@/lib/profil';
import { Gagal, buatPesanan, ambilUser, pesananMilik, simpanBayar, batalkanPesanan, tandaiLunas, batalDariGateway, pesananByKode } from '@/lib/db';
import { buatTagihan, statusGateway, gatewayAktif, simulasiBoleh, METODE } from '@/lib/bayar';
import { getSession } from '@/lib/session';

const galat = (e) => {
  if (e instanceof Gagal) return Response.json({ ok: false, pesan: e.message }, { status: 400 });
  console.error(e); return Response.json({ ok: false, pesan: 'Terjadi kesalahan di server.' }, { status: 500 });
};

// Membuat pesanan 'menunggu pembayaran' + tagihan QRIS / Virtual Account. Tiket BELUM terbit di sini.
export async function POST(req) {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, pesan: 'Silakan masuk dulu.', perluMasuk: true }, { status: 401 });
  const u = await ambilUser(s.uid);
  if (!u || persen(u) < 100) return Response.json({ ok: false, pesan: 'Lengkapi data diri 100% dulu di Akun Saya > Profil (/akun/profil).' }, { status: 403 });
  let order;
  try {
    const b = await req.json();
    const nama = String(b.nama || '').trim(), wa = String(b.wa || '').replace(/[\s-]/g, ''), email = String(b.email || '').trim();
    if (nama.length < 3) throw new Gagal('Isi nama lengkap (min. 3 huruf).');
    if (!/^(\+?62|0)8[0-9]{8,12}$/.test(wa)) throw new Gagal('Nomor WhatsApp tidak valid, contoh 081234567890.');
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Gagal('Format email belum benar.');
    if (!METODE[b.metode]) throw new Gagal('Pilih metode pembayaran.');
    const r = await buatPesanan({ userId: s.uid, showId: b.showId, qty: b.qty, kursi: b.kursi, nama, wa, email, metode: b.metode });
    order = r.order;
    try {
      const bayar = await buatTagihan({ order, metode: b.metode, film: r.film, show: r.show });
      await simpanBayar(order.id, bayar);
    } catch (e) { await batalkanPesanan(order.id, 'gagal-tagihan').catch(() => {}); throw e; }   // tagihan gagal: kursi langsung dibuka lagi
    return Response.json({ ok: true, kode: order.kode });
  } catch (e) { return galat(e); }
}

// Status pesanan milik pengguna (dipakai halaman bayar untuk polling). Bila gateway aktif, status dicek langsung ke Midtrans
// sehingga tiket tetap terbit walau webhook terlambat.
export async function GET(req) {
  const s = await getSession(); if (!s) return Response.json({ ok: false }, { status: 401 });
  const kode = new URL(req.url).searchParams.get('kode');
  try {
    let o = await pesananMilik(kode, s.uid);
    if (!o) return Response.json({ ok: false, pesan: 'Pesanan tidak ditemukan.' }, { status: 404 });
    if (o.status === 'menunggu' && gatewayAktif()) {
      const st = await statusGateway(o);
      if (st === 'lunas') await tandaiLunas(o.kode); else if (st === 'batal') await batalDariGateway(o.kode);
      o = await pesananMilik(kode, s.uid);
    }
    return Response.json({ ok: true, status: o.status, kedaluwarsa: o.kedaluwarsa });
  } catch (e) { return galat(e); }
}
