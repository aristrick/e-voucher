'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TIPE } from '@/lib/data';

const F0 = { title: '', type: 'cafe', genre: '', durasi: '', tahun: new Date().getFullYear(), sutradara: '', kota: '', sinopsis: '', poster: '' };
const J0 = { tempat: '', kota: '', tanggal: '', jam: '19:00', harga: '', kuota: '' };

export default function FormAjukan() {
  const router = useRouter();
  const [f, setF] = useState(F0); const [j, setJ] = useState(J0);
  const [pesan, setPesan] = useState(''); const [ok, setOk] = useState(false); const [proses, setProses] = useState(false);
  const sf = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const sj = (k) => (e) => setJ({ ...j, [k]: e.target.value });
  async function kirim(e) {
    e.preventDefault(); setPesan(''); setOk(false); setProses(true);
    try {
      const r = await fetch('/api/sineas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aksi: 'ajukan', film: f, jadwal: j }) });
      const d = await r.json();
      if (r.status === 401) { router.push('/masuk?lanjut=/sineas/ajukan'); return; }
      if (!d.ok) { setPesan(d.pesan || 'Gagal mengirim.'); setProses(false); return; }
      setF(F0); setJ(J0); setOk(true); setProses(false); router.refresh();
    } catch { setPesan('Tidak bisa terhubung ke server.'); setProses(false); }
  }
  return (
    <form className="panel" onSubmit={kirim} style={{ marginTop: 24 }} noValidate>
      <h2>Data film</h2>
      <div className="fgrid">
        <div className="field"><label htmlFor="a1">Judul film</label><input id="a1" value={f.title} onChange={sf('title')} /></div>
        <div className="field"><label htmlFor="a2">Jenis tayangan</label><select id="a2" value={f.type} onChange={sf('type')}>{Object.entries(TIPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="field"><label htmlFor="a3">Genre</label><input id="a3" value={f.genre} onChange={sf('genre')} /></div>
        <div className="field"><label htmlFor="a4">Durasi (menit)</label><input id="a4" type="number" min="1" value={f.durasi} onChange={sf('durasi')} /></div>
        <div className="field"><label htmlFor="a5">Tahun</label><input id="a5" type="number" value={f.tahun} onChange={sf('tahun')} /></div>
        <div className="field"><label htmlFor="a6">Sutradara</label><input id="a6" value={f.sutradara} onChange={sf('sutradara')} /></div>
        <div className="field"><label htmlFor="a7">Kota asal</label><input id="a7" value={f.kota} onChange={sf('kota')} /></div>
        <div className="field"><label htmlFor="a8">Alamat gambar poster (opsional)</label><input id="a8" placeholder="https://…" value={f.poster} onChange={sf('poster')} /></div>
      </div>
      <div className="field"><label htmlFor="a9">Sinopsis</label><textarea id="a9" rows="3" value={f.sinopsis} onChange={sf('sinopsis')} /></div>

      <h2 style={{ marginTop: 20 }}>Jadwal tayang</h2>
      <div className="fgrid">
        <div className="field"><label htmlFor="b1">Tempat / studio</label><input id="b1" value={j.tempat} onChange={sj('tempat')} placeholder="mis. Bioskop Grand Mall, Studio 2" /></div>
        <div className="field"><label htmlFor="b2">Kota</label><input id="b2" value={j.kota} onChange={sj('kota')} /></div>
        <div className="field"><label htmlFor="b3">Tanggal</label><input id="b3" type="date" value={j.tanggal} onChange={sj('tanggal')} /></div>
        <div className="field"><label htmlFor="b4">Jam (WIB)</label><input id="b4" type="time" value={j.jam} onChange={sj('jam')} /></div>
        <div className="field"><label htmlFor="b5">Harga tiket (Rp)</label><input id="b5" type="number" min="0" value={j.harga} onChange={sj('harga')} /></div>
        <div className="field"><label htmlFor="b6">Kuota kursi</label><input id="b6" type="number" min="1" value={j.kuota} onChange={sj('kuota')} /></div>
      </div>
      {pesan && <p className="notice" role="alert">{pesan}</p>}
      {ok && <p className="notice" role="status" style={{ background: 'rgba(52,211,153,.12)', borderColor: 'rgba(52,211,153,.4)', color: '#8ff0c6' }}>Pengajuan terkirim. Admin akan meninjau; statusnya tampil di bawah.</p>}
      <button className="btn btn-gold" disabled={proses}>{proses ? 'Mengirim…' : 'Kirim Pengajuan'}</button>
    </form>
  );
}
