// Mengembalikan database dari file backup: npm run pulihkan -- "C:\...\freshpol-20260101-203000.dump"
// Seluruh isi database sekarang diganti isi backup. Kalau gagal di tengah jalan, database tidak berubah.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { loadEnv, runPg } from "./lokal.mjs";

try {
  loadEnv();
  const file = process.argv[2];
  if (!file || !fs.existsSync(file)) throw new Error("Tulis lokasi file backup yang benar setelah perintah.");
  runPg("pg_restore", ["--list", file]);

  console.log(`Semua data sekarang akan DIGANTI dengan isi ${path.basename(file)}.`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Ketik PULIHKAN untuk melanjutkan: ");
  rl.close();
  if (answer.trim() !== "PULIHKAN") throw new Error("Dibatalkan, data tidak berubah.");

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "freshpol-"));
  try {
    const body = path.join(dir, "isi.sql");
    const reset = path.join(dir, "kosongkan.sql");
    runPg("pg_restore", ["--no-owner", "--no-privileges", `--file=${body}`, file]);
    fs.writeFileSync(reset, "DROP SCHEMA public CASCADE;\nCREATE SCHEMA public;\n");
    runPg("psql", ["-X", "-q", "--single-transaction", "-v", "ON_ERROR_STOP=1", "-f", reset, "-f", body]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("Data berhasil dipulihkan.");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
