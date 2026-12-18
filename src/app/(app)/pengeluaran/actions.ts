"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, hasRole } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getOpenShift } from "@/lib/shift";
import { cashAccount, postEntry } from "@/lib/ledger";
import { startOfDayWIB } from "@/lib/time";

export type FormState = { error?: string; ok?: boolean };

/** Akun yang boleh dipakai untuk pengeluaran: semua beban, plus peralatan dan persediaan (khusus owner). */
const OWNER_ASSET_CODES = ["1-300", "1-500"];

export async function createExpense(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["KASIR", "OWNER"]);
  const isOwner = hasRole(user, ["OWNER"]);
  const parsed = z
    .object({
      accountId: z.coerce.number().int(),
      amount: z.coerce.number().int().positive("Jumlah harus lebih dari 0"),
      description: z.string().trim().min(3, "Tulis keterangan (mis. beli deterjen 5 liter)").max(300),
      method: z.enum(["TUNAI", "QRIS", "TRANSFER"]).default("TUNAI"),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const account = await prisma.account.findUnique({ where: { id: d.accountId } });
  if (!account || !(account.type === "BEBAN" || (isOwner && OWNER_ASSET_CODES.includes(account.code)))) return { error: "Kategori tidak valid" };

  const shift = await getOpenShift(user.id);
  if (!isOwner) {
    if (!shift) return { error: "Buka shift dulu di menu Kas" };
    if (d.method !== "TUNAI") return { error: "Kasir hanya bisa mencatat pengeluaran tunai dari laci" };
  }
  // Tanggal mundur hanya untuk owner (mis. mencatat tagihan listrik kemarin).
  const date = isOwner && d.date ? new Date(`${d.date}T12:00:00+07:00`) : new Date();
  if (date > new Date()) return { error: "Tanggal tidak boleh di masa depan" };

  const exp = await prisma.$transaction(async (tx) => {
    const e = await tx.expense.create({
      data: {
        accountId: account.id,
        amount: d.amount,
        description: d.description,
        method: d.method,
        userId: user.id,
        // Hanya pengeluaran tunai hari ini yang mengurangi laci shift yang sedang buka.
        shiftId: d.method === "TUNAI" && shift && date >= startOfDayWIB() ? shift.id : null,
        date,
      },
    });
    await postEntry(tx, `expense:${e.id}`, `${account.name}: ${d.description}`, [
      { code: account.code, debit: d.amount },
      { code: cashAccount(d.method), credit: d.amount },
    ], date);
    return e;
  });
  await audit(user.id, "tambah", "expense", exp.id, undefined, exp);
  revalidatePath("/pengeluaran");
  revalidatePath("/kas");
  return { ok: true };
}

export async function voidExpense(id: number) {
  const user = await requireUser(["OWNER"]);
  const e = await prisma.expense.findUniqueOrThrow({ where: { id }, include: { account: true } });
  if (e.voidedAt) throw new Error("Pengeluaran ini sudah dibatalkan");
  if (e.shiftId) {
    const s = await prisma.cashShift.findUnique({ where: { id: e.shiftId } });
    if (s?.closedAt) throw new Error("Shift pengeluaran ini sudah ditutup; catat koreksi sebagai pengeluaran/pemasukan baru");
  }
  await prisma.$transaction(async (tx) => {
    await tx.expense.update({ where: { id }, data: { voidedAt: new Date(), voidedBy: user.id, shiftId: null } });
    await postEntry(tx, `expense-void:${id}`, `Batal: ${e.account.name}: ${e.description}`, [
      { code: cashAccount(e.method), debit: e.amount },
      { code: e.account.code, credit: e.amount },
    ]);
  });
  await audit(user.id, "batal", "expense", id);
  revalidatePath("/pengeluaran");
  revalidatePath("/kas");
}

export async function recordCapital(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["OWNER"]);
  const parsed = z
    .object({
      kind: z.enum(["MODAL", "PRIVE"]),
      amount: z.coerce.number().int().positive("Jumlah harus lebih dari 0"),
      method: z.enum(["TUNAI", "QRIS", "TRANSFER"]),
      description: z.string().trim().max(300).default(""),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const cash = cashAccount(d.method);
  const entry = await prisma.$transaction((tx) =>
    postEntry(
      tx,
      `capital:${Date.now()}`,
      `${d.kind === "MODAL" ? "Setoran modal" : "Pengambilan pribadi (prive)"}${d.description ? `: ${d.description}` : ""}`,
      d.kind === "MODAL"
        ? [{ code: cash, debit: d.amount }, { code: "3-100", credit: d.amount }]
        : [{ code: "3-200", debit: d.amount }, { code: cash, credit: d.amount }],
    ),
  );
  await audit(user.id, d.kind === "MODAL" ? "setor_modal" : "prive", "journal_entry", entry?.id ?? null, undefined, d);
  revalidatePath("/pengeluaran");
  return { ok: true };
}
