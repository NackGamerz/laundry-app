# Fungsi bersama untuk skrip di folder ini.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
BACKUP_DIR=/root/freshpol-backup

gagal() { echo "GAGAL: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || gagal "jalankan sebagai root."

db_siap() {
  docker compose up -d --wait db >/dev/null 2>&1 || gagal "database tidak mau menyala. Kirim hasil: docker compose logs db"
}
