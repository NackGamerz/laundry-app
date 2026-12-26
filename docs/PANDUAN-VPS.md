# Memindahkan aplikasi dari laptop ke VPS

Hasil akhirnya: aplikasi dan semua datanya ada di VPS, bisa dibuka dari laptop kasir dan HP owner lewat alamat `https://...`.
Waktu yang dibutuhkan sekitar 30-45 menit. Jalankan perintah satu per satu, tunggu selesai baru lanjut.

- Tulisan **[Laptop]** artinya diketik di PowerShell di laptop.
- Tulisan **[VPS]** artinya diketik di jendela yang sudah masuk ke VPS.
- Ganti `IP-VPS` dengan IP milikmu, dan `freshpol.my.id` dengan domainmu.
- Data di laptop tidak dihapus oleh langkah mana pun di sini.

## 1. Cari IP dan coba masuk ke VPS

1. Buka https://my.domainesia.com, pilih **My Services**, lalu klik VPS-nya. IP ada di bagian **IP Address** (yang bentuknya seperti `103.1.2.3`).
2. **[Laptop]** Masuk ke VPS:

```
ssh root@IP-VPS
```

Kalau ditanya `Are you sure you want to continue connecting`, ketik `yes`. Lalu ketik password VPS. Huruf password memang tidak terlihat saat diketik.

3. **[VPS]** Cek versi Ubuntu, harus 22.04 atau 24.04:

```
lsb_release -d
```

4. **[VPS]** Keluar lagi:

```
exit
```

## 2. Arahkan domain ke VPS (lewati kalau belum punya domain)

1. Di MyDomaiNesia, buka **My Domains**, pilih domainnya.
2. Di menu **Manage**, klik **DNS Management**.
3. Hapus A record lama untuk `@` kalau ada, lalu tambah record baru: Host Name `@`, Record Type **A**, dan isi alamatnya dengan IP VPS. Simpan.
4. Tunggu beberapa menit sampai beberapa jam. **[Laptop]** Cek dengan perintah ini. Kalau yang muncul sudah IP VPS-mu, lanjut:

```
nslookup freshpol.my.id
```

Belum punya domain? Lanjut saja. Aplikasi akan memakai alamat gratis seperti `https://103-1-2-3.sslip.io`, dan domain bisa menyusul.

## 3. Kemas aplikasi dan data di laptop

Pastikan tidak ada yang sedang mengisi data di aplikasi laptop. **[Laptop]**

```
cd C:\Users\Administrator\laundry-app
git pull
git -c core.autocrlf=false archive --format=tar.gz -o ..\freshpol-app.tar.gz HEAD
cd C:\Users\Administrator
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -U postgres -d laundry -Fc --no-owner --no-privileges -f freshpol.dump
```

Perintah terakhir meminta password PostgreSQL laptop. Setelah itu kirim kedua file ke VPS (diminta password VPS):

```
scp freshpol-app.tar.gz freshpol.dump root@IP-VPS:/root/
```

## 4. Pasang aplikasi di VPS

**[Laptop]** Masuk lagi:

```
ssh root@IP-VPS
```

**[VPS]**

```
mkdir -p /root/laundry-app
tar xzf /root/freshpol-app.tar.gz -C /root/laundry-app
cd /root/laundry-app
```

Lalu pilih salah satu:

- Pakai domain: `bash deploy/pasang.sh freshpol.my.id`
- Belum punya domain: `bash deploy/pasang.sh`

Tunggu sampai muncul tulisan `SELESAI`. Password yang tampil di sini belum perlu dicatat kalau kamu lanjut ke langkah 5.

## 5. Pindahkan data dari laptop

**[VPS]**

```
bash deploy/pulihkan.sh /root/freshpol.dump
```

Ketik `PULIHKAN` saat diminta. Di akhir muncul jumlah order dan pelanggan. Cocokkan dengan yang ada di laptop.

Akun yang masih memakai password bawaan (`admin123`, `owner123`, `kasir123`) otomatis diberi **password baru yang hanya ditampilkan sekali. Catat.** Akun yang passwordnya sudah pernah kamu ganti tidak berubah.

Kalau mau mulai dari data kosong, lewati langkah ini dan catat password dari langkah 4.

## 6. Cek, lalu pindah pemakaian

1. Buka alamat yang tampil di akhir langkah 4, dari laptop dan dari HP.
2. Login, lalu cek daftar order, pelanggan, dan laporan.
3. Mulai sekarang **isi data hanya di alamat baru**. Data yang diisi di `localhost` tidak ikut pindah.
4. Hapus file data yang tersisa di VPS: **[VPS]** `rm /root/freshpol.dump`

## Setelah terpasang

**Backup.** VPS membuat backup sendiri setiap malam jam 21.30 WIB dan menyimpan 30 yang terakhir. Backup itu ada di VPS yang sama, jadi salin ke laptop seminggu sekali. **[Laptop]**

```
scp root@IP-VPS:/root/freshpol-backup/terbaru.dump C:\Users\Administrator\
```

**Memasang versi baru.** **[Laptop]**

```
cd C:\Users\Administrator\laundry-app
git pull
git -c core.autocrlf=false archive --format=tar.gz -o ..\freshpol-app.tar.gz HEAD
scp ..\freshpol-app.tar.gz root@IP-VPS:/root/
ssh root@IP-VPS
```

**[VPS]**

```
tar xzf /root/freshpol-app.tar.gz -C /root/laundry-app --recursive-unlink
cd /root/laundry-app
bash deploy/pasang.sh
```

Data tidak berubah, dan backup dibuat dulu sebelum versi baru menyala.

**Mengganti alamat gratis ke domain.** Kerjakan langkah 2, lalu **[VPS]** `cd /root/laundry-app` dan `bash deploy/pasang.sh freshpol.my.id`.

## Kalau ada masalah

| Yang muncul | Artinya dan solusinya |
| --- | --- |
| `Permission denied, please try again` | Password VPS salah. Password bisa diganti dari halaman VPS di MyDomaiNesia |
| `Connection timed out` saat `ssh` | IP salah atau VPS mati. Cek statusnya di MyDomaiNesia |
| `pg_dump: ... password authentication failed` | Password PostgreSQL laptop salah. Lihat di file `.env`, baris `DATABASE_URL` |
| `database "laundry" does not exist` | Nama database di `.env` berbeda. Ganti `laundry` setelah `-d` dengan nama itu |
| Browser bilang tidak aman atau tidak bisa dibuka | Domain belum mengarah ke VPS, atau sertifikat belum jadi. Tunggu beberapa menit, lalu cek langkah 2 |
| `GAGAL: ...` | Kirim tulisan itu dan beberapa baris di atasnya. Jangan kirim password |
