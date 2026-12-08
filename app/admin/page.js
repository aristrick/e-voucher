import { redirect } from 'next/navigation';
import { getSession, adminSaatIni } from '@/lib/session';
import Panel from './panel';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — Gotik' };

export default async function AdminPage() {
  if (!(await getSession())) redirect('/masuk?lanjut=/admin');
  if (!(await adminSaatIni())) redirect('/');       // sudah masuk tapi bukan admin
  return <Panel />;
}
