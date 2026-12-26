#!/usr/bin/env bash
# Mengganti seluruh data di VPS dengan isi file backup, misalnya data dari laptop.
#   bash deploy/pulihkan.sh /root/freshpol.dump
. "$(dirname "$0")/umum.sh"
file=${1:-}
[ -f "$file" ] || gagal "file '$file' tidak ada. Contoh: bash deploy/pulihkan.sh /root/freshpol.dump"
db_siap
pg() { docker compose exec -T db "$@"; }
pg pg_restore --list < "$file" | grep -q "TABLE DATA public Order " || gagal "file ini bukan backup aplikasi laundry."

# Seluruh isi file dibaca dulu, supaya file yang rusak ketahuan sebelum data di VPS disentuh.
sql=$(mktemp); trap 'rm -f "$sql"' EXIT
echo "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" > "$sql"
pg pg_restore --no-owner --no-privileges -f - < "$file" >> "$sql" || gagal "file backup rusak. Salin ulang dari laptop."

echo "Semua data di VPS akan DIGANTI dengan isi $(basename "$file")."
read -rp "Ketik PULIHKAN untuk melanjutkan: " jawab
[ "$jawab" = PULIHKAN ] || gagal "dibatalkan, data tidak berubah."

bash deploy/backup.sh
docker compose stop app
# Satu transaksi: kalau gagal di tengah jalan, data lama tetap utuh.
if ! pg psql -X -q -U laundry -d laundry --single-transaction -v ON_ERROR_STOP=1 < "$sql" >/dev/null; then
  docker compose up -d --wait app
  gagal "data tidak bisa dipulihkan. Data lama di VPS tidak berubah."
fi
docker compose up -d --wait app || gagal "aplikasi tidak mau menyala. Kirim hasil: docker compose logs --tail 50 app"
docker compose exec -T app npx tsx prisma/amankan-password.ts

echo "Data berhasil dipindahkan. Jumlah data sekarang:"
pg psql -X -U laundry -d laundry -c 'SELECT (SELECT count(*) FROM "Order") AS "order", (SELECT count(*) FROM "Customer") AS pelanggan, (SELECT count(*) FROM "Payment") AS pembayaran, (SELECT count(*) FROM "User") AS pengguna;'
