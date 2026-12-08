import { bacaBerkas, kycPunya } from '@/lib/db';
import { adminSaatIni } from '@/lib/session';

// Foto KTP / foto produser: hanya admin, tidak pernah publik dan tidak di-cache.
export async function GET(req) {
  if (!(await adminSaatIni())) return new Response('Khusus admin.', { status: 403 });
  const q = new URL(req.url).searchParams;
  const rel = await kycPunya(q.get('id'), q.get('f'));
  const f = rel && (await bacaBerkas(rel));
  if (!f) return new Response('Berkas tidak ditemukan.', { status: 404 });
  return new Response(f.buf, { headers: { 'content-type': f.mime, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-disposition': 'inline' } });
}
