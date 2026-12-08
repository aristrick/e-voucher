'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import Poster from './poster';
import { TIPE, rupiah, hargaMulai } from '@/lib/data';

export default function Katalog({ films }) {
  const [tipe, setTipe] = useState('semua');
  const [q, setQ] = useState('');
  const list = useMemo(() => films.filter((f) =>
    (tipe === 'semua' || f.type === tipe) &&
    (f.title + ' ' + f.kota + ' ' + f.genre).toLowerCase().includes(q.trim().toLowerCase())
  ), [films, tipe, q]);

  return (
    <>
      <div className="filters" role="group" aria-label="Filter jenis tayangan">
        <input className="search" type="search" placeholder="Cari judul, kota, atau genre…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari film" />
        {[['semua', 'Semua'], ...Object.entries(TIPE)].map(([k, v]) => (
          <button key={k} className="chip" aria-pressed={tipe === k} onClick={() => setTipe(k)}>{v}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="empty">Belum ada tayangan yang cocok. Coba kata kunci lain.</p>
      ) : (
        <div className="grid">
          {list.map((f) => (
            <Link key={f.slug} href={`/film/${f.slug}`} className="fcard">
              <div style={{ position: 'relative' }}>
                <Poster film={f} />
                <span className="badge">{TIPE[f.type]}</span>
              </div>
              <h3>{f.title}</h3>
              <p className="meta">{[f.genre, f.kota, f.durasi && `${f.durasi} mnt`].filter(Boolean).join(' · ')}</p>
              <p className="price">Mulai {rupiah(hargaMulai(f))}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
