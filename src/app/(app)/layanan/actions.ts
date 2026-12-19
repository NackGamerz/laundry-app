"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

const serviceSchema = z.object({
  name: z.string().trim().min(2, "Nama layanan minimal 2 huruf"),
  unit: z.enum(["KG", "PCS", "PAKET"]),
  price: z.coerce.number().int().min(0, "Harga tidak boleh negatif"),
  durationHours: z.coerce.number().int().min(1).max(720),
  minQuantity: z.coerce.number().min(0).max(100).default(0),
});

export type FormState = { error?: string; ok?: boolean };

export async function createService(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["OWNER", "ADMIN"]);
  const parsed = serviceSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const svc = await prisma.service.create({ data: parsed.data });
  await audit(user.id, "tambah", "service", svc.id, undefined, svc);
  revalidatePath("/layanan");
  return { ok: true };
}

export async function updateService(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(["OWNER", "ADMIN"]);
  const id = Number(form.get("id"));
  const parsed = serviceSchema.extend({ active: z.coerce.boolean() }).safeParse({
    ...Object.fromEntries(form),
    active: form.get("active") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const before = await prisma.service.findUnique({ where: { id } });
  if (!before) return { error: "Layanan tidak ditemukan" };
  const after = await prisma.service.update({ where: { id }, data: parsed.data });
  await audit(user.id, "ubah", "service", id, before, after);
  revalidatePath("/layanan");
  return { ok: true };
}
