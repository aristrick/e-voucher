import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';

export function hashPw(pw) { const salt = randomBytes(16).toString('hex'); return salt + ':' + scryptSync(pw, salt, 64).toString('hex'); }
export function cekPw(pw, h) {
  const [salt, hex] = String(h || '').split(':'); if (!salt || !hex) return false;
  const a = Buffer.from(hex, 'hex'), b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}
const sha = (s) => createHash('sha256').update(String(s)).digest();
export const samaAman = (a, b) => timingSafeEqual(sha(a), sha(b));

// Akun admin pertama dibuat dari environment (ADMIN_EMAIL + ADMIN_PASSWORD).
// Di komputer sendiri (bukan produksi) ada bawaan: admin@gotik.local / admin12345.
export function adminEnv() {
  const dev = process.env.NODE_ENV !== 'production';
  return { email: String(process.env.ADMIN_EMAIL || (dev ? 'admin@gotik.local' : '')).toLowerCase(), pw: process.env.ADMIN_PASSWORD || (dev ? 'admin12345' : '') };
}
export const aman = (lanjut) => (typeof lanjut === 'string' && lanjut.startsWith('/') && !lanjut.startsWith('//') ? lanjut : '/');
