'use client';
// Dialog konfirmasi / isian bawaan Gotik, pengganti confirm() dan prompt() milik browser.
//   const { konfirmasi, tanya } = useDialog();
//   if (await konfirmasi({ judul, pesan, ya: 'Hapus', bahaya: true })) ...
//   const alasan = await tanya({ judul, pesan, label, ya });   // teks, atau null bila dibatalkan
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';

const Ctx = createContext(null);
export function useDialog() {
  const c = useContext(Ctx);
  if (!c) throw new Error('DialogProvider belum dipasang di layout.');
  return c;
}

// Teks tanya pada aksi admin -> opsi dialog yang pantas (judul, tombol, warna) berdasarkan nama aksinya.
export function opsiAksi(aksi, pesan) {
  const a = String(aksi);
  if (/^hapus/.test(a)) return { judul: 'Hapus data?', pesan, ya: 'Ya, hapus', bahaya: true };
  if (/^batalkan/.test(a)) return { judul: 'Batalkan?', pesan, ya: 'Ya, batalkan', batal: 'Kembali', bahaya: true };
  if (/^lepas/.test(a)) return { judul: 'Lepas klaim?', pesan, ya: 'Ya, lepas', bahaya: true };
  if (a === 'ubahPeran') return { judul: 'Ubah peran pengguna?', pesan, ya: 'Ubah peran' };
  if (a === 'putusanPengajuan') return { judul: 'Setujui pengajuan?', pesan, ya: 'Setujui & tayangkan' };
  return { judul: 'Lanjutkan?', pesan, ya: 'Lanjutkan' };
}

const FOKUS = 'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function DialogProvider({ children }) {
  const [d, setD] = useState(null);
  const ref = useRef(null);          // dialog yang sedang terbuka
  const buka = useCallback((o) => new Promise((resolve) => {
    if (ref.current) ref.current.resolve(ref.current.jenis === 'tanya' ? null : false);   // dialog lama dianggap dibatalkan
    ref.current = { ...o, resolve }; setD(ref.current);
  }), []);
  const konfirmasi = useCallback((o) => buka({ jenis: 'konfirmasi', ...(typeof o === 'string' ? { pesan: o } : o) }), [buka]);
  const tanya = useCallback((o) => buka({ jenis: 'tanya', ...o }), [buka]);
  const tutup = useCallback((nilai) => { const x = ref.current; ref.current = null; setD(null); x?.resolve(nilai); }, []);
  return (
    <Ctx.Provider value={{ konfirmasi, tanya }}>
      {children}
      {d && <Kotak d={d} tutup={tutup} />}
    </Ctx.Provider>
  );
}

function Kotak({ d, tutup }) {
  const kotak = useRef(null), batalBtn = useRef(null), yaBtn = useRef(null), isian = useRef(null);
  const idJ = useId(), idP = useId();
  const [teks, setTeks] = useState('');
  const tanyaMode = d.jenis === 'tanya';
  const batalNilai = tanyaMode ? null : false;

  useEffect(() => {
    const sebelum = document.activeElement, overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // fokus awal: isian bila ada; untuk tindakan berbahaya fokus ke "Batal" supaya Enter tidak menghapus tak sengaja
    (isian.current || (d.bahaya ? batalBtn.current : yaBtn.current))?.focus();
    return () => { document.body.style.overflow = overflow; sebelum?.focus?.(); };
  }, [d.bahaya]);

  function tekan(e) {
    if (e.key === 'Escape') { e.stopPropagation(); tutup(batalNilai); return; }
    if (e.key === 'Enter' && tanyaMode && e.target === isian.current && (e.ctrlKey || e.metaKey)) { e.preventDefault(); tutup(teks.trim()); return; }
    if (e.key !== 'Tab') return;
    const el = [...kotak.current.querySelectorAll(FOKUS)]; if (!el.length) return;
    const awal = el[0], akhir = el[el.length - 1];
    if (e.shiftKey && document.activeElement === awal) { e.preventDefault(); akhir.focus(); }
    else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
  }
  const wajibKosong = tanyaMode && d.wajib && !teks.trim();
  const kirim = (e) => { e.preventDefault(); if (wajibKosong) return; tutup(tanyaMode ? teks.trim() : true); };

  return (
    <div className="dlg-latar" onMouseDown={(e) => { if (e.target === e.currentTarget) tutup(batalNilai); }}>
      <form ref={kotak} className={'dlg' + (d.bahaya ? ' bahaya' : '')} role={d.bahaya ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby={idJ} aria-describedby={d.pesan ? idP : undefined} onKeyDown={tekan} onSubmit={kirim}>
        <div className="dlg-ikon" aria-hidden="true">
          {d.bahaya
            ? <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h.01" /></svg>
            : <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4M12 17.5h.01" /></svg>}
        </div>
        <h2 id={idJ}>{d.judul || (tanyaMode ? 'Isi dulu' : 'Konfirmasi')}</h2>
        {d.pesan && <p id={idP} className="dlg-pesan">{d.pesan}</p>}
        {tanyaMode && (
          <div className="field" style={{ marginTop: 14, marginBottom: 0 }}>
            {d.label && <label htmlFor={idJ + 'i'}>{d.label}</label>}
            <textarea id={idJ + 'i'} ref={isian} rows="3" maxLength={d.maks || 300} placeholder={d.placeholder || ''} value={teks} onChange={(e) => setTeks(e.target.value)} />
            <span className="note" style={{ marginTop: 0 }}>{d.wajib ? 'Wajib diisi. ' : ''}Ctrl+Enter untuk mengirim.</span>
          </div>
        )}
        <div className="dlg-aksi">
          <button type="button" ref={batalBtn} className="btn btn-ghost" onClick={() => tutup(batalNilai)}>{d.batal || 'Batal'}</button>
          <button type="submit" ref={yaBtn} className={'btn ' + (d.bahaya ? 'btn-danger' : 'btn-primary')} disabled={wajibKosong}>{d.ya || 'OK'}</button>
        </div>
      </form>
    </div>
  );
}
