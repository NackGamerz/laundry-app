// Menjalankan aplikasi di laptop outlet tanpa jendela terminal; keluaran ditulis ke logs/server.log.
// Hanya menerima koneksi dari laptop ini. Akses dari HP lewat Tailscale (docs/PANDUAN-LAPTOP-OUTLET.md).
import { createRequire } from "node:module";
import { ROOT, openLog } from "./lokal.mjs";

const log = openLog("server.log");
for (const stream of [process.stdout, process.stderr]) {
  stream.write = (chunk, encoding, callback) => {
    log(chunk);
    const done = typeof encoding === "function" ? encoding : callback;
    if (done) process.nextTick(done);
    return true;
  };
}
log(`\n=== ${new Date().toISOString()} mulai ===\n`);
process.on("exit", (code) => log(`=== ${new Date().toISOString()} berhenti (kode ${code}) ===\n`));

process.chdir(ROOT);
const require = createRequire(import.meta.url);
const next = require.resolve("next/dist/bin/next");
process.argv = [process.argv[0], next, "start", "-H", "127.0.0.1", "-p", process.env.PORT || "3000"];
require(next);
