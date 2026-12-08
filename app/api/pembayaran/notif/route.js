import { pesananByKode, tandaiLunas, batalDariGateway } from '@/lib/db';
import { statusGateway, tandaTanganSah } from '@/lib/bayar';

// Webhook Midtrans. Daftarkan di dashboard Midtrans > Settings > Payment > Notification URL:  https://DOMAIN-KAMU/api/pembayaran/notif
// Tanda tangan diverifikasi, lalu status dicek ulang langsung ke Midtrans (isi notifikasi tidak dipercaya mentah-mentah).
export async function POST(req) {
  const n = await req.json().catch(() => null);
  if (!n || !tandaTanganSah(n)) return Response.json({ ok: false }, { status: 403 });
  try {
    const o = await pesananByKode(n.order_id);
    if (!o) return Response.json({ ok: true });   // mis. notifikasi uji dari Midtrans
    const st = await statusGateway(o);
    if (st === 'lunas') await tandaiLunas(o.kode); else if (st === 'batal') await batalDariGateway(o.kode);
    return Response.json({ ok: true });
  } catch (e) { console.error('Webhook gagal', e); return Response.json({ ok: false }, { status: 500 }); }   // 500 -> Midtrans mencoba kirim ulang
}
