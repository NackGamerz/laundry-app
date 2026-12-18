// Perhitungan laporan keuangan dari jurnal. Semua angka dalam rupiah bulat.
import type { AccountType } from "@prisma/client";
import { prisma } from "./db";
import { ACC } from "./ledger";

export type Period = { from: Date; to: Date }; // to = eksklusif (awal hari setelah tanggal akhir)

export function parsePeriod(fromStr?: string, toStr?: string): { period: Period; fromStr: string; toStr: string } {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const f = valid(fromStr) ?? `${today.slice(0, 8)}01`;
  const t = valid(toStr) ?? today;
  const from = new Date(`${f}T00:00:00+07:00`);
  const to = new Date(new Date(`${t}T00:00:00+07:00`).getTime() + 86_400_000);
  return { period: { from, to }, fromStr: f, toStr: t };
}

type Bal = { id: number; code: string; name: string; type: AccountType; debit: number; credit: number };

async function balances(where: { gte?: Date; lt: Date }): Promise<Bal[]> {
  const [accounts, sums] = await Promise.all([
    prisma.account.findMany({ orderBy: { code: "asc" } }),
    prisma.journalLine.groupBy({ by: ["accountId"], where: { entry: { date: where } }, _sum: { debit: true, credit: true } }),
  ]);
  return accounts.map((a) => {
    const s = sums.find((x) => x.accountId === a.id);
    return { id: a.id, code: a.code, name: a.name, type: a.type, debit: s?._sum.debit ?? 0, credit: s?._sum.credit ?? 0 };
  });
}

const normal = (b: Bal) => (b.type === "ASET" || b.type === "BEBAN" ? b.debit - b.credit : b.credit - b.debit);

export async function profitAndLoss(p: Period) {
  const bs = await balances({ gte: p.from, lt: p.to });
  const revenue = bs.filter((b) => b.type === "PENDAPATAN").map((b) => ({ name: b.name, amount: normal(b) })).filter((x) => x.amount !== 0);
  const expenses = bs.filter((b) => b.type === "BEBAN").map((b) => ({ name: b.name, amount: normal(b) })).filter((x) => x.amount !== 0);
  const totalRevenue = revenue.reduce((a, x) => a + x.amount, 0);
  const totalExpense = expenses.reduce((a, x) => a + x.amount, 0);
  return { revenue, expenses, totalRevenue, totalExpense, net: totalRevenue - totalExpense };
}

export async function balanceSheet(asOf: Date) {
  const bs = await balances({ lt: asOf });
  const pick = (t: AccountType) => bs.filter((b) => b.type === t).map((b) => ({ code: b.code, name: b.name, amount: normal(b) })).filter((x) => x.amount !== 0);
  const assets = pick("ASET");
  const liabilities = pick("KEWAJIBAN");
  // Prive mengurangi modal, jadi ditampilkan negatif di bagian modal.
  const equity = pick("MODAL");
  const earnings =
    bs.filter((b) => b.type === "PENDAPATAN").reduce((a, b) => a + normal(b), 0) -
    bs.filter((b) => b.type === "BEBAN").reduce((a, b) => a + normal(b), 0);
  const sum = (xs: { amount: number }[]) => xs.reduce((a, x) => a + x.amount, 0);
  const totalAssets = sum(assets);
  const totalLiabEq = sum(liabilities) + sum(equity) + earnings;
  return { assets, liabilities, equity, earnings, totalAssets, totalLiabEq, balanced: totalAssets === totalLiabEq };
}

/** Arus kas (Kas + Bank): saldo awal, masuk dan keluar per kategori lawan akun, saldo akhir. */
export async function cashFlow(p: Period) {
  const cashAccs = await prisma.account.findMany({ where: { code: { in: [ACC.KAS, ACC.BANK] } } });
  const cashIds = cashAccs.map((a) => a.id);
  const opening = await prisma.journalLine.aggregate({
    where: { accountId: { in: cashIds }, entry: { date: { lt: p.from } } },
    _sum: { debit: true, credit: true },
  });
  const entries = await prisma.journalEntry.findMany({
    where: { date: { gte: p.from, lt: p.to }, lines: { some: { accountId: { in: cashIds } } } },
    include: { lines: { include: { account: true } } },
  });

  const inflow = new Map<string, number>();
  const outflow = new Map<string, number>();
  for (const e of entries) {
    const delta = e.lines.filter((l) => cashIds.includes(l.accountId)).reduce((a, l) => a + l.debit - l.credit, 0);
    if (delta === 0) continue; // perpindahan kas ↔ bank
    const other = e.lines.find((l) => !cashIds.includes(l.accountId))?.account;
    let label = other?.name ?? "Lainnya";
    if (other?.code === ACC.PIUTANG) label = delta > 0 ? "Pembayaran dari pelanggan" : "Pengembalian dana ke pelanggan";
    const m = delta > 0 ? inflow : outflow;
    m.set(label, (m.get(label) ?? 0) + Math.abs(delta));
  }
  const toList = (m: Map<string, number>) => [...m].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);
  const openingBal = (opening._sum.debit ?? 0) - (opening._sum.credit ?? 0);
  const totalIn = [...inflow.values()].reduce((a, x) => a + x, 0);
  const totalOut = [...outflow.values()].reduce((a, x) => a + x, 0);
  return { opening: openingBal, inflow: toList(inflow), outflow: toList(outflow), totalIn, totalOut, closing: openingBal + totalIn - totalOut };
}

export async function receivables() {
  const orders = await prisma.order.findMany({
    where: { status: { not: "DIBATALKAN" }, paid: { lt: prisma.order.fields.total } },
    include: { customer: { select: { name: true, phone: true } } },
    orderBy: { receivedAt: "asc" },
  });
  return orders.map((o) => ({ ...o, outstanding: o.total - o.paid, ageDays: Math.floor((Date.now() - o.receivedAt.getTime()) / 86_400_000) }));
}

export async function dailySales(p: Period) {
  const rows = await prisma.$queryRaw<{ day: string; orders: bigint; sales: bigint }[]>`
    SELECT to_char("receivedAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day,
           COUNT(*) AS orders, COALESCE(SUM(total), 0) AS sales
    FROM "Order"
    WHERE "receivedAt" >= ${p.from} AND "receivedAt" < ${p.to} AND status <> 'DIBATALKAN'
    GROUP BY 1 ORDER BY 1`;
  const pays = await prisma.$queryRaw<{ day: string; received: bigint }[]>`
    SELECT to_char("createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day, COALESCE(SUM(amount), 0) AS received
    FROM "Payment" WHERE "createdAt" >= ${p.from} AND "createdAt" < ${p.to}
    GROUP BY 1`;
  const days = new Set([...rows.map((r) => r.day), ...pays.map((r) => r.day)]);
  return [...days].sort().reverse().map((day) => {
    const r = rows.find((x) => x.day === day);
    return {
      day,
      orders: Number(r?.orders ?? 0),
      sales: Number(r?.sales ?? 0),
      received: Number(pays.find((x) => x.day === day)?.received ?? 0),
    };
  });
}
