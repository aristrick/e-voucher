import { redirect } from 'next/navigation';
import { getSession, rumahPeran } from '@/lib/session';
import { aman } from '@/lib/auth';
import AuthForm from '../masuk/form';

export const metadata = { title: 'Daftar — Gotik' };

export default async function Page({ searchParams }) {
  const sp = await searchParams; const lanjut = aman(sp.lanjut);
  const sesi = await getSession();
  if (sesi) redirect(lanjut === '/' ? (sesi.role === 'user' ? '/akun/tiket' : rumahPeran(sesi.role)) : lanjut);
  return <AuthForm mode="daftar" lanjut={lanjut} sebagai={sp.sebagai} />;
}
