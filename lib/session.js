import { auth, currentUser } from '@clerk/nextjs/server';
import { ambilUser, cariUserEmail, buatUser, ubahPeran } from './db';

// Masuk lewat Clerk; baris pengguna Gotik dicocokkan lewat email terverifikasi.
export async function penggunaSaatIni() {
  const { userId } = await auth(); if (!userId) return null;
  const c = await currentUser(); const e = c?.primaryEmailAddress;
  if (!e || e.verification?.status !== 'verified') return null;
  const email = e.emailAddress.toLowerCase();
  let u = await cariUserEmail(email);
  if (!u) {
    try { u = await buatUser({ nama: c.fullName || email.split('@')[0], email, wa: '', pass_hash: '', role: 'user' }); }
    catch (err) { u = await cariUserEmail(email); if (!u) throw err; }
  }
  if (email === String(process.env.ADMIN_EMAIL || '').toLowerCase() && u.role !== 'admin') u = await ubahPeran(u.id, 'admin');
  return { ...u, role: u.role === 'admin' ? 'admin' : 'user' };
}
export async function getSession() { const u = await penggunaSaatIni(); return u && { uid: u.id, nama: u.nama, role: u.role }; }
export async function adminSaatIni() { const u = await penggunaSaatIni(); return u?.role === 'admin' ? await ambilUser(u.id) : null; }
export const rumahPeran = (role) => (role === 'admin' ? '/admin' : '/');
