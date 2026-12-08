import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { filmSaya } from '@/lib/db';
import { rupiah, tgl, TIPE } from '@/lib/data';
import FormAjukan from './form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ajukan Screening — Gotik' };

const LABEL = { menunggu: ['Menunggu persetujuan', ''], disetujui: ['Tayang', 'hadir'], ditolak: ['Ditolak', 'batal'] };

export default async function Ajukan() {
  const s = await getSession();
  if (!s) redirect('/masuk?lanjut=/sineas/ajukan');
  const film = await filmSaya(s.uid);
  return (
    <div className="wrap" style={{ padding: '40px 0 64px' }}>
      <p className="muted"><Link href="/sineas">← Untuk Sineas</Link></p>
      <h1 style={{ fontSize: 32, fontWeight: 800, margin: '10px 0 6px' }}>Ajukan screening</h1>
      <p className="muted" style={{ maxWidth: 640 }}>Isi data film dan satu jadwal tayang. Admin Gotik akan meninjau pengajuanmu; setelah disetujui, filmmu langsung tampil dan tiketnya bisa dipesan. Jadwal tambahan bisa diminta ke admin.</p>
      <FormAjukan />

      <h2 className="h2" style={{ marginTop: 44 }}>Pengajuan & penjualan saya</h2>
      {film.length === 0 ? <p className="muted">Belum ada pengajuan.</p> : film.map((f) => (
        <section className="panel" key={f.id} style={{ marginBottom: 14 }}>
          <div className="bar" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <div><b style={{ fontSize: 18 }}>{f.title}</b> <span className="tag">{TIPE[f.type]}</span> <span className={'stat ' + (LABEL[f.status || 'disetujui'][1])}>{LABEL[f.status || 'disetujui'][0]}</span></div>
            {f.status === 'disetujui' && <Link href={`/film/${f.slug}`} className="btn btn-ghost sm">Lihat halaman film</Link>}
          </div>
          {f.status === 'ditolak' && <p className="notice">Alasan: {f.alasan_tolak}</p>}
          {f.shows.map((j) => <p key={j.id} className="muted" style={{ fontSize: 14 }}>{tgl(j.tanggal)} · {j.jam} WIB · {j.tempat}, {j.kota} · {rupiah(j.harga)} · terjual {j.kuota - j.sisa}/{j.kuota}</p>)}
          {f.status === 'disetujui' && <p style={{ marginTop: 8 }}><b>{f.tiket}</b> tiket terjual · pendapatan kotor <b style={{ color: 'var(--gold)' }}>{rupiah(f.pendapatan)}</b></p>}
        </section>
      ))}
    </div>
  );
}
