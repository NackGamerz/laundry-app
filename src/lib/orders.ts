import type { OrderStatus } from "@prisma/client";

export const STATUS_FLOW: OrderStatus[] = ["DITERIMA", "DICUCI", "DISETRIKA", "SIAP_DIAMBIL", "DIAMBIL"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  DITERIMA: "Diterima",
  DICUCI: "Dicuci",
  DISETRIKA: "Disetrika",
  SIAP_DIAMBIL: "Siap diambil",
  DIAMBIL: "Diambil",
  DIBATALKAN: "Dibatalkan",
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  DITERIMA: "bg-slate-100 text-slate-700",
  DICUCI: "bg-sky-100 text-sky-800",
  DISETRIKA: "bg-indigo-100 text-indigo-800",
  SIAP_DIAMBIL: "bg-amber-100 text-amber-800",
  DIAMBIL: "bg-green-100 text-green-800",
  DIBATALKAN: "bg-red-100 text-red-700",
};

export const METHOD_LABEL = { TUNAI: "Tunai", QRIS: "QRIS", TRANSFER: "Transfer" } as const;

/** Status berikutnya yang boleh dipilih: hanya maju (boleh melompati tahap, mis. tanpa setrika), dan "Diambil" lewat tombol pengambilan. */
export function nextStatuses(current: OrderStatus): OrderStatus[] {
  const i = STATUS_FLOW.indexOf(current);
  if (i < 0) return [];
  return STATUS_FLOW.slice(i + 1).filter((s) => s !== "DIAMBIL");
}
