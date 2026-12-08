import { persen } from '@/lib/profil';
import { Gagal, ajukanScreening, ambilUser } from '@/lib/db';
import { getSession } from '@/lib/session';

// Pengajuan berupa multipart: field `data` (JSON: film, jadwal, kyc) + 3 berkas gambar (produser_ktp, produser_foto, sutradara_ktp).
export async function POST(req) {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, pesan: 'Silakan masuk dulu.', perluMasuk: true }, { status: 401 });
  const u = await ambilUser(s.uid);
  if (!u || persen(u) < 100) return Response.json({ ok: false, pesan: 'Lengkapi data diri 100% dulu di Akun Saya > Profil (/akun/profil).' }, { status: 403 });
  try {
    const fd = await req.formData().catch(() => { throw new Gagal('Data yang dikirim tidak terbaca atau terlalu besar.'); });
    let b; try { b = JSON.parse(String(fd.get('data') || '{}')); } catch { throw new Gagal('Data formulir rusak.'); }
    const berkas = {};
    for (const k of ['produser_ktp', 'produser_foto', 'sutradara_ktp']) { const f = fd.get(k); if (f && typeof f === 'object' && f.size) berkas[k] = Buffer.from(await f.arrayBuffer()); }
    await ajukanScreening(s.uid, b.film || {}, b.jadwal || {}, b.kyc || {}, berkas);
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof Gagal) return Response.json({ ok: false, pesan: e.message }, { status: 400 });
    console.error(e); return Response.json({ ok: false, pesan: 'Terjadi kesalahan di server.' }, { status: 500 });
  }
}
