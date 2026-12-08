import { cekPw, hashPw, adminEnv, samaAman } from '@/lib/auth';
import { Gagal, buatUser, cariUserEmail, ubahPeran } from '@/lib/db';
import { clearSession, setSession } from '@/lib/session';

const ok = (x = {}) => Response.json({ ok: true, ...x });
const gagal = (pesan, status = 400) => Response.json({ ok: false, pesan }, { status });

export async function POST(req) {
  try {
    const b = await req.json().catch(() => ({}));
    if (b.aksi === 'keluar') { await clearSession(); return ok(); }
    const email = String(b.email || '').trim().toLowerCase();
    const pw = String(b.password || '');
    const ae = adminEnv();

    if (b.aksi === 'daftar') {
      const nama = String(b.nama || '').trim(), wa = String(b.wa || '').replace(/[\s-]/g, '');
      if (nama.length < 3) return gagal('Isi nama lengkap (min. 3 huruf).');
      if (!/^\S+@\S+\.\S+$/.test(email)) return gagal('Format email belum benar.');
      if (!/^(\+?62|0)8[0-9]{8,12}$/.test(wa)) return gagal('Nomor WhatsApp tidak valid, contoh 081234567890.');
      if (pw.length < 8) return gagal('Kata sandi minimal 8 karakter.');
      if (ae.email && email === ae.email) return gagal('Email ini tidak bisa dipakai untuk mendaftar.');
      const role = b.peran === 'sineas' ? 'sineas' : 'user';   // admin tidak bisa dibuat lewat pendaftaran
      const u = await buatUser({ nama, email, wa, pass_hash: hashPw(pw), role });
      await setSession(u); return ok({ peran: u.role });
    }

    if (b.aksi === 'masuk') {
      if (ae.email && ae.pw && email === ae.email && samaAman(pw, ae.pw)) {
        let u = await cariUserEmail(email);
        if (!u) u = await buatUser({ nama: 'Admin Gotik', email, wa: '', pass_hash: hashPw(pw), role: 'admin' });
        else if (u.role !== 'admin') u = await ubahPeran(u.id, 'admin');
        await setSession(u); return ok({ peran: 'admin' });
      }
      const u = await cariUserEmail(email);
      if (!u || !cekPw(pw, u.pass_hash)) return gagal('Email atau kata sandi salah.', 401);
      await setSession(u); return ok({ peran: u.role });
    }
    return gagal('Aksi tidak dikenal.');
  } catch (e) {
    if (e instanceof Gagal) return gagal(e.message);
    console.error(e); return gagal('Terjadi kesalahan di server.', 500);
  }
}
