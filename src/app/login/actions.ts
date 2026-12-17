"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { SESSION_COOKIE, SESSION_HOURS, signSession } from "@/lib/session";

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!username || !password) return { error: "Isi username dan password." };

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !user.active) return { error: "Username atau password salah." };

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { error: `Akun terkunci sementara. Coba lagi setelah ${LOCK_MINUTES} menit.` };
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const failed = user.failedLogins + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLogins: failed >= MAX_FAILED ? 0 : failed,
        lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      },
    });
    if (failed >= MAX_FAILED) await audit(user.id, "akun_terkunci", "user", user.id);
    return { error: "Username atau password salah." };
  }

  await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  await audit(user.id, "login", "user", user.id);

  const token = await signSession({ userId: user.id, name: user.name, roles: user.roles });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
