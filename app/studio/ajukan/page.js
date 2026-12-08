import { redirect } from 'next/navigation';
import { persen } from '@/lib/profil';
import FormAjukan from './form';
import { penggunaSaatIni } from '@/lib/session';
import { kycTerakhir } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ajukan Screening — Studio Sineas' };

export default async function Ajukan() {
  const u = await penggunaSaatIni();
  if (!u) redirect('/masuk');
  if (persen(u) < 100) redirect('/akun/profil?lanjut=/studio/ajukan');
  const awal = u ? await kycTerakhir(u.id) : null;   // data produser & rekening dari pengajuan sebelumnya (foto tetap diunggah ulang)
  return (
    <>
      <h1 style={{ fontSize: 30, fontWeight: 800 }}>Ajukan film</h1>
      <p className="muted" style={{ maxWidth: 640, marginTop: 6 }}>Pilih tempat tayang, isi data film, lalu kirim. Admin Gotik akan meninjau.</p>
      <FormAjukan awal={awal} />
    </>
  );
}
