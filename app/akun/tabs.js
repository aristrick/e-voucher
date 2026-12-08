'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AkunTabs() {
  const p = usePathname();
  return (
    <nav className="tabs" aria-label="Menu akun">
      {[['/akun/tiket', 'Tiket Film & Event'], ['/akun/gathering', 'Tiket Event'], ['/akun/profil', 'Profil'], ['/studio', 'Film Saya']].map(([h, t]) => (
        <Link key={h} href={h} className="chip" aria-current={p === h ? 'page' : undefined} aria-pressed={p === h}>{t}</Link>
      ))}
      <Link href="/#katalog" className="chip">Cari Film →</Link>
    </nav>
  );
}
