'use client';
import { useState } from 'react';
import { KOLOM, persen } from '@/lib/profil';
export default function FormProfil({ awal, lanjut }) {
  const [v, setV] = useState(awal); const [pesan, setPesan] = useState('');
  const p = persen({ profil: v });
  async function kirim(e) {
    e.preventDefault();
    const r = await fetch('/api/profil', { method: 'POST', body: JSON.stringify(v) });
    const d = await r.json().catch(() => ({}));
    if (d.ok) window.location.assign(lanjut); else setPesan(d.pesan || 'Gagal menyimpan.');
  }
  return (
    <form className="panel" onSubmit={kirim}>
      <h2>Lengkapi data diri ({p}%)</h2>
      <progress value={p} max="100" style={{ width: '100%' }} />
      <p className="note">Wajib 100% sebelum memesan tiket atau mengajukan film.</p>
      {KOLOM.map(([k, l]) => <div className="field" key={k}><label htmlFor={k}>{l}</label>
        <input id={k} type={k === 'lahir' ? 'date' : 'text'} value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>)}
      {pesan && <p className="notice" role="alert">{pesan}</p>}
      <button className="btn btn-gold">Simpan data</button>
    </form>
  );
}
