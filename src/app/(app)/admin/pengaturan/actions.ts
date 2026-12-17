"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

export type FormState = { error?: string; ok?: boolean };

export async function saveSettings(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireUser(["ADMIN"]);
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Nama outlet minimal 2 huruf"),
      address: z.string().trim(),
      phone: z.string().trim(),
      receiptFooter: z.string().trim().max(300),
      paperWidth: z.coerce.number().refine((w) => w === 58 || w === 80, "Lebar kertas 58 atau 80 mm"),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const before = await prisma.outletSetting.findUnique({ where: { id: 1 } });
  const after = await prisma.outletSetting.upsert({ where: { id: 1 }, update: parsed.data, create: { id: 1, ...parsed.data } });
  await audit(admin.id, "ubah", "outlet_setting", 1, before, after);
  revalidatePath("/admin/pengaturan");
  return { ok: true };
}
