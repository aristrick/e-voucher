import { redirect } from 'next/navigation';
import { penggunaSaatIni, rumahPeran } from '@/lib/session';
import KeluarBtn from '../keluar';
import SideNav from '../sidenav';

export const dynamic = 'force-dynamic';

// Studio Sineas: area khusus akun sineas, dengan menu samping sendiri.
export default async function StudioLayout({ children }) {
  const u = await penggunaSaatIni();
  if (!u) redirect('/masuk?lanjut=/studio');
  if (u.role === 'admin') redirect(u.role === 'admin' ? rumahPeran('admin') : '/akun/tiket');
  return (
    <div className="shell studio">
      <aside className="side">
        <div className="side-brand"><img src="/gotik-mark.svg" alt="" /><span>gotik</span><span>STUDIO SINEAS</span></div>
        <SideNav items={[['/studio', 'Dasbor', true], ['/studio/ajukan', 'Ajukan Screening'], ['/', 'Lihat Situs']]} />
        <div className="side-foot"><span className="muted">{u.nama}</span><KeluarBtn nama={u.nama} /></div>
      </aside>
      <section className="content">{children}</section>
    </div>
  );
}
