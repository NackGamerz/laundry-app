import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { fmtDateTime } from "@/lib/time";

const ENTITY = { order: "Order", user: "Pengguna", service: "Layanan", customer: "Pelanggan", expense: "Pengeluaran", cash_shift: "Shift kas", outlet_setting: "Pengaturan", journal_entry: "Jurnal" } as Record<string, string>;

export default async function LogPage({ searchParams }: { searchParams: Promise<{ hal?: string }> }) {
  await requireUser(["OWNER", "ADMIN"]);
  const page = Math.max(1, Number((await searchParams).hal) || 1);
  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * 100,
    take: 100,
  });
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Log aktivitas</h1>
      <div className="card overflow-x-auto text-sm">
        <table className="w-full">
          <thead className="text-left text-slate-500"><tr><th className="py-1">Waktu</th><th>Pengguna</th><th>Aksi</th><th>Data</th></tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t border-slate-100">
                <td className="py-1 whitespace-nowrap">{fmtDateTime(l.createdAt)}</td>
                <td>{l.user?.name ?? "-"}</td>
                <td>{l.action.replaceAll("_", " ")}</td>
                <td>{ENTITY[l.entity] ?? l.entity} {l.entityId ? `#${l.entityId}` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        {page > 1 && <a className="btn-secondary" href={`/log?hal=${page - 1}`}>← Lebih baru</a>}
        {logs.length === 100 && <a className="btn-secondary" href={`/log?hal=${page + 1}`}>Lebih lama →</a>}
      </div>
    </div>
  );
}
