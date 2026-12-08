'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// items: [href, label, persisSama?]  persisSama = hanya aktif bila alamat persis sama
export default function SideNav({ items }) {
  const p = usePathname() || '';
  return (
    <nav className="side-nav" aria-label="Menu samping">
      {items.map(([h, t, persis]) => {
        const aktif = persis ? p === h : p === h || p.startsWith(h + '/');
        return <Link key={h} href={h} aria-current={aktif ? 'page' : undefined}>{t}</Link>;
      })}
    </nav>
  );
}
