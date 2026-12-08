import { persen } from '@/lib/profil';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { ambilUser, cariFilm } from '@/lib/db';
import { masihBuka, onlineBuka } from '@/lib/data';
import Checkout from './checkout';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pesan Tiket — Gotik' };

export default async function Beli({ searchParams }) {
  const sp = await searchParams;
  const lanjut = `/beli?film=${encodeURIComponent(sp.film || '')}&show=${encodeURIComponent(sp.show || '')}`;
  const s = await getSession();
  if (!s) redirect('/masuk?lanjut=' + encodeURIComponent(lanjut));   // wajib masuk dulu
  const user = await ambilUser(s.uid);
  if (!user) redirect('/masuk?lanjut=' + encodeURIComponent(lanjut));
  if (user.role === 'admin') redirect('/admin');
  if (persen(user) < 100) redirect('/akun/profil?lanjut=' + encodeURIComponent(lanjut));
  const film = await cariFilm(sp.film || '');
  const show = film?.shows.find((x) => x.id === sp.show);
  if (film && onlineBuka(film)) {
    return <div className="wrap"><div className="panel authbox"><h1>Sudah bisa ditonton online</h1><p className="muted" style={{ margin: '8px 0 18px' }}>Film ini tersedia online, jadi tidak perlu pesan tiket.</p><Link href={`/film/${film.slug}#tonton`} className="btn btn-primary btn-block">Tonton sekarang</Link></div></div>;
  }
  if (!film || !show || !masihBuka(show)) {
    return <div className="wrap"><p className="empty">Jadwal tidak ditemukan atau sudah lewat. <Link href="/#katalog" style={{ color: 'var(--blue-2)' }}>Kembali ke daftar tayangan</Link></p></div>;
  }
  return <Checkout film={{ slug: film.slug, title: film.title, type: film.type, genre: film.genre || '', poster: film.poster || '', hue: film.hue }} show={show} user={{ nama: user.nama, email: user.email, wa: user.wa }} />;
}
