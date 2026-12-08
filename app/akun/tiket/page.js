import Link from 'next/link';
import { penggunaSaatIni } from '@/lib/session';
import { daftarPesanan, bersihkanKedaluwarsa } from '@/lib/db';
import TiketKartu from '../../tiketkartu';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tiket Saya — Gotik' };

export default async function TiketFilm() {
  const u = await penggunaSaatIni();
  await bersihkanKedaluwarsa();
  const list = await daftarPesanan({ userId: u.id });
  return list.length === 0 ? (
    <p className="empty">Belum ada tiket. <Link href="/#katalog" style={{ color: 'var(--blue-2)' }}>Cari film untuk ditonton</Link></p>
  ) : (
    <div className="tiketgrid">
      {list.filter((o) => !(o.status === 'batal' && o.alasan_batal === 'kedaluwarsa')).map((o) => o.status === 'menunggu' ? (
        <div key={o.id}>
          <TiketKartu judul={o.film.title} tipe={o.film.type} tanggal={o.show.tanggal} jam={o.show.jam} tempat={o.show.tempat} kota={o.show.kota}
            nama={o.nama} qty={o.qty} kursi={o.kursi || []} kode={o.kode} status="menunggu" />
          {new Date(o.kedaluwarsa).getTime() > Date.now() && <Link href={`/bayar/${o.kode}`} className="btn btn-gold btn-block" style={{ marginTop: 10 }}>Lanjutkan pembayaran</Link>}
        </div>
      ) : (
        <TiketKartu key={o.id} judul={o.film.title} tipe={o.film.type} tanggal={o.show.tanggal} jam={o.show.jam} tempat={o.show.tempat} kota={o.show.kota}
          nama={o.nama} qty={o.qty} kursi={o.kursi || []} kode={o.kode} status={o.status} checkin={o.checkin_at} />
      ))}
    </div>
  );
}
