// Semua tanggal ditampilkan dan dihitung dalam waktu Indonesia Barat, apa pun zona waktu server.
export const TZ = "Asia/Jakarta";

export function ymd(d: Date = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return p; // 2026-12-18
}

/** Awal hari (00:00 WIB) untuk tanggal d, sebagai Date UTC. */
export function startOfDayWIB(d: Date = new Date()) {
  return new Date(`${ymd(d)}T00:00:00+07:00`);
}

export function fmtDateTime(d: Date) {
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" }).format(d);
}

export function fmtDate(d: Date) {
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, dateStyle: "medium" }).format(d);
}
