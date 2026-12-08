'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function KlaimForm() {
  const router = useRouter();
  const [nik, setNik] = useState(''); const [nama, setNama] = useState('');
  const [pesan, setPesan] = useState(''); const [proses, setProses] = useState(false);
  async function kirim(e) {
    e.preventDefault(); setPesan(''); setProses(true);
    const r = await fetch('/api/gathering', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aksi: 'klaim', nik, nama }) });
    const d = await r.json(); setProses(false);
    if (!d.ok) { setPesan(d.pesan || 'Gagal.'); return; }
    setNik(''); setNama(''); router.refresh();
  }
  return (
    <form className="panel" onSubmit={kirim} style={{ maxWidth: 480, marginTop: 14 }} noValidate>
      <h2>Klaim tiket gathering</h2>
      <p className="muted" style={{ fontSize: 14, marginBottom: 14 }}>Panitia sudah memasukkan namamu ke daftar peserta? Isi NIK dan nama persis seperti di daftar, lalu tiketmu muncul di sini.</p>
      <div className="field"><label htmlFor="kn">NIK</label><input id="kn" value={nik} onChange={(e) => setNik(e.target.value)} autoComplete="off" /></div>
      <div className="field"><label htmlFor="km">Nama lengkap</label><input id="km" value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="name" /></div>
      {pesan && <p className="notice" role="alert">{pesan}</p>}
      <button className="btn btn-primary" disabled={proses}>{proses ? 'Memeriksa…' : 'Klaim Tiket'}</button>
    </form>
  );
}
