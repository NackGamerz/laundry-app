# FreshPol Laundry

Aplikasi kasir dan akuntansi untuk satu outlet laundry, dipasang di VPS pribadi.
Satu aplikasi web (bisa di-install sebagai PWA) dengan tiga role: **kasir**, **owner**, dan **admin**.
Semua data tersimpan langsung di server (PostgreSQL).

Rancangan lengkap: lihat dokumen "Rancangan teknis aplikasi laundry".

## Status

Tahap 1 (fondasi) selesai:

- Login dengan kunci sementara setelah 5 kali salah password
- Role kasir / owner / admin, dicek di server
- Layanan dan harga (owner dan admin bisa ubah; kasir melihat daftar harga)
- Data pelanggan (tambah, ubah, cari nama/nomor HP)
- Pengguna (admin): tambah, ubah role, nonaktifkan, reset password
- Pengaturan outlet dan nota (58 / 80 mm)
- Ganti password sendiri
- Log aktivitas untuk setiap perubahan data

Tahap 2 (order dan kasir) selesai:

- Buka/tutup kas shift dengan hitung selisih kas (kasir wajib buka shift sebelum bertransaksi)
- Order baru: cari atau tambah pelanggan, beberapa layanan, catatan, DP/lunas (tunai, QRIS, transfer)
- Daftar order dengan filter (dalam proses, siap diambil, belum lunas, dll.) dan pencarian
- Ubah status cucian; cucian hanya bisa diserahkan setelah lunas
- Nota cetak 58/80 mm dan nota/pemberitahuan lewat WhatsApp
- Pembatalan: kasir mengajukan, owner menyetujui; uang yang sudah dibayar dicatat dikembalikan
- Jurnal otomatis untuk order, pembayaran, pembatalan, dan selisih kas

Tahap 3 (pengeluaran dan laporan) selesai:

- Pengeluaran per kategori; kasir mencatat kas kecil tunai dari laci, owner semua metode dan bisa tanggal mundur atau membatalkan
- Setoran modal dan prive owner
- Laporan (owner): laba rugi, arus kas, neraca, piutang pelanggan, penjualan harian
- Unduh jurnal umum ke CSV (langsung terbuka di Excel)
- Laporan PDF: per laporan atau semua laporan sekaligus (A4, dengan logo), lewat "Simpan sebagai PDF" di jendela cetak
- Log aktivitas untuk owner dan admin

Saat pertama memakai aplikasi, catat uang yang sudah ada di laci dan rekening usaha sebagai **setoran modal** (menu Pengeluaran) agar saldo kas di laporan benar.

Tampilan: tema warna dan logo FreshPol, menu samping di PC, menu bawah di HP, ikon aplikasi untuk dipasang di layar utama HP, dan logo hitam-putih di nota thermal.

Tahap 4 (VPS): `docker-compose.yml` dan skrip di `deploy/` memasang aplikasi, PostgreSQL 18, HTTPS otomatis, dan backup harian. Panduan memindahkan aplikasi dan data dari laptop: [docs/PANDUAN-VPS.md](docs/PANDUAN-VPS.md).

## Menjalankan di komputer sendiri

Panduan langkah demi langkah untuk Windows: [docs/PANDUAN-LOCALHOST.md](docs/PANDUAN-LOCALHOST.md).

Kebutuhan: Node.js 22 dan PostgreSQL 16.

```bash
cp .env.example .env        # isi DATABASE_URL dan SESSION_SECRET
npm install
npx prisma migrate deploy   # membuat tabel
npm run db:seed             # akun default, daftar akun, contoh layanan
npm run dev                 # buka http://localhost:3000
```

Akun awal dari seed: `admin`, `owner`, `kasir1`. Password default ada di `prisma/seed.ts`
(atau atur lewat `SEED_ADMIN_PASSWORD`, `SEED_OWNER_PASSWORD`, `SEED_KASIR_PASSWORD` sebelum seed).
**Ganti semua password default segera setelah login pertama.**

Daftar harga FreshPol sudah terpasang dari seed (`prisma/harga-freshpol.ts`). Database lama yang masih berisi layanan contoh: jalankan `npm run harga:freshpol`. Ubah harga kapan saja di menu Layanan.

## Struktur

- `prisma/schema.prisma` — skema database (uang dalam rupiah bulat, transaksi tidak dihapus)
- `src/lib/auth.ts` — `requireUser([...roles])`, dipakai di setiap halaman dan aksi
- `src/app/(app)/` — halaman setelah login
- `src/app/login/` — login dan logout
