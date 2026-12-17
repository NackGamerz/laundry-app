"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { normalizePhone } from "@/lib/phone";

const customerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 huruf"),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((p) => /^62\d{8,13}$/.test(p), "Nomor HP tidak valid"),
  address: z.string().trim().default(""),
  note: z.string().trim().default(""),
});

export type FormState = { error?: string; ok?: boolean };

export async function saveCustomer(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["KASIR", "OWNER"]);
  const id = form.get("id") ? Number(form.get("id")) : null;
  const parsed = customerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const dup = await prisma.customer.findUnique({ where: { phone: parsed.data.phone } });
  if (dup && dup.id !== id) return { error: `Nomor ini sudah terdaftar atas nama ${dup.name}` };

  if (id) {
    const before = await prisma.customer.findUnique({ where: { id } });
    const after = await prisma.customer.update({ where: { id }, data: parsed.data });
    await audit(user.id, "ubah", "customer", id, before, after);
  } else {
    const c = await prisma.customer.create({ data: parsed.data });
    await audit(user.id, "tambah", "customer", c.id, undefined, c);
  }
  revalidatePath("/pelanggan");
  return { ok: true };
}
