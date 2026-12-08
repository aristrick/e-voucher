import { penggunaSaatIni } from '@/lib/session';
import { tiketGathering } from '@/lib/db';
import TiketGathering from '../../tiketgathering';
import KlaimForm from '../../klaimform';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tiket Gathering — Gotik' };

export default async function Gathering() {
  const u = await penggunaSaatIni();
  const gath = await tiketGathering(u.id);
  return (
    <>
      {gath.length > 0 && <div className="tiketgrid">{gath.map((t) => <TiketGathering key={t.id} t={t} />)}</div>}
      {gath.length === 0 && <p className="muted">Belum ada tiket gathering di akunmu.</p>}
      <KlaimForm />
    </>
  );
}
