import Link from 'next/link';
import { getSession } from '@/lib/session';
import KeluarBtn from './keluar';

// Menu halaman publik, menyesuaikan peran: belum masuk / penonton / sineas / admin.
export default async function Nav() {
  const s = await getSession();
  return (
    <header className="nav">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="Gotik, beranda">
          <img src="/gotik-mark.svg" alt="" /><span>gotik</span>
        </Link>
        <nav className="nav-links" aria-label="Menu utama">
          <Link href="/#penayangan" className="hide-m">Penayangan</Link>
          <Link href="/#streaming" className="hide-m">Streaming</Link>
          <Link href="/#event" className="hide-m">Event</Link>
          <Link href="/studio/ajukan" className="hide-m">Ajukan Film</Link>
          {!s && (<><Link href="/masuk" className="btn btn-ghost">Masuk</Link><Link href="/daftar" className="btn btn-primary">Daftar</Link></>)}
          {s && (<><Link href={s.role === 'admin' ? '/admin' : '/akun/tiket'} className="btn btn-ghost">{s.role === 'admin' ? 'Panel Admin' : 'Akun Saya'}</Link><KeluarBtn /></>)}
        </nav>
      </div>
    </header>
  );
}
