import Link from "next/link";
import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/format";
import { logout } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const isStaff = hasRole(user, ["KASIR", "OWNER"]);
  const canEditServices = hasRole(user, ["OWNER", "ADMIN"]);
  const isAdmin = hasRole(user, ["ADMIN"]);
  const isOwner = hasRole(user, ["OWNER"]);
  const pendingVoids = isOwner ? await prisma.voidRequest.count({ where: { status: "MENUNGGU" } }) : 0;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/" className="font-semibold text-blue-700">Kasir Laundry</Link>
          <nav className="flex flex-wrap gap-3 text-sm">
            {isStaff && <Link href="/order" className="font-medium">Order</Link>}
            {isStaff && <Link href="/kas">Kas</Link>}
            {isStaff && <Link href="/pengeluaran">Pengeluaran</Link>}
            {isStaff && <Link href="/pelanggan">Pelanggan</Link>}
            {isOwner && <Link href="/laporan">Laporan</Link>}
            {isOwner && (
              <Link href="/persetujuan">
                Persetujuan{pendingVoids > 0 && <span className="ml-1 rounded-full bg-red-600 px-1.5 text-xs text-white">{pendingVoids}</span>}
              </Link>
            )}
            {canEditServices ? <Link href="/layanan">Layanan</Link> : isStaff && <Link href="/layanan">Daftar harga</Link>}
            {isAdmin && <Link href="/admin/pengguna">Pengguna</Link>}
            {isAdmin && <Link href="/admin/pengaturan">Pengaturan</Link>}
            {(isOwner || isAdmin) && <Link href="/log">Log</Link>}
            <Link href="/akun">Akun</Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {user.name} · {user.roles.map((r) => ROLE_LABEL[r]).join(", ")}
            </span>
            <form action={logout}>
              <button className="btn-secondary">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4">{children}</main>
    </div>
  );
}
