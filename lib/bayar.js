// Pembayaran Gotik lewat Midtrans Core API (QRIS + Virtual Account).
// - Ada MIDTRANS_SERVER_KEY            -> pembayaran sungguhan (sandbox bila MIDTRANS_IS_PRODUCTION bukan 'true')
// - Tidak ada & bukan produksi          -> MODE SIMULASI (nomor VA / QR palsu + tombol "simulasi sudah bayar")
// - Tidak ada & produksi                -> pemesanan ditolak (tidak pernah menerbitkan tiket tanpa bayar)
import { createHash } from 'node:crypto';
import { Gagal, BATAS_TAHAN_MENIT } from './db';
import { BIAYA_LAYANAN } from './data';
import { samaAman } from './auth';

const kunci = () => process.env.MIDTRANS_SERVER_KEY || '';
const prod = () => process.env.MIDTRANS_IS_PRODUCTION === 'true';
const base = () => (prod() ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com');
export const gatewayAktif = () => !!kunci();
export const simulasiBoleh = () => !kunci() && (process.env.NODE_ENV !== 'production' || process.env.ALLOW_SIMULASI === '1');
const auth = () => 'Basic ' + Buffer.from(kunci() + ':').toString('base64');

export const METODE = {
  qris: { label: 'QRIS', ket: 'GoPay, OVO, DANA, ShopeePay, atau m-banking apa pun' },
  bca: { label: 'Virtual Account BCA', bank: 'bca' },
  bni: { label: 'Virtual Account BNI', bank: 'bni' },
  bri: { label: 'Virtual Account BRI', bank: 'bri' },
  permata: { label: 'Virtual Account Permata', bank: 'permata' },
};

async function panggil(path, opsi = {}) {
  const r = await fetch(base() + path, { ...opsi, headers: { accept: 'application/json', 'content-type': 'application/json', authorization: auth() }, cache: 'no-store' });
  return r.json().catch(() => ({}));
}

// Membuat tagihan. Mengembalikan data yang disimpan di pesanan (kolom `bayar`).
export async function buatTagihan({ order, metode, film, show }) {
  const m = METODE[metode]; if (!m) throw new Gagal('Metode pembayaran tidak valid.');
  const berakhir = new Date(order.kedaluwarsa).toISOString();
  if (!gatewayAktif()) {
    if (!simulasiBoleh()) throw new Gagal('Pembayaran online belum dikonfigurasi. Hubungi admin Gotik.');
    const angka = order.kode.replace(/\D/g, '').padEnd(8, '7').slice(0, 8);
    return metode === 'qris'
      ? { tipe: 'qris', simulasi: true, qr_string: `SIMULASI-QRIS-${order.kode}`, berakhir }
      : { tipe: 'va', simulasi: true, bank: m.bank, va: '8888' + angka + '0001', berakhir };
  }
  const body = {
    payment_type: metode === 'qris' ? 'qris' : 'bank_transfer',
    transaction_details: { order_id: order.kode, gross_amount: order.total },
    customer_details: { first_name: order.nama.slice(0, 50), email: order.email, phone: order.wa },
    item_details: [
      { id: show.id.slice(0, 36), price: show.harga, quantity: order.qty, name: `Tiket ${film.title}`.slice(0, 50) },
      { id: 'biaya-layanan', price: BIAYA_LAYANAN, quantity: 1, name: 'Biaya layanan' },
    ],
    custom_expiry: { expiry_duration: BATAS_TAHAN_MENIT, unit: 'minute' },
  };
  if (metode === 'qris') body.qris = { acquirer: 'gopay' }; else body.bank_transfer = { bank: m.bank };
  const j = await panggil('/v2/charge', { method: 'POST', body: JSON.stringify(body) });
  if (String(j.status_code) !== '201') { console.error('Midtrans charge gagal:', j); throw new Gagal('Gagal membuat tagihan pembayaran. Coba lagi atau pilih metode lain.'); }
  if (metode === 'qris') {
    const img = (j.actions || []).find((a) => a.name === 'generate-qr-code')?.url || null;
    return { tipe: 'qris', qr_string: j.qr_string || null, qr_url: img, berakhir };
  }
  const va = j.permata_va_number || j.va_numbers?.[0]?.va_number;
  if (!va) { console.error('Midtrans tanpa nomor VA:', j); throw new Gagal('Nomor virtual account tidak diterima. Coba lagi.'); }
  return { tipe: 'va', bank: m.bank, va, berakhir };
}

// Status resmi dari Midtrans (dipakai webhook & polling, supaya tidak percaya mentah-mentah isi notifikasi).
// Hasil: 'lunas' | 'menunggu' | 'batal' | null (tidak diketahui)
export async function statusGateway(order) {
  if (!gatewayAktif()) return null;
  const j = await panggil(`/v2/${encodeURIComponent(order.kode)}/status`);
  if (String(j.status_code) === '404') return null;
  if (j.order_id !== order.kode) return null;
  const st = j.transaction_status;
  if (st === 'settlement' || (st === 'capture' && j.fraud_status === 'accept')) {
    if (Number(j.gross_amount) !== Number(order.total)) { console.error('Nominal tidak cocok', order.kode, j.gross_amount, order.total); return null; }
    return 'lunas';
  }
  if (st === 'pending') return 'menunggu';
  if (['expire', 'cancel', 'deny', 'failure'].includes(st)) return 'batal';
  return null;
}

export function tandaTanganSah(n) {
  if (!gatewayAktif()) return false;
  const h = createHash('sha512').update(String(n.order_id) + String(n.status_code) + String(n.gross_amount) + kunci()).digest('hex');
  return samaAman(h, String(n.signature_key || ''));
}
