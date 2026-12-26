#!/usr/bin/env bash
# Backup database ke /root/freshpol-backup, disimpan 30 file terakhir. Jalan otomatis tiap malam.
. "$(dirname "$0")/umum.sh"
db_siap
mkdir -p -m 700 "$BACKUP_DIR"
file="$BACKUP_DIR/freshpol-$(TZ=Asia/Jakarta date +%Y%m%d-%H%M%S).dump"
# Nama sementara dulu, supaya backup yang terputus tidak dikira backup yang utuh.
trap 'rm -f "$file.sementara"' EXIT
docker compose exec -T db pg_dump -U laundry -d laundry -Fc --no-owner --no-privileges > "$file.sementara"
docker compose exec -T db pg_restore --list < "$file.sementara" | grep -q "TABLE DATA public Order " \
  || gagal "isi backup tidak lengkap."
mv "$file.sementara" "$file"
cp "$file" "$BACKUP_DIR/terbaru.dump"
ls -1 "$BACKUP_DIR"/freshpol-*.dump | sort -r | tail -n +31 | xargs -r rm -f
echo "Backup berhasil: $file"
