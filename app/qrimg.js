'use client';
import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

// QR tiket ditampilkan sebagai gambar (<img>), bukan SVG/canvas di halaman.
// Mode gelap paksa di browser HP (Chrome "Auto Dark Mode", Samsung Internet, MIUI, dll.) membalik warna elemen biasa,
// sehingga QR bisa menjadi putih di atas hitam dan gagal dipindai. Gambar tidak ikut dibalik, jadi QR tetap hitam di atas putih.
// Canvas hanya dipakai sesaat untuk membuat gambarnya; kalau gagal, QR tetap tampil dari canvas.
export default function QrImg({ value, size = 190, label = 'QR tiket' }) {
  const cv = useRef(null), [src, setSrc] = useState('');
  useEffect(() => {
    try { const u = cv.current?.toDataURL('image/png'); if (u) setSrc(u); } catch {}
  }, [value, size]);
  return src
    ? <img className="qrimg" src={src} width={size} height={size} alt={label} draggable={false} />
    : <QRCodeCanvas ref={cv} value={value} size={size} level="M" bgColor="#ffffff" fgColor="#000000" role="img" aria-label={label} style={{ display: 'block' }} />;
}
