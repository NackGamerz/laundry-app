#!/usr/bin/env bash
# Memasang atau memperbarui aplikasi di VPS Ubuntu. Aman dijalankan berulang kali.
#   bash deploy/pasang.sh                    alamat gratis dari IP, atau alamat yang sudah tersimpan
#   bash deploy/pasang.sh freshpol.my.id     memakai domain sendiri
. "$(dirname "$0")/umum.sh"

if ! docker compose version >/dev/null 2>&1; then
  echo "[1/4] Memasang Docker..."
  export DEBIAN_FRONTEND=noninteractive
  apt-get -o DPkg::Lock::Timeout=300 update -q
  apt-get -o DPkg::Lock::Timeout=300 install -y -q docker.io docker-compose-v2
else
  echo "[1/4] Docker sudah terpasang."
fi

# Membangun aplikasi butuh memori lebih dari 2 GB sesaat, jadi disiapkan swap.
if [ "$(free -m | awk '/^Mem|^Swap/ {s+=$2} END {print s}')" -lt 3500 ] && [ ! -e /swapfile ]; then
  echo "      Menambah swap 2 GB..."
  if fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile; then
    echo "/swapfile none swap sw 0 0" >> /etc/fstab
  else
    rm -f /swapfile
    echo "      Swap tidak bisa dibuat, lanjut tanpa swap."
  fi
fi

echo "[2/4] Menyiapkan pengaturan..."
lama=""
[ -f .env ] && lama=$(sed -n 's/^ALAMAT=//p' .env)
alamat=${1:-$lama}
if [ -z "$alamat" ]; then
  ip=$(ip -4 route get 1.1.1.1 | sed -n 's/.* src \([0-9.]*\).*/\1/p')
  case "$ip" in
    ""|10.*|192.168.*|172.1[6-9].*|172.2[0-9].*|172.3[01].*)
      gagal "IP publik tidak ketemu. Jalankan: bash deploy/pasang.sh IP-DENGAN-STRIP.sslip.io (contoh 103-1-2-3.sslip.io)" ;;
  esac
  alamat="${ip//./-}.sslip.io"
fi
[[ "$alamat" =~ ^[a-z0-9.-]+\.[a-z0-9-]+$ ]] || gagal "alamat '$alamat' tidak benar. Tulis domainnya saja, contoh: freshpol.my.id"

# Password database dan kunci login dibuat sekali di server ini, tidak pernah keluar dari sini.
if [ ! -f .env ]; then
  (umask 077; printf 'ALAMAT=%s\nDB_PASSWORD=%s\nSESSION_SECRET=%s\n' \
    "$alamat" "$(openssl rand -hex 24)" "$(openssl rand -hex 32)" > .env)
else
  sed -i "s/^ALAMAT=.*/ALAMAT=$alamat/" .env
fi

echo "[3/4] Membangun aplikasi (sekitar 5-10 menit untuk yang pertama)..."
docker compose build app
if [ -n "$(docker compose ps -aq db 2>/dev/null)" ]; then bash deploy/backup.sh; fi

echo "[4/4] Menyalakan aplikasi..."
docker compose up -d --wait || gagal "aplikasi tidak mau menyala. Kirim hasil: docker compose logs --tail 50"
docker image prune -f >/dev/null
docker builder prune -f --filter until=720h >/dev/null
docker compose restart caddy >/dev/null  # supaya perubahan Caddyfile ikut terbaca
# Server yang masih kosong diisi data awal, dan password bawaan langsung diganti.
if [ "$(docker compose exec -T db psql -X -U laundry -d laundry -tAc 'SELECT count(*) FROM "User"')" = 0 ]; then
  docker compose exec -T app npm run --silent db:seed
fi
docker compose exec -T app npx tsx prisma/amankan-password.ts

# Backup harian jam 21.30 WIB, setelah outlet tutup.
cat > /etc/cron.d/freshpol-backup <<CRON
30 14 * * * root bash $PWD/deploy/backup.sh >> /var/log/freshpol-backup.log 2>&1
CRON
if [ "$(date +%z)" != "+0000" ]; then
  jam=$(date -d "14:30 UTC" +"%M %H")
  sed -i "s/^30 14/$jam/" /etc/cron.d/freshpol-backup
fi

echo
echo "SELESAI. Buka: https://$alamat"
echo "Kalau browser belum bisa membukanya, tunggu 1-2 menit sampai sertifikat HTTPS jadi."
