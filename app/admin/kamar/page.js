'use client';
import { useEffect, useState } from 'react';
import { useLoad, useAct, Modal, Loading, Busy, Title, RowMenu, useUI } from '../ui';
import { adm, unit, fmtDateTime } from '@/lib/client';
import KeyIcon from '@/app/keyicon';

const EMPTY = { id: null, nomor: '', nama: '', kapasitas: '', catatan: '' };

export default function Kamar() {
  const { ask } = useUI();
  const { data: d, err, reload, loading } = useLoad({ action: 'rooms' });
  const { run, setMsg } = useAct(() => reload(true));
  const [q, setQ] = useState(''), [form, setForm] = useState(null), [pid, setPid] = useState(null), [busy, setBusy] = useState(false);
  const [bq, setBq] = useState(''), [bopen, setBopen] = useState(true);
  const [imp, setImp] = useState(false), [rows, setRows] = useState([]), [fname, setFname] = useState(''), [ferr, setFerr] = useState('');

  const toggle = async () => {
    const on = !d.enabled;
    const ok = await ask(on ? 'Peserta akan melihat nomor kamar, nama kamar, dan teman sekamar di tiket mereka. Peserta yang belum dibagi kamar melihat pesan "belum tersedia".' : 'Info kamar disembunyikan dari tiket peserta. Data pembagian kamar tetap tersimpan.',
      { title: on ? 'Aktifkan pembagian kamar?' : 'Nonaktifkan pembagian kamar?', okText: on ? 'Ya, aktifkan' : 'Ya, nonaktifkan', danger: false });
    if (ok) run({ action: 'setRoomEnabled', open: on }, on ? 'Pembagian kamar diaktifkan' : 'Pembagian kamar dinonaktifkan');
  };
  // bisa dibatalkan, jadi langsung dicatat tanpa konfirmasi; tombol Batalkan muncul di notifikasi
  const retKey = (r) => run({ action: 'returnKey', room_id: r.id, nomor_kamar: r.nomor }, `Kunci kamar ${r.nomor} tercatat dikembalikan`, { quiet: true, undo: { body: { action: 'undoReturnKey', room_id: r.id, nomor_kamar: r.nomor }, text: `Pengembalian kunci kamar ${r.nomor} dibatalkan` } });
  const fset = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async () => {
    const r = await run({ action: form.id ? 'updateRoom' : 'addRoom', ...form }, form.id ? 'Kamar diperbarui' : 'Kamar ditambahkan');
    if (r.ok) setForm(null);
  };
  const del = async (r) => (await ask(r.penghuni.length ? `Hapus kamar ${r.nomor}? ${r.penghuni.length} penghuninya kembali menjadi belum dapat kamar.` : `Hapus kamar ${r.nomor}?`)) && run({ action: 'deleteRoom', id: r.id }, 'Kamar dihapus');

  const doExport = async () => {
    setBusy(true);
    try { const { exportKamar } = await import('@/lib/excel'); await exportKamar(d); } catch { setMsg({ ok: false, t: 'Gagal membuat file Excel' }); }
    setBusy(false);
  };
  const closeImp = () => { setImp(false); setRows([]); setFname(''); setFerr(''); };
  const onFile = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    setFerr(''); setRows([]); setFname(f.name);
    try { const { readKamar } = await import('@/lib/excel'); setRows(await readKamar(f)); } catch (x) { setFerr(x.message); }
  };
  const doImport = async () => {
    const r = await run({ action: 'importRooms', rows });
    if (!r.ok) return;
    const extra = [r.created && `${r.created} kamar baru dibuat`, r.notFound && `${r.notFound} NIK tidak ditemukan`, r.mismatch && `${r.mismatch} nama di Excel berbeda dari data peserta (periksa NIK-nya)`, r.full && `${r.full} gagal karena kamar penuh`, r.skipped && `${r.skipped} baris dilewati (NIK atau nomor kamar kosong)`, r.duplicates && `${r.duplicates} NIK ganda digabung`].filter(Boolean);
    setMsg({ ok: true, t: `${r.assigned} peserta dibagi ke kamar` + (extra.length ? `. ${extra.join(', ')}` : '') });
    closeImp();
  };
  const template = async () => { const { downloadTemplateKamar } = await import('@/lib/excel'); downloadTemplateKamar(); };

  const s = q.trim().toLowerCase();
  const list = !d ? [] : d.rooms.filter((r) => !s || [r.nomor, r.nama, r.catatan, ...r.penghuni.map((p) => p.nama)].some((x) => String(x || '').toLowerCase().includes(s)));

  const bs = bq.trim().toLowerCase();
  const belum = !d ? [] : (d.belum || []).filter((e) => !bs || [e.nama, e.nik, e.divisi, e.cabang].some((x) => String(x || '').toLowerCase().includes(bs)));

  return (
    <>
      <Busy on={loading && !!d} />
      <Title right={<>
        <button className="btn sm w" disabled={!d || busy || !d.assigned} onClick={doExport}>{busy ? 'Menyiapkan...' : 'Ekspor Excel'}</button>
        <button className="btn sm w" disabled={!d} onClick={() => setImp(true)}>Import Excel</button>
        <button className="btn" disabled={!d} onClick={() => setForm({ ...EMPTY })}>Tambah kamar</button>
      </>}>Kamar</Title>
      {!d ? <Loading err={err} cols={5} rows={6} /> : <>
        {err && <div className="err">{err}</div>}
        <div className="card">
          <div className="row">
            <div><h2 style={{ margin: 0 }}>Pembagian kamar</h2><span className={'chip' + (d.enabled ? '' : ' off')}>{d.enabled ? 'Aktif' : 'Nonaktif'}</span></div>
            <button className={'btn ' + (d.enabled ? 'r' : 'g')} onClick={toggle}>{d.enabled ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </div>
          <p className="mute" style={{ marginBottom: 0 }}>{d.enabled
            ? 'Peserta melihat kartu Kamar di tiket mereka: nomor kamar, nama kamar, dan daftar teman sekamar.'
            : 'Belum tampil di tiket peserta. Aktifkan hanya untuk acara yang menginap (villa, resort, hotel). Atur daftar kamar dan penghuninya dulu, lalu aktifkan.'}</p>
        </div>

        <div className="stats">
          <div className="card purple"><div className="stat">{d.rooms.length}</div>Kamar</div>
          <div className="card ok"><div className="stat">{d.assigned}</div>Peserta sudah dapat kamar</div>
          <div className="card yellow"><div className="stat">{(d.belum || []).length}</div>Peserta belum dapat kamar</div>
          <div className="card blue"><div className="stat">{d.rooms.filter((r) => r.key_taken_at).length}<span className="mute"> / {d.rooms.filter((r) => r.penghuni.length).length}</span></div>Kunci sudah diambil</div>
          <div className="card ok"><div className="stat">{d.rooms.filter((r) => r.key_returned_at).length}<span className="mute"> / {d.rooms.filter((r) => r.key_taken_at).length}</span></div>Kunci sudah dikembalikan</div>
        </div>

        {d.rooms.length > 0 && <div className="card"><div className="toolbar"><input aria-label="Cari kamar atau penghuni" placeholder="Cari nomor kamar, nama kamar, atau nama penghuni" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>}

        {d.rooms.length === 0 ? <div className="card empty">Belum ada kamar. Klik Tambah kamar, atau Import Excel untuk membuat kamar dan pembagian penghuni sekaligus.</div>
          : list.length === 0 ? <div className="card empty">Tidak ada kamar atau penghuni yang cocok.</div> : (
          <div className={'tw stick kt' + (loading ? ' busy' : '')}><table className="rt kamar">
            <thead><tr><th>Kamar</th><th>Terisi</th><th>Penghuni</th><th>Kunci</th><th className="act">Aksi</th></tr></thead>
            <tbody>{list.map((r) => {
              const n = r.penghuni.length, full = r.kapasitas && n >= r.kapasitas;
              return (
                <tr key={r.id}>
                  <td className="nm"><b>{r.nomor}</b>{r.nama && <span className="sub">{r.nama}</span>}{r.catatan && <span className="sub">{r.catatan}</span>}</td>
                  <td className="nw" data-label="Terisi"><span className={'chip' + (full ? ' warn' : n ? '' : ' off')}>{n}{r.kapasitas ? ' / ' + r.kapasitas : ''}</span></td>
                  <td data-label="Penghuni">{n === 0 ? <span className="dim">Belum ada penghuni</span> : <span className="kps">{r.penghuni.map((p) => p.id === r.key_holder ? <span className="kp key" key={p.id} title="Pembawa kunci"><KeyIcon size={12} />{p.nama}</span> : <span className="kp" key={p.id}>{p.nama}</span>)}</span>}</td>
                  <td className="nw kc" data-label="Kunci">{!r.key_holder ? (n === 0 ? <span className="dim">-</span> : <span className="chip warn">Belum diambil</span>) : <span>
                    <span className={'chip' + (r.key_returned_at ? ' off' : '')}>{r.key_returned_at ? 'Dikembalikan' : 'Sudah diambil'}</span>
                    <span className="sub" style={{ marginTop: 3 }}>{(r.penghuni.find((p) => p.id === r.key_holder) || {}).nama}</span>
                    {r.key_taken_at && <span className="sub">Diambil {fmtDateTime(r.key_taken_at)}</span>}
                    {r.key_returned_at && <span className="sub">Kembali {fmtDateTime(r.key_returned_at)}{r.key_returned_name ? ' · ' + r.key_returned_name : ''}</span>}</span>}</td>
                  <td className="act"><span className="acts">
                    {r.key_taken_at && !r.key_returned_at && <button className="btn sm g" onClick={() => retKey(r)}>Kunci kembali</button>}
                    <button className="btn sm b" onClick={() => setPid(r.id)}>Atur penghuni</button>
                    <RowMenu title={'Kamar ' + r.nomor} items={[
                      { label: 'Ubah kamar', hint: 'Nomor, nama, kapasitas, keterangan', onClick: () => setForm({ id: r.id, nomor: r.nomor, nama: r.nama || '', kapasitas: r.kapasitas || '', catatan: r.catatan || '' }) },
                      { label: 'Hapus kamar', group: 'Hapus permanen', hint: r.penghuni.length ? `${r.penghuni.length} penghuni kembali jadi belum dapat kamar` : undefined, danger: true, onClick: () => del(r) },
                    ]} />
                  </span></td>
                </tr>);
            })}</tbody></table></div>
        )}

        <div className="card">
          <div className="row">
            <div><h2 style={{ margin: 0 }}>Belum dapat kamar</h2><span className={'chip' + ((d.belum || []).length ? ' warn' : '')}>{(d.belum || []).length} peserta</span></div>
            {(d.belum || []).length > 0 && <button className="btn sm w" onClick={() => setBopen(!bopen)}>{bopen ? 'Sembunyikan' : 'Tampilkan'}</button>}
          </div>
          {d.tidak_ikut_tanpa_kamar > 0 && <p className="mute" style={{ margin: '8px 0 0' }}>{d.tidak_ikut_tanpa_kamar} peserta yang sudah menyatakan tidak ikut tidak dihitung di daftar ini.</p>}
          {(d.belum || []).length === 0 ? <p className="mute" style={{ marginBottom: 0 }}>Semua peserta sudah dapat kamar.</p> : bopen && <>
            <div className="toolbar" style={{ marginTop: 10 }}><input aria-label="Cari peserta yang belum dapat kamar" placeholder="Cari nama, NIK, divisi, atau cabang" value={bq} onChange={(e) => setBq(e.target.value)} /></div>
            {belum.length === 0 ? <div className="mute">Tidak ada peserta yang cocok.</div> : (
              <div className="tw" style={{ maxHeight: 420, overflow: 'auto', marginTop: 8 }}><table className="rt">
                <thead><tr><th>No</th><th>Nama</th><th>NIK</th><th>Divisi / Cabang</th></tr></thead>
                <tbody>{belum.map((e, i) => <tr key={e.id}><td className="nw" data-label="No">{i + 1}</td><td className="nm"><b>{e.nama}</b></td><td data-label="NIK">{e.nik}</td><td data-label="Divisi / Cabang">{unit(e) || <span className="dim">-</span>}</td></tr>)}</tbody></table></div>)}
          </>}
        </div>
      </>}

      {pid && d && d.rooms.some((r) => r.id === pid) && <Penghuni id={pid} d={d} run={run} onClose={() => setPid(null)} />}

      {form && <Modal title={form.id ? 'Ubah kamar' : 'Tambah kamar'} onClose={() => setForm(null)}>
        <div className="form2">
          <div><label className="lbl" htmlFor="k-no">Nomor kamar</label><input id="k-no" placeholder="101" value={form.nomor} onChange={fset('nomor')} /></div>
          <div><label className="lbl" htmlFor="k-nm">Nama kamar (opsional)</label><input id="k-nm" placeholder="Melati" value={form.nama} onChange={fset('nama')} /></div>
          <div><label className="lbl" htmlFor="k-kp">Kapasitas (opsional)</label><input id="k-kp" type="number" min="1" max="100" placeholder="Kosong = tanpa batas" value={form.kapasitas} onChange={fset('kapasitas')} /></div>
          <div><label className="lbl" htmlFor="k-ct">Keterangan (opsional)</label><input id="k-ct" placeholder="Lantai 2, Gedung B" value={form.catatan} onChange={fset('catatan')} /></div>
        </div>
        <p className="mute">Nomor kamar harus unik. Keterangan ikut tampil di tiket peserta.</p>
        <button className="btn block" onClick={save}>{form.id ? 'Simpan perubahan' : 'Tambah kamar'}</button>
      </Modal>}

      {imp && <Modal title="Import pembagian kamar dari Excel" onClose={closeImp}>
        <p className="mute">Pilih file <b>.xlsx</b> dengan kolom <b>NIK, Nama Peserta, Nomor Kamar, Nama Kamar</b> (satu peserta per baris, judul kolom di baris pertama). Kamar yang belum ada dibuat otomatis. Peserta yang sudah punya kamar dipindahkan ke kamar di file. Kapasitas kamar tetap dihormati.</p>
        <button className="btn sm w" onClick={template}>Unduh template Excel</button>
        <input type="file" accept=".xlsx" onChange={onFile} aria-label="Pilih file Excel" style={{ marginTop: 12 }} />
        {fname && !ferr && <div className="mute">{fname}</div>}
        {ferr && <div className="err">{ferr}</div>}
        {rows.length > 0 && <div className="tw" style={{ maxHeight: 180, overflow: 'auto' }}><table>
          <thead><tr><th>NIK</th><th>Nama Peserta</th><th>Nomor Kamar</th><th>Nama Kamar</th></tr></thead>
          <tbody>{rows.slice(0, 5).map((r, i) => <tr key={i}><td>{r.nik}</td><td>{r.peserta}</td><td>{r.nomor}</td><td>{r.nama}</td></tr>)}</tbody></table></div>}
        <div className="row"><span className="mute">{rows.length} baris siap diimpor</span>
          <button className="btn" disabled={!rows.length} onClick={doImport}>Import {rows.length || ''} baris</button></div>
      </Modal>}
    </>
  );
}

// Jendela atur penghuni: daftar penghuni sekarang (bisa dikeluarkan) dan pencarian peserta untuk dimasukkan
function Penghuni({ id, d, run, onClose }) {
  const { ask } = useUI();
  const room = d.rooms.find((r) => r.id === id);
  const nomorOf = Object.fromEntries(d.rooms.map((r) => [r.id, r.nomor]));
  const [q, setQ] = useState(''), [qq, setQq] = useState(''), [belum, setBelum] = useState(true), [c, setC] = useState(null);
  useEffect(() => { const t = setTimeout(() => setQq(q), 300); return () => clearTimeout(t); }, [q]);
  // d berganti setiap kali ada perubahan (masuk, keluar), jadi daftar calon ikut diperbarui
  useEffect(() => {
    let live = true;
    adm({ action: 'roomCandidates', q: qq, belum, room_id: id }).then((r) => { if (live) setC(r.ok ? r.rows : []); });
    return () => { live = false; };
  }, [qq, belum, id, d]);
  const n = room.penghuni.length, penuh = !!room.kapasitas && n >= room.kapasitas;
  const add = async (e) => {
    if (e.room_id && !(await ask(`Pindahkan ${e.nama} dari kamar ${nomorOf[e.room_id] || '?'} ke kamar ${room.nomor}?`, { title: 'Pindahkan peserta?', okText: 'Ya, pindahkan', danger: false }))) return;
    run({ action: 'assignRoom', room_id: id, employee_ids: [e.id], nama_peserta: e.nama }, `${e.nama} masuk kamar ${room.nomor}`);
  };
  const holder = room.penghuni.find((p) => p.id === room.key_holder);
  const setHolder = async (p) => {
    if (room.key_holder && !(await ask(`Kunci kamar ${room.nomor} tercatat dibawa ${holder?.nama || 'penghuni lain'}. Ganti pembawa kunci menjadi ${p.nama}?`, { title: 'Ganti pembawa kunci?', okText: 'Ya, ganti', danger: false }))) return;
    run({ action: 'setKeyHolder', room_id: id, employee_id: p.id, nama_peserta: p.nama, nomor_kamar: room.nomor }, `${p.nama} menjadi pembawa kunci kamar ${room.nomor}`);
  };
  const resetKey = async () => (await ask(`Kembalikan kunci kamar ${room.nomor} menjadi belum diambil? Pembawa kunci dikosongkan, penghuni mana pun bisa discan pertama lagi oleh panitia.`, { title: 'Reset kunci?', okText: 'Ya, reset', danger: true })) && run({ action: 'resetKey', room_id: id, nomor_kamar: room.nomor }, `Status kunci kamar ${room.nomor} direset`);
  const retKey = () => run({ action: 'returnKey', room_id: id, nomor_kamar: room.nomor }, `Kunci kamar ${room.nomor} tercatat dikembalikan`, { quiet: true, undo: { body: { action: 'undoReturnKey', room_id: id, nomor_kamar: room.nomor }, text: `Pengembalian kunci kamar ${room.nomor} dibatalkan` } });
  const undoRet = () => run({ action: 'undoReturnKey', room_id: id, nomor_kamar: room.nomor }, `Pengembalian kunci kamar ${room.nomor} dibatalkan`, { quiet: true, undo: { label: 'Kembalikan', body: { action: 'returnKey', room_id: id, nomor_kamar: room.nomor }, text: `Kunci kamar ${room.nomor} tercatat dikembalikan` } });
  const out = (p) => run({ action: 'unassignRoom', employee_ids: [p.id], nama_peserta: p.nama, nomor_kamar: room.nomor }, `${p.nama} dikeluarkan dari kamar ${room.nomor}`);
  return (
    <Modal title={'Kamar ' + room.nomor + (room.nama ? ' · ' + room.nama : '')} onClose={onClose}>
      <div className="row"><h3 style={{ margin: 0 }}>Penghuni</h3><span className={'chip' + (penuh ? ' warn' : n ? '' : ' off')}>{n}{room.kapasitas ? ' / ' + room.kapasitas : ''}</span></div>
      {n === 0 ? <div className="mute" style={{ margin: '8px 0' }}>Belum ada penghuni. Cari peserta di bawah lalu klik Masukkan.</div>
        : room.penghuni.map((p) => {
          const kh = p.id === room.key_holder;
          return (
            <div className={'row mate-row' + (kh ? ' key' : '')} key={p.id}>
              <span><b>{kh && <KeyIcon size={14} label="Pembawa kunci" />} {p.nama}</b><span className="sub">{[p.nik, unit(p)].filter(Boolean).join(' · ')}</span>
                {kh && <span className="chip" style={{ marginTop: 4, background: 'var(--yellow)' }}>Pembawa kunci{room.key_returned_at ? ' · dikembalikan ' + fmtDateTime(room.key_returned_at) : room.key_taken_at ? ' · diambil ' + fmtDateTime(room.key_taken_at) : ''}</span>}</span>
              <span className="gap" style={{ justifyContent: 'flex-end' }}>
                {kh && <button className="btn sm w" onClick={resetKey}>Reset kunci</button>}
                {!kh && <button className="btn sm y" onClick={() => setHolder(p)}>{room.key_holder ? 'Ganti jadi pembawa kunci' : 'Jadikan pembawa kunci'}</button>}
                <button className="btn sm r" onClick={() => out(p)}>Keluarkan</button>
              </span>
            </div>);
        })}
      {room.key_taken_at && (
        <div className="key-box" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <KeyIcon size={20} />
          <div style={{ flex: 1, minWidth: 160 }}>
            <b>{room.key_returned_at ? 'Kunci sudah dikembalikan' : 'Kunci belum dikembalikan'}</b>
            <div className="mu">{room.key_returned_at
              ? fmtDateTime(room.key_returned_at) + (room.key_returned_name ? ' · oleh ' + room.key_returned_name : '') + (room.key_returned_by ? ' · ' + room.key_returned_by : '')
              : 'Diambil ' + fmtDateTime(room.key_taken_at) + '. Panitia bisa menerimanya lewat scan mode KUNCI > Kembalikan, atau konfirmasi manual di sini.'}</div>
          </div>
          {room.key_returned_at
            ? <button className="btn sm w" onClick={undoRet}>Batalkan pengembalian</button>
            : <button className="btn sm g" onClick={retKey}>Konfirmasi kunci dikembalikan</button>}
        </div>)}
      {n > 0 && !room.key_holder && <div className="mute">Kunci belum diambil. Pembawa kunci otomatis penghuni yang pertama discan panitia di mode KUNCI, atau pilih manual di sini.</div>}
      <div className="cut" />
      <h3 style={{ margin: '0 0 6px' }}>Tambah penghuni</h3>
      {penuh && <div className="err">Kamar penuh. Naikkan kapasitas lewat tombol Ubah untuk menambah penghuni.</div>}
      <input aria-label="Cari peserta" placeholder="Cari nama, NIK, divisi, atau cabang" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="gap" style={{ margin: '4px 0 8px' }}>
        <button className={'btn sm ' + (belum ? 'sel' : 'w')} onClick={() => setBelum(true)}>Belum dapat kamar</button>
        <button className={'btn sm ' + (!belum ? 'sel' : 'w')} onClick={() => setBelum(false)}>Semua peserta</button>
      </div>
      {!c ? <div className="mute">Memuat...</div> : c.length === 0 ? <div className="mute">{qq || !belum ? 'Tidak ada peserta yang cocok.' : 'Semua peserta sudah dapat kamar.'}</div> : (
        <div className="mate-list">{c.map((e) => (
          <div className="row mate-row" key={e.id}>
            <span><b>{e.nama}</b><span className="sub">{[e.nik, unit(e)].filter(Boolean).join(' · ')}</span>{e.room_id && <span className="chip warn" style={{ marginTop: 4 }}>Kamar {nomorOf[e.room_id] || '?'}</span>}</span>
            <button className="btn sm g" disabled={penuh} onClick={() => add(e)}>{e.room_id ? 'Pindahkan' : 'Masukkan'}</button>
          </div>))}
        </div>)}
    </Modal>
  );
}