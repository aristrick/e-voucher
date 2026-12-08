import { penggunaSaatIni } from '@/lib/session';
import { simpanProfil } from '@/lib/db';
import { KOLOM, sah } from '@/lib/profil';
export async function POST(req) {
  const u = await penggunaSaatIni();
  if (!u) return Response.json({ ok: false, pesan: 'Silakan masuk dulu.' }, { status: 401 });
  const b = await req.json().catch(() => ({})); const p = {};
  for (const [k, label] of KOLOM) {
    p[k] = String(b?.[k] || '').trim().slice(0, 300);
    if (!sah[k](p[k])) return Response.json({ ok: false, pesan: `${label} belum benar.` }, { status: 400 });
  }
  await simpanProfil(u.id, p);
  return Response.json({ ok: true });
}
