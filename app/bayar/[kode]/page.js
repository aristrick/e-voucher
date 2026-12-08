import Link from 'next/link';
import { redirect } from 'next/navigation';
import { penggunaSaatIni } from '@/lib/session';
import { pesananMilik } from '@/lib/db';
import { simulasiBoleh } from '@/lib/bayar';
import TiketKartu from '../../tiketkartu';
import BayarPanel from '../../bayarpanel';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pembayaran — Gotik' };

export default async function Bayar({ params }) {
  const { kode } = await params;
  const u = await penggunaSaatIni();
  if (!u) redirect('/masuk?lanjut=' + encodeURIComponent('/bayar/' + kode));
  if (u.role !== 'user') redirect('/');
  const o = await pesananMilik(kode, u.id);
  if (!o) return <div className="wrap"><p className="empty">Pesanan tidak ditemukan. <Link href="/akun/tiket" style={{ color: 'var(--blue-2)' }}>Ke tiket saya</Link></p></div>;

  if (o.status === 'lunas') {
    return (
      <div className="wrap" style={{ paddingBottom: 64 }}>
        <h1 style={{ textAlign: 'center', fontSize: 26, fontWeight: 800, marginTop: 32 }}>Pembayaran berhasil</h1>
        <p className="muted" style={{ textAlign: 'center', marginTop: 6 }}>E-tiket tersimpan di akunmu, menu <b>Akun Saya</b>.</p>
        <div style={{ margin: '0 auto', maxWidth: 420 }}>
          <TiketKartu judul={o.film.title} tipe={o.film.type} tanggal={o.show.tanggal} jam={o.show.jam} tempat={o.show.tempat} kota={o.show.kota} nama={o.nama} qty={o.qty} kursi={o.kursi || []} kode={o.kode} />
          <Link href="/akun/tiket" className="btn btn-primary btn-block">Lihat Tiket Saya</Link>
        </div>
      </div>
    );
  }
  if (o.status !== 'menunggu') {
    return (
      <div className="wrap"><div className="panel authbox">
        <h1>{o.status === 'refund' ? 'Perlu pengembalian dana' : 'Pesanan dibatalkan'}</h1>
        <p className="muted" style={{ margin: '8px 0 18px' }}>{o.status === 'refund' ? 'Pembayaranmu diterima setelah waktu habis dan kursi sudah terjual. Admin akan mengembalikan dana. Hubungi admin bila lebih dari 3 hari kerja.' : 'Waktu pembayaran habis atau pesanan dibatalkan. Kursi sudah dibuka lagi; silakan pesan ulang.'}</p>
        <Link href={`/film/${o.film.slug}`} className="btn btn-primary btn-block">Kembali ke film</Link>
      </div></div>
    );
  }
  return (
    <div className="wrap" style={{ padding: '32px 0 64px' }}>
      <div style={{ maxWidth: 460, margin: '0 auto' }}>
        <p className="muted" style={{ marginBottom: 12 }}>{o.film.title} · {o.qty} tiket{o.kursi?.length ? ` (${o.kursi.join(', ')})` : ''}</p>
        <BayarPanel kode={o.kode} total={o.total} bayar={o.bayar || {}} kedaluwarsa={o.kedaluwarsa} simulasi={!!o.bayar?.simulasi && simulasiBoleh()} />
      </div>
    </div>
  );
}
