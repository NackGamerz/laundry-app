"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { expectedCash, getOpenShift } from "@/lib/shift";
import { ACC, postEntry } from "@/lib/ledger";

export type FormState = { error?: string; ok?: boolean };

export async function openShift(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["KASIR", "OWNER"]);
  const parsed = z.coerce.number().int().min(0, "Saldo awal tidak boleh negatif").safeParse(form.get("openingCash"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (await getOpenShift(user.id)) return { error: "Shift kamu masih terbuka" };
  const s = await prisma.cashShift.create({ data: { userId: user.id, openingCash: parsed.data } });
  await audit(user.id, "buka_shift", "cash_shift", s.id, undefined, s);
  revalidatePath("/kas");
  return { ok: true };
}

export async function closeShift(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["KASIR", "OWNER"]);
  const parsed = z.coerce.number().int().min(0, "Kas dihitung tidak boleh negatif").safeParse(form.get("countedCash"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const shift = await getOpenShift(user.id);
  if (!shift) return { error: "Tidak ada shift yang terbuka" };

  const expected = await expectedCash(shift.id);
  const counted = parsed.data;
  const diff = counted - expected; // negatif = kas kurang

  const closed = await prisma.$transaction(async (tx) => {
    const s = await tx.cashShift.update({
      where: { id: shift.id },
      data: { closedAt: new Date(), expectedCash: expected, countedCash: counted, difference: diff },
    });
    if (diff < 0) {
      await postEntry(tx, `shift:${shift.id}`, "Selisih kas kurang saat tutup shift", [
        { code: ACC.SELISIH_KAS, debit: -diff },
        { code: ACC.KAS, credit: -diff },
      ]);
    } else if (diff > 0) {
      await postEntry(tx, `shift:${shift.id}`, "Selisih kas lebih saat tutup shift", [
        { code: ACC.KAS, debit: diff },
        { code: ACC.SELISIH_KAS, credit: diff },
      ]);
    }
    return s;
  });
  await audit(user.id, "tutup_shift", "cash_shift", shift.id, shift, closed);
  revalidatePath("/kas");
  return { ok: true };
}
