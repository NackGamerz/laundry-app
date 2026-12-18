import Link from "next/link";
import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah } from "@/lib/format";
import { getOpenShift } from "@/lib/shift";
import { startOfDayWIB } from "@/lib/time";

export default async function Home({ searchParams }: { searchParams: Promise<{ ditolak?: string }> }) {
  const user = await requireUser();
  const { ditolak } = await searchParams;
  const isStaff = hasRole(user, ["KASIR", "OWNER"]);

  const today = startOfDayWIB();
  const [ordersToday, inProcess, ready, salesToday, services, shift] = await Promise.all([
    prisma.order.count({ where: { receivedAt: { gte: today }, status: { not: "DIBATALKAN" } } }),
    prisma.order.count({ where: { status: { in: ["DITERIMA", "DICUCI", "DISETRIKA"] } } }),
    prisma.order.count({ where: { status: "SIAP_DIAMBIL" } }),
    prisma.order.aggregate({ where: { receivedAt: { gte: today }, status: { not: "DIBATALKAN" } }, _sum: { total: true } }),
    prisma.service.count({ where: { active: true } }),
    getOpenShift(user.id),
  ]);

  const tile = (href: string, label: string, value: string | number) => (
    <Link href={href} className="card hover:border-blue-400">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
    </Link>
  );

  return (
    <div className="space-y-4">
      {ditolak && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">Kamu tidak punya akses ke halaman itu.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Halo, {user.name}</h1>
        {isStaff && <Link href="/order/baru" className="btn">+ Order baru</Link>}
      </div>
      {isStaff && !shift && hasRole(user, ["KASIR"]) && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
          Shift kamu belum dibuka. <Link href="/kas" className="font-medium underline">Buka shift</Link> sebelum menerima order.
        </p>
      )}
      {isStaff ? (
        <div className="grid gap-4 sm:grid-cols-4">
          {tile("/order?f=semua", "Order hari ini", ordersToday)}
          {tile("/order?f=semua", "Penjualan hari ini", rupiah(salesToday._sum.total ?? 0))}
          {tile("/order?f=proses", "Dalam proses", inProcess)}
          {tile("/order?f=siap", "Siap diambil", ready)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">{tile("/layanan", "Layanan aktif", services)}</div>
      )}
    </div>
  );
}
