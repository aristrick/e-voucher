'use client';
// Hero halaman film: trailer YouTube diputar otomatis (tanpa suara) sebagai latar belakang,
// dengan judul & info di atasnya (gaya Netflix). Berhenti saat hero keluar layar.
// Tombol "Tonton trailer" membuka videonya di YouTube (dengan suara dan kontrol lengkap).
import { useEffect, useRef, useState } from 'react';
import { trailerYT, trailerUrl } from '@/lib/data';

export default function HeroFilm({ tid, hue = 220, poster, children }) {
  const ref = useRef(null);
  const fr = useRef(null);                          // iframe trailer (untuk perintah ke player YouTube)
  const [terlihat, setTerlihat] = useState(true);   // hero sedang di layar
  const [hemat, setHemat] = useState(false);        // pengguna minta animasi dikurangi -> jangan putar otomatis
  const [siap, setSiap] = useState(false);          // iframe sudah termuat
  const [galat, setGalat] = useState('');           // kode galat dari YouTube (mis. 150/153), bila ada

  useEffect(() => {
    setHemat(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!ref.current || !tid) return;
    const io = new IntersectionObserver(([e]) => setTerlihat(e.isIntersecting), { threshold: 0.15 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [tid]);

  const yt = trailerYT(tid);
  const kirim = (func, args = []) => {
    fr.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  };

  useEffect(() => {
    if (!yt) return;
    const onMsg = (e) => {
      if (!fr.current || e.source !== fr.current.contentWindow) return;
      let d;
      try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const st = d?.event === 'onStateChange' ? d.info : d?.event === 'infoDelivery' ? d.info?.playerState : undefined;
      if (d?.event === 'onError') setGalat(String(d.info));
      if (st === 0) { kirim('seekTo', [0, true]); kirim('playVideo'); }   // ulangi saat selesai
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [yt]);

  const jalan = !!tid && terlihat && !hemat && !galat;
  const src = tid && (yt
    ? `https://www.youtube.com/embed/${encodeURIComponent(tid)}?autoplay=1&mute=1&loop=1&playlist=${encodeURIComponent(tid)}&controls=0&playsinline=1&rel=0&disablekb=1&fs=0&iv_load_policy=3&enablejsapi=1`
    : `https://geo.dailymotion.com/player.html?video=${encodeURIComponent(tid)}&autoplay=1&mute=1`);   // Dailymotion = trailer lama
  const gradasi = { background: `linear-gradient(135deg, hsl(${hue} 55% 34%), hsl(${(hue + 40) % 360} 60% 8%))` };

  return (
    <section aria-label="Tentang film" className={'hf' + (tid ? ' ada-trailer' : '')} ref={ref}>
      <div className="hf-latar" style={gradasi} aria-hidden="true">
        {jalan && (
          <iframe
            ref={fr}
            key={`${yt ? 'yt' : 'dm'}-${tid}`}
            src={src}
            title=""
            tabIndex={-1}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            className={siap ? 'siap' : ''}
            onLoad={() => {
              setSiap(true);
              if (yt) {
                fr.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
                kirim('mute');
                [250, 800, 1800].forEach((ms) => setTimeout(() => kirim('playVideo'), ms));
              }
            }}
          />
        )}
      </div>
      <div className="hf-redam" aria-hidden="true" />
      <div className="wrap hf-isi">
        <div className="hf-teks">{children}</div>
        {!tid && <div className="hf-poster">{poster}</div>}
      </div>
      {tid && (
        <div className="hf-kontrol">
          {galat
            ? <span className="muted" style={{ fontSize: 12 }}>Trailer tidak dapat diputar (kode YouTube {galat}).</span>
            : <a className="btn btn-ghost sm hf-btn" href={trailerUrl(tid)} target="_blank" rel="noreferrer">▶ Tonton trailer</a>}
        </div>
      )}
    </section>
  );
}
