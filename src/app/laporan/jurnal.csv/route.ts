import { NextResponse } from "next/server";
import { getCurrentUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parsePeriod } from "@/lib/reports";

// Jurnal umum dalam CSV (pemisah titik koma agar langsung terbaca di Excel berbahasa Indonesia).
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !hasRole(user, ["OWNER"])) return new NextResponse("Tidak diizinkan", { status: 403 });
  const url = new URL(req.url);
  const { period, fromStr, toStr } = parsePeriod(url.searchParams.get("dari") ?? undefined, url.searchParams.get("sampai") ?? undefined);
  const entries = await prisma.journalEntry.findMany({
    where: { date: { gte: period.from, lt: period.to } },
    include: { lines: { include: { account: true } } },
    orderBy: [{ date: "asc" }, { id: "asc" }],
  });
  const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
  const rows = [["Tanggal", "No. jurnal", "Referensi", "Keterangan", "Kode akun", "Nama akun", "Debit", "Kredit"].map(esc).join(";")];
  for (const e of entries) {
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(e.date);
    for (const l of e.lines) rows.push([date, e.id, e.reference, e.memo, l.account.code, l.account.name, l.debit, l.credit].map(esc).join(";"));
  }
  return new NextResponse("\uFEFF" + rows.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="jurnal_${fromStr}_${toStr}.csv"`,
    },
  });
}
