'use client';
// Tombol "Trailer": membuka pemutar YouTube di jendela modal.
import { useEffect, useState } from 'react';

export default function TombolTrailer({ id, judul }) {
  const [buka, setBuka] = useState(false);
  useEffect(() => {
    if (!buka) return;
    const esc = (e) => { if (e.key === 'Escape') setBuka(false); };
    window.addEventListener('keydown', esc);
    const lama = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = lama; };
  }, [buka]);

  return (
    <>
      <button type="button" className="btn btn-ghost" onClick={() => setBuka(true)}>▶ Trailer</button>
      {buka && (
        <div className="trl-latar" role="dialog" aria-modal="true" aria-label={`Trailer ${judul}`} onClick={(e) => { if (e.target === e.currentTarget) setBuka(false); }}>
          <div className="trl-kotak">
            <button type="button" className="trl-tutup" onClick={() => setBuka(false)} aria-label="Tutup trailer">✕</button>
            <div className="trl-layar">
              <iframe
                src={`https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1`}
                title={`Trailer ${judul}`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>
              Trailer tidak muncul? <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`} target="_blank" rel="noreferrer" style={{ color: 'var(--blue-2)' }}>Tonton di YouTube</a>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
