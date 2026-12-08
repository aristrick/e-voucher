import { SignIn } from '@clerk/nextjs';
export default async function Halaman({ searchParams }) {
  const l = (await searchParams).lanjut;
  const tujuan = typeof l === 'string' && /^\/(?![\/\\])/.test(l) ? l : undefined;
  return <div style={{ display: 'grid', placeItems: 'center', padding: '48px 16px' }}><SignIn forceRedirectUrl={tujuan} /></div>;
}
