import Link from 'next/link';
import { getSession } from '@/lib/session';

export const metadata = { title: 'Untuk Sineas — Gotik' };

const POIN = [
  ['Jual tiket tanpa ribet', 'Buat halaman tayang untuk filmmu, tentukan harga dan kuota kursi. Tidak perlu lagi catat pesanan lewat chat dan screenshot transfer.'],
  ['Cafe atau bioskop, sama saja', 'Putar di cafe, ruang komunitas, atau sewa studio bioskop. Gotik yang mengurus pemesanan dan pembayaran penontonmu.'],
  ['Check-in lewat QR', 'Panitia cukup scan e-tiket di pintu masuk. Kuota tidak bisa kebobolan dan data penonton rapi.'],
  ['Laporan penjualan jelas', 'Pantau tiket terjual dan pemasukan filmmu langsung dari Studio Sineas.'],
];

export default async function Sineas() {
  const s = await getSession();
  return (
    <>
      <section className="sec">
        <div className="wrap" style={{ textAlign: 'center' }}>
          <span className="pill">Untuk sineas dan penyelenggara</span>
          <h1 style={{ fontSize: 'clamp(32px,5vw,50px)', fontWeight: 800, maxWidth: 760, margin: '0 auto' }}>Filmmu layak ditonton. Biar kami yang urus tiketnya.</h1>
          <p className="muted" style={{ maxWidth: 600, margin: '16px auto 0', fontSize: 17 }}>Sering menyewa bioskop atau memutar film di cafe tapi belum ada platform untuk pemesanan dan pembayarannya? Itu yang Gotik jawab.</p>
          <div style={{ marginTop: 26 }}>
            {!s && <Link href="/daftar?sebagai=sineas" className="btn btn-gold">Daftar sebagai Sineas</Link>}
            {s?.role === 'user' && <Link href="/studio/ajukan" className="btn btn-gold">Ajukan Screening</Link>}
            {s?.role === 'admin' && <Link href="/admin" className="btn btn-gold">Buka Panel Admin</Link>}
          </div>
          {!s && <p className="muted" style={{ fontSize: 14, marginTop: 14 }}>Sudah punya akun sineas? <Link href="/masuk?lanjut=/studio" style={{ color: 'var(--blue-2)' }}>Masuk ke Studio</Link></p>}
        </div>
      </section>
      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="steps">{POIN.map(([t, d], i) => <div className="step" key={t}><div className="no">{i + 1}</div><h3>{t}</h3><p>{d}</p></div>)}</div>
          <p style={{ textAlign: 'center', marginTop: 32 }}><Link href="/" className="btn btn-ghost">← Kembali ke Beranda</Link></p>
        </div>
      </section>
    </>
  );
}
