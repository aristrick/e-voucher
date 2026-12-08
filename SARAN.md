# Saran pengembangan Gotik

Urut dari yang paling penting sebelum dibuka untuk publik.

## Wajib sebelum go-live
1. **Uji Midtrans sandbox, lalu produksi.** Jalur Midtrans belum pernah dicoba dengan kunci sungguhan. Uji QRIS, tiap bank VA, pembayaran telat, dan pembatalan. Aktifkan akun produksi Midtrans (butuh dokumen usaha).
2. **Uji Supabase sungguhan.** Jalur Supabase (termasuk bucket privat `gotik-kyc`) belum pernah dijalankan ke project asli. Cek unggah KTP dan tampilan foto di panel admin.
3. **Kebijakan Privasi + Syarat & Ketentuan.** Kamu mengumpulkan KTP, NIK, dan rekening: ini data pribadi yang diatur UU PDP. Perlu halaman kebijakan, tujuan, lama penyimpanan, dan cara sineas minta data dihapus. Tambahkan juga syarat refund dan kewajiban sineas.
4. **Perjanjian dengan sineas.** Persentase bagi hasil, jadwal pencairan, tanggung jawab izin pemutaran/hak cipta, dan sanksi bila film bermasalah. Sistem sekarang hanya mencatat rekening, belum menghitung bagi hasil.
5. **Pembatasan percobaan masuk (rate limit) dan lupa sandi.** Sekarang login bisa ditebak berulang, dan pengguna yang lupa sandi tidak punya jalan keluar.
6. **Backup database** (Supabase) dan akses admin dengan verifikasi dua langkah.

## Keamanan data verifikasi
- Batasi siapa yang boleh jadi admin; semua akses admin ke foto KTP sebaiknya dicatat (siapa, kapan).
- Hapus foto KTP otomatis setelah periode tertentu (mis. 90 hari setelah film selesai tayang dan dana cair).
- Enkripsi kolom NIK dan nomor rekening di level aplikasi, bukan hanya enkripsi bawaan disk database.
- Pertimbangkan verifikasi KTP otomatis (layanan e-KYC seperti Verihubs/Privy/Vida) agar admin tidak memeriksa foto manual.
- Minta swafoto sambil memegang KTP bila ada risiko pemalsuan identitas.

## Uang dan pencairan
- **Halaman Pencairan di admin**: per film, total tiket lunas dikurangi biaya layanan/payment gateway, lalu tandai "sudah ditransfer" beserta tanggal dan bukti transfer.
- **Laporan bagi hasil untuk sineas** (ekspor CSV/PDF) dan notifikasi saat dana ditransfer.
- Biaya layanan Rp2.500 sekarang tetap per transaksi. Pertimbangkan persentase atau dibebankan ke pembeli secara transparan, dan perhitungkan biaya Midtrans (VA dan QRIS punya tarif berbeda).
- Tombol refund dari panel admin yang memanggil API refund Midtrans, supaya tidak manual lewat dashboard.
- Atur kebijakan refund jika acara dibatalkan sineas.

## Pengalaman penonton
- **Kirim e-tiket ke email dan WhatsApp** setelah lunas, serta pengingat H-1 sebelum acara.
- **Pemindai QR lewat kamera** di halaman check-in (sekarang masih ketik kode), idealnya bisa offline-friendly.
- Tombol "Tambah ke kalender" dan "Buka di Google Maps" di halaman film dan e-tiket.
- Pencarian dan filter di katalog (kota, tanggal, jenis, harga).
- Tiket yang bisa dipindahtangankan atau transfer nama, dan batas pembelian per akun untuk mencegah calo.
- Halaman publik profil sineas dan galeri foto/backstage untuk meyakinkan pembeli.
- Ulasan setelah menonton (hanya pemilik tiket yang sudah check-in).

## Pengalaman sineas
- Edit jadwal tambahan sendiri (sekarang harus lewat admin) dan unggah poster langsung ke penyimpanan, bukan tempel tautan.
- Perbarui data verifikasi tanpa mengunggah ulang foto bila produser sama.
- Dasbor penjualan per jadwal, grafik, dan unduh daftar penonton untuk acara mereka.
- Notifikasi status pengajuan (disetujui/ditolak) lewat email atau WhatsApp.

## Teknis
- Semua fungsi saat ini membaca seluruh tabel (`semua(...)`) lalu menyaring di memori. Aman untuk ratusan pesanan, tetapi akan melambat saat ribuan. Pindahkan ke query terfilter di Supabase.
- Pembatalan pesanan kedaluwarsa kini dilakukan saat ada yang mengakses (lazy). Tambahkan cron (Vercel Cron) tiap beberapa menit supaya kursi lebih cepat terbuka.
- Pindahkan foto poster ke penyimpanan sendiri (Supabase Storage publik) dengan pengecilan ukuran, supaya tidak bergantung pada tautan luar.
- Tambahkan pemantauan error (Sentry) dan log audit untuk aksi admin.
- Tes otomatis untuk alur pesan -> bayar -> tiket, karena ini jalur yang menyangkut uang.
- SEO dan tampilan saat dibagikan: judul/deskripsi/gambar Open Graph per film agar tautan film enak dibagikan di WhatsApp dan Instagram.
- Aksesibilitas: periksa kontras dan label formulir terutama pada halaman bayar dan unggah KTP.
