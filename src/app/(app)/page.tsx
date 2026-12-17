import Link from "next/link";
import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function Home({ searchParams }: { searchParams: Promise<{ ditolak?: string }> }) {
  const user = await requireUser();
  const { ditolak } = await searchParams;
  const [customers, services] = await Promise.all([
    prisma.customer.count(),
    prisma.service.count({ where: { active: true } }),
  ]);

  return (
    <div className="space-y-4">
      {ditolak && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">Kamu tidak punya akses ke halaman itu.</p>}
      <h1 className="text-xl font-semibold">Halo, {user.name}</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {hasRole(user, ["KASIR", "OWNER"]) && (
          <Link href="/pelanggan" className="card hover:border-blue-400">
            <p className="text-sm text-slate-500">Pelanggan</p>
            <p className="text-2xl font-semibold">{customers}</p>
          </Link>
        )}
        <Link href="/layanan" className="card hover:border-blue-400">
          <p className="text-sm text-slate-500">Layanan aktif</p>
          <p className="text-2xl font-semibold">{services}</p>
        </Link>
      </div>
      <p className="text-sm text-slate-500">Menu order, pembayaran, dan laporan menyusul di tahap 2 dan 3.</p>
    </div>
  );
}
