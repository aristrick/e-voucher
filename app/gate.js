'use client';
import { usePathname } from 'next/navigation';

// Menyembunyikan isi (nav/footer halaman publik) di area yang punya tampilan sendiri.
export default function Gate({ sembunyiDi, children }) {
  const p = usePathname() || '';
  return sembunyiDi.some((x) => p === x || p.startsWith(x + '/')) ? null : children;
}
