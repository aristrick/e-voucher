'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import SeatMap from '../seatmap';
import Poster from '../poster';
import { rupiah, tgl, BIAYA_LAYANAN, TIPE } from '@/lib/data';

const METODE = [['qris', 'QRIS', 'GoPay, OVO, DANA, ShopeePay, m-banking'], ['bca', 'Virtual Account BCA'], ['bni', 'Virtual Account BNI'], ['bri', 'Virtual Account BRI'], ['permata', 'Virtual Account Permata']];

export default function Checkout({ film, show, user }) {
  const router = useRouter();
  const bioskop = film.type === 'bioskop';
  const [qtyBiasa, setQty] = useState(1);
  const [kursi, setKursi] = useState([]);
  const [langkah, setLangkah] = useState('kursi');   // bioskop: 'kursi' (denah) lalu 'data' (pemesan & pembayaran)
  const [f, setF] = useState({ nama: user.nama || '', wa: user.wa || '', email: user.email || '' });
  const [metode, setMetode] = useState('qris');
  const [err, setErr] = useState({}); const [galat, setGalat] = useState(''); const [proses, setProses] = useState(false);

  const maks = Math.min(6, show.sisa);
  const qty = bioskop ? kursi.length : qtyBiasa;
  const urut = [...kursi].sort((a, b) => a[0].localeCompare(b[0]) || parseInt(a.slice(1)) - parseInt(b.slice(1)));
  const subtotal = show.harga * qty, total = subtotal + BIAYA_LAYANAN;

  async function bayar() {
    const e = {};
    if (f.nama.trim().length < 3) e.nama = 'Isi nama lengkap (min. 3 huruf).';
    if (!/^(\+?62|0)8[0-9]{8,12}$/.test(f.wa.replace(/[\s-]/g, ''))) e.wa = 'Nomor WhatsApp tidak valid, contoh 081234567890.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Format email belum benar.';
    if (bioskop && !kursi.length) e.kursi = 'Pilih minimal 1 kursi.';
    setErr(e); setGalat('');
    if (Object.keys(e).length) return;
    setProses(true);
    try {
      const r = await fetch('/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ showId: show.id, qty: qtyBiasa, kursi, metode, ...f }) });
      const j = await r.json();
      if (r.status === 401) { router.push('/masuk?lanjut=' + encodeURIComponent(`/beli?film=${film.slug}&show=${show.id}`)); return; }
      if (!j.ok) { setGalat(j.pesan || 'Gagal memesan.'); setProses(false); setKursi([]); setLangkah('kursi'); router.refresh(); return; }   // refresh: denah kursi terbaru
      router.push('/bayar/' + j.kode);   // QRIS / nomor VA ditampilkan di sana; tiket baru terbit setelah lunas
    } catch { setGalat('Tidak bisa terhubung ke server.'); setProses(false); }
  }

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ke = (l) => { setLangkah(l); window.scrollTo({ top: 0 }); };

  // ---- Bioskop, langkah 1: denah kursi (Seat Layout) ----
  if (bioskop && langkah === 'kursi') {
    return (
      <div className="wrap">
        <div className="sl-atas">
          <Link href={`/film/${film.slug}`} className="sl-balik" aria-label={`Kembali ke ${film.title}`}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
          </Link>
          <h1>Pilih Kursi</h1>
        </div>
        {galat && <p className="notice" role="alert" style={{ marginBottom: 14 }}>{galat}</p>}
        <div className="sl">
          <section className="sl-peta" aria-label="Denah kursi">
            <SeatMap show={show} dipilih={kursi} setDipilih={setKursi} maks={maks} />
          </section>
          <aside className="panel sl-info" aria-label="Ringkasan pilihan">
            <div className="sl-film">
              <div className="sl-poster"><Poster film={film} /></div>
              <div><h2>{film.title}</h2><p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{tgl(show.tanggal)} · {show.jam} WIB</p></div>
            </div>
            <dl className="sl-rinci">
              <div><dt>Lokasi</dt><dd>{show.tempat}, {show.kota}</dd></div>
              <div><dt>Jenis</dt><dd>{TIPE[film.type]}</dd></div>
              {film.genre && <div><dt>Genre</dt><dd>{film.genre}</dd></div>}
              <div><dt>Harga</dt><dd>{rupiah(show.harga)} / kursi</dd></div>
            </dl>
            <div className="sl-sisi">
              <span className="muted">Kursi</span>
              <div className="sl-chips" aria-live="polite">{urut.length ? urut.map((k) => <span className="sl-chip" key={k}>{k}</span>) : <span className="muted" style={{ fontSize: 13 }}>Belum ada kursi dipilih (maks. {maks}).</span>}</div>
            </div>
            <button type="button" className="btn btn-gold sl-total" disabled={!kursi.length} onClick={() => { setGalat(''); ke('data'); }}>
              {kursi.length ? `Lanjut · Total ${rupiah(total)}` : 'Total Rp 0'}
            </button>
            {kursi.length > 0 && <p className="note">Sudah termasuk biaya layanan {rupiah(BIAYA_LAYANAN)}.</p>}
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <div className="co">
        <div>
          {bioskop
            ? <p className="muted"><button type="button" className="btn btn-ghost sm" onClick={() => ke('kursi')}>← Ubah kursi</button></p>
            : <p className="muted"><Link href={`/film/${film.slug}`}>← Kembali ke {film.title}</Link></p>}
          <h1 style={{ fontSize: 30, fontWeight: 800, margin: '10px 0 22px' }}>Pesan tiket</h1>

          {bioskop ? (
            <section className="panel">
              <h2>1. Kursi</h2>
              <div className="bar" style={{ justifyContent: 'space-between', margin: '8px 0 0' }}>
                <p className="pilihan" style={{ margin: 0 }}>Kursi dipilih: <b>{urut.join(', ')}</b></p>
                <button type="button" className="btn btn-ghost sm" onClick={() => ke('kursi')}>Ubah kursi</button>
              </div>
            </section>
          ) : (
            <section className="panel">
              <h2>1. Jumlah tiket</h2>
              <div className="qty">
                <button type="button" aria-label="Kurangi tiket" onClick={() => setQty(Math.max(1, qtyBiasa - 1))}>−</button>
                <output aria-live="polite">{qtyBiasa}</output>
                <button type="button" aria-label="Tambah tiket" onClick={() => setQty(Math.min(maks, qtyBiasa + 1))}>+</button>
                <span className="muted" style={{ fontSize: 13 }}>maks. {maks} per pesanan</span>
              </div>
            </section>
          )}

          <section className="panel">
            <h2>2. Data pemesan</h2>
            {[['nama', 'Nama lengkap', 'text', 'name'], ['wa', 'Nomor WhatsApp', 'tel', 'tel'], ['email', 'Email', 'email', 'email']].map(([k, label, type, ac]) => (
              <div className="field" key={k}>
                <label htmlFor={k}>{label}</label>
                <input id={k} type={type} autoComplete={ac} value={f[k]} onChange={set(k)} aria-invalid={!!err[k]} />
                {err[k] && <span className="err" role="alert">{err[k]}</span>}
              </div>
            ))}
          </section>

          <section className="panel">
            <h2>3. Metode pembayaran</h2>
            <div className="pay" role="radiogroup" aria-label="Metode pembayaran">
              {METODE.map(([id, nama, ket]) => (<label key={id}><input type="radio" name="metode" checked={metode === id} onChange={() => setMetode(id)} /><span>{nama}{ket && <small className="muted" style={{ display: 'block', fontWeight: 500 }}>{ket}</small>}</span></label>))}
            </div>
          </section>
        </div>

        <aside className="panel sum" aria-label="Ringkasan pesanan">
          <h2>Ringkasan</h2>
          <p><b>{film.title}</b></p>
          <p className="muted" style={{ fontSize: 14 }}>{tgl(show.tanggal)} · {show.jam} WIB<br />{show.tempat}, {show.kota}</p>
          <div style={{ marginTop: 14 }}>
            {bioskop && <div className="row"><span>Kursi</span><span>{urut.join(', ') || '-'}</span></div>}
            <div className="row"><span>{qty} × {rupiah(show.harga)}</span><span>{rupiah(subtotal)}</span></div>
            <div className="row"><span>Biaya layanan</span><span>{rupiah(BIAYA_LAYANAN)}</span></div>
            <div className="row total"><span>Total</span><span style={{ color: 'var(--gold)' }}>{rupiah(total)}</span></div>
          </div>
          {galat && <p className="err" role="alert" style={{ color: '#ff8a8a', marginTop: 12, fontSize: 14 }}>{galat}</p>}
          <button className="btn btn-gold btn-block" style={{ marginTop: 16 }} onClick={bayar} disabled={proses}>{proses ? 'Memproses…' : `Lanjut ke pembayaran · ${rupiah(total)}`}</button>
          <p className="note">Kursi ditahan 30 menit setelah kamu lanjut. E-tiket terbit otomatis begitu pembayaran diterima.</p>
        </aside>
      </div>
    </div>
  );
}
