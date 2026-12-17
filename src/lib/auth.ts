import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { prisma } from "./db";
import { SESSION_COOKIE, verifySession } from "./session";

export type CurrentUser = { id: number; name: string; username: string; roles: Role[] };

/** Ambil pengguna yang sedang login, dicek ulang ke database (akun nonaktif langsung ditolak). */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, username: true, roles: true, active: true },
  });
  if (!user || !user.active) return null;
  return { id: user.id, name: user.name, username: user.username, roles: user.roles };
}

export function hasRole(user: CurrentUser, roles: Role[]) {
  return user.roles.some((r) => roles.includes(r));
}

/** Wajib login; jika `roles` diisi, pengguna harus punya salah satunya. Dipakai di halaman dan server action. */
export async function requireUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !hasRole(user, roles)) redirect("/?ditolak=1");
  return user;
}
