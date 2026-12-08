'use client';
// Pemutar film penuh dari Dailymotion.
// Mendukung Player ID kustom via NEXT_PUBLIC_DAILYMOTION_PLAYER_ID maupun player standar Dailymotion (geo.dailymotion.com/player.html).
// Menghindari fallback ke Player ID contoh (x8lr5) yang dapat terblokir pembatasan domain (403 Forbidden) saat di-deploy di Vercel.
import { useState } from 'react';

const PLAYER = (process.env.NEXT_PUBLIC_DAILYMOTION_PLAYER_ID || '').trim();

export default function PemutarFilm({ id, judul, hue = 220, poster }) {
  const [main, setMain] = useState(false);
  const latar = { background: `linear-gradient(135deg, hsl(${hue} 55% 34%), hsl(${(hue + 40) % 360} 60% 8%))` };
  const tautan = `https://www.dailymotion.com/video/${encodeURIComponent(id)}`;
  const embedSrc = PLAYER
    ? `https://geo.dailymotion.com/player/${encodeURIComponent(PLAYER)}.html?video=${encodeURIComponent(id)}&autoplay=1`
    : `https://geo.dailymotion.com/player.html?video=${encodeURIComponent(id)}&autoplay=1`;

  const isi = (
    <>
      {poster && <img src={poster} alt="" className="pemutar-poster" />}
      <span className="pemutar-ikon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
      </span>
      <span className="pemutar-teks">Putar film</span>
    </>
  );

  return (
    <>
      <div className="pemutar" style={latar}>
        {main ? (
          <iframe
            src={embedSrc}
            title={`Film ${judul}`}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" className="pemutar-main" onClick={() => setMain(true)} aria-label={`Putar film ${judul}`}>
            {isi}
          </button>
        )}
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>
        Video tidak muncul atau dibatasi pemilik? <a href={tautan} target="_blank" rel="noreferrer" style={{ color: 'var(--blue-2)' }}>Tonton di Dailymotion</a>
      </p>
    </>
  );
}
