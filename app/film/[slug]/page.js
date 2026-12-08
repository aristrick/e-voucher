import Link from 'next/link';
import { notFound } from 'next/navigation';
import Poster from '../../poster';
import HeroFilm from './hero';
import PemutarFilm from './pemutar';
import { TIPE, rupiah, tgl, filmTayang, masihBuka, trailerId, trailerYT, dailymotionId, statusOnline, hueDari } from '@/lib/data';
import { cariFilm } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const f = await cariFilm(slug);
  if (!f) return { title: 'Gotik' };
  const desc = (f.sinopsis || `Film ${f.title} di Gotik: tiket screening dan tayangan online.`).slice(0, 180);
  const gambar = /^https?:\/\//.test(f.poster || '') ? [f.poster] : undefined;
  return { title: `${f.title} — Gotik`, description: desc, openGraph: { title: f.title, description: desc, siteName: 'Gotik', type: 'website', images: gambar }, twitter: { card: gambar ? 'summary_large_image' : 'summary', title: f.title, description: desc, images: gambar } };
}

// Cek lewat oEmbed YouTube apakah trailer bisa disematkan: 200 = bisa; 401/403/404 = privat, dihapus, atau penyematan dimatikan pemilik.
// Gagal jaringan dianggap bisa, supaya gangguan sesaat tidak menyembunyikan trailer. (Pembatasan per negara tidak terdeteksi.)
async function bisaDisematkan(id) {
  if (!trailerYT(id)) return true;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`, { signal: ctl.signal, next: { revalidate: 1800 } });
    clearTimeout(t);
    return ![401, 403, 404].includes(r.status);
  } catch { return true; }
}

export default async function FilmPage({ params }) {
  const { slug } = await params;
  const f = await cariFilm(slug);
  if (!f) notFound();
  const jadwal = f.shows.filter(masihBuka);
  const tidAda = trailerId(f.trailer);
  const tidOk = tidAda ? await bisaDisematkan(tidAda) : false;
  const tid = tidOk ? tidAda : '';   // trailer yang tidak bisa disematkan tidak dipasang (hindari layar error YouTube di hero)
  const stOnline = statusOnline(f);
  const fid = stOnline === 'buka' ? dailymotionId(f.film_penuh) : '';   // pemutar hanya di dalam jendela rilis
  return (
    <>
      <HeroFilm tid={tid} hue={f.hue ?? hueDari(f.slug)} poster={<Poster film={f} />}>
        <p className="muted"><Link href="/#katalog">← Semua tayangan</Link></p>
        <h1 className="hf-judul">{f.title}</h1>
        <div className="tags">
          <span className="tag">{TIPE[f.type]}</span>
          {f.genre && <span className="tag">{f.genre}</span>}
          {f.durasi && <span className="tag">{f.durasi} menit</span>}
          {f.tahun && <span className="tag">{f.tahun}</span>}
        </div>
        <p className="hf-sinopsis">{f.sinopsis}</p>
        {f.sutradara && <p style={{ marginTop: 14 }}><span className="muted">Sutradara:</span> <b>{f.sutradara}</b></p>}
        <div className="bar" style={{ marginTop: 20 }}>
          {fid && <a className="btn btn-primary" href="#tonton">▶ Tonton film</a>}
          {!fid && jadwal.length > 0 && <a className="btn btn-primary" href="#jadwal">Pesan Tiket</a>}   {/* bila sudah bisa ditonton online, tiket tidak ditawarkan */}
        </div>
        {tidAda && !tidOk && <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Trailer tidak bisa ditampilkan di sini (video privat atau penyematan dimatikan pemiliknya). <a href={`https://www.youtube.com/watch?v=${tidAda}`} target="_blank" rel="noreferrer" style={{ color: 'var(--blue-2)' }}>Tonton di YouTube</a></p>}
      </HeroFilm>
      {fid && (
        <div className="wrap" id="tonton" style={{ paddingTop: 8 }}>
          <h2 style={{ fontSize: 22, marginTop: 36 }}>Tonton film</h2>
          <PemutarFilm id={fid} judul={f.title} hue={f.hue ?? hueDari(f.slug)} poster={f.poster} />
        </div>
      )}
      {stOnline === 'segera' && (
        <div className="wrap" style={{ paddingTop: 8 }}>
          <p className="note" style={{ marginTop: 28 }}>Film ini akan tersedia untuk ditonton online mulai {tgl(f.online_mulai)}.</p>
        </div>
      )}
      {!fid && <div className="wrap" id="jadwal" style={{ paddingBottom: 48 }}>
        <div>
          <h2 style={{ fontSize: 22, marginTop: 36 }}>Pilih jadwal</h2>
          <div className="shows">
            {jadwal.length === 0 && <p className="muted">Belum ada jadwal tayang yang dibuka.</p>}
            {jadwal.map((s) => {
              const habis = s.sisa <= 0;
              const cls = habis ? 'out' : s.sisa <= 15 ? 'low' : 'ok';
              return (
                <div className="show" key={s.id}>
                  <div>
                    <b>{tgl(s.tanggal)} · {s.jam} WIB</b>
                    <span className="muted">{s.tempat}, {s.kota}</span>
                    <div className={`sisa ${cls}`}>{habis ? 'Tiket habis' : s.sisa <= 15 ? `Tinggal ${s.sisa} kursi` : `${s.sisa} kursi tersedia`}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <b style={{ color: 'var(--gold)' }}>{rupiah(s.harga)}</b>
                    {habis ? <button className="btn btn-ghost" disabled>Habis</button>
                      : <Link className="btn btn-primary" href={`/beli?film=${f.slug}&show=${s.id}`}>Pesan Tiket</Link>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>}
      {fid && <div style={{ paddingBottom: 48 }} />}
    </>
  );
}
