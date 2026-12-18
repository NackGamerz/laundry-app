import Link from "next/link";
import { AlertTriangle, ClipboardList, Clock, PackageCheck, Plus, Shirt, TrendingUp, Wallet } from "lucide-react";
import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah } from "@/lib/format";
import { STATUS_COLOR, STATUS_LABEL } from "@/lib/orders";
import { getOpenShift } from "@/lib/shift";
import { fmtDateTime, startOfDayWIB } from "@/lib/time";

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "numeric", hour12: false }).format(new Date()));
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
}

export default async function Home({ searchParams }: { searchParams: Promise<{ ditolak?: string }> }) {
  const user = await requireUser();
  const { ditolak } = await searchParams;
  const isStaff = hasRole(user, ["KASIR", "OWNER"]);

  const today = startOfDayWIB();
  const [ordersToday, inProcess, ready, salesToday, cashToday, services, shift, dueSoon] = await Promise.all([
    prisma.order.count({ where: { receivedAt: { gte: today }, status: { not: "DIBATALKAN" } } }),
    prisma.order.count({ where: { status: { in: ["DITERIMA", "DICUCI", "DISETRIKA"] } } }),
    prisma.order.count({ where: { status: "SIAP_DIAMBIL" } }),
    prisma.order.aggregate({ where: { receivedAt: { gte: today }, status: { not: "DIBATALKAN" } }, _sum: { total: true } }),
    prisma.payment.aggregate({ where: { createdAt: { gte: today } }, _sum: { amount: true } }),
    prisma.service.count({ where: { active: true } }),
    getOpenShift(user.id),
    prisma.order.findMany({
      where: { status: { in: ["DITERIMA", "DICUCI", "DISETRIKA"] } },
      include: { customer: { select: { name: true } } },
      orderBy: { dueAt: "asc" },
      take: 6,
    }),
  ]);

  const tiles = [
    { href: "/order?f=semua", label: "Order hari ini", value: String(ordersToday), icon: ClipboardList, tone: "from-brand-400 to-brand-600" },
    { href: "/laporan?tab=harian", label: "Penjualan hari ini", value: rupiah(salesToday._sum.total ?? 0), icon: TrendingUp, tone: "from-mint-400 to-mint-600", sub: `Uang masuk ${rupiah(cashToday._sum.amount ?? 0)}` },
    { href: "/order?f=proses", label: "Dalam proses", value: String(inProcess), icon: Clock, tone: "from-sky-400 to-indigo-500" },
    { href: "/order?f=siap", label: "Siap diambil", value: String(ready), icon: PackageCheck, tone: "from-amber-400 to-orange-500" },
  ];

  return (
    <div className="space-y-5">
      {ditolak && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Kamu tidak punya akses ke halaman itu.</p>}
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-mint-600 p-5 text-white shadow-md sm:p-6">
        <p className="text-sm text-white/85">{greeting()},</p>
        <h1 className="text-2xl font-bold sm:text-3xl">{user.name}</h1>
        {isStaff && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/order/baru" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 shadow-sm hover:bg-brand-50"><Plus size={18} /> Order baru</Link>
            <Link href="/kas" className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/50 hover:bg-white/30">
              <Wallet size={18} /> {shift ? "Shift terbuka" : "Buka shift"}
            </Link>
          </div>
        )}
      </div>

      {isStaff && !shift && hasRole(user, ["KASIR"]) && (
        <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle size={18} /> Shift kamu belum dibuka. <Link href="/kas" className="font-semibold underline">Buka shift</Link> sebelum menerima order.
        </p>
      )}

      {isStaff ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map((t) => (
              <Link key={t.label} href={t.href} className="card group flex flex-col gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${t.tone} text-white shadow-sm`}><t.icon size={20} /></span>
                <div>
                  <p className="text-xs font-medium text-slate-500 sm:text-sm">{t.label}</p>
                  <p className="text-xl font-bold text-navy sm:text-2xl">{t.value}</p>
                  {t.sub && <p className="text-xs text-slate-500">{t.sub}</p>}
                </div>
              </Link>
            ))}
          </div>
          <div className="card">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold text-navy">Segera selesai</h2>
              <Link href="/order?f=proses" className="text-sm font-medium text-brand-600">Lihat semua</Link>
            </div>
            {dueSoon.length === 0 && <p className="py-4 text-center text-sm text-slate-500">Tidak ada cucian yang sedang diproses.</p>}
            <div className="divide-y divide-slate-100">
              {dueSoon.map((o) => {
                const late = o.dueAt < new Date();
                return (
                  <Link key={o.id} href={`/order/${o.id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{o.customer.name}</p>
                      <p className={`text-xs ${late ? "font-medium text-red-600" : "text-slate-500"}`}>{o.number} · {late ? "terlambat, " : ""}selesai {fmtDateTime(o.dueAt)}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <Link href="/layanan" className="card flex items-center gap-3 hover:shadow-md">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-mint-500 text-white"><Shirt size={20} /></span>
            <div><p className="text-sm text-slate-500">Layanan aktif</p><p className="text-2xl font-bold text-navy">{services}</p></div>
          </Link>
        </div>
      )}
    </div>
  );
}
