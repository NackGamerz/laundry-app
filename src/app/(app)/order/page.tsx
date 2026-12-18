import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah } from "@/lib/format";
import { STATUS_COLOR, STATUS_LABEL } from "@/lib/orders";
import { fmtDateTime } from "@/lib/time";

const FILTERS: { key: string; label: string; where: Prisma.OrderWhereInput }[] = [
  { key: "proses", label: "Dalam proses", where: { status: { in: ["DITERIMA", "DICUCI", "DISETRIKA"] } } },
  { key: "siap", label: "Siap diambil", where: { status: "SIAP_DIAMBIL" } },
  { key: "belum-lunas", label: "Belum lunas", where: { status: { notIn: ["DIBATALKAN"] }, paid: { lt: prisma.order.fields.total } } },
  { key: "selesai", label: "Diambil", where: { status: "DIAMBIL" } },
  { key: "batal", label: "Dibatalkan", where: { status: "DIBATALKAN" } },
  { key: "semua", label: "Semua", where: {} },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  await requireUser(["KASIR", "OWNER"]);
  const sp = await searchParams;
  const filter = FILTERS.find((f) => f.key === sp.f) ?? FILTERS[0];
  const q = (sp.q ?? "").trim();

  const orders = await prisma.order.findMany({
    where: {
      ...filter.where,
      ...(q
        ? { OR: [{ number: { contains: q, mode: "insensitive" } }, { customer: { name: { contains: q, mode: "insensitive" } } }, { customer: { phone: { contains: q.replace(/\D/g, "").replace(/^0/, "") || q } } }] }
        : {}),
    },
    include: { customer: { select: { name: true, phone: true } } },
    orderBy: { receivedAt: filter.key === "proses" ? "asc" : "desc" },
    take: 100,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Order</h1>
        <Link href="/order/baru" className="btn">+ Order baru</Link>
      </div>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f.key} href={`/order?f=${f.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`rounded-full px-3 py-1 text-sm ${f.key === filter.key ? "bg-blue-700 text-white" : "bg-white border border-slate-300"}`}>
            {f.label}
          </Link>
        ))}
      </div>
      <form className="flex gap-2">
        <input type="hidden" name="f" value={filter.key} />
        <input name="q" defaultValue={q} placeholder="Cari nomor nota, nama, atau nomor HP" className="input" />
        <button className="btn-secondary">Cari</button>
      </form>
      <div className="card divide-y divide-slate-100 p-0">
        {orders.length === 0 && <p className="p-4 text-sm text-slate-500">Tidak ada order.</p>}
        {orders.map((o) => {
          const late = o.dueAt < new Date() && ["DITERIMA", "DICUCI", "DISETRIKA"].includes(o.status);
          return (
            <Link key={o.id} href={`/order/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{o.customer.name} <span className="text-sm font-normal text-slate-500">· {o.number}</span></p>
                <p className={`text-sm ${late ? "text-red-600" : "text-slate-500"}`}>Selesai {fmtDateTime(o.dueAt)}{late ? " · terlambat" : ""}</p>
              </div>
              <div className="text-right text-sm">
                <p className="font-medium">{rupiah(o.total)}</p>
                <p className={o.paid >= o.total ? "text-green-700" : "text-amber-700"}>{o.paid >= o.total ? "Lunas" : `Sisa ${rupiah(o.total - o.paid)}`}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLOR[o.status as OrderStatus]}`}>{STATUS_LABEL[o.status as OrderStatus]}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
