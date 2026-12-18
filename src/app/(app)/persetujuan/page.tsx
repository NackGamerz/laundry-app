import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah } from "@/lib/format";
import { fmtDateTime } from "@/lib/time";
import { DecideButtons } from "./decide";

export default async function ApprovalsPage() {
  await requireUser(["OWNER"]);
  const requests = await prisma.voidRequest.findMany({
    where: { status: "MENUNGGU" },
    include: { order: { include: { customer: { select: { name: true } } } }, requester: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Persetujuan pembatalan</h1>
      {requests.length === 0 && <p className="card text-sm text-slate-500">Tidak ada pengajuan yang menunggu.</p>}
      {requests.map((r) => (
        <div key={r.id} className="card flex flex-wrap items-center gap-3 text-sm">
          <div className="flex-1">
            <Link href={`/order/${r.orderId}`} className="font-medium text-blue-700">{r.order.number}</Link> · {r.order.customer.name} · {rupiah(r.order.total)}
            {r.order.paid > 0 && <span className="text-amber-700"> (sudah dibayar {rupiah(r.order.paid)}, akan dicatat dikembalikan)</span>}
            <p className="text-slate-600">Diajukan {r.requester.name}, {fmtDateTime(r.createdAt)}: “{r.reason}”</p>
          </div>
          <DecideButtons id={r.id} />
        </div>
      ))}
    </div>
  );
}
