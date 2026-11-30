'use client';
import { useEffect, useRef, useState } from 'react';
import { useLoad, useAct, Modal, Pager, Loading, Busy, Title, RowMenu, useUI } from '../ui';
import { adm, fmtFull, fmtDateTime, fmtTime } from '@/lib/client';

const FILTERS = [['', 'Semua'], ['hadir', 'Sudah check-in'], ['belum', 'Belum check-in'], ['aktif', 'Sudah aktivasi'], ['nonaktif', 'Belum aktivasi'], ['tidakikut', 'Tidak ikut']];
const SIZE = 50;
const EMPTY = { id: null, nik: '', nama: '', divisi: '', cabang: '', max_hadiah: '' };

export default function Peserta() {
  const { ask, askText } = useUI();
  const [q, setQ] = useState(''), [qq, setQq] = useState(''), [status, setStatus] = useState(''), [page, setPage] = useState(1);
  const [imp, setImp] = useState(false), [rows, setRows] = useState([]), [fname, setFname] = useState(''), [ferr, setFerr] = useState('');
  const [ti, setTi] = useState(null), [tiOpen, setTiOpen] = useState(true), [form, setForm] = useState(null), [busy, setBusy] = useState(false), [rs, setRs] = useState(null), [kp, setKp] = useState(null);
  const { data: cd } = useLoad({ action: 'coupons' });
  const { data: td, err: terr, reload: treload } = useLoad({ action: 'tidakIkutList' });
  useEffect(() => { const t = setTimeout(() => { setQq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const { data: d, err, reload, loading } = useLoad({ action: 'employees', q: qq, status, page, size: SIZE });
  // Data peserta di jendela Reset/Kupon diambil ulang per peserta (bukan dari daftar). Dulu, jika peserta hilang dari daftar karena filter
  // (mis. filter "Sudah check-in" lalu check-in direset), jendela memakai salinan lama sehingga check-in dan undian yang sudah direset muncul lagi.
  const [one, setOne] = useState(null);
  const openId = useRef(null); openId.current = rs?.id || kp?.id || null;
  useEffect(() => { setOne(null); }, [rs?.id, kp?.id]);
  const refreshOne = async () => {
    const id = openId.current; if (!id) return;
    const r = await adm({ action: 'employee', id });
    if (r.ok && openId.current === id) setOne(r.row);
  };
  const { run, Msg, setMsg } = useAct(() => Promise.all([reload(true), refreshOne(), treload(true)]));

  const closeImp = () => { setImp(false); setRows([]); setFname(''); setFerr(''); };
  const onFile = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    setFerr(''); setRows([]); setFname(f.name);
    try { const { readPeserta } = await import('@/lib/excel'); setRows(await readPeserta(f)); } catch (x) { setFerr(x.message); }
  };
  const doImport = async () => {
    const r = await run({ action: 'import', rows });
    if (r.ok) { setMsg({ ok: true, t: `${r.imported} peserta diimpor` + (r.skipped ? `, ${r.skipped} baris dilewati (NIK atau nama kosong/tidak valid)` : '') + (r.duplicates ? `, ${r.duplicates} NIK ganda digabung` : '') }); closeImp(); setPage(1); }
  };
  const doExport = async () => {
    setBusy(true);
    const r = await adm({ action: 'exportEmployees' });
    if (!r.ok) { setBusy(false); return setMsg({ ok: false, t: r.error }); }
    try { const { exportPeserta } = await import('@/lib/excel'); await exportPeserta(r); } catch { setMsg({ ok: false, t: 'Gagal membuat file Excel' }); }
    setBusy(false);
  };
  const delAll = async () => {
    const t = await askText(`Ini menghapus SEMUA peserta${d?.total ? ` (${d.total} orang)` : ''} beserta riwayat kupon dan undian mereka. Tidak bisa dibatalkan. Sebaiknya ekspor Excel dulu. Ketik HAPUS untuk melanjutkan.`, { title: 'Hapus semua peserta?', okText: 'Hapus semua', danger: true });
    if (t == null) return;
    if (t.trim() !== 'HAPUS') return setMsg({ ok: false, t: 'Dibatalkan: kata konfirmasi harus HAPUS' });
    const r = await run({ action: 'deleteAllEmployees', confirm: 'HAPUS' });
    if (r.ok) { setMsg({ ok: true, t: `${r.removed} peserta dihapus` }); setPage(1); setQ(''); }
  };
  const template = async () => { const { downloadTemplate } = await import('@/lib/excel'); downloadTemplate(); };

  const saveForm = async () => {
    const body = { action: form.id ? 'updateEmployee' : 'addEmployee', ...form };
    const r = await run(body, form.id ? 'Data peserta diperbarui' : 'Peserta ditambahkan');
    if (r.ok) { setForm(null); if (!form.id) { setPage(1); setQ(''); } }
  };
  const fset = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const qs = q.trim().toLowerCase();
  const tiRows = !td ? [] : td.rows.filter((e) => !qs || [e.nama, e.nik, e.divisi, e.cabang, e.tidak_ikut_ket].some((x) => String(x || '').toLowerCase().includes(qs)));
  const saveTi = async () => {
    const r = await run({ action: 'setTidakIkut', nik: ti.e.nik, tidak_ikut: true, ket: ti.ket }, `${ti.e.nama} ditandai tidak ikut`, { quiet: true, undo: { body: { action: 'setTidakIkut', nik: ti.e.nik, tidak_ikut: false }, text: `${ti.e.nama} kembali ikut` } });
    if (r.ok) setTi(null);
  };
  // bisa dibatalkan, jadi langsung dijalankan tanpa dialog konfirmasi; tombol Batalkan muncul di notifikasi
  const undoTi = (e) => run({ action: 'setTidakIkut', nik: e.nik, tidak_ikut: false }, `${e.nama} kembali ikut`, { quiet: true, undo: { body: { action: 'setTidakIkut', nik: e.nik, tidak_ikut: true, ket: e.tidak_ikut_ket || '' }, text: `${e.nama} ditandai tidak ikut lagi` } });
  const checkin = (e) => run({ action: 'checkinManual', nik: e.nik }, `${e.nama} berhasil check-in`, { quiet: true, undo: { body: { action: 'resetCheckin', nik: e.nik }, text: `Check-in ${e.nama} dibatalkan` } });
  // reset: satu konfirmasi saja, langsung dari menu Aksi
  const rCheckin = async (e) => (await ask(`Batalkan check-in ${e.nama}? Statusnya kembali Belum check-in dan harus dipindai ulang. Kupon dan undian yang sudah tercatat tidak ikut terhapus.`, { title: 'Reset check-in?', danger: true, okText: 'Ya, reset' })) && run({ action: 'resetCheckin', nik: e.nik }, 'Check-in direset');
  const rAkun = async (e) => (await ask(`Reset password dan nomor HP ${e.nama}? Peserta perlu aktivasi ulang (isi nomor HP dan password baru).`, { title: 'Reset akun?', danger: true, okText: 'Ya, reset' })) && run({ action: 'resetPeserta', nik: e.nik }, 'Password dan nomor HP direset. Peserta bisa aktivasi ulang.');
  const rKupon = async (e, k) => {
    const all = !k;
    if (await ask(all ? `Hapus semua catatan penukaran kupon ${e.nama} (${e.kupon.length} kupon)? Peserta bisa menukar kupon itu lagi.` : `Hapus catatan penukaran kupon ${k.nama} milik ${e.nama}? Peserta bisa menukarnya lagi.`, { title: all ? 'Reset semua kupon?' : 'Reset kupon?', danger: true, okText: 'Ya, reset' }))
      run({ action: 'resetKupon', nik: e.nik, coupon_id: k?.id, kupon_nama: k?.nama }, all ? 'Semua kupon direset' : `Kupon ${k.nama} direset`);
  };
  const rUndian = async (e, u) => {
    const all = !u;
    if (await ask(all ? `Hapus semua catatan undian ${e.nama} (${e.undian.length} catatan)? Stok hadiah kembali dan peserta bisa diundi lagi.` : `Hapus catatan undian ${u.nama} milik ${e.nama}? Stok hadiah kembali dan peserta bisa diundi lagi.`, { title: all ? 'Reset semua undian?' : 'Reset undian?', danger: true, okText: 'Ya, reset' }))
      run({ action: 'resetUndian', nik: e.nik, draw_id: u?.id, hadiah_nama: u?.nama }, all ? 'Semua undian direset' : `Undian ${u.nama} direset`);
  };
  // isi menu Aksi satu peserta; reset dikelompokkan di bawah garis, Hapus paling bawah
  const menuFor = (e) => {
    const resets = [
      e.checked_in_at && { label: 'Reset check-in', hint: 'Kembali ke Belum check-in', onClick: () => rCheckin(e) },
      e.aktif && { label: 'Reset password dan HP', hint: 'Peserta aktivasi ulang', onClick: () => rAkun(e) },
      e.kupon.length > 0 && { label: e.kupon.length > 1 ? 'Reset kupon...' : `Reset kupon ${e.kupon[0].nama}`, hint: e.kupon.length > 1 ? 'Pilih kupon yang direset' : 'Bisa ditukar lagi', onClick: () => (e.kupon.length > 1 ? setRs(e) : rKupon(e, e.kupon[0])) },
      e.undian.length > 0 && { label: e.undian.length > 1 ? 'Reset undian...' : `Reset undian ${e.undian[0].nama}`, hint: e.undian.length > 1 ? 'Pilih undian yang direset' : 'Stok hadiah kembali', onClick: () => (e.undian.length > 1 ? setRs(e) : rUndian(e, e.undian[0])) },
    ].filter(Boolean);
    resets.forEach((x) => { x.warn = true; });
    if (resets[0]) resets[0].group = 'Reset data';
    return [
      (e.checked_in_at || e.kupon.length > 0) && { label: 'Kupon', hint: 'Tukar atau ubah kupon peserta', onClick: () => { setMsg(null); setKp(e); } },
      { label: 'Ubah data', hint: 'Nama, NIK, divisi, cabang, jatah hadiah', onClick: () => { setMsg(null); setForm({ id: e.id, nik: e.nik, nama: e.nama, divisi: e.divisi || '', cabang: e.cabang || '', max_hadiah: e.max_hadiah || '' }); } },
      // peserta yang sudah check-in pasti hadir, jadi tidak bisa ditandai tidak ikut (kecuali tanda lama perlu dibatalkan)
      d.ti_ready && (e.tidak_ikut_at
        ? { label: 'Ikut lagi', hint: 'Batalkan tanda tidak ikut', onClick: () => undoTi(e) }
        : !e.checked_in_at && { label: 'Tandai tidak ikut', hint: 'Pindah ke daftar Peserta tidak ikut', onClick: () => setTi({ e, ket: '' }) }),
      ...resets,
      { label: 'Hapus peserta', hint: 'Kupon dan undian peserta ikut terhapus', danger: true, group: 'Hapus permanen', onClick: async () => (await ask(`Hapus ${e.nama}? Riwayat kupon dan undian peserta ini ikut terhapus.`)) && run({ action: 'deleteEmployee', nik: e.nik }, 'Peserta dihapus') },
    ];
  };


  return (
    <>
      <Busy on={loading && !!d} />
      <Title right={<><button className="btn sm w" disabled={busy} onClick={doExport}>{busy ? 'Menyiapkan...' : 'Ekspor Excel'}</button><button className="btn sm w" onClick={() => setImp(true)}>Import Excel</button><button className="btn sm r" disabled={!d?.total} onClick={delAll}>Hapus semua</button><button className="btn" onClick={() => { setMsg(null); setForm({ ...EMPTY }); }}>Tambah peserta</button></>}>Peserta</Title>
      <Msg />
      <div className="card">
        <div className="toolbar">
          <input aria-label="Cari peserta" placeholder="Cari nama, NIK, divisi, atau cabang" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="filters">
            {FILTERS.map(([v, l]) => <button key={v} className={'btn sm ' + (status === v ? 'sel' : 'w')} onClick={() => { setStatus(v); setPage(1); }}>{l}{v === 'tidakikut' && d?.tidak_ikut_total ? ` (${d.tidak_ikut_total})` : ''}</button>)}
          </div>
        </div>
      </div>
      {(terr || (td && td.rows.length > 0)) && (
        <div className="card">
          <div className="row">
            <div><h2 style={{ margin: 0 }}>Peserta tidak ikut</h2>{td && <span className="chip no">{td.rows.length} orang</span>}{td && qs && <span className="mute"> · {tiRows.length} cocok dengan pencarian</span>}</div>
            {td?.rows.length > 0 && <button className="btn sm w" onClick={() => setTiOpen(!tiOpen)}>{tiOpen ? 'Sembunyikan' : 'Tampilkan'}</button>}
          </div>
          {terr && !td && <div className="err" style={{ marginTop: 8 }}>{terr}</div>}
          {td && tiOpen && tiRows.length === 0 && <div className="mute" style={{ marginTop: 8 }}>Tidak ada yang cocok dengan pencarian.</div>}
          {td && tiOpen && tiRows.length > 0 && <div className="tw" style={{ maxHeight: 320, overflow: 'auto', marginTop: 10 }}><table className="rt">
            <thead><tr><th>Nama</th><th>NIK</th><th>Divisi / Cabang</th><th>Alasan</th><th>Dicatat</th><th className="act">Aksi</th></tr></thead>
            <tbody>{tiRows.map((e) => (
              <tr key={e.id}>
                <td className="nm"><b>{e.nama}</b>{e.checked_in_at && <span className="sub">Sudah check-in</span>}</td>
                <td className="nw mono" data-label="NIK">{e.nik}</td>
                <td data-label="Divisi / Cabang">{[e.divisi, e.cabang].filter(Boolean).join(' · ') || <span className="dim">-</span>}</td>
                <td data-label="Alasan">{e.tidak_ikut_ket || <span className="dim">-</span>}</td>
                <td className="nw" data-label="Dicatat">{fmtDateTime(e.tidak_ikut_at)}</td>
                <td className="act"><span className="acts"><button className="btn sm w" onClick={() => undoTi(e)}>Batalkan</button></span></td>
              </tr>))}
            </tbody></table></div>}
        </div>)}
      {!d ? <Loading err={err} cols={8} rows={10} /> : <>
        {err && <div className="err">{err}</div>}
        {d.rows.length === 0 ? <div className="card empty">{qq || status ? (d.tidak_ikut_total && status !== 'tidakikut' ? 'Tidak ada peserta yang cocok. Peserta yang tidak ikut ada di daftar tersendiri.' : 'Tidak ada peserta yang cocok.') : 'Belum ada peserta. Klik Tambah peserta, atau Import Excel untuk banyak sekaligus.'}</div> : (
          <div className={'tw stick' + (loading ? ' busy' : '')}><table className="rt">
            <thead><tr><th>Nama</th><th>NIK</th><th>Divisi</th><th>Cabang</th><th>Check-in</th><th>Kupon</th><th>Akun</th><th className="act">Aksi</th></tr></thead>
            <tbody>{d.rows.map((e) => (
              <tr key={e.id}>
                <td className="nm"><b>{e.nama}</b>{e.tidak_ikut_at ? <span className="chip no" style={{ marginTop: 4 }} title={e.tidak_ikut_ket || ''}>Tidak ikut</span> : null}{e.tidak_ikut_ket ? <span className="sub">{e.tidak_ikut_ket}</span> : null}{e.max_hadiah ? <span className="sub">Jatah hadiah: {e.max_hadiah}</span> : null}</td>
                <td className="nw mono" data-label="NIK">{e.nik}</td>
                <td className="nw" data-label="Divisi">{e.divisi || '-'}</td>
                <td className="nw" data-label="Cabang">{e.cabang || '-'}</td>
                <td className="nw" data-label="Check-in">{e.checked_in_at
                  ? <span><span className="chip">Sudah</span><span className="sub" style={{ marginTop: 3 }}>{fmtDateTime(e.checked_in_at)}</span></span>
                  : <span className="chip off">Belum</span>}</td>
                <td data-label="Kupon">{e.kupon.length === 0 ? <span className="dim">-</span>
                  : <span className="kps">{e.kupon.map((k, i) => <span className="kp" key={i} title={fmtFull(k.at)}>{k.nama}<i>{fmtTime(k.at)}</i></span>)}</span>}</td>
                <td className="nw" data-label="Akun">{e.aktif
                  ? <span><span className="chip">Aktif</span>{e.hp ? <span className="sub mono" style={{ marginTop: 3 }}>{e.hp}</span> : null}</span>
                  : <span className="chip warn">Belum aktivasi</span>}</td>
                <td className="act"><span className="acts">
                  {!e.checked_in_at && <button className="btn sm g" onClick={() => checkin(e)}>Check-in</button>}
                  <RowMenu title={e.nama} items={menuFor(e)} />
                </span></td>
              </tr>))}
            </tbody></table></div>
        )}
        <Pager page={d.page} size={d.size} total={d.total} onPage={setPage} />
      </>}

      {kp && (() => {
        const e = (one?.id === kp.id ? one : null) || d?.rows.find((x) => x.id === kp.id) || kp;   // data terbaru setelah tiap perubahan
        const all = cd?.coupons || [], got = new Set(e.kupon.map((k) => k.id)), free = all.filter((c) => !got.has(c.id));
        const tukar = async (c) => (await ask(`Tukarkan kupon ${c.nama} untuk ${e.nama} secara manual? Waktu penukaran dicatat sekarang.`, { title: 'Tukar kupon manual', okText: 'Tukarkan' })) && run({ action: 'redeemManual', nik: e.nik, coupon_id: c.id, kupon_nama: c.nama }, `Kupon ${c.nama} ditukar`);
        const ubah = async (k, t) => (await ask(`Ubah kupon ${k.nama} milik ${e.nama} menjadi ${t.nama}? Waktu penukaran tetap sama.`, { title: 'Ubah kupon?', okText: 'Ya, ubah' })) && run({ action: 'changeKupon', nik: e.nik, from_id: k.id, to_id: t.id, dari_nama: k.nama, ke_nama: t.nama }, `Kupon diubah menjadi ${t.nama}`);
        return <Modal title={'Kupon ' + e.nama} onClose={() => setKp(null)}>
          <Msg />
          <h3 style={{ marginTop: 0 }}>Tukar manual</h3>
          {!e.checked_in_at ? <div className="mute">Peserta belum check-in. Check-in dulu sebelum menukar kupon.</div>
            : free.length === 0 ? <div className="mute">Semua kupon sudah ditukar.</div>
            : free.map((c) => <button key={c.id} className="opt" onClick={() => tukar(c)}><b>Tukarkan {c.nama}</b><span>Dicatat sebagai Admin (manual)</span></button>)}
          <h3 style={{ marginTop: 14 }}>Salah kupon? Ubah</h3>
          {e.kupon.length === 0 ? <div className="mute">Belum ada kupon yang ditukar.</div>
            : free.length === 0 ? <div className="mute">Tidak ada kupon tujuan yang tersedia (peserta sudah menukar semua kupon).</div>
            : e.kupon.flatMap((k) => free.map((t) => <button key={k.id + '-' + t.id} className="opt" onClick={() => ubah(k, t)}><b>{k.nama} menjadi {t.nama}</b><span>Ditukar {fmtFull(k.at)}</span></button>))}
        </Modal>;
      })()}

      {rs && (() => {
        const e = (one?.id === rs.id ? one : null) || d?.rows.find((x) => x.id === rs.id) || rs;   // data terbaru setelah tiap reset
        const resetCheckin = () => rCheckin(e), resetAkun = () => rAkun(e), resetKupon = (k) => rKupon(e, k), resetUndian = (u) => rUndian(e, u);
        return <Modal title={'Reset ' + e.nama} onClose={() => setRs(null)}>
          <p className="mute" style={{ marginTop: 0 }}>Pilih yang ingin direset. Aksi ini dicatat di History.</p>
          <h3 style={{ marginTop: 10 }}>Akun</h3>
          {e.aktif
            ? <button className="opt" onClick={resetAkun}><b>Reset password dan nomor HP</b><span>Peserta harus aktivasi ulang. Nomor HP saat ini: {e.hp || '-'}</span></button>
            : <div className="mute">Akun belum diaktivasi, tidak ada yang perlu direset.</div>}
          <h3 style={{ marginTop: 14 }}>Check-in</h3>
          {e.checked_in_at
            ? <button className="opt" onClick={resetCheckin}><b>Reset check-in</b><span>Check-in: {fmtFull(e.checked_in_at)}</span></button>
            : <div className="mute">Belum check-in, tidak ada yang perlu direset.</div>}
          <h3 style={{ marginTop: 14 }}>Kupon</h3>
          {e.kupon.length === 0 ? <div className="mute">Belum ada kupon yang ditukar.</div> : <>
            {e.kupon.map((k) => <button key={k.id} className="opt" onClick={() => resetKupon(k)}><b>Reset kupon {k.nama}</b><span>Ditukar {fmtFull(k.at)}</span></button>)}
            {e.kupon.length > 1 && <button className="opt danger" onClick={() => resetKupon(null)}><b>Reset semua kupon ({e.kupon.length})</b><span>Semua catatan penukaran peserta ini dihapus</span></button>}
          </>}
          <h3 style={{ marginTop: 14 }}>Undian</h3>
          {e.undian.length === 0 ? <div className="mute">Belum pernah menang undian.</div> : <>
            {e.undian.map((u) => <button key={u.id} className="opt" onClick={() => resetUndian(u)}><b>Reset undian {u.nama}</b><span>{u.status === 'forfeited' ? 'Ditandai tidak hadir' : 'Menang'} · {fmtFull(u.at)}</span></button>)}
            {e.undian.length > 1 && <button className="opt danger" onClick={() => resetUndian(null)}><b>Reset semua undian ({e.undian.length})</b><span>Semua catatan undian peserta ini dihapus</span></button>}
          </>}
        </Modal>;
      })()}

      {ti && <Modal title={'Tandai tidak ikut: ' + ti.e.nama} onClose={() => setTi(null)}>
        <p className="mute" style={{ marginTop: 0 }}>{ti.e.nama} ({ti.e.nik}) akan ditandai sudah menyatakan tidak ikut dan masuk ke daftar Peserta tidak ikut. Data peserta, kupon, dan kamar tidak dihapus. Tanda ini bisa dibatalkan kapan saja.</p>
        <label className="lbl" htmlFor="ti-ket">Alasan (opsional)</label>
        <input id="ti-ket" maxLength={200} placeholder="Contoh: sakit, cuti, dinas luar" value={ti.ket} onChange={(e) => setTi({ ...ti, ket: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && saveTi()} autoFocus />
        <button className="btn block" style={{ marginTop: 12 }} onClick={saveTi}>Tandai tidak ikut</button>
      </Modal>}

      {form && <Modal title={form.id ? 'Ubah peserta' : 'Tambah peserta'} onClose={() => setForm(null)}>
        <div className="form2"><div><label className="lbl" htmlFor="f-nik">NIK</label><input id="f-nik" inputMode="numeric" placeholder="20190342" value={form.nik} onChange={fset('nik')} /></div>
        <div><label className="lbl" htmlFor="f-nama">Nama</label><input id="f-nama" placeholder="Budi Santoso" value={form.nama} onChange={fset('nama')} /></div>
        <div><label className="lbl" htmlFor="f-div">Divisi (opsional)</label><input id="f-div" placeholder="Sales" value={form.divisi} onChange={fset('divisi')} /></div>
        <div><label className="lbl" htmlFor="f-cab">Cabang (opsional)</label><input id="f-cab" placeholder="Jakarta Barat" value={form.cabang} onChange={fset('cabang')} /></div>
        <div><label className="lbl" htmlFor="f-max">Jatah hadiah undian (opsional)</label>
        <input id="f-max" type="number" min="1" max="100" placeholder="Kosong = ikut pengaturan umum" value={form.max_hadiah} onChange={fset('max_hadiah')} /></div></div>
        <p className="mute">Nomor HP tidak perlu diisi. Peserta mengisinya sendiri saat membuat password.</p>
        <Msg /><button className="btn block" onClick={saveForm}>{form.id ? 'Simpan perubahan' : 'Tambah peserta'}</button>
      </Modal>}

      {imp && <Modal title="Import peserta dari Excel" onClose={closeImp}>
        <p className="mute">Pilih file <b>.xlsx</b> dengan kolom <b>NIK, Nama, Divisi, Cabang</b> (satu orang per baris, judul kolom di baris pertama). NIK yang sudah ada akan diperbarui.</p>
        <button className="btn sm w" onClick={template}>Unduh template Excel</button>
        <input type="file" accept=".xlsx" onChange={onFile} aria-label="Pilih file Excel" style={{ marginTop: 12 }} />
        {fname && !ferr && <div className="mute">{fname}</div>}
        {ferr && <div className="err">{ferr}</div>}
        {rows.length > 0 && <div className="tw" style={{ maxHeight: 180, overflow: 'auto' }}><table>
          <thead><tr><th>NIK</th><th>Nama</th><th>Divisi</th><th>Cabang</th></tr></thead>
          <tbody>{rows.slice(0, 5).map((r, i) => <tr key={i}><td>{r.nik}</td><td>{r.nama}</td><td>{r.divisi}</td><td>{r.cabang}</td></tr>)}</tbody></table></div>}
        <div className="row"><span className="mute">{rows.length} baris siap diimpor</span>
          <button className="btn" disabled={!rows.length} onClick={doImport}>Import {rows.length || ''} peserta</button></div>
      </Modal>}
    </>
  );
}
