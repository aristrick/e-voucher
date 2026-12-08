'use client';
import { useCallback, useEffect, useState } from 'react';
import { rupiah, tgl, TIPE, trailerId, trailerUrl, dailymotionId, filmPenuhUrl } from '@/lib/data';
import Link from 'next/link';
import Gathering from './gathering';
import KeluarBtn from '../keluar';
import { useDialog, opsiAksi } from '../dialog';

const TAB = [['ringkasan', 'Ringkasan'], ['film', 'Film & Jadwal'], ['pengajuan', 'Pengajuan'], ['pesanan', 'Pesanan'], ['checkin', 'Check-in Tiket'], ['gathering', 'Event'], ['pengguna', 'Pengguna']];
const FILM0 = { title: '', type: 'cafe', genre: '', durasi: '', tahun: new Date().getFullYear(), sutradara: '', kota: '', sinopsis: '', poster: '', trailer: '', film_penuh: '', online_mulai: '', online_sampai: '', published: true };
const JADWAL0 = { tempat: '', kota: '', tanggal: '', jam: '19:00', harga: '', kuota: '' };
const waktu = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

async function kirim(aksi, data = {}) {
  const r = await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aksi, ...data }) });
  return r.json();
}

export default function Panel() {
  const [tab, setTab] = useState('ringkasan');
  const [d, setD] = useState(null);
  const [pesan, setPesan] = useState('');
  const { konfirmasi } = useDialog();

  const muat = useCallback(async () => {
    const r = await fetch('/api/admin', { cache: 'no-store' });
    if (r.ok) setD(await r.json()); else setPesan('Gagal memuat data admin.');
  }, []);
  useEffect(() => { muat(); }, [muat]);

  async function aksi(a, data, tanya) {
    if (a === '__muat') { await muat(); return { ok: true }; }
    if (tanya && !(await konfirmasi(opsiAksi(a, tanya)))) return null;
    const r = await kirim(a, data);
    setPesan(r.ok ? '' : r.pesan || 'Gagal.');
    if (r.ok) await muat();
    return r;
  }

  if (!d) return <div className="wrap"><p className="empty">{pesan || 'Memuat…'}</p></div>;
  const antre = d.films.filter((f) => f.status === 'menunggu').length;
  const judul = TAB.find(([k]) => k === tab)[1];
  return (
    <div className="shell admin">
      <aside className="side">
        <div className="side-brand"><img src="/gotik-mark.svg" alt="" /><span>gotik</span><span>ADMIN</span></div>
        <nav className="side-nav" aria-label="Menu admin">
          {TAB.map(([k, v]) => (
            <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
              {v}{k === 'pengajuan' && antre > 0 && <span className="lencana">{antre}</span>}
            </button>
          ))}
          <Link href="/">Lihat Situs</Link>
        </nav>
        <div className="side-foot"><span className="muted">Data: {d.penyimpanan}</span><KeluarBtn nama="admin" /></div>
      </aside>
      <section className="content">
        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 18 }}>{judul}</h1>
        {pesan && <p className="notice" role="alert">{pesan}</p>}
        {tab === 'ringkasan' && <Ringkasan d={d} />}
        {tab === 'film' && <FilmTab d={d} aksi={aksi} />}
        {tab === 'pengajuan' && <PengajuanTab d={d} aksi={aksi} />}
        {tab === 'gathering' && <Gathering d={d} aksi={aksi} />}
        {tab === 'pesanan' && <PesananTab d={d} aksi={aksi} />}
        {tab === 'checkin' && <CheckinTab aksi={aksi} />}
        {tab === 'pengguna' && <PenggunaTab d={d} aksi={aksi} />}
      </section>
    </div>
  );
}

function Ringkasan({ d }) {
  const s = d.stats;
  return (
    <>
      <div className="stats">
        {[['Pendapatan', rupiah(s.pendapatan)], ['Tiket terjual', s.tiket], ['Pesanan lunas', s.pesanan], ['Sudah hadir', `${s.hadir} / ${s.tiket}`], ['Menunggu bayar', s.menunggu], ['Dibatalkan', s.batal]].concat(s.refund ? [['Perlu refund', s.refund]] : []).map(([k, v]) => (
          <div className="stat-card" key={k}><span>{k}</span><b>{v}</b></div>
        ))}
      </div>
      <h2 className="h2">Penjualan per film</h2>
      {d.perFilm.length === 0 ? <p className="muted">Belum ada penjualan.</p> : (
        <div className="tbl"><table><thead><tr><th>Film</th><th>Pesanan</th><th>Tiket</th><th>Pendapatan</th></tr></thead>
          <tbody>{d.perFilm.map((f) => <tr key={f.slug}><td>{f.title}</td><td>{f.pesanan}</td><td>{f.tiket}</td><td>{rupiah(f.pendapatan)}</td></tr>)}</tbody></table></div>
      )}
      <h2 className="h2">Pesanan terbaru</h2>
      {d.orders.length === 0 ? <p className="muted">Belum ada pesanan.</p> : (
        <div className="tbl"><table><thead><tr><th>Kode</th><th>Film</th><th>Pembeli</th><th>Total</th><th>Waktu</th></tr></thead>
          <tbody>{d.orders.slice(0, 5).map((o) => <tr key={o.id}><td>{o.kode}</td><td>{o.film.title}</td><td>{o.nama}</td><td>{rupiah(o.total)}</td><td>{waktu(o.dibuat)}</td></tr>)}</tbody></table></div>
      )}
    </>
  );
}

function FilmTab({ d, aksi }) {
  const [form, setForm] = useState(null);       // film yang sedang diisi/diubah
  const [jf, setJf] = useState({});             // form jadwal per film id
  const ubah = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const ubahJ = (id, k) => (e) => setJf({ ...jf, [id]: { ...(jf[id] || JADWAL0), [k]: e.target.value } });

  const [errForm, setErrForm] = useState('');
  // Form berada di atas daftar film: saat "Ubah" ditekan pada film yang letaknya jauh di bawah, gulir ke form dan fokuskan judul.
  const formKey = form ? (form.id || 'baru') : null;
  useEffect(() => {
    if (!formKey) return;
    const t = setTimeout(() => { const el = document.getElementById('form-film'); el?.scrollIntoView({ behavior: 'smooth', block: 'start' }); document.getElementById('ft')?.focus({ preventScroll: true }); }, 50);
    return () => clearTimeout(t);
  }, [formKey]);
  async function simpan(e) {
    e.preventDefault();
    if (!String(form.title || '').trim()) { setErrForm('Judul film wajib diisi.'); document.getElementById('ft')?.focus(); return; }
    setErrForm('');
    const r = await aksi('simpanFilm', { film: form });
    if (r?.ok) setForm(null);
  }
  async function tambah(f) {
    const r = await aksi('tambahJadwal', { filmId: f.id, jadwal: jf[f.id] || JADWAL0 });
    if (r?.ok) setJf({ ...jf, [f.id]: undefined });
  }
  return (
    <>
      <div className="bar">
        <button className="btn btn-primary" onClick={() => setForm({ ...FILM0 })}>+ Daftarkan Film Baru</button>
        {d.films.filter((f) => f.status !== 'menunggu').length === 0 && <button className="btn btn-ghost" onClick={() => aksi('isiContoh')}>Isi data contoh</button>}
      </div>

      {form && (
        <form id="form-film" className="panel" onSubmit={simpan} noValidate style={{ marginBottom: 20, scrollMarginTop: 16 }}>
          <h2>{form.id ? 'Ubah film' : 'Film baru'}</h2>
          <div className="fgrid">
            <div className="field"><label htmlFor="ft">Judul</label><input id="ft" value={form.title} onChange={ubah('title')} aria-invalid={errForm ? true : undefined} aria-describedby={errForm ? 'ft-err' : undefined} />{errForm && <span id="ft-err" className="err" role="alert">{errForm}</span>}</div>
            <div className="field"><label htmlFor="fy">Jenis tayangan</label>
              <select id="fy" value={form.type} onChange={ubah('type')}>{Object.entries(TIPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="field"><label htmlFor="fg">Genre</label><input id="fg" value={form.genre || ''} onChange={ubah('genre')} /></div>
            <div className="field"><label htmlFor="fd">Durasi (menit)</label><input id="fd" type="number" min="1" value={form.durasi ?? ''} onChange={ubah('durasi')} /></div>
            <div className="field"><label htmlFor="fh">Tahun</label><input id="fh" type="number" value={form.tahun ?? ''} onChange={ubah('tahun')} /></div>
            <div className="field"><label htmlFor="fs">Sutradara</label><input id="fs" value={form.sutradara || ''} onChange={ubah('sutradara')} /></div>
            <div className="field"><label htmlFor="fk">Kota asal</label><input id="fk" value={form.kota || ''} onChange={ubah('kota')} /></div>
            <div className="field"><label htmlFor="fp">Alamat gambar poster (opsional)</label><input id="fp" placeholder="https://… atau /poster/judul.jpg" value={form.poster || ''} onChange={ubah('poster')} /></div>
          </div>
          <div className="field"><label htmlFor="ftr">Trailer — YouTube: tautan atau kode embed (opsional)</label><input id="ftr" placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ" value={form.trailer || ''} onChange={ubah('trailer')} />
            {form.trailer && !trailerId(form.trailer) && <span className="err" style={{ color: '#ff8a8a', fontSize: 13 }}>Tautan belum dikenali. Tempel tautan YouTube (watch, youtu.be, shorts), kode embed (Bagikan → Sematkan), atau ID-nya.</span>}
            {trailerId(form.trailer) && <span className="note">ID video: {trailerId(form.trailer)}</span>}</div>
          <div className="field"><label htmlFor="ffp">Film penuh — Dailymotion: tautan atau kode embed (opsional)</label><input id="ffp" placeholder="https://www.dailymotion.com/video/xc1vttm" value={form.film_penuh || ''} onChange={ubah('film_penuh')} />
            {form.film_penuh && !dailymotionId(form.film_penuh) && <span className="err" style={{ color: '#ff8a8a', fontSize: 13 }}>Tautan belum dikenali. Tempel tautan video Dailymotion (dailymotion.com/video/…, dai.ly/…) atau ID-nya.</span>}
            {dailymotionId(form.film_penuh) && <span className="note">ID video: {dailymotionId(form.film_penuh)}</span>}</div>
          {dailymotionId(form.film_penuh) && <div className="fgrid">
            <div className="field"><label htmlFor="fom">Tayang online mulai (opsional)</label><input id="fom" type="date" value={form.online_mulai || ''} onChange={ubah('online_mulai')} /><span className="note">Kosong = langsung tersedia. Isi setelah jadwal live selesai agar film pindah ke Tonton Online.</span></div>
            <div className="field"><label htmlFor="fos">Tayang online sampai (opsional)</label><input id="fos" type="date" value={form.online_sampai || ''} onChange={ubah('online_sampai')} /><span className="note">Kosong = tanpa batas akhir.</span></div>
          </div>}
          <div className="field"><label htmlFor="fi">Sinopsis</label><textarea id="fi" rows="3" value={form.sinopsis || ''} onChange={ubah('sinopsis')} /></div>
          <label className="cek"><input type="checkbox" checked={!!form.published} onChange={ubah('published')} /> Tampilkan di situs (hapus centang untuk menyembunyikan)</label>
          <div className="bar" style={{ marginTop: 14 }}>
            <button className="btn btn-primary">Simpan</button>
            <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Batal</button>
          </div>
        </form>
      )}

      {d.films.filter((f) => f.status !== 'menunggu').map((f) => {
        const j = jf[f.id] || JADWAL0;
        return (
          <section className="panel" key={f.id} style={{ marginBottom: 16 }}>
            <div className="bar" style={{ justifyContent: 'space-between' }}>
              <div><b style={{ fontSize: 18 }}>{f.title}</b> <span className="tag">{TIPE[f.type]}</span> <span className={'stat ' + (f.published ? 'hadir' : 'batal')}>{f.status === 'ditolak' ? 'Ditolak' : f.published ? 'Tampil' : 'Tersembunyi'}</span></div>
              <div className="bar">
                <button className="btn btn-ghost sm" onClick={() => setForm({ ...f })}>Ubah</button>
                <button className="btn btn-ghost sm" onClick={() => aksi('simpanFilm', { film: { ...f, published: !f.published } })}>{f.published ? 'Sembunyikan' : 'Tampilkan'}</button>
                <button className="btn btn-ghost sm" onClick={() => aksi('hapusFilm', { id: f.id }, `Hapus film "${f.title}" beserta jadwalnya?`)}>Hapus</button>
              </div>
            </div>
            <div className="tbl" style={{ marginTop: 12 }}>
              <table><thead><tr><th>Tanggal</th><th>Jam</th><th>Tempat</th><th>Harga</th><th>Terjual / Kuota</th><th></th></tr></thead>
                <tbody>
                  {f.shows.length === 0 && <tr><td colSpan="6" className="muted">Belum ada jadwal.</td></tr>}
                  {f.shows.map((s) => (
                    <tr key={s.id}><td>{tgl(s.tanggal)}</td><td>{s.jam}</td><td>{s.tempat}, {s.kota}</td><td>{rupiah(s.harga)}</td><td>{s.kuota - s.sisa} / {s.kuota}</td>
                      <td><button className="btn btn-ghost sm" onClick={() => aksi('hapusJadwal', { id: s.id }, 'Hapus jadwal ini?')}>Hapus</button></td></tr>
                  ))}
                </tbody></table>
            </div>
            <div className="jgrid">
              <input aria-label="Tempat" placeholder="Tempat / studio" value={j.tempat} onChange={ubahJ(f.id, 'tempat')} />
              <input aria-label="Kota" placeholder="Kota" value={j.kota} onChange={ubahJ(f.id, 'kota')} />
              <input aria-label="Tanggal" type="date" value={j.tanggal} onChange={ubahJ(f.id, 'tanggal')} />
              <input aria-label="Jam" type="time" value={j.jam} onChange={ubahJ(f.id, 'jam')} />
              <input aria-label="Harga" type="number" min="0" placeholder="Harga (Rp)" value={j.harga} onChange={ubahJ(f.id, 'harga')} />
              <input aria-label="Kuota kursi" type="number" min="1" placeholder="Kuota kursi" value={j.kuota} onChange={ubahJ(f.id, 'kuota')} />
              <button className="btn btn-primary sm" onClick={() => tambah(f)}>+ Jadwal</button>
            </div>
          </section>
        );
      })}
    </>
  );
}

function PesananTab({ d, aksi }) {
  if (!d.orders.length) return <p className="muted">Belum ada pesanan.</p>;
  return (
    <div className="tbl"><table>
      <thead><tr><th>Kode</th><th>Film</th><th>Jadwal</th><th>Pembeli</th><th>Kursi / Jml</th><th>Total</th><th>Status</th><th></th></tr></thead>
      <tbody>{d.orders.map((o) => (
        <tr key={o.id}>
          <td>{o.kode}</td><td>{o.film.title}</td><td>{tgl(o.show.tanggal)} {o.show.jam}<br /><span className="muted">{o.show.tempat}</span></td>
          <td>{o.nama}<br /><span className="muted">{o.wa} · {o.email}</span></td>
          <td>{o.kursi?.length ? o.kursi.join(', ') : `${o.qty} tiket`}</td><td>{rupiah(o.total)}</td>
          <td><span className={'stat ' + (o.status === 'batal' || o.status === 'refund' ? 'batal' : o.status === 'menunggu' ? '' : 'hadir')}>{o.status === 'batal' ? 'Batal' : o.status === 'refund' ? 'Perlu refund' : o.status === 'menunggu' ? 'Menunggu bayar' : o.checkin_at ? 'Hadir' : 'Lunas'}</span>{o.metode && <><br /><span className="muted" style={{ fontSize: 12 }}>{o.metode.toUpperCase()}</span></>}</td>
          <td>{o.status !== 'batal' && <button className="btn btn-ghost sm" onClick={() => aksi('batalkanPesanan', { id: o.id }, `Batalkan pesanan ${o.kode}? Kursi akan dibuka lagi.`)}>Batalkan</button>}</td>
        </tr>))}</tbody></table></div>
  );
}

function CheckinTab({ aksi }) {
  const [kode, setKode] = useState(''); const [hasil, setHasil] = useState(null);
  async function cek(e) {
    e.preventDefault();
    const r = await aksi('checkin', { kode });
    setHasil(r?.ok ? r : null); if (r?.ok) setKode('');
  }
  return (
    <div style={{ maxWidth: 480 }}>
      <form onSubmit={cek} className="panel">
        <h2>Check-in penonton</h2>
        <div className="field"><label htmlFor="kd">Kode tiket (isi QR)</label><input id="kd" value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} placeholder="GTK-XXXXXX" autoComplete="off" /></div>
        <button className="btn btn-primary btn-block">Check-in</button>
        <p className="note">Pemindai QR lewat kamera belum ada. Sementara ketik kode di bawah QR tiket.</p>
      </form>
      {hasil && (
        <div className={'panel ' + (hasil.sudah ? 'warn' : 'oke')} style={{ marginTop: 16 }} role="status">
          <b>{hasil.sudah ? 'Tiket ini SUDAH dipakai' : 'Check-in berhasil'}</b>
          <p>{hasil.order.film.title} · {hasil.order.nama}</p>
          <p className="muted">{hasil.order.kursi?.length ? `Kursi ${hasil.order.kursi.join(', ')}` : `${hasil.order.qty} tiket`} · {tgl(hasil.order.show.tanggal)} {hasil.order.show.jam}</p>
          {hasil.sudah && <p className="muted">Check-in pertama: {waktu(hasil.order.checkin_at)}</p>}
        </div>
      )}
    </div>
  );
}

const PERAN = { user: 'Penonton', sineas: 'Sineas', admin: 'Admin' };
function PenggunaTab({ d, aksi }) {
  return (
    <div className="tbl"><table>
      <thead><tr><th>Nama</th><th>Email</th><th>WhatsApp</th><th>Peran</th><th>Daftar</th></tr></thead>
      <tbody>{d.users.map((u) => (
        <tr key={u.id}><td>{u.nama}</td><td>{u.email}</td><td>{u.wa}</td>
          <td>{u.id === d.saya ? <span className="stat hadir" style={{ marginLeft: 0 }}>Admin (kamu)</span> : (
            <select className="pilih" aria-label={`Peran ${u.nama}`} value={u.role} onChange={(e) => aksi('ubahPeran', { id: u.id, role: e.target.value }, `Ubah peran ${u.nama} menjadi ${PERAN[e.target.value]}?`)}>
              {Object.entries(PERAN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>)}</td>
          <td>{waktu(u.dibuat)}</td></tr>))}</tbody></table></div>
  );
}

function PengajuanTab({ d, aksi }) {
  const { tanya } = useDialog();
  const antre = d.films.filter((f) => f.status === 'menunggu');
  const owner = (id) => d.users.find((u) => u.id === id);
  const kycDari = (id) => (d.kyc || []).find((k) => k.film_id === id);
  if (!antre.length) return <p className="muted">Tidak ada pengajuan yang menunggu. Pengajuan dari sineas muncul di sini.</p>;
  return antre.map((f) => {
    const o = owner(f.owner_id);
    return (
      <section className="panel" key={f.id} style={{ marginBottom: 16 }}>
        <div className="bar" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <div><b style={{ fontSize: 18 }}>{f.title}</b> <span className="tag">{TIPE[f.type]}</span></div>
          <div className="bar">
            <button className="btn btn-primary sm" onClick={() => aksi('putusanPengajuan', { id: f.id, setuju: true }, kycDari(f.id) ? 'Data identitas & rekening sudah kamu periksa dan cocok dengan foto KTP? Setujui dan tayangkan film ini.' : 'Pengajuan ini TIDAK punya data verifikasi (KTP, NIK, rekening). Tetap setujui?')}>Setujui & tayangkan</button>
            <button className="btn btn-ghost sm" onClick={async () => { const a = await tanya({ judul: `Tolak "${f.title}"?`, pesan: 'Alasan ini akan dilihat sineas di dasbornya.', label: 'Alasan penolakan', placeholder: 'mis. Foto KTP tidak terbaca, mohon unggah ulang.', ya: 'Tolak pengajuan', bahaya: true }); if (a !== null) aksi('putusanPengajuan', { id: f.id, setuju: false, alasan: a }); }}>Tolak</button>
          </div>
        </div>
        <p className="muted" style={{ fontSize: 14 }}>Diajukan oleh {o ? `${o.nama} (${o.email}, ${o.wa || '-'})` : 'pengguna'} · {waktu(f.dibuat)}</p>
        <p style={{ marginTop: 8, fontSize: 14 }}>{[f.genre, f.durasi && `${f.durasi} menit`, f.tahun, f.sutradara && `Sutradara ${f.sutradara}`, f.kota].filter(Boolean).join(' · ')}</p>
        {f.sinopsis && <p className="muted" style={{ marginTop: 6, fontSize: 14 }}>{f.sinopsis}</p>}
        {f.poster && <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>Poster: {f.poster}</p>}
        {f.trailer && <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>Trailer: <a href={trailerUrl(f.trailer)} target="_blank" rel="noreferrer" style={{ color: 'var(--blue-2)' }}>{trailerUrl(f.trailer).replace('https://www.', '')}</a></p>}
        {f.film_penuh && <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>Film penuh: <a href={filmPenuhUrl(f.film_penuh)} target="_blank" rel="noreferrer" style={{ color: 'var(--blue-2)' }}>{filmPenuhUrl(f.film_penuh).replace('https://www.', '')}</a></p>}
        <Verifikasi k={kycDari(f.id)} />
        {f.shows.map((s) => <p key={s.id} style={{ marginTop: 6, fontSize: 14 }}>{tgl(s.tanggal)} · {s.jam} WIB · {s.tempat}, {s.kota} · {rupiah(s.harga)} · kuota {s.kuota}</p>)}
      </section>
    );
  });
}

const norm = (x) => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ');
function Foto({ id, f, label }) {
  const src = `/api/kyc?id=${id}&f=${f}`;
  return <a href={src} target="_blank" rel="noreferrer" className="kycfoto"><img src={src} alt={label} loading="lazy" /><span>{label}</span></a>;
}
function Verifikasi({ k }) {
  if (!k) return <p className="notice" style={{ marginTop: 12 }}>Belum ada data verifikasi (pengajuan lama sebelum fitur ini ada).</p>;
  const beda = norm(k.nama_rek) !== norm(k.produser_nama);
  return (
    <div className="kyc">
      <h3>Verifikasi identitas & rekening</h3>
      {beda && <p className="notice">Nama pemilik rekening ({k.nama_rek}) berbeda dengan nama produser ({k.produser_nama}). Pastikan ada alasan sah, mis. rekening badan usaha, sebelum menyetujui.</p>}
      <div className="kycgrid">
        <div><b>Produser</b><p>{k.produser_nama}</p><p className="muted">NIK {k.produser_nik}</p><p className="muted">Alamat KTP: {k.produser_alamat_ktp}</p><p className="muted">Domisili: {k.produser_alamat_domisili}</p></div>
        <div><b>Sutradara</b><p>{k.sutradara_nama}</p><p className="muted">NIK {k.sutradara_nik}</p><p className="muted">Alamat KTP: {k.sutradara_alamat}</p></div>
        <div><b>Rekening pencairan</b><p>{k.bank} · {k.no_rek}</p><p className="muted">a.n. {k.nama_rek}</p></div>
      </div>
      <div className="kycfotos"><Foto id={k.id} f="produser_ktp" label="KTP produser" /><Foto id={k.id} f="produser_foto" label="Foto produser" /><Foto id={k.id} f="sutradara_ktp" label="KTP sutradara" /></div>
      <p className="note">Bandingkan nama & NIK dengan foto KTP. Foto hanya bisa dibuka admin dan tidak disimpan di cache browser.</p>
    </div>
  );
}
