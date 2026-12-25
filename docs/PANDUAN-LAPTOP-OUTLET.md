# Laptop outlet sebagai server (masa uji coba)

Setelah langkah ini, aplikasi menyala sendiri setiap laptop dinyalakan, tanpa perlu `npm run dev`,
dan data dibackup setiap hari pukul 14.00 dan 20.30.

## 1. Persiapan

Kerjakan di laptop yang akan dipakai kasir.

- **Laptop belum pernah dipasangi aplikasi:** ikuti langkah 1, 2, dan 4 di [PANDUAN-LOCALHOST.md](PANDUAN-LOCALHOST.md), lalu kembali ke sini.
- **Aplikasi sudah pernah jalan di laptop ini:** tutup dulu jendela `npm run dev` dengan **Ctrl+C**.

## 2. Pasang

Klik kanan **PowerShell**, pilih **Run as administrator**. Jalankan satu per satu
(sesuaikan baris pertama kalau folder aplikasinya di tempat lain):

```
cd C:\Users\Administrator\laundry-app
git pull
powershell -ExecutionPolicy Bypass -File scripts\windows\pasang.ps1
```

Tunggu sampai muncul tulisan hijau **SELESAI**. Setelah itu buka aplikasi lewat ikon **FreshPol** di desktop.

Skrip ini juga mengatur laptop supaya tidak tidur (sleep) selama dicas.

**Cek sekali:** restart laptop, tunggu sekitar satu menit, lalu buka ikon FreshPol. Aplikasi harus langsung terbuka.

## 3. Sebelum mulai mencatat transaksi sungguhan

1. **Ganti semua password bawaan** (admin, owner, kasir1) lewat menu **Akun**.
2. Kalau data percobaan masih ada dan ingin mulai dari kosong, jalankan dua perintah ini.
   Yang kedua **menghapus semua data** (order, pelanggan, pengguna, pengaturan) dan mengembalikan password bawaan:

   ```
   npm run backup
   npx prisma migrate reset
   ```

3. Catat uang di laci dan rekening sebagai **setoran modal** di menu Pengeluaran.

## 4. Backup

- Letaknya di folder `FreshPol-Backup`, di sebelah folder aplikasi (misalnya `C:\Users\Administrator\FreshPol-Backup`). 60 backup terakhir disimpan, kira-kira 30 hari.
- Kalau laptop mati pada jam backup, backup jalan setelah laptop dinyalakan lagi.
- Backup kapan saja: `npm run backup`.
- Seminggu sekali, buka foldernya dan pastikan ada file baru. Kalau tidak ada, lihat `logs\backup.log`.

**Simpan salinan di luar laptop.** Kalau laptop rusak atau hilang, backup di dalamnya ikut hilang.
Cara termudah memakai OneDrive bawaan Windows (pastikan sudah login). Buka `.env` dengan `notepad .env`,
lalu tambahkan baris ini, pakai tanda kutip satu:

```
BACKUP_COPY_DIR='C:\Users\Administrator\OneDrive\FreshPol-Backup'
```

Jalankan `npm run backup`, lalu pastikan filenya muncul di onedrive.com. File backup berisi nama dan nomor HP pelanggan, jadi jangan dibagikan.

### Mengembalikan data dari backup

Semua data sekarang akan diganti isi backup:

```
npm run backup
npm run pulihkan -- "C:\Users\Administrator\FreshPol-Backup\NAMA-FILE.dump"
```

## 5. Memperbarui aplikasi

Di PowerShell (Run as administrator), saat outlet sepi karena aplikasi berhenti beberapa menit:

```
cd C:\Users\Administrator\laundry-app
powershell -ExecutionPolicy Bypass -File scripts\windows\perbarui.ps1
```

Data dibackup dulu. Kalau pemasangan gagal, aplikasi kembali ke versi lama.

## 6. Membuka laporan dari HP (opsional)

Aplikasi hanya bisa dibuka dari laptop itu sendiri. Supaya Pak Ebit bisa membukanya dari HP di mana saja,
pakai **Cloudflare Tunnel** (gratis). Syaratnya punya satu domain; `.my.id` yang murah sudah cukup, dan bisa dipakai lagi saat pindah ke VPS.

> Alamatnya bisa dibuka siapa saja di internet, jadi langkah 3 (ganti password) wajib selesai dulu. Pakai password yang panjang untuk owner dan admin.

1. Beli domain, lalu daftar akun gratis di https://dash.cloudflare.com dan tambahkan domain itu (paket **Free**).
2. Ganti **nameserver** domain di tempat membelinya dengan dua nameserver dari Cloudflare. Tunggu sampai statusnya **Active**.
3. Di Cloudflare buka **Networking > Tunnels > Create Tunnel**, beri nama `freshpol`, pilih **Windows**, lalu jalankan perintah yang ditampilkan di PowerShell (Run as administrator). Perintah itu berisi kunci rahasia, jangan dibagikan.
4. Setelah statusnya **Healthy**, buka tunnel itu, **Routes > Add route > Published application**. Isi subdomain `app`, pilih domainnya, dan isi Service URL `http://localhost:3000`.
5. Dari HP, matikan WiFi lalu buka `https://app.NAMA-DOMAIN`. Pilih **Tambahkan ke layar utama** supaya tampil seperti aplikasi.

Kalau laptop mati atau tidak ada internet, aplikasi tidak bisa dibuka dari HP. Kasir di laptop tetap bisa bekerja tanpa internet.

Tailscale tidak dipakai karena paket gratisnya hanya untuk pemakaian non-komersial.

## Kalau ada masalah

| Masalah | Solusi |
| --- | --- |
| `Port 3000 masih dipakai program lain` | Tutup jendela `npm run dev` dengan Ctrl+C, lalu ulangi |
| Ikon FreshPol tidak membuka aplikasi | Tunggu 5 menit (aplikasi dinyalakan ulang otomatis). Kalau masih gagal, lihat `logs\server.log` |
| `BACKUP GAGAL` | Lihat `logs\backup.log`; biasanya PostgreSQL mati atau password di `.env` salah |
| Ingin berhenti memakai laptop sebagai server | `powershell -ExecutionPolicy Bypass -File scripts\windows\lepas.ps1` (data tidak dihapus) |
