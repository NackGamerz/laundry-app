"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma, type OrderStatus, type PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser, hasRole, type CurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getOpenShift } from "@/lib/shift";
import { ACC, cashAccount, postEntry } from "@/lib/ledger";
import { nextStatuses, STATUS_LABEL } from "@/lib/orders";
import { normalizePhone } from "@/lib/phone";
import { ymd } from "@/lib/time";

export type FormState = { error?: string; ok?: boolean };

class UserError extends Error {}

const methodSchema = z.enum(["TUNAI", "QRIS", "TRANSFER"]);

/** Kasir wajib punya shift terbuka untuk transaksi; owner boleh tanpa shift. */
async function shiftFor(user: CurrentUser) {
  const shift = await getOpenShift(user.id);
  if (!shift && !hasRole(user, ["OWNER"])) return { error: "Buka shift dulu di menu Kas sebelum bertransaksi." } as const;
  return { shiftId: shift?.id ?? null } as const;
}

async function nextOrderNumber(tx: Prisma.TransactionClient) {
  const day = ymd().replaceAll("-", "");
  const prefix = `LDR-${day}-`;
  const last = await tx.order.findFirst({ where: { number: { startsWith: prefix } }, orderBy: { number: "desc" } });
  const n = last ? Number(last.number.slice(prefix.length)) + 1 : 1;
  return prefix + String(n).padStart(4, "0");
}

const orderSchema = z.object({
  customerId: z.coerce.number().int().optional(),
  newName: z.string().trim().optional(),
  newPhone: z.string().trim().optional(),
  note: z.string().trim().max(500).default(""),
  items: z
    .array(z.object({ serviceId: z.coerce.number().int(), quantity: z.coerce.number().positive("Jumlah harus lebih dari 0").max(1000) }))
    .min(1, "Tambahkan minimal satu layanan"),
  dp: z.coerce.number().int().min(0).default(0),
  dpMethod: methodSchema.default("TUNAI"),
});

export async function createOrder(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["KASIR", "OWNER"]);
  const s = await shiftFor(user);
  if ("error" in s) return { error: s.error };

  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("payload") ?? "{}"));
  } catch {
    return { error: "Data order tidak valid" };
  }
  const parsed = orderSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const services = await prisma.service.findMany({ where: { id: { in: d.items.map((i) => i.serviceId) }, active: true } });
  if (d.items.some((i) => !services.some((x) => x.id === i.serviceId))) return { error: "Ada layanan yang tidak ditemukan atau sudah nonaktif" };
  const fractional = d.items.find((i) => services.find((x) => x.id === i.serviceId)!.unit !== "KG" && !Number.isInteger(i.quantity));
  if (fractional) return { error: "Layanan per pcs/paket harus bilangan bulat" };
  const lines = d.items.map((i) => {
    const svc = services.find((x) => x.id === i.serviceId)!;
    const qty = Math.round(i.quantity * 100) / 100;
    // Aturan minimal: di bawah minimal layanan, ditagih sebesar minimal (mis. 2 kg dihitung 3 kg).
    const billed = Math.max(qty, Number(svc.minQuantity));
    return { svc, qty, billed, subtotal: Math.round(billed * svc.price) };
  });
  const total = lines.reduce((a, l) => a + l.subtotal, 0);
  if (d.dp > total) return { error: "DP tidak boleh melebihi total" };
  const dueAt = new Date(Date.now() + Math.max(...lines.map((l) => l.svc.durationHours)) * 3600_000);

  let orderId: number;
  try {
    orderId = await prisma.$transaction(async (tx) => {
      let customerId = d.customerId;
      if (!customerId) {
        const phone = normalizePhone(d.newPhone ?? "");
        if (!d.newName || d.newName.length < 2 || !/^62\d{8,13}$/.test(phone)) throw new UserError("Pilih pelanggan atau isi nama dan nomor HP yang valid");
        const existing = await tx.customer.findUnique({ where: { phone } });
        customerId = existing ? existing.id : (await tx.customer.create({ data: { name: d.newName, phone } })).id;
      }

      const order = await tx.order.create({
        data: {
          number: await nextOrderNumber(tx),
          customerId,
          cashierId: user.id,
          dueAt,
          total,
          paid: d.dp,
          note: d.note,
          items: {
            create: lines.map((l) => ({
              serviceId: l.svc.id,
              name: l.svc.name,
              unit: l.svc.unit,
              quantity: new Prisma.Decimal(l.qty),
              billedQuantity: l.billed > l.qty ? new Prisma.Decimal(l.billed) : null,
              unitPrice: l.svc.price,
              subtotal: l.subtotal,
            })),
          },
          statusLogs: { create: { toStatus: "DITERIMA", userId: user.id } },
        },
      });
      await postEntry(tx, `order:${order.id}`, `Order ${order.number}`, [
        { code: ACC.PIUTANG, debit: total },
        { code: ACC.PENDAPATAN, credit: total },
      ]);
      if (d.dp > 0) await recordPayment(tx, order.id, order.number, d.dp, d.dpMethod, user.id, s.shiftId);
      return order.id;
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }

  await audit(user.id, "buat_order", "order", orderId);
  revalidatePath("/order");
  redirect(`/order/${orderId}?baru=1`);
}

async function recordPayment(
  tx: Prisma.TransactionClient,
  orderId: number,
  number: string,
  amount: number,
  method: PaymentMethod,
  userId: number,
  shiftId: number | null,
) {
  const p = await tx.payment.create({ data: { orderId, amount, method, userId, shiftId } });
  await postEntry(tx, `payment:${p.id}`, `Pembayaran ${number}`, [
    { code: cashAccount(method), debit: amount },
    { code: ACC.PIUTANG, credit: amount },
  ]);
  return p;
}

export async function changeStatus(orderId: number, to: OrderStatus) {
  const user = await requireUser(["KASIR", "OWNER"]);
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  if (!nextStatuses(order.status).includes(to)) throw new Error(`Tidak bisa mengubah status dari ${STATUS_LABEL[order.status]} ke ${STATUS_LABEL[to]}`);
  await prisma.$transaction([
    prisma.order.update({ where: { id: orderId }, data: { status: to } }),
    prisma.orderStatusLog.create({ data: { orderId, fromStatus: order.status, toStatus: to, userId: user.id } }),
  ]);
  await audit(user.id, "ubah_status", "order", orderId, { status: order.status }, { status: to });
  revalidatePath("/order");
  revalidatePath(`/order/${orderId}`);
}

export async function payOrder(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["KASIR", "OWNER"]);
  const s = await shiftFor(user);
  if ("error" in s) return { error: s.error };
  const orderId = Number(form.get("orderId"));
  const parsed = z
    .object({ amount: z.coerce.number().int().positive("Jumlah harus lebih dari 0"), method: methodSchema })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      if (order.status === "DIBATALKAN") throw new UserError("Order sudah dibatalkan");
      if (parsed.data.amount > order.total - order.paid) throw new UserError("Jumlah melebihi sisa tagihan");
      await recordPayment(tx, order.id, order.number, parsed.data.amount, parsed.data.method, user.id, s.shiftId);
      await tx.order.update({ where: { id: orderId }, data: { paid: { increment: parsed.data.amount } } });
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
  await audit(user.id, "bayar", "order", orderId, undefined, parsed.data);
  revalidatePath(`/order/${orderId}`);
  return { ok: true };
}

export async function pickUpOrder(orderId: number) {
  const user = await requireUser(["KASIR", "OWNER"]);
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.status === "DIAMBIL" || order.status === "DIBATALKAN") throw new Error("Order sudah selesai");
  if (order.paid < order.total) throw new Error("Order belum lunas. Terima pelunasan dulu.");
  await prisma.$transaction([
    prisma.order.update({ where: { id: orderId }, data: { status: "DIAMBIL", pickedUpAt: new Date() } }),
    prisma.orderStatusLog.create({ data: { orderId, fromStatus: order.status, toStatus: "DIAMBIL", userId: user.id } }),
  ]);
  await audit(user.id, "diambil", "order", orderId);
  revalidatePath("/order");
  revalidatePath(`/order/${orderId}`);
}

export async function requestVoid(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["KASIR", "OWNER"]);
  const orderId = Number(form.get("orderId"));
  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 5) return { error: "Tulis alasan pembatalan (minimal 5 huruf)" };
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.status === "DIAMBIL" || order.status === "DIBATALKAN") return { error: "Order ini tidak bisa dibatalkan" };
  if (await prisma.voidRequest.findFirst({ where: { orderId, status: "MENUNGGU" } })) return { error: "Pengajuan batal sudah ada, menunggu owner" };

  const req = await prisma.voidRequest.create({ data: { orderId, reason, requestedBy: user.id } });
  await audit(user.id, "ajukan_batal", "order", orderId, undefined, { reason });
  // Owner yang mengajukan langsung dianggap menyetujui.
  if (hasRole(user, ["OWNER"])) await applyVoid(req.id, user, true);
  revalidatePath(`/order/${orderId}`);
  revalidatePath("/persetujuan");
  return { ok: true };
}

export async function decideVoid(requestId: number, approve: boolean) {
  const user = await requireUser(["OWNER"]);
  await applyVoid(requestId, user, approve);
  revalidatePath("/persetujuan");
}

async function applyVoid(requestId: number, owner: CurrentUser, approve: boolean) {
  const shift = await getOpenShift(owner.id);
  const req = await prisma.$transaction(async (tx) => {
    const r = await tx.voidRequest.findUniqueOrThrow({ where: { id: requestId }, include: { order: { include: { payments: true } } } });
    if (r.status !== "MENUNGGU") throw new Error("Pengajuan ini sudah diputuskan");
    await tx.voidRequest.update({
      where: { id: requestId },
      data: { status: approve ? "DISETUJUI" : "DITOLAK", approvedBy: owner.id, decidedAt: new Date() },
    });
    if (!approve) return r;

    const o = r.order;
    await tx.order.update({ where: { id: o.id }, data: { status: "DIBATALKAN" } });
    await tx.orderStatusLog.create({ data: { orderId: o.id, fromStatus: o.status, toStatus: "DIBATALKAN", userId: owner.id } });
    await postEntry(tx, `void:${o.id}`, `Batal ${o.number}`, [
      { code: ACC.PENDAPATAN, debit: o.total },
      { code: ACC.PIUTANG, credit: o.total },
    ]);
    // Uang yang sudah dibayar dikembalikan per metode bayar, dicatat sebagai pembayaran negatif.
    const byMethod = new Map<PaymentMethod, number>();
    for (const p of o.payments) byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + p.amount);
    for (const [method, amount] of byMethod) {
      if (amount <= 0) continue;
      const refund = await tx.payment.create({ data: { orderId: o.id, amount: -amount, method, userId: owner.id, shiftId: shift?.id ?? null } });
      await postEntry(tx, `payment:${refund.id}`, `Pengembalian dana ${o.number}`, [
        { code: ACC.PIUTANG, debit: amount },
        { code: cashAccount(method), credit: amount },
      ]);
    }
    if (o.paid > 0) await tx.order.update({ where: { id: o.id }, data: { paid: 0 } });
    return r;
  });
  await audit(owner.id, approve ? "setujui_batal" : "tolak_batal", "order", req.orderId);
  revalidatePath(`/order/${req.orderId}`);
  revalidatePath("/order");
}
