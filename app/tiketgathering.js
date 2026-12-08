'use client';
import { QRCodeSVG } from 'qrcode.react';
import { tgl, JENIS_ACARA } from '@/lib/data';

export default function TiketGathering({ t }) {
  return (
    <article className="ticket" aria-label={`Tiket gathering ${t.acara.nama}`}>
      <div className="top" style={{ background: 'linear-gradient(135deg, #7a4a0b, #3b2406)' }}>
        <small>{JENIS_ACARA[t.acara.jenis] || 'Gathering'}</small>
        <h2>{t.acara.nama}</h2>
        {t.hadiah && <span className="stat hadir">Pemenang: {t.hadiah}</span>}
        {!t.hadiah && t.checkin_at && <span className="stat hadir">Sudah check-in</span>}
      </div>
      <div className="mid">
        <div><span>Tanggal</span><b>{t.acara.tanggal ? tgl(t.acara.tanggal) : '-'}</b></div>
        <div><span>Lokasi</span><b>{t.acara.lokasi || '-'}</b></div>
        <div><span>Nama</span><b>{t.nama}</b></div>
        <div><span>Cabang</span><b>{t.cabang || '-'}</b></div>
        {t.kupon.length > 0 && (
          <div style={{ gridColumn: '1 / -1' }}><span>Kupon</span>
            <div className="tags" style={{ margin: '6px 0 0' }}>{t.kupon.map((k) => <span key={k.nama} className={'stat ' + (k.diambil ? 'batal' : 'hadir')} style={{ marginLeft: 0 }}>{k.nama}: {k.diambil ? 'sudah diambil' : 'tersedia'}</span>)}</div>
          </div>
        )}
      </div>
      <div className="cut" />
      <div className="qr">
        <div className="box"><QRCodeSVG value={t.kode} size={176} level="M" bgColor="#ffffff" fgColor="#000000" /></div>
        <div className="code">{t.kode}</div>
        <p className="note" style={{ textAlign: 'center' }}>Tunjukkan QR ini ke panitia untuk check-in dan pengambilan kupon.</p>
      </div>
    </article>
  );
}
