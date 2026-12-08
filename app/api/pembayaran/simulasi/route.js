import { pesananMilik, tandaiLunas } from '@/lib/db';
import { simulasiBoleh } from '@/lib/bayar';
import { getSession } from '@/lib/session';

// HANYA untuk uji tanpa Midtrans (tidak ada MIDTRANS_SERVER_KEY). Di produksi dengan kunci Midtrans, jalur ini selalu ditolak.
export async function POST(req) {
  if (!simulasiBoleh()) return Response.json({ ok: false, pesan: 'Simulasi pembayaran tidak aktif.' }, { status: 403 });
  const s = await getSession(); if (!s) return Response.json({ ok: false }, { status: 401 });
  const { kode } = await req.json().catch(() => ({}));
  const o = await pesananMilik(kode, s.uid);
  if (!o || !o.bayar?.simulasi) return Response.json({ ok: false, pesan: 'Pesanan tidak ditemukan.' }, { status: 404 });
  await tandaiLunas(o.kode);
  return Response.json({ ok: true });
}
