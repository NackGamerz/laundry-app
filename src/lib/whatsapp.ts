import { rupiah, UNIT_LABEL } from "./format";
import { fmtDateTime } from "./time";
import { STATUS_LABEL } from "./orders";
import type { Customer, Order, OrderItem, OutletSetting } from "@prisma/client";

type FullOrder = Order & { customer: Customer; items: OrderItem[] };

export function waLink(phone: string, text: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function receiptText(o: FullOrder, outlet: OutletSetting | null, trackUrl?: string) {
  const lines = [
    `*${outlet?.name ?? "Laundry"}*`,
    `Nota: ${o.number}`,
    `Pelanggan: ${o.customer.name}`,
    `Masuk: ${fmtDateTime(o.receivedAt)}`,
    `Estimasi selesai: ${fmtDateTime(o.dueAt)}`,
    "",
    ...o.items.map((i) => `- ${i.name} ${Number(i.quantity)} ${UNIT_LABEL[i.unit]} x ${rupiah(i.unitPrice)} = ${rupiah(i.subtotal)}`),
    "",
    `Total: ${rupiah(o.total)}`,
    `Dibayar: ${rupiah(o.paid)}`,
    `Sisa: ${rupiah(o.total - o.paid)}`,
    `Status: ${STATUS_LABEL[o.status]}`,
  ];
  if (trackUrl) lines.push("", `Cek status: ${trackUrl}`);
  if (outlet?.receiptFooter) lines.push("", outlet.receiptFooter);
  return lines.join("\n");
}

export function readyText(o: FullOrder, outlet: OutletSetting | null) {
  const sisa = o.total - o.paid;
  return [
    `Halo ${o.customer.name}, cucian Anda dengan nota ${o.number} sudah *siap diambil* di ${outlet?.name ?? "laundry kami"}.`,
    sisa > 0 ? `Sisa pembayaran: ${rupiah(sisa)}.` : "Pembayaran sudah lunas.",
    "Terima kasih.",
  ].join("\n");
}
