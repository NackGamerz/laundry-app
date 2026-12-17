import Link from "next/link";
import { requireUser, hasRole } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";
import { logout } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const isStaff = hasRole(user, ["KASIR", "OWNER"]);
  const canEditServices = hasRole(user, ["OWNER", "ADMIN"]);
  const isAdmin = hasRole(user, ["ADMIN"]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/" className="font-semibold text-blue-700">Kasir Laundry</Link>
          <nav className="flex flex-wrap gap-3 text-sm">
            {isStaff && <Link href="/pelanggan">Pelanggan</Link>}
            {canEditServices ? <Link href="/layanan">Layanan</Link> : isStaff && <Link href="/layanan">Daftar harga</Link>}
            {isAdmin && <Link href="/admin/pengguna">Pengguna</Link>}
            {isAdmin && <Link href="/admin/pengaturan">Pengaturan</Link>}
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
