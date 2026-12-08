import Link from 'next/link';
import Poster from './poster';
import Katalog from './katalog';
import { FILMS as CONTOH, filmTayang, onlineBuka, JENIS_ACARA } from '@/lib/data';
import { daftarFilm } from '@/lib/db';

export const dynamic = 'force-dynamic';

// 8 kolom dinding poster yang bergulir terus (kolom genap berlawanan arah); film diulang supaya dinding penuh.
function Wall({ films }) {
  const FILMS = films.length ? films : CONTOH; // belum ada film: pakai poster contoh supaya hero tetap penuh
  const cols = Array.from({ length: 8 }, (_, c) =>
    Array.from({ length: 5 }, (_, r) => FILMS[(c * 3 + r * 2) % FILMS.length])
  );
  return (
    <div className="wall" aria-hidden="true">
      {cols.map((col, c) => (
        <div className="col" key={c}>
          {/* daftar poster digandakan agar gulirannya mulus tanpa putus */}
          <div className="col-trek">{[...col, ...col].map((f, r) => <Poster key={r} film={f} />)}</div>
        </div>
      ))}
    </div>
  );
}

export default async function Home() {
  const semua = await daftarFilm();
  const films = filmTayang(semua.filter((f) => !onlineBuka(f)), { buangKursi: true });   // film yang sudah online tidak dijual tiketnya
  const online = semua.filter(onlineBuka);
  return (
    <>
      <section className="hero">
        <Wall films={films} />
        <div className="wrap">
          <span className="pill">Film karya sineas lokal</span>
          <h1>Tonton film daerahmu, <em>pesan tiketnya</em> dalam semenit.</h1>
          <p className="lead">Nobar di cafe, screening di bioskop, sampai event komunitas. Satu tempat untuk memesan tiket dan membayar, langsung dapat e-tiket di HP.</p>
          <div className="cta">
            <Link href="/#katalog" className="btn btn-primary">Lihat Jadwal Tayang</Link>
            <Link href="/studio/ajukan" className="btn btn-ghost">Ajukan Film</Link>
          </div>
        </div>
      </section>

      <nav className="wrap bagian" aria-label="Bagian Gotik">
        {[['#penayangan', 'Penayangan Film', 'Bioskop, cafe, dan layar komunitas.'], ['#streaming', 'Streaming Online', 'Tonton film sineas dari rumah.'], ['#event', 'Event', 'Gathering kantor, keluarga, dan acara lain.']].map(([h, t, d]) => <a key={h} href={h}><strong>{t}</strong><span>{d}</span></a>)}
      </nav>

      <section className="sec" id="penayangan">
        <div className="wrap">
          <h2 id="katalog">Penayangan film</h2>
          <p className="sub">Pilih film, pilih jadwal, bayar. Selesai.</p>
          <Katalog films={films} />
        </div>
      </section>

        <section className="sec" id="streaming">
          <div className="wrap">
            <h2 id="tonton-online">Streaming online</h2>
            <p className="sub">Film sineas yang sudah bisa ditonton dari rumah.</p>
            {online.length === 0 && <p className="empty">Belum ada film yang bisa di-streaming.</p>}
            <div className="grid">
              {online.map((f) => (
                <Link key={f.slug} href={`/film/${f.slug}`} className="fcard">
                  <div style={{ position: 'relative' }}>
                    <Poster film={f} />
                    <span className="badge">Online</span>
                  </div>
                  <h3>{f.title}</h3>
                  <p className="meta">{[f.genre, f.kota, f.durasi && `${f.durasi} mnt`].filter(Boolean).join(' · ')}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

      <section className="sec" id="event">
        <div className="wrap">
          <h2>Event</h2>
          <p className="sub">Tiket QR, check-in, kupon, dan undian untuk acaramu. Daftar peserta bersifat tertutup.</p>
          <div className="steps">
            {Object.values(JENIS_ACARA).map((v) => <div className="step" key={v}><h3>{v}</h3></div>)}
          </div>
          <p style={{ marginTop: 20 }}><Link href="/akun/gathering" className="btn btn-primary">Lihat tiket event saya</Link></p>
        </div>
      </section>

      <section className="sec" id="cara-kerja">
        <div className="wrap">
          <h2>Cara kerjanya</h2>
          <div className="steps">
            <div className="step"><div className="no">1</div><h3>Pilih tayangan</h3><p>Cari film lokal berdasarkan kota, genre, atau jenis tayangan: cafe, bioskop, atau event.</p></div>
            <div className="step"><div className="no">2</div><h3>Pesan dan bayar</h3><p>Pilih jadwal dan jumlah tiket, isi data singkat, lalu bayar lewat QRIS, transfer, atau e-wallet.</p></div>
            <div className="step"><div className="no">3</div><h3>Tunjukkan e-tiket</h3><p>Kode QR dikirim ke WhatsApp dan email. Tinggal ditunjukkan ke panitia di pintu masuk.</p></div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="band">
            <div>
              <h2>Punya film? Jual tiketnya di sini.</h2>
              <p>Sewa bioskop atau putar di cafe tanpa pusing urus pemesanan dan pembayaran. Gotik yang menaungi tiket, pembayaran, dan check-in penontonmu.</p>
            </div>
            <Link href="/sineas" className="btn btn-gold">Ajukan Screening</Link>
          </div>
        </div>
      </section>
    </>
  );
}
