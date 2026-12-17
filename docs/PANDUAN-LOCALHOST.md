# Mencoba aplikasi di komputer sendiri (Windows)

Panduan ini untuk mencoba aplikasi di laptop/PC, belum untuk dipakai di outlet.
Waktu yang dibutuhkan sekitar 20–30 menit, kebanyakan untuk mengunduh.

## 1. Pasang tiga program (sekali saja)

1. **Node.js** versi 22 LTS: https://nodejs.org → unduh "LTS" → pasang dengan pilihan bawaan.
2. **Git**: https://git-scm.com/download/win → pasang dengan pilihan bawaan.
3. **PostgreSQL** versi 16: https://www.postgresql.org/download/windows/ → "Download the installer".
   - Saat pemasangan, kamu diminta membuat **password untuk user `postgres`**. Catat password ini.
   - Port biarkan **5432**. Bagian "Stack Builder" di akhir boleh dilewati.

Setelah semuanya terpasang, tutup lalu buka lagi Command Prompt agar program baru dikenali.

> Sudah memakai Docker Desktop? Langkah 3 bisa diganti dengan menjalankan
> `docker compose -f docker-compose.dev.yml up -d` di folder proyek (setelah langkah 2),
> lalu di langkah 4 pakai `DATABASE_URL="postgresql://laundry:laundry_dev@localhost:5432/laundry"`.

## 2. Ambil kode dari GitHub

Buka **Command Prompt**, lalu ketik satu per satu:

```
cd %USERPROFILE%\Documents
git clone https://github.com/NackGamerz/laundry-app.git
cd laundry-app
```

Memakai **PowerShell** (tulisan `PS C:\...>` di awal baris)? Baris pertama ganti dengan
`cd $env:USERPROFILE\Documents`, dan di langkah 4 pakai `Copy-Item .env.example .env` sebagai ganti `copy`.

Karena repo-nya private, Git akan membuka jendela login GitHub. Login dengan akun GitHub-mu.

## 3. Pasang paket aplikasi

```
npm install
```

Tunggu sampai selesai (beberapa menit).

## 4. Buat file pengaturan `.env`

```
copy .env.example .env
notepad .env
```

Di Notepad, ubah dua baris menjadi seperti ini lalu simpan (Ctrl+S):

```
DATABASE_URL="postgresql://postgres:PASSWORD_POSTGRES_KAMU@localhost:5432/laundry"
SESSION_SECRET="ketik-huruf-dan-angka-acak-minimal-32-karakter-di-sini"
```

- Ganti `PASSWORD_POSTGRES_KAMU` dengan password yang dibuat di langkah 1.
- `SESSION_SECRET` boleh diisi ketikan acak apa saja, asal panjangnya minimal 32 karakter.

## 5. Siapkan database

```
npm run setup
```

Perintah ini membuat database `laundry`, semua tabelnya, akun awal, dan contoh layanan.
Kalau berhasil, muncul tulisan "Seed selesai".

## 6. Jalankan aplikasi

```
npm run dev
```

Buka browser ke **http://localhost:3000**.

Akun untuk mencoba:

| Username | Password | Role |
| --- | --- | --- |
| admin | admin123 | Admin |
| owner | owner123 | Owner |
| kasir1 | kasir123 | Kasir |

Password ini hanya untuk mencoba. Sebelum dipakai sungguhan, ganti lewat menu **Akun**.

Untuk berhenti, tekan **Ctrl+C** di Command Prompt. Untuk menjalankan lagi lain waktu cukup:

```
cd %USERPROFILE%\Documents\laundry-app
npm run dev
```

## Mencoba dari HP (opsional)

HP dan laptop harus di WiFi yang sama.

1. Di Command Prompt ketik `ipconfig`, catat **IPv4 Address** (misalnya `192.168.1.10`).
2. Jalankan aplikasi dengan `npm run dev -- -H 0.0.0.0`.
3. Di HP buka `http://192.168.1.10:3000`.
4. Jika tidak bisa dibuka, izinkan Node.js di Windows Firewall saat muncul pertanyaan.

## Kalau ada masalah

| Pesan | Penyebab dan solusi |
| --- | --- |
| `'git'`/`'npm' is not recognized` | Program belum terpasang atau Command Prompt belum dibuka ulang |
| `P1000: Authentication failed` | Password di `DATABASE_URL` salah; cek file `.env` |
| `P1001: Can't reach database server` | PostgreSQL belum berjalan; buka aplikasi "Services", nyalakan `postgresql-x64-16` |
| `SESSION_SECRET belum diatur` | Isi `SESSION_SECRET` di `.env` minimal 32 karakter |
| Port 3000 sudah dipakai | Jalankan `npm run dev -- -p 3001` lalu buka http://localhost:3001 |
| `is not a valid Win32 application` atau `Cannot find module '../lightningcss.win32-x64-msvc.node'` | File paket rusak atau tidak lengkap saat `npm install` (sering karena internet putus-putus atau antivirus). Lihat "Memasang ulang paket" di bawah |
| `Watchpack Error ... pagefile.sys` / `swapfile.sys` / `DumpStack.log.tmp` | Hanya peringatan, aman diabaikan |

### Memasang ulang paket

Pastikan memakai Node.js versi **64-bit**: ketik `node -p "process.arch"`, hasilnya harus `x64`.
Kalau hasilnya `ia32`, hapus Node.js lewat Settings > Apps lalu pasang ulang versi 64-bit dari nodejs.org.

Lalu di folder proyek (PowerShell):

```
Remove-Item -Recurse -Force node_modules
npm cache clean --force
npm ci
```

Di Command Prompt, baris pertama diganti `rmdir /s /q node_modules`.
Jika antivirus menampilkan peringatan saat pemasangan, izinkan folder proyek, lalu ulangi.
Pakai koneksi internet yang stabil (WiFi lebih baik daripada hotspot HP).
Jika masih gagal, pasang **Microsoft Visual C++ Redistributable (x64)** terbaru dari situs Microsoft, lalu ulangi `npm ci`.
