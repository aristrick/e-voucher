'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { rupiah } from '@/lib/data';

const NAMA_BANK = { bca: 'BCA', bni: 'BNI', bri: 'BRI', permata: 'Permata' };
const mmss = (ms) => { const d = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; };

// Halaman instruksi pembayaran: QRIS -> tampilkan kode QR; Virtual Account -> tampilkan nomor VA.
// Menanyakan status ke server tiap 4 detik; begitu lunas halaman dimuat ulang dan e-tiket muncul.
export default function BayarPanel({ kode, total, bayar, kedaluwarsa, simulasi }) {
  const router = useRouter();
  const [sisa, setSisa] = useState(() => new Date(kedaluwarsa).getTime() - Date.now());
  const [salin, setSalin] = useState(false); const [proses, setProses] = useState(false); const [galat, setGalat] = useState('');

  useEffect(() => {
    const t = setInterval(() => setSisa(new Date(kedaluwarsa).getTime() - Date.now()), 1000);
    return () => clearInterval(t);
  }, [kedaluwarsa]);
  useEffect(() => {
    let hidup = true;
    const cek = async () => {
      try { const r = await fetch('/api/order?kode=' + encodeURIComponent(kode), { cache: 'no-store' }); const j = await r.json(); if (hidup && j.ok && j.status !== 'menunggu') router.refresh(); } catch {}
    };
    const t = setInterval(cek, 4000); return () => { hidup = false; clearInterval(t); };
  }, [kode, router]);

  async function simulasiBayar() {
    setProses(true); setGalat('');
    const r = await fetch('/api/pembayaran/simulasi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kode }) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) { setGalat(j.pesan || 'Gagal.'); setProses(false); return; }
    router.refresh();
  }
  const salinVa = async () => { try { await navigator.clipboard.writeText(bayar.va); setSalin(true); setTimeout(() => setSalin(false), 2000); } catch {} };

  const habis = sisa <= 0;
  return (
    <div className="panel bayarbox">
      <small className="muted">MENUNGGU PEMBAYARAN</small>
      <h1 style={{ fontSize: 28, fontWeight: 800, margin: '4px 0 2px' }}>{rupiah(total)}</h1>
      <p className="muted">Kode pesanan <b>{kode}</b></p>
      <p className={'hitung' + (habis ? ' habis' : '')} role="timer">{habis ? 'Waktu pembayaran habis' : <>Selesaikan dalam <b>{mmss(sisa)}</b></>}</p>

      {bayar.tipe === 'qris' ? (
        <div className="qrisbox">
          <p><b>Scan dengan GoPay, OVO, DANA, ShopeePay, atau aplikasi m-banking apa pun.</b></p>
          <div className="box">
            {bayar.qr_string ? <QRCodeSVG value={bayar.qr_string} size={220} level="M" bgColor="#ffffff" fgColor="#000000" />
              : bayar.qr_url ? <img src={bayar.qr_url} alt="Kode QRIS" width="220" height="220" /> : <p className="muted">QR tidak tersedia.</p>}
          </div>
          <p className="note">Nominal otomatis terisi. Setelah bayar, halaman ini akan berpindah sendiri ke e-tiket.</p>
        </div>
      ) : (
        <div className="vabox">
          <p className="muted">Transfer ke Virtual Account {NAMA_BANK[bayar.bank] || ''}</p>
          <div className="va"><span>{bayar.va}</span><button type="button" className="btn btn-ghost sm" onClick={salinVa}>{salin ? 'Tersalin' : 'Salin'}</button></div>
          <ol className="note" style={{ paddingLeft: 18, lineHeight: 1.7 }}>
            <li>Buka aplikasi m-banking / ATM {NAMA_BANK[bayar.bank] || ''}, pilih Transfer &gt; Virtual Account.</li>
            <li>Masukkan nomor di atas, pastikan nominal <b>{rupiah(total)}</b>.</li>
            <li>Selesaikan pembayaran. Halaman ini akan berpindah sendiri ke e-tiket.</li>
          </ol>
        </div>
      )}

      {simulasi && (
        <div className="simulasi">
          <p className="note"><b>MODE SIMULASI</b> — Midtrans belum dikonfigurasi, jadi tidak ada uang sungguhan. Tombol ini hanya ada saat uji.</p>
          <button className="btn btn-gold btn-block" onClick={simulasiBayar} disabled={proses || habis}>{proses ? 'Memproses…' : 'Simulasikan sudah bayar'}</button>
          {galat && <p className="err" style={{ color: '#ff8a8a', fontSize: 13 }}>{galat}</p>}
        </div>
      )}
    </div>
  );
}
