'use client';
// Denah kursi bioskop gaya "Seat Layout": legenda, layar melengkung, tiap kursi berlabel (mis. K12),
// lorong tengah, digeser horizontal bila lebar, dan peta mini untuk melihat posisi geser.
// LAYAR di atas. Seperti acuan: baris A paling bawah (terjauh dari layar), huruf tertinggi paling dekat layar,
// dan nomor kursi berurutan dari kanan ke kiri (1 di paling kanan). Huruf I dilewati. Kursi terisi dari show.terisi.
import { useCallback, useEffect, useRef, useState } from 'react';
import { kursiShow } from '@/lib/data';

// satu baris -> urutan blok: spasi (penyeimbang baris pendek), kursi, lorong
function susun(kursi, kolom) {
  const n = kursi.length, potong = n === kolom ? Math.ceil(kolom / 2) : Math.ceil(n / 2), geser = (kolom - n) / 2;
  const out = [];
  if (geser > 0) out.push({ t: 'sp', n: geser });
  kursi.forEach((k, i) => { if (i === potong) out.push({ t: 'lr' }); out.push({ t: 'k', k }); });
  return out;
}

export default function SeatMap({ show, dipilih, setDipilih, maks = 6 }) {
  const { baris: asal, kolom } = kursiShow(show);
  const baris = [...asal].reverse().map((b) => ({ ...b, kursi: [...b.kursi].reverse() }));   // tampil: huruf tertinggi di atas, nomor 1 di kanan
  const terisi = new Set(show.terisi || []);
  const gulir = useRef(null), mini = useRef(null);
  const [ukur, setUkur] = useState({ sl: 0, cw: 0, sw: 0 });
  const [penuh, setPenuh] = useState(false);

  const hitung = useCallback(() => {
    const el = gulir.current; if (!el) return;
    setUkur({ sl: el.scrollLeft, cw: el.clientWidth, sw: el.scrollWidth });
  }, []);
  useEffect(() => {
    hitung();
    const el = gulir.current; if (!el) return;
    const ro = new ResizeObserver(hitung); ro.observe(el);
    el.addEventListener('scroll', hitung, { passive: true });
    return () => { ro.disconnect(); el.removeEventListener('scroll', hitung); };
  }, [hitung]);

  const melebar = ukur.sw > ukur.cw + 8;
  const toggle = (k) => {
    if (terisi.has(k)) return;
    if (dipilih.includes(k)) { setDipilih(dipilih.filter((x) => x !== k)); setPenuh(false); }
    else if (dipilih.length >= maks) setPenuh(true);
    else { setDipilih([...dipilih, k]); setPenuh(false); }
  };
  const lompat = (e) => {
    const r = mini.current.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    gulir.current.scrollTo({ left: x * ukur.sw - ukur.cw / 2, behavior: 'smooth' });
  };

  return (
    <div className="sl-denah">
      <div className="sl-atas-peta">
        <div className="sl-legenda">
          <span><i className="sl-k reg" /> Tersedia</span>
          <span><i className="sl-k on" /> Dipilih</span>
          <span><i className="sl-k taken" /> Tidak tersedia</span>
        </div>
        {melebar && (
          <div className="sl-mini" ref={mini} onClick={lompat} aria-hidden="true" title="Ketuk untuk pindah posisi">
            {baris.map(({ r, kursi }) => (
              <div className="sl-mrow" key={r}>
                {susun(kursi, kolom).map((x, i) => x.t === 'sp' ? <b key={i} style={{ flex: x.n }} /> : x.t === 'lr' ? <b key={i} style={{ flex: 1.2 }} /> :
                  <i key={x.k} className={terisi.has(x.k) ? 'taken' : dipilih.includes(x.k) ? 'on' : ''} />)}
              </div>
            ))}
            <span className="sl-vp" style={{ left: `${(ukur.sl / ukur.sw) * 100}%`, width: `${(ukur.cw / ukur.sw) * 100}%` }} />
          </div>
        )}
      </div>

      <div className="sl-layar" aria-hidden="true">
        <svg viewBox="0 0 300 52" preserveAspectRatio="none"><path d="M12 6 Q150 -2 288 6 L296 40 Q150 30 4 40 Z" /></svg>
        <span>LAYAR</span>
      </div>

      <div className="sl-gulir" ref={gulir} tabIndex={melebar ? 0 : undefined} aria-label={melebar ? 'Denah kursi, geser ke samping untuk melihat semua' : undefined}>
        <div className="sl-kursi-grid" role="group" aria-label="Pilih kursi">
          {baris.map(({ r, kursi }) => (
            <div className="sl-row" key={r}>
              {susun(kursi, kolom).map((x, i) => {
                if (x.t === 'sp') return <span key={i} style={{ width: `calc(${x.n} * (var(--sw) + var(--gap)) - var(--gap))` }} aria-hidden="true" />;
                if (x.t === 'lr') return <span key={i} className="sl-lorong" aria-hidden="true" />;
                const habis = terisi.has(x.k), aktif = dipilih.includes(x.k);
                return (
                  <button key={x.k} type="button" className={'sl-seat' + (habis ? ' taken' : '') + (aktif ? ' on' : '')} disabled={habis} aria-pressed={aktif}
                    aria-label={`Kursi ${x.k}, ${habis ? 'tidak tersedia' : aktif ? 'dipilih' : 'tersedia'}`} onClick={() => toggle(x.k)}>
                    {habis ? <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> : x.k}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="sl-catatan" aria-live="polite">{penuh ? `Maksimal ${maks} kursi per pesanan.` : '\u00a0'}</p>
    </div>
  );
}
