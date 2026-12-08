import Link from 'next/link';
import { penggunaSaatIni } from '@/lib/session';
import { filmSaya } from '@/lib/db';
import { rupiah, tgl, TIPE } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Studio Sineas — Gotik' };

const LABEL = { menunggu: ['Menunggu persetujuan', ''], disetujui: ['Tayang', 'hadir'], ditolak: ['Ditolak', 'batal'] };

export default async function Dasbor() {
  const u = await penggunaSaatIni();
  const film = await filmSaya(u.id);
  const tayang = film.filter((f) => (f.status || 'disetujui') === 'disetujui');
  const stat = [['Film diajukan', film.length], ['Sedang tayang', tayang.length], ['Menunggu persetujuan', film.filter((f) => f.status === 'menunggu').length],
    ['Tiket terjual', tayang.reduce((n, f) => n + f.tiket, 0)], ['Pendapatan tiket', rupiah(tayang.reduce((n, f) => n + f.pendapatan, 0))]];
  return (
    <>
      <div className="bar" style={{ justifyContent: 'space-between' }}>
        <div><small className="muted">STUDIO SINEAS</small><h1 style={{ fontSize: 30, fontWeight: 800 }}>Halo, {u.nama.split(' ')[0]}</h1></div>
        <Link href="/studio/ajukan" className="btn btn-primary">+ Ajukan Screening</Link>
      </div>
      <div className="stats" style={{ margin: '18px 0 8px' }}>{stat.map(([k, v]) => <div className="stat-card" key={k}><span>{k}</span><b>{v}</b></div>)}</div>
      <p className="muted" style={{ fontSize: 13 }}>Biaya layanan per transaksi milik platform dan tidak dihitung sebagai pendapatanmu.</p>

      <h2 className="h2">Film saya</h2>
      {film.length === 0 ? <p className="muted">Belum ada pengajuan. Mulai dengan <Link href="/studio/ajukan" style={{ color: 'var(--blue-2)' }}>mengajukan screening</Link>.</p> : film.map((f) => {
        const [lbl, cls] = LABEL[f.status || 'disetujui'];
        return (
          <section className="panel" key={f.id} style={{ marginBottom: 14 }}>
            <div className="bar" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <div><b style={{ fontSize: 18 }}>{f.title}</b> <span className="tag">{TIPE[f.type]}</span> <span className={'stat ' + cls}>{lbl}</span></div>
              {f.status === 'disetujui' && <Link href={`/film/${f.slug}`} className="btn btn-ghost sm">Lihat halaman film</Link>}
            </div>
            {f.status === 'ditolak' && <p className="notice">Alasan penolakan: {f.alasan_tolak}</p>}
            {f.shows.map((j) => <p key={j.id} className="muted" style={{ fontSize: 14 }}>{tgl(j.tanggal)} · {j.jam} WIB · {j.tempat}, {j.kota} · {rupiah(j.harga)} · terjual {j.kuota - j.sisa}/{j.kuota}</p>)}
            {f.rekening && <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>Rekening pencairan: {f.rekening} · {f.diverifikasi ? 'identitas terverifikasi' : 'menunggu verifikasi admin'}</p>}
            {f.status === 'disetujui' && <p style={{ marginTop: 8 }}><b>{f.tiket}</b> tiket terjual · <b style={{ color: 'var(--gold)' }}>{rupiah(f.pendapatan)}</b></p>}
          </section>
        );
      })}
    </>
  );
}
