"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

export type FormState = { error?: string; ok?: boolean };

const ROLES: Role[] = ["KASIR", "OWNER", "ADMIN"];
const rolesFrom = (form: FormData) => ROLES.filter((r) => form.get(`role_${r}`) === "on");
const safe = <T extends { passwordHash?: string }>(u: T) => ({ ...u, passwordHash: undefined });

export async function createUser(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireUser(["ADMIN"]);
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Nama minimal 2 huruf"),
      username: z.string().trim().toLowerCase().regex(/^[a-z0-9_.]{3,30}$/, "Username 3-30 karakter: huruf kecil, angka, titik, garis bawah"),
      password: z.string().min(8, "Password minimal 8 karakter"),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const roles = rolesFrom(form);
  if (roles.length === 0) return { error: "Pilih minimal satu role" };
  if (await prisma.user.findUnique({ where: { username: parsed.data.username } })) return { error: "Username sudah dipakai" };

  const u = await prisma.user.create({
    data: { name: parsed.data.name, username: parsed.data.username, roles, passwordHash: await bcrypt.hash(parsed.data.password, 10) },
  });
  await audit(admin.id, "tambah", "user", u.id, undefined, safe(u));
  revalidatePath("/admin/pengguna");
  return { ok: true };
}

export async function updateUser(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireUser(["ADMIN"]);
  const id = Number(form.get("id"));
  const name = String(form.get("name") ?? "").trim();
  const roles = rolesFrom(form);
  const active = form.get("active") === "on";
  const newPassword = String(form.get("password") ?? "");

  if (name.length < 2) return { error: "Nama minimal 2 huruf" };
  if (roles.length === 0) return { error: "Pilih minimal satu role" };
  if (id === admin.id && (!roles.includes("ADMIN") || !active)) {
    return { error: "Kamu tidak bisa mencabut role admin atau menonaktifkan akunmu sendiri" };
  }
  if (newPassword && newPassword.length < 8) return { error: "Password minimal 8 karakter" };

  const before = await prisma.user.findUnique({ where: { id } });
  if (!before) return { error: "Pengguna tidak ditemukan" };
  const after = await prisma.user.update({
    where: { id },
    data: {
      name,
      roles,
      active,
      ...(newPassword ? { passwordHash: await bcrypt.hash(newPassword, 10), failedLogins: 0, lockedUntil: null } : {}),
    },
  });
  await audit(admin.id, newPassword ? "ubah_dan_reset_password" : "ubah", "user", id, safe(before), safe(after));
  revalidatePath("/admin/pengguna");
  return { ok: true };
}
