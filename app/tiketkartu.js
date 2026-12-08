'use client';
import { QRCodeSVG } from 'qrcode.react';
import { tgl, TIPE } from '@/lib/data';

// Kartu e-tiket. Dipakai setelah pemesanan dan di halaman "Tiket Saya".
export default function TiketKartu({ judul, tipe, tanggal, jam, tempat, kota, nama, qty, kursi = [], kode, status = 'lunas', checkin }) {
  const batal = status === 'batal' || status === 'refund';
  const menunggu = status === 'menunggu';
  return (
    <article className="ticket" aria-label={`E-tiket ${judul}`}>
      <div className="top">
        <small>E-TIKET · {(TIPE[tipe] || '').toUpperCase()}</small>
        <h2>{judul}</h2>
        {status === 'batal' && <span className="stat batal">Dibatalkan</span>}
        {status === 'refund' && <span className="stat batal">Perlu refund</span>}
        {menunggu && <span className="stat">Menunggu pembayaran</span>}
        {status === 'lunas' && checkin && <span className="stat hadir">Sudah check-in</span>}
      </div>
      <div className="mid">
        <div><span>Tanggal</span><b>{tgl(tanggal)}</b></div>
        <div><span>Jam</span><b>{jam} WIB</b></div>
        <div style={{ gridColumn: '1 / -1' }}><span>Lokasi</span><b>{tempat}, {kota}</b></div>
        <div><span>Atas nama</span><b>{nama}</b></div>
        <div><span>Jumlah</span><b>{qty} tiket</b></div>
        {kursi.length > 0 && <div style={{ gridColumn: '1 / -1' }}><span>Kursi</span><b>{kursi.join(', ')}</b></div>}
      </div>
      <div className="cut" />
      <div className="qr">
        {batal ? <p className="muted">{status === 'refund' ? 'Pembayaran diterima tetapi kursi sudah terjual. Admin akan mengembalikan dana kamu.' : 'Tiket ini sudah dibatalkan dan tidak berlaku.'}</p> : menunggu ? <p className="muted">Tiket terbit setelah pembayaran lunas.</p> : (
          <>
            <div className="box"><QRCodeSVG value={kode} size={176} level="M" bgColor="#ffffff" fgColor="#000000" /></div>
            <div className="code">{kode}</div>
            <p className="note" style={{ textAlign: 'center' }}>Tunjukkan QR ini ke panitia di pintu masuk.</p>
          </>
        )}
      </div>
    </article>
  );
}
