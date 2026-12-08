'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TIPE, BANK, trailerId, dailymotionId, nikSah } from '@/lib/data';

const F0 = { title: '', type: 'cafe', genre: '', durasi: '', tahun: new Date().getFullYear(), sutradara: '', kota: '', sinopsis: '', poster: '', trailer: '', film_penuh: '' };
const J0 = { tempat: '', kota: '', tanggal: '', jam: '19:00', harga: '', kuota: '' };
const K0 = { produser_nama: '', produser_nik: '', produser_alamat_ktp: '', produser_alamat_domisili: '', sutradara_nama: '', sutradara_nik: '', sutradara_alamat: '', bank: 'BCA', no_rek: '', nama_rek: '', setuju: false };
const BERKAS = [['produser_ktp', 'Foto KTP produser'], ['produser_foto', 'Foto produser (wajah jelas)'], ['sutradara_ktp', 'Foto KTP sutradara']];

// Foto dikecilkan di browser (maks. 1400 px, JPEG) supaya unggahan ringan dan lolos batas ukuran server.
async function kecilkan(file) {
  if (!file.type.startsWith('image/')) throw new Error('Berkas harus berupa gambar (JPG atau PNG).');
  let bmp; try { bmp = await createImageBitmap(file); } catch { throw new Error('Format gambar tidak didukung. Gunakan JPG atau PNG.'); }
  for (const [maks, mutu] of [[1400, 0.82], [1100, 0.7], [800, 0.6]]) {
    const skala = Math.min(1, maks / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', mutu));
    if (blob && blob.size <= 1.1 * 1024 * 1024) return blob;
  }
  throw new Error('Foto terlalu besar. Pilih foto lain.');
}

export default function FormAjukan({ awal }) {
  const router = useRouter();
  const [f, setF] = useState(F0); const [j, setJ] = useState(J0);
  const [k, setK] = useState({ ...K0, ...(awal || {}), setuju: false });
  const [berkas, setBerkas] = useState({}); const [errBerkas, setErrBerkas] = useState({});
  const [pesan, setPesan] = useState(''); const [step, setStep] = useState(0); const [proses, setProses] = useState(false);
  const sf = (n) => (e) => setF({ ...f, [n]: e.target.value });
  const sj = (n) => (e) => setJ({ ...j, [n]: e.target.value });
  const sk = (n) => (e) => setK({ ...k, [n]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function pilihBerkas(nama, file) {
    setErrBerkas((x) => ({ ...x, [nama]: '' }));
    if (!file) { setBerkas((b) => ({ ...b, [nama]: undefined })); return; }
    try { const blob = await kecilkan(file); setBerkas((b) => ({ ...b, [nama]: { blob, nama: file.name } })); }
    catch (e) { setBerkas((b) => ({ ...b, [nama]: undefined })); setErrBerkas((x) => ({ ...x, [nama]: e.message })); }
  }
  const online = f.type === 'online';
  function cek() {
    if (f.title.trim().length < 2) return 'Judul film wajib diisi.';
    if (f.trailer && !trailerId(f.trailer)) return 'Tautan trailer harus dari YouTube.';
    if (f.film_penuh && !dailymotionId(f.film_penuh)) return 'Tautan film penuh harus dari Dailymotion.';
    if (online && !f.film_penuh) return 'Tautan film penuh wajib untuk tayang di Gotik.';
    if (step < 2) return '';
    if (!online && (!j.tempat || !j.tanggal || !j.harga || !j.kuota)) return 'Lengkapi tempat, tanggal, harga, dan kuota.';
    if (step < 3) return '';
    if (k.produser_nama.trim().length < 3) return 'Nama produser sesuai KTP wajib diisi.';
    if (!nikSah(k.produser_nik)) return 'NIK produser harus 16 digit sesuai KTP.';
    if (k.produser_alamat_ktp.trim().length < 10 || k.produser_alamat_domisili.trim().length < 10) return 'Alamat KTP dan alamat domisili produser wajib diisi lengkap.';
    if (k.sutradara_nama.trim().length < 3 || !nikSah(k.sutradara_nik)) return 'Nama dan NIK (16 digit) sutradara wajib diisi.';
    if (k.sutradara_alamat.trim().length < 10) return 'Alamat sutradara sesuai KTP wajib diisi lengkap.';
    for (const [n, l] of BERKAS) if (!berkas[n]) return `Unggah ${l.toLowerCase()}.`;
    if (!/^\d{5,20}$/.test(k.no_rek.replace(/[\s-]/g, '')) || k.nama_rek.trim().length < 3) return 'Lengkapi nomor rekening dan nama pemilik rekening.';
    if (!k.setuju) return 'Centang pernyataan persetujuan data di bagian bawah.';
    return '';
  }
  async function kirim(e) {
    e.preventDefault(); setPesan('');
    const salah = cek(); if (salah) { setPesan(salah); return; }
    if (step < 3) { setStep(step + 1); window.scrollTo(0, 0); return; }
    setProses(true);
    try {
      const fd = new FormData();
      fd.append('data', JSON.stringify({ film: { ...f, type: online ? 'event' : f.type, film_penuh: online ? f.film_penuh : '' }, jadwal: online ? {} : j, kyc: k }));
      for (const [n] of BERKAS) fd.append(n, berkas[n].blob, n + '.jpg');
      const r = await fetch('/api/sineas', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.status === 401) { router.push('/masuk?lanjut=/studio/ajukan'); return; }
      if (!d.ok) { setPesan(d.pesan || (r.status === 413 ? 'Ukuran unggahan terlalu besar.' : 'Gagal mengirim.')); setProses(false); return; }
      router.push('/studio'); router.refresh();
    } catch { setPesan('Tidak bisa terhubung ke server.'); setProses(false); }
  }
  const nik = (v) => v.replace(/\D/g, '').slice(0, 16);
  return (
    <form className="panel" onSubmit={kirim} style={{ marginTop: 24 }} noValidate>
      <ol className="langkah">{['Tempat tayang', 'Data film', online ? 'Tinjau distribusi' : 'Jadwal & tiket', 'Verifikasi'].map((t, i) => <li key={i} className={i <= step ? 'on' : ''}>{i + 1}. {t}</li>)}</ol>
      <div hidden={step !== 0}>
        <h2>Filmmu mau tayang di mana?</h2>
        <div className="saluran">{[['bioskop', 'Bioskop', 'Screening di studio bioskop, tiket per kursi.'], ['cafe', 'Cafe & luar bioskop', 'Nobar di cafe, aula, atau ruang komunitas.'], ['online', 'Platform Gotik', 'Ditonton online. Siapkan tautan film penuh.']].map(([x, t, d]) =>
          <button type="button" key={x} aria-pressed={f.type === x} onClick={() => setF({ ...f, type: x })}><strong>{t}</strong><span>{d}</span></button>)}</div>
      </div>
      <div hidden={step !== 1}>
      <h2>Data film</h2>
      <div className="fgrid">
        <div className="field"><label htmlFor="a1">Judul film</label><input id="a1" value={f.title} onChange={sf('title')} /></div>
        <div className="field"><label htmlFor="a3">Genre</label><input id="a3" value={f.genre} onChange={sf('genre')} /></div>
        <div className="field"><label htmlFor="a4">Durasi (menit)</label><input id="a4" type="number" min="1" value={f.durasi} onChange={sf('durasi')} /></div>
        <div className="field"><label htmlFor="a5">Tahun</label><input id="a5" type="number" value={f.tahun} onChange={sf('tahun')} /></div>
        <div className="field"><label htmlFor="a6">Sutradara (nama tayang)</label><input id="a6" value={f.sutradara} onChange={sf('sutradara')} /></div>
        <div className="field"><label htmlFor="a7">Kota asal</label><input id="a7" value={f.kota} onChange={sf('kota')} /></div>
        <div className="field"><label htmlFor="a8">Alamat gambar poster (opsional)</label><input id="a8" placeholder="https://…" value={f.poster} onChange={sf('poster')} /></div>
        <div className="field"><label htmlFor="a10">Trailer — YouTube: tautan atau kode embed (opsional)</label><input id="a10" placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ" value={f.trailer} onChange={sf('trailer')} />
          {f.trailer && !trailerId(f.trailer) && <span className="err">Tautan belum dikenali. Tempel tautan video YouTube.</span>}</div>
        <div className="field" hidden={!online}><label htmlFor="a11">Film penuh — Dailymotion: tautan atau kode embed </label><input id="a11" placeholder="https://www.dailymotion.com/video/xc1vttm" value={f.film_penuh} onChange={sf('film_penuh')} />
          {f.film_penuh && !dailymotionId(f.film_penuh) && <span className="err">Tautan belum dikenali. Tempel tautan video Dailymotion.</span>}</div>
      </div>
      <div className="field"><label htmlFor="a9">Sinopsis</label><textarea id="a9" rows="3" value={f.sinopsis} onChange={sf('sinopsis')} /></div>

      </div>
      <div hidden={step !== 2}>
      <h2>{online ? 'Distribusi di Gotik' : 'Jadwal & tiket'}</h2>
      {online && <p className="note">Tidak perlu jadwal. Setelah disetujui admin, film tersedia di platform Gotik.</p>}
      <div hidden={online}>
      <div className="fgrid">
        <div className="field"><label htmlFor="b1">Tempat / studio</label><input id="b1" value={j.tempat} onChange={sj('tempat')} placeholder="mis. Bioskop Grand Mall, Studio 2" /></div>
        <div className="field"><label htmlFor="b2">Kota</label><input id="b2" value={j.kota} onChange={sj('kota')} /></div>
        <div className="field"><label htmlFor="b3">Tanggal</label><input id="b3" type="date" value={j.tanggal} onChange={sj('tanggal')} /></div>
        <div className="field"><label htmlFor="b4">Jam (WIB)</label><input id="b4" type="time" value={j.jam} onChange={sj('jam')} /></div>
        <div className="field"><label htmlFor="b5">Harga tiket (Rp)</label><input id="b5" type="number" min="0" value={j.harga} onChange={sj('harga')} /></div>
        <div className="field"><label htmlFor="b6">Kuota kursi</label><input id="b6" type="number" min="1" value={j.kuota} onChange={sj('kuota')} /></div>
      </div>

      </div>
      </div>
      <div hidden={step !== 3}>
      <h2>Verifikasi produser</h2>
      <p className="note" style={{ marginTop: -8, marginBottom: 14 }}>Wajib untuk memastikan film dan pencairan dana milik orang yang benar. Data hanya dilihat admin Gotik.</p>
      <div className="fgrid">
        <div className="field"><label htmlFor="k1">Nama produser (sesuai KTP)</label><input id="k1" value={k.produser_nama} onChange={sk('produser_nama')} autoComplete="off" /></div>
        <div className="field"><label htmlFor="k2">NIK produser (16 digit)</label><input id="k2" inputMode="numeric" value={k.produser_nik} onChange={(e) => setK({ ...k, produser_nik: nik(e.target.value) })} autoComplete="off" />
          {k.produser_nik.length === 16 && !nikSah(k.produser_nik) && <span className="err">NIK tidak valid, periksa lagi.</span>}</div>
      </div>
      <div className="field"><label htmlFor="k3">Alamat lengkap sesuai KTP</label><textarea id="k3" rows="2" value={k.produser_alamat_ktp} onChange={sk('produser_alamat_ktp')} /></div>
      <div className="field"><label htmlFor="k4">Alamat domisili (tempat tinggal saat ini)</label><textarea id="k4" rows="2" value={k.produser_alamat_domisili} onChange={sk('produser_alamat_domisili')} />
        <button type="button" className="btn btn-ghost sm" style={{ justifySelf: 'start' }} onClick={() => setK({ ...k, produser_alamat_domisili: k.produser_alamat_ktp })}>Sama dengan alamat KTP</button></div>
      <div className="fgrid">
        {BERKAS.slice(0, 2).map(([n, l]) => <Berkas key={n} id={n} label={l} nilai={berkas[n]} galat={errBerkas[n]} onPilih={(file) => pilihBerkas(n, file)} />)}
      </div>

      <h2 style={{ marginTop: 24 }}>Verifikasi sutradara</h2>
      <div className="fgrid">
        <div className="field"><label htmlFor="s1">Nama sutradara (sesuai KTP)</label><input id="s1" value={k.sutradara_nama} onChange={sk('sutradara_nama')} autoComplete="off" /></div>
        <div className="field"><label htmlFor="s2">NIK sutradara (16 digit)</label><input id="s2" inputMode="numeric" value={k.sutradara_nik} onChange={(e) => setK({ ...k, sutradara_nik: nik(e.target.value) })} autoComplete="off" />
          {k.sutradara_nik.length === 16 && !nikSah(k.sutradara_nik) && <span className="err">NIK tidak valid, periksa lagi.</span>}</div>
      </div>
      <div className="field"><label htmlFor="s3">Alamat lengkap sesuai KTP</label><textarea id="s3" rows="2" value={k.sutradara_alamat} onChange={sk('sutradara_alamat')} /></div>
      <div className="fgrid"><Berkas id="sutradara_ktp" label="Foto KTP sutradara" nilai={berkas.sutradara_ktp} galat={errBerkas.sutradara_ktp} onPilih={(file) => pilihBerkas('sutradara_ktp', file)} /></div>

      <h2 style={{ marginTop: 24 }}>Rekening pencairan</h2>
      <p className="note" style={{ marginTop: -8, marginBottom: 14 }}>Hasil penjualan tiket (setelah biaya layanan) ditransfer ke rekening ini. Disarankan atas nama produser.</p>
      <div className="fgrid">
        <div className="field"><label htmlFor="r1">Bank</label><select id="r1" value={k.bank} onChange={sk('bank')}>{BANK.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div className="field"><label htmlFor="r2">Nomor rekening</label><input id="r2" inputMode="numeric" value={k.no_rek} onChange={(e) => setK({ ...k, no_rek: e.target.value.replace(/[^\d\s-]/g, '').slice(0, 30) })} autoComplete="off" /></div>
        <div className="field"><label htmlFor="r3">Nama pemilik rekening</label><input id="r3" value={k.nama_rek} onChange={sk('nama_rek')} autoComplete="off" /></div>
      </div>

      <label className="cek" style={{ marginTop: 8 }}><input type="checkbox" checked={k.setuju} onChange={sk('setuju')} /> Saya menyatakan data dan foto di atas benar milik saya/orang yang bersangkutan, dan menyetujui Gotik menyimpan serta memprosesnya hanya untuk verifikasi dan pencairan dana.</label>
      </div>
      {pesan && <p className="notice" role="alert" style={{ marginTop: 14 }}>{pesan}</p>}
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => { setPesan(''); setStep(step - 1); }}>Kembali</button>}
        <button className="btn btn-gold" disabled={proses}>{proses ? 'Mengirim…' : step < 3 ? 'Lanjut' : 'Kirim pengajuan'}</button>
      </div>
    </form>
  );
}

function Berkas({ id, label, nilai, galat, onPilih }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onPilih(e.target.files?.[0])} />
      {nilai && <span className="note">✓ {nilai.nama} ({Math.round(nilai.blob.size / 1024)} KB)</span>}
      {galat && <span className="err">{galat}</span>}
    </div>
  );
}
