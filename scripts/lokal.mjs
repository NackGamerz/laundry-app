// Fungsi bersama untuk skrip server lokal (laptop outlet): .env, alat PostgreSQL, dan log.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function loadEnv() {
  const file = path.join(ROOT, ".env");
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

// Folder backup bawaan ada di sebelah folder aplikasi, supaya tidak ikut terhapus bersama aplikasi.
export function backupDir() {
  return process.env.BACKUP_DIR || path.resolve(ROOT, "..", "FreshPol-Backup");
}

function dbUrl() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur di file .env");
  return new URL(process.env.DATABASE_URL);
}

// Password dikirim lewat environment, bukan argumen, supaya tidak terlihat di daftar proses.
function pgEnv() {
  const u = dbUrl();
  return {
    ...process.env,
    PGHOST: u.hostname,
    PGPORT: u.port || "5432",
    PGUSER: decodeURIComponent(u.username),
    PGPASSWORD: decodeURIComponent(u.password),
    PGDATABASE: decodeURIComponent(u.pathname.slice(1)),
    PGCLIENTENCODING: "UTF8",
  };
}

// Di Windows, pg_dump biasanya tidak ada di PATH; pakai versi PostgreSQL terbaru yang terpasang.
function pgTool(name) {
  if (process.env.PG_BIN) return path.join(process.env.PG_BIN, name);
  if (process.platform !== "win32") return name;
  const base = path.join(process.env.ProgramFiles || "C:\\Program Files", "PostgreSQL");
  const versions = fs.existsSync(base) ? fs.readdirSync(base).sort((a, b) => parseFloat(b) - parseFloat(a)) : [];
  for (const v of versions) {
    const exe = path.join(base, v, "bin", `${name}.exe`);
    if (fs.existsSync(exe)) return exe;
  }
  return `${name}.exe`;
}

export function runPg(name, args) {
  const r = spawnSync(pgTool(name), args, { env: pgEnv(), encoding: "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`${name} tidak bisa dijalankan: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${name} gagal: ${r.stderr.trim()}`);
  return r.stdout;
}

export function openLog(name) {
  const dir = path.join(ROOT, "logs");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  if (fs.existsSync(file) && fs.statSync(file).size > 5 * 1024 * 1024) {
    fs.rmSync(`${file}.lama`, { force: true });
    fs.renameSync(file, `${file}.lama`);
  }
  return (text) => fs.appendFileSync(file, text);
}
