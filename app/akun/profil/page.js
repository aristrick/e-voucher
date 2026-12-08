import { redirect } from 'next/navigation';
import { penggunaSaatIni } from '@/lib/session';
import { nilai } from '@/lib/profil';
import FormProfil from './form';
export default async function Profil({ searchParams }) {
  const u = await penggunaSaatIni(); if (!u) redirect('/masuk');
  const l = (await searchParams).lanjut;
  const lanjut = typeof l === 'string' && /^\/(?![\/\\])/.test(l) ? l : '/akun/tiket';
  return <FormProfil awal={nilai(u)} lanjut={lanjut} />;
}
