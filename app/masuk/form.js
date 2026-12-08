'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AuthForm({ mode, lanjut, sebagai }) {
  const daftar = mode === 'daftar';
  const router = useRouter();
  const [f, setF] = useState({ nama: '', email: '', wa: '', password: '' });
  const [peran, setPeran] = useState(sebagai === 'sineas' ? 'sineas' : 'penonton');
  const [pesan, setPesan] = useState(''); const [proses, setProses] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function kirim(e) {
    e.preventDefault(); setPesan(''); setProses(true);
    try {
      const r = await fetch('/api/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aksi: daftar ? 'daftar' : 'masuk', ...f, peran }) });
      const j = await r.json();
      if (!j.ok) { setPesan(j.pesan || 'Gagal.'); setProses(false); return; }
      const rumah = j.peran === 'admin' ? '/admin' : j.peran === 'sineas' ? '/studio' : '/akun/tiket';
      router.push(lanjut === '/' ? rumah : lanjut); router.refresh();
    } catch { setPesan('Tidak bisa terhubung ke server.'); setProses(false); }
  }
  const sufiks = lanjut && lanjut !== '/' ? `?lanjut=${encodeURIComponent(lanjut)}` : '';
  return (
    <div className="wrap">
      <form className="panel authbox" onSubmit={kirim} noValidate>
        <h1>{daftar ? 'Buat akun Gotik' : 'Masuk ke Gotik'}</h1>
        <p className="muted" style={{ margin: '6px 0 20px' }}>{daftar ? 'Akun dibutuhkan untuk memesan tiket dan menyimpan e-tiketmu.' : 'Masuk untuk memesan tiket dan melihat e-tiketmu.'}</p>
        {daftar && (
          <fieldset className="peran" style={{ border: 0, padding: 0, margin: '0 0 16px' }}>
            <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Daftar sebagai</legend>
            <div className="pay" role="radiogroup">
              <label><input type="radio" name="peran" checked={peran === 'penonton'} onChange={() => setPeran('penonton')} />Penonton <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>(pesan tiket film & event)</span></label>
              <label><input type="radio" name="peran" checked={peran === 'sineas'} onChange={() => setPeran('sineas')} />Sineas / penyelenggara <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>(ajukan & jual tiket screening)</span></label>
            </div>
          </fieldset>
        )}
        {daftar && <div className="field"><label htmlFor="nama">Nama lengkap</label><input id="nama" autoComplete="name" value={f.nama} onChange={set('nama')} /></div>}
        <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" value={f.email} onChange={set('email')} /></div>
        {daftar && <div className="field"><label htmlFor="wa">Nomor WhatsApp</label><input id="wa" type="tel" autoComplete="tel" placeholder="081234567890" value={f.wa} onChange={set('wa')} /></div>}
        <div className="field"><label htmlFor="password">Kata sandi{daftar && ' (min. 8 karakter)'}</label><input id="password" type="password" autoComplete={daftar ? 'new-password' : 'current-password'} value={f.password} onChange={set('password')} /></div>
        {pesan && <p className="err" role="alert" style={{ color: '#ff8a8a', marginBottom: 12 }}>{pesan}</p>}
        <button className="btn btn-primary btn-block" disabled={proses}>{proses ? 'Memproses…' : daftar ? 'Daftar' : 'Masuk'}</button>
        <p className="muted" style={{ textAlign: 'center', marginTop: 16, fontSize: 14 }}>
          {daftar ? <>Sudah punya akun? <Link href={`/masuk${sufiks}`} style={{ color: 'var(--blue-2)' }}>Masuk</Link></> : <>Belum punya akun? <Link href={`/daftar${sufiks}`} style={{ color: 'var(--blue-2)' }}>Daftar gratis</Link></>}
        </p>
      </form>
    </div>
  );
}
