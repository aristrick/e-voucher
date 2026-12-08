'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { tgl, JENIS_ACARA } from '@/lib/data';
import { useDialog, opsiAksi } from '../dialog';

const SUB = [['peserta', 'Peserta'], ['kupon', 'Kupon & Hadiah'], ['scan', 'Check-in & Redeem'], ['undian', 'Undian']];
const waktu = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const post = async (aksi, data) => (await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aksi, ...data }) })).json();

export default function Gathering({ d, aksi }) {
  const { konfirmasi } = useDialog();
  const [id, setId] = useState(null);
  const [det, setDet] = useState(null);
  const [sub, setSub] = useState('peserta');
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');

  // pilih acara pertama otomatis
  useEffect(() => { if (!id && d.acara.length) setId(d.acara[0].id); if (id && !d.acara.some((a) => a.id === id)) setId(d.acara[0]?.id || null); }, [d.acara, id]);
  const muat = useCallback(async () => {
    if (!id) { setDet(null); return; }
    const r = await fetch('/api/admin?acara=' + id, { cache: 'no-store' }); const j = await r.json();
    if (j.ok) { setDet(j); setErr(''); } else setErr(j.pesan || 'Gagal memuat acara.');
  }, [id]);
  useEffect(() => { muat(); }, [muat]);

  // aksi di dalam acara: jalankan, lalu muat ulang rincian acara dan ringkasan umum
  async function act(a, data, tanya) {
    if (tanya && !(await konfirmasi(opsiAksi(a, tanya)))) return null;
    const r = await post(a, { acaraId: id, ...data });
    setErr(r.ok ? '' : r.pesan || 'Gagal.');
    if (r.ok) { await muat(); await aksi('__muat'); }
    return r;
  }
  const [errForm, setErrForm] = useState({});
  async function simpanAcara(e) {
    e.preventDefault();
    const x = {};
    if (!String(form.nama || '').trim()) x.nama = 'Nama acara wajib diisi.';
    if (!form.tanggal) x.tanggal = 'Tanggal wajib diisi.';
    setErrForm(x);
    if (x.nama || x.tanggal) { document.getElementById(x.nama ? 'ga1' : 'ga2')?.focus(); return; }
    const r = await aksi(form.id ? 'ubahAcara' : 'buatAcara', form.id ? { id: form.id, acara: form } : { acara: form });
    if (r?.ok) { setForm(null); if (r.id) setId(r.id); }
  }

  return (
    <>
      <div className="bar">
        {d.acara.length > 0 && (
          <select aria-label="Pilih acara gathering" value={id || ''} onChange={(e) => { setId(e.target.value); setDet(null); }} className="pilih">
            {d.acara.map((a) => <option key={a.id} value={a.id}>{a.nama} · {tgl(a.tanggal)}</option>)}
          </select>
        )}
        <button className="btn btn-primary" onClick={() => setForm({ nama: '', tanggal: '', lokasi: '', deskripsi: '' })}>+ Buat Acara</button>
        {det && <button className="btn btn-ghost sm" onClick={() => setForm({ ...det.acara })}>Ubah acara</button>}
        {det && <button className="btn btn-ghost sm" onClick={() => aksi('hapusAcara', { id }, `Hapus acara "${det.acara.nama}" beserta semua peserta, kupon, dan hasil undiannya? Tidak bisa dibatalkan.`)}>Hapus acara</button>}
      </div>

      {form && (
        <form className="panel" onSubmit={simpanAcara} noValidate style={{ marginBottom: 18 }}>
          <h2>{form.id ? 'Ubah acara' : 'Acara gathering baru'}</h2>
          <div className="fgrid">
            <div className="field"><label htmlFor="ga1">Nama acara</label><input id="ga1" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} aria-invalid={errForm.nama ? true : undefined} />{errForm.nama && <span className="err" role="alert">{errForm.nama}</span>}</div>
            <div className="field"><label htmlFor="ga2">Tanggal</label><input id="ga2" type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} aria-invalid={errForm.tanggal ? true : undefined} />{errForm.tanggal && <span className="err" role="alert">{errForm.tanggal}</span>}</div>
            <div className="field"><label htmlFor="ga5">Jenis acara</label><select id="ga5" value={form.jenis || 'kantor'} onChange={(e) => setForm({ ...form, jenis: e.target.value })}>{Object.entries(JENIS_ACARA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="field"><label htmlFor="ga3">Lokasi</label><input id="ga3" value={form.lokasi || ''} onChange={(e) => setForm({ ...form, lokasi: e.target.value })} /></div>
          </div>
          <div className="field"><label htmlFor="ga4">Deskripsi (opsional)</label><textarea id="ga4" rows="2" value={form.deskripsi || ''} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} /></div>
          <div className="bar"><button className="btn btn-primary">Simpan</button><button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Batal</button></div>
        </form>
      )}

      {d.acara.length === 0 && !form && <p className="muted">Belum ada acara gathering. Klik <b>+ Buat Acara Gathering</b> untuk memulai, lalu impor daftar pesertanya.</p>}
      {err && <p className="notice" role="alert">{err}</p>}

      {det && (
        <>
          <div className="stats" style={{ marginBottom: 18 }}>
            {[['Peserta', det.peserta.length], ['Sudah check-in', det.peserta.filter((p) => p.checkin_at).length], ['Tiket terklaim akun', det.peserta.filter((p) => p.terklaim).length], ['Hadiah terundi', det.pemenang.filter((w) => w.status !== 'batal').length]].map(([k, v]) => (
              <div className="stat-card" key={k}><span>{k}</span><b>{v}</b></div>
            ))}
          </div>
          <div className="tabs" role="tablist" aria-label="Menu gathering">
            {SUB.map(([k, v]) => <button key={k} role="tab" aria-selected={sub === k} className="chip" aria-pressed={sub === k} onClick={() => setSub(k)}>{v}</button>)}
          </div>
          {sub === 'peserta' && <Peserta det={det} act={act} />}
          {sub === 'kupon' && <KuponHadiah det={det} act={act} />}
          {sub === 'scan' && <Scan det={det} act={act} />}
          {sub === 'undian' && <Undian det={det} act={act} />}
        </>
      )}
    </>
  );
}

function Peserta({ det, act }) {
  const [teks, setTeks] = useState(''); const [info, setInfo] = useState(''); const [cari, setCari] = useState('');
  const [one, setOne] = useState({ nik: '', nama: '', cabang: '' });
  async function impor() {
    const r = await act('importPeserta', { teks });
    if (r?.ok) { setInfo(`${r.tambah} peserta ditambahkan${r.lewati ? `, ${r.lewati} dilewati karena NIK sudah ada` : ''}.`); setTeks(''); } else setInfo('');
  }
  async function tambah(e) { e.preventDefault(); const r = await act('tambahPeserta', one); if (r?.ok) setOne({ nik: '', nama: '', cabang: '' }); }
  function unduh() {
    const baris = [['NIK', 'Nama', 'Cabang', 'Kode Tiket', 'Check-in', 'Hadiah'], ...det.peserta.map((p) => [p.nik, p.nama, p.cabang || '', p.kode, p.checkin_at ? waktu(p.checkin_at) : '', p.menang || ''])];
    const csv = baris.map((b) => b.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); a.download = `peserta-${det.acara.nama.replace(/\W+/g, '-')}.csv`; a.click();
  }
  const q = cari.trim().toLowerCase();
  const daftar = det.peserta.filter((p) => !q || `${p.nik} ${p.nama} ${p.cabang || ''} ${p.kode}`.toLowerCase().includes(q));
  return (
    <>
      <section className="panel">
        <h2>Impor peserta</h2>
        <p className="muted" style={{ fontSize: 14, marginBottom: 10 }}>Salin dari Excel (kolom <b>NIK, Nama, Cabang</b>) lalu tempel di bawah, satu peserta per baris. Data peserta dari aplikasi gathering lama bisa diekspor ke Excel dulu, lalu ditempel di sini. NIK yang sudah ada dilewati.</p>
        <textarea className="area" rows="5" value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={'NIK\tNama\tCabang\n1234567\tBudi Santoso\tBekasi'} aria-label="Tempel data peserta" />
        <div className="bar" style={{ marginTop: 10 }}><button className="btn btn-primary" onClick={impor} disabled={!teks.trim()}>Impor</button>{info && <span role="status" style={{ color: 'var(--ok)', fontSize: 14 }}>{info}</span>}</div>
        <form onSubmit={tambah} className="jgrid" style={{ marginTop: 14 }}>
          <input aria-label="NIK" placeholder="NIK" value={one.nik} onChange={(e) => setOne({ ...one, nik: e.target.value })} />
          <input aria-label="Nama" placeholder="Nama" value={one.nama} onChange={(e) => setOne({ ...one, nama: e.target.value })} />
          <input aria-label="Cabang" placeholder="Cabang" value={one.cabang} onChange={(e) => setOne({ ...one, cabang: e.target.value })} />
          <button className="btn btn-ghost sm" disabled={!one.nik || !one.nama}>+ Tambah satu peserta</button>
        </form>
      </section>
      <div className="bar" style={{ marginTop: 18 }}>
        <input className="search" style={{ maxWidth: 320 }} type="search" placeholder="Cari NIK, nama, cabang, atau kode…" value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari peserta" />
        <button className="btn btn-ghost sm" onClick={unduh} disabled={!det.peserta.length}>Unduh CSV</button>
      </div>
      {daftar.length === 0 ? <p className="muted">Belum ada peserta.</p> : (
        <div className="tbl"><table>
          <thead><tr><th>NIK</th><th>Nama</th><th>Cabang</th><th>Kode tiket</th><th>Akun</th><th>Check-in</th><th>Kupon</th><th>Hadiah</th><th></th></tr></thead>
          <tbody>{daftar.map((p) => (
            <tr key={p.id}><td>{p.nik}</td><td>{p.nama}</td><td>{p.cabang}</td><td>{p.kode}</td><td>{p.terklaim ? '✓ terklaim' : '-'}</td><td>{p.checkin_at ? waktu(p.checkin_at) : '-'}</td>
              <td>{det.kupon.map((k) => <span key={k.id} className={'stat ' + (p.kuponIds.includes(k.id) ? 'batal' : '')} style={{ marginLeft: 0, marginRight: 4 }}>{k.nama}{p.kuponIds.includes(k.id) ? ' ✓' : ''}</span>)}</td>
              <td>{p.menang || '-'}</td>
              <td className="bar" style={{ margin: 0 }}>
                {p.terklaim && <button className="btn btn-ghost sm" onClick={() => act('lepasKlaim', { id: p.id }, `Lepas tiket ${p.nama} dari akunnya?`)}>Lepas klaim</button>}
                {!p.checkin_at && <button className="btn btn-ghost sm" onClick={() => act('checkInPeserta', { kunci: p.kode })}>Check-in</button>}
                <button className="btn btn-ghost sm" onClick={() => act('hapusPeserta', { id: p.id }, `Hapus peserta ${p.nama}?`)}>Hapus</button>
              </td></tr>))}</tbody></table></div>
      )}
    </>
  );
}

function KuponHadiah({ det, act }) {
  const [k, setK] = useState(''); const [h, setH] = useState({ nama: '', stok: 1 });
  return (
    <div className="fgrid" style={{ gap: 16, alignItems: 'start' }}>
      <section className="panel">
        <h2>Jenis kupon</h2>
        <p className="muted" style={{ fontSize: 14, marginBottom: 10 }}>Contoh: Makan, Merchandise. Setiap peserta bisa mengambil tiap jenis satu kali.</p>
        {det.kupon.map((x) => <div className="bar" key={x.id} style={{ justifyContent: 'space-between', margin: '0 0 8px' }}><span>{x.nama}</span><button className="btn btn-ghost sm" onClick={() => act('hapusKupon', { id: x.id }, `Hapus kupon "${x.nama}"?`)}>Hapus</button></div>)}
        <form className="bar" onSubmit={async (e) => { e.preventDefault(); const r = await act('tambahKupon', { nama: k }); if (r?.ok) setK(''); }}>
          <input className="search" style={{ flex: 1 }} aria-label="Nama kupon" placeholder="Nama kupon" value={k} onChange={(e) => setK(e.target.value)} /><button className="btn btn-primary sm" disabled={!k.trim()}>+ Tambah</button>
        </form>
      </section>
      <section className="panel">
        <h2>Hadiah doorprize</h2>
        {det.hadiah.map((x) => <div className="bar" key={x.id} style={{ justifyContent: 'space-between', margin: '0 0 8px' }}><span>{x.nama} <span className="muted">· terundi {x.terpakai}/{x.stok}</span></span><button className="btn btn-ghost sm" onClick={() => act('hapusHadiah', { id: x.id }, `Hapus hadiah "${x.nama}" beserta pemenangnya?`)}>Hapus</button></div>)}
        <form className="bar" onSubmit={async (e) => { e.preventDefault(); const r = await act('tambahHadiah', h); if (r?.ok) setH({ nama: '', stok: 1 }); }}>
          <input className="search" style={{ flex: '1 1 140px' }} aria-label="Nama hadiah" placeholder="Nama hadiah" value={h.nama} onChange={(e) => setH({ ...h, nama: e.target.value })} />
          <input className="search" style={{ width: 90, flex: 'none' }} aria-label="Stok" type="number" min="1" value={h.stok} onChange={(e) => setH({ ...h, stok: e.target.value })} />
          <button className="btn btn-primary sm" disabled={!h.nama.trim()}>+ Tambah</button>
        </form>
      </section>
    </div>
  );
}

function Scan({ det, act }) {
  const [mode, setMode] = useState('checkin'); const [kupon, setKupon] = useState(''); const [booth, setBooth] = useState('');
  const [kunci, setKunci] = useState(''); const [hasil, setHasil] = useState(null); const [log, setLog] = useState([]);
  const ref = useRef(null);
  async function kirim(e) {
    e.preventDefault();
    const r = mode === 'checkin' ? await act('checkInPeserta', { kunci }) : await act('redeemKupon', { kunci, kuponId: kupon, booth });
    const waktuIni = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    if (r?.ok) {
      const teksHasil = mode === 'checkin' ? (r.sudah ? `${r.peserta.nama} SUDAH check-in sebelumnya` : `${r.peserta.nama} check-in berhasil`) : `${r.peserta.nama} mengambil kupon ${r.kupon}`;
      setHasil({ ok: !r.sudah, teks: teksHasil, sub: r.peserta.cabang }); setLog((l) => [{ w: waktuIni, t: teksHasil, ok: !r.sudah }, ...l].slice(0, 10));
    } else { setHasil(null); setLog((l) => [{ w: waktuIni, t: `Gagal untuk "${kunci}"`, ok: false }, ...l].slice(0, 10)); }
    setKunci(''); ref.current?.focus();
  }
  return (
    <div style={{ maxWidth: 520 }}>
      <form className="panel" onSubmit={kirim}>
        <div className="bar">
          <button type="button" className="chip" aria-pressed={mode === 'checkin'} onClick={() => setMode('checkin')}>Check-in (pintu)</button>
          <button type="button" className="chip" aria-pressed={mode === 'redeem'} onClick={() => setMode('redeem')}>Redeem kupon (booth)</button>
        </div>
        {mode === 'redeem' && (
          <div className="fgrid">
            <div className="field"><label htmlFor="sk">Jenis kupon</label><select id="sk" value={kupon} onChange={(e) => setKupon(e.target.value)}><option value="">Pilih…</option>{det.kupon.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</select></div>
            <div className="field"><label htmlFor="sb">Nama booth (opsional)</label><input id="sb" value={booth} onChange={(e) => setBooth(e.target.value)} /></div>
          </div>
        )}
        <div className="field"><label htmlFor="sc">Kode tiket atau NIK</label><input id="sc" ref={ref} value={kunci} onChange={(e) => setKunci(e.target.value)} autoComplete="off" autoFocus placeholder="GTH-XXXXXX" /></div>
        <button className="btn btn-primary btn-block" disabled={!kunci.trim() || (mode === 'redeem' && !kupon)}>{mode === 'checkin' ? 'Check-in' : 'Redeem'}</button>
        <p className="note">Pemindai QR lewat kamera belum ada. Sementara ketik kode di bawah QR tiket, atau pakai pembaca QR/barcode yang mengetik otomatis.</p>
      </form>
      {hasil && <div className={'panel ' + (hasil.ok ? 'oke' : 'warn')} style={{ marginTop: 14 }} role="status"><b>{hasil.teks}</b>{hasil.sub && <p className="muted">{hasil.sub}</p>}</div>}
      {log.length > 0 && <div className="panel" style={{ marginTop: 14 }}><h2>Riwayat scan sesi ini</h2>{log.map((l, i) => <p key={i} style={{ fontSize: 14, color: l.ok ? 'var(--text)' : 'var(--muted)' }}>{l.w} · {l.t}</p>)}</div>}
    </div>
  );
}

function Undian({ det, act }) {
  const [hid, setHid] = useState(''); const [nama, setNama] = useState(''); const [menang, setMenang] = useState(null); const [jalan, setJalan] = useState(false);
  const pool = det.peserta.filter((p) => p.checkin_at && !det.pemenang.some((w) => w.nik === p.nik));
  async function putar() {
    setMenang(null); setJalan(true);
    const kurangGerak = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = !kurangGerak && pool.length ? setInterval(() => setNama(pool[Math.floor(Math.random() * pool.length)].nama), 80) : null;
    const [r] = await Promise.all([act('undi', { hadiahId: hid }), new Promise((ok) => setTimeout(ok, kurangGerak ? 0 : 2600))]);
    if (timer) clearInterval(timer);
    setJalan(false); setNama('');
    if (r?.ok) setMenang(r);
  }
  return (
    <>
      <section className="panel" style={{ textAlign: 'center' }}>
        <div className="bar" style={{ justifyContent: 'center' }}>
          <select aria-label="Pilih hadiah" className="pilih" value={hid} onChange={(e) => setHid(e.target.value)}>
            <option value="">Pilih hadiah…</option>
            {det.hadiah.map((h) => <option key={h.id} value={h.id} disabled={h.terpakai >= h.stok}>{h.nama} (sisa {h.stok - h.terpakai})</option>)}
          </select>
          <button className="btn btn-gold" onClick={putar} disabled={!hid || jalan}>{jalan ? 'Mengundi…' : 'Putar Undian'}</button>
        </div>
        <p className="muted" style={{ fontSize: 14 }}>{pool.length} peserta ikut diundi (sudah check-in dan belum menang)</p>
        <div className="panggung" aria-live="polite">
          {jalan ? <span className="putar">{nama || '…'}</span> : menang ? <><small>PEMENANG {menang.hadiah.toUpperCase()}</small><b>{menang.pemenang.nama}</b><span className="muted">{menang.pemenang.cabang} · NIK {menang.pemenang.nik}</span></> : <span className="muted">Pilih hadiah lalu tekan Putar Undian</span>}
        </div>
      </section>
      <h2 className="h2">Daftar pemenang</h2>
      {det.pemenang.length === 0 ? <p className="muted">Belum ada pemenang.</p> : (
        <div className="tbl"><table><thead><tr><th>Waktu</th><th>Hadiah</th><th>Pemenang</th><th>Cabang</th><th>Status</th><th></th></tr></thead>
          <tbody>{det.pemenang.map((w) => (
            <tr key={w.id}><td>{waktu(w.dibuat)}</td><td>{w.hadiah}</td><td>{w.nama}<br /><span className="muted">{w.nik}</span></td><td>{w.cabang}</td><td><span className={'stat ' + (w.status === 'batal' ? 'batal' : 'hadir')}>{w.status === 'batal' ? 'Hangus' : 'Menang'}</span></td>
              <td>{w.status !== 'batal' && <button className="btn btn-ghost sm" onClick={() => act('batalkanPemenang', { id: w.id }, `Hanguskan hadiah ${w.nama}? Stok kembali dan orangnya tidak ikut diundi lagi.`)}>Hanguskan</button>}</td></tr>))}</tbody></table></div>
      )}
    </>
  );
}
