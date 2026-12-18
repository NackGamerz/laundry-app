import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah, UNIT_LABEL } from "@/lib/format";
import { METHOD_LABEL, STATUS_LABEL } from "@/lib/orders";
import { fmtDateTime } from "@/lib/time";
import { PrintButton } from "./print-button";

// Halaman nota tanpa menu, untuk dicetak ke printer thermal 58/80 mm lewat dialog cetak browser
// (Chrome Android + aplikasi RawBT, atau printer yang terpasang di PC).
export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["KASIR", "OWNER"]);
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [o, outlet] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: { customer: true, items: true, cashier: { select: { name: true } }, payments: { orderBy: { createdAt: "asc" } } },
    }),
    prisma.outletSetting.findUnique({ where: { id: 1 } }),
  ]);
  if (!o) notFound();
  const width = outlet?.paperWidth === 80 ? 80 : 58;
  const sisa = o.total - o.paid;

  return (
    <div className="min-h-screen bg-slate-100 py-4 print:bg-white print:py-0">
      <style>{`@page { size: ${width}mm auto; margin: 0; } @media print { body { background: #fff; } }`}</style>
      <div className="mx-auto mb-3 flex justify-center print:hidden"><PrintButton /></div>
      <div
        className="mx-auto bg-white p-2 font-mono leading-tight text-black"
        style={{ width: `${width}mm`, fontSize: width === 80 ? "12px" : "10.5px" }}
      >
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-nota.png" alt={outlet?.name ?? "FreshPol"} className="mx-auto mb-1" style={{ width: width === 80 ? "52mm" : "40mm" }} />
          {outlet?.name && !/freshpol/i.test(outlet.name) && <p className="text-[1.25em] font-bold">{outlet.name}</p>}
          {outlet?.address && <p>{outlet.address}</p>}
          {outlet?.phone && <p>{outlet.phone}</p>}
        </div>
        <Hr />
        <p>No : {o.number}</p>
        <p>Tgl: {fmtDateTime(o.receivedAt)}</p>
        <p>Plg: {o.customer.name}</p>
        <p>HP : {o.customer.phone}</p>
        <p>Ksr: {o.cashier.name}</p>
        <Hr />
        {o.items.map((i) => (
          <div key={i.id}>
            <p>{i.name}</p>
            <Row l={`${Number(i.quantity)} ${UNIT_LABEL[i.unit]} x ${rupiah(i.unitPrice)}`} r={rupiah(i.subtotal)} />
          </div>
        ))}
        <Hr />
        <Row l="TOTAL" r={rupiah(o.total)} bold />
        {o.payments.filter((p) => p.amount > 0).map((p) => <Row key={p.id} l={`Bayar ${METHOD_LABEL[p.method]}`} r={rupiah(p.amount)} />)}
        <Row l={sisa > 0 ? "SISA" : "LUNAS"} r={sisa > 0 ? rupiah(sisa) : ""} bold />
        <Hr />
        <p>Selesai: {fmtDateTime(o.dueAt)}</p>
        <p>Status : {STATUS_LABEL[o.status]}</p>
        {o.note && <p>Catatan: {o.note}</p>}
        {outlet?.receiptFooter && (<><Hr /><p className="text-center">{outlet.receiptFooter}</p></>)}
        <div className="h-6" />
      </div>
    </div>
  );
}

function Hr() {
  return <p className="my-1 overflow-hidden whitespace-nowrap">{"-".repeat(60)}</p>;
}

function Row({ l, r, bold }: { l: string; r: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-2 ${bold ? "font-bold" : ""}`}>
      <span>{l}</span>
      <span className="whitespace-nowrap">{r}</span>
    </div>
  );
}
