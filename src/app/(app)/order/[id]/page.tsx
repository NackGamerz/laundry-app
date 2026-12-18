import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah, UNIT_LABEL } from "@/lib/format";
import { METHOD_LABEL, nextStatuses, STATUS_COLOR, STATUS_LABEL } from "@/lib/orders";
import { fmtDateTime } from "@/lib/time";
import { readyText, receiptText, waLink } from "@/lib/whatsapp";
import { PayForm, PickUpButton, StatusButtons, VoidForm } from "./controls";

export default async function OrderDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baru?: string }> }) {
  const user = await requireUser(["KASIR", "OWNER"]);
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [order, outlet] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        items: true,
        cashier: { select: { name: true } },
        payments: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
        statusLogs: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
        voidRequests: { include: { requester: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.outletSetting.findUnique({ where: { id: 1 } }),
  ]);
  if (!order) notFound();
  const { baru } = await searchParams;
  const sisa = order.total - order.paid;
  const open = order.status !== "DIAMBIL" && order.status !== "DIBATALKAN";
  const pendingVoid = order.voidRequests.find((v) => v.status === "MENUNGGU");

  return (
    <div className="space-y-4">
      {baru && <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">Order tersimpan. Cetak nota atau kirim lewat WhatsApp.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/order" className="text-sm text-blue-700">← Order</Link>
        <h1 className="text-xl font-semibold">{order.number}</h1>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLOR[order.status]}`}>{STATUS_LABEL[order.status]}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={`/nota/${order.id}`} target="_blank" className="btn-secondary">Cetak nota</Link>
        <a href={waLink(order.customer.phone, receiptText(order, outlet))} target="_blank" rel="noreferrer" className="btn-secondary">Kirim nota WA</a>
        {order.status === "SIAP_DIAMBIL" && (
          <a href={waLink(order.customer.phone, readyText(order, outlet))} target="_blank" rel="noreferrer" className="btn-secondary">Kabari siap diambil (WA)</a>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-1 text-sm">
          <p><b>{order.customer.name}</b> · {order.customer.phone}</p>
          <p>Masuk: {fmtDateTime(order.receivedAt)} oleh {order.cashier.name}</p>
          <p>Estimasi selesai: {fmtDateTime(order.dueAt)}</p>
          {order.pickedUpAt && <p>Diambil: {fmtDateTime(order.pickedUpAt)}</p>}
          {order.note && <p className="rounded bg-amber-50 p-2">Catatan: {order.note}</p>}
        </div>
        <div className="card text-sm">
          {order.items.map((i) => (
            <div key={i.id} className="flex justify-between py-0.5">
              <span>{i.name} · {Number(i.quantity)} {UNIT_LABEL[i.unit]} × {rupiah(i.unitPrice)}</span>
              <span>{rupiah(i.subtotal)}</span>
            </div>
          ))}
          <div className="mt-2 border-t border-slate-200 pt-2">
            <div className="flex justify-between font-semibold"><span>Total</span><span>{rupiah(order.total)}</span></div>
            <div className="flex justify-between"><span>Dibayar</span><span>{rupiah(order.paid)}</span></div>
            <div className={`flex justify-between font-semibold ${sisa > 0 ? "text-amber-700" : "text-green-700"}`}><span>{sisa > 0 ? "Sisa" : "Lunas"}</span><span>{sisa > 0 ? rupiah(sisa) : ""}</span></div>
          </div>
        </div>
      </div>

      {open && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card space-y-3">
            <h2 className="font-semibold">Proses</h2>
            <StatusButtons orderId={order.id} options={nextStatuses(order.status).map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
            <PickUpButton orderId={order.id} disabled={sisa > 0} />
            {sisa > 0 && <p className="text-xs text-slate-500">Cucian bisa diserahkan setelah lunas.</p>}
          </div>
          {sisa > 0 && <PayForm orderId={order.id} remaining={sisa} />}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card text-sm">
          <h2 className="mb-1 font-semibold">Riwayat status</h2>
          {order.statusLogs.map((l) => (
            <p key={l.id} className="py-0.5">{fmtDateTime(l.createdAt)} · {STATUS_LABEL[l.toStatus]} · {l.user.name}</p>
          ))}
        </div>
        <div className="card text-sm">
          <h2 className="mb-1 font-semibold">Pembayaran</h2>
          {order.payments.length === 0 && <p className="text-slate-500">Belum ada pembayaran.</p>}
          {order.payments.map((p) => (
            <p key={p.id} className={`py-0.5 ${p.amount < 0 ? "text-red-600" : ""}`}>
              {fmtDateTime(p.createdAt)} · {p.amount < 0 ? "Dikembalikan" : METHOD_LABEL[p.method]} {rupiah(Math.abs(p.amount))} · {p.user.name}
            </p>
          ))}
        </div>
      </div>

      {open && (
        <div className="card text-sm">
          <h2 className="mb-1 font-semibold">Pembatalan</h2>
          {pendingVoid ? (
            <p className="text-amber-700">Pengajuan batal oleh {pendingVoid.requester.name} menunggu persetujuan owner: “{pendingVoid.reason}”</p>
          ) : (
            <VoidForm orderId={order.id} isOwner={hasRole(user, ["OWNER"])} />
          )}
        </div>
      )}
      {order.voidRequests.filter((v) => v.status !== "MENUNGGU").map((v) => (
        <p key={v.id} className="text-sm text-slate-500">Pengajuan batal {v.status === "DISETUJUI" ? "disetujui" : "ditolak"}: “{v.reason}”</p>
      ))}
    </div>
  );
}
