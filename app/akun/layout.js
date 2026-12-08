import { redirect } from 'next/navigation';
import { penggunaSaatIni, rumahPeran } from '@/lib/session';
import AkunTabs from './tabs';

export const dynamic = 'force-dynamic';

// Area penonton: hanya akun penonton. Sineas dan admin diarahkan ke areanya sendiri.
export default async function AkunLayout({ children }) {
  const u = await penggunaSaatIni();
  if (!u) redirect('/masuk?lanjut=/akun/tiket');
  if (u.role !== 'user') redirect(rumahPeran(u.role));
  return (
    <div className="wrap" style={{ padding: '32px 0 64px' }}>
      <div className="akunhead">
        <div><small className="muted">Akun Gotik</small><h1>Halo, {u.nama.split(' ')[0]}</h1></div>
      </div>
      <AkunTabs />
      {children}
    </div>
  );
}
