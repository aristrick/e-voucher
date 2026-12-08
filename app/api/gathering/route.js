import { persen } from '@/lib/profil';
import { Gagal, klaimTiket, ambilUser } from '@/lib/db';
import { getSession } from '@/lib/session';

export async function POST(req) {
  const s = await getSession();
  if (!s) return Response.json({ ok: false, pesan: 'Silakan masuk dulu.' }, { status: 401 });
  const u = await ambilUser(s.uid);
  if (!u || persen(u) < 100) return Response.json({ ok: false, pesan: 'Lengkapi data diri 100% dulu di Akun Saya > Profil (/akun/profil).' }, { status: 403 });
  try {
    const b = await req.json();
    if (b.aksi !== 'klaim') throw new Gagal('Aksi tidak dikenal.');
    const n = await klaimTiket(s.uid, b.nik, b.nama);
    return Response.json({ ok: true, jumlah: n });
  } catch (e) {
    if (e instanceof Gagal) return Response.json({ ok: false, pesan: e.message }, { status: 400 });
    console.error(e); return Response.json({ ok: false, pesan: 'Terjadi kesalahan di server.' }, { status: 500 });
  }
}
