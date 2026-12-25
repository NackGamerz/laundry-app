// Backup database: npm run backup
// Disimpan di BACKUP_DIR, lalu disalin ke BACKUP_COPY_DIR (misalnya folder OneDrive) kalau diatur di .env.
import fs from "node:fs";
import path from "node:path";
import { backupDir, loadEnv, openLog, runPg } from "./lokal.mjs";

const KEEP = 60; // dua backup sehari, jadi sekitar 30 hari
const PATTERN = /^freshpol-\d{8}-\d{6}\.dump$/;

function prune(dir) {
  const files = fs.readdirSync(dir).filter((f) => PATTERN.test(f)).sort().reverse();
  for (const f of files.slice(KEEP)) fs.rmSync(path.join(dir, f));
}

const log = openLog("backup.log");
function say(text, error = false) {
  log(`${new Date().toISOString()} ${text}\n`);
  (error ? console.error : console.log)(text);
}

try {
  loadEnv();
  const dir = backupDir();
  fs.mkdirSync(dir, { recursive: true });

  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  const file = path.join(dir, `freshpol-${stamp}.dump`);

  // Nama sementara dulu, supaya backup yang terputus tidak dikira backup yang utuh.
  const tmp = `${file}.sementara`;
  try {
    runPg("pg_dump", ["--format=custom", "--no-owner", "--no-privileges", `--file=${tmp}`]);
    if (!runPg("pg_restore", ["--list", tmp]).includes("TABLE DATA public Order ")) {
      throw new Error("isi backup tidak lengkap (tabel order tidak ada)");
    }
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  prune(dir);
  say(`Backup berhasil: ${file} (${Math.ceil(fs.statSync(file).size / 1024)} KB)`);

  const copyDir = process.env.BACKUP_COPY_DIR;
  if (copyDir) {
    fs.mkdirSync(copyDir, { recursive: true });
    fs.copyFileSync(file, path.join(copyDir, path.basename(file)));
    prune(copyDir);
    say(`Salinan backup: ${copyDir}`);
  }
} catch (e) {
  say(`BACKUP GAGAL: ${e.message}`, true);
  process.exitCode = 1;
}
