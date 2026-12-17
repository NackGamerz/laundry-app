import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";
import { CustomerForm } from "./form";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireUser(["KASIR", "OWNER"]);
  const q = ((await searchParams).q ?? "").trim();
  const digits = q.replace(/\D/g, "");
  const customers = await prisma.customer.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            ...(digits.length >= 3 ? [{ phone: { contains: normalizePhone(digits).replace(/^62/, "") } }] : []),
          ],
        }
      : {},
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Pelanggan</h1>
      <div className="card">
        <p className="mb-2 text-sm font-medium">Pelanggan baru</p>
        <CustomerForm />
      </div>
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Cari nama atau nomor HP" className="input" />
        <button className="btn-secondary">Cari</button>
      </form>
      <div className="card">
        {customers.length === 0 && <p className="text-sm text-slate-500">Belum ada pelanggan.</p>}
        {customers.map((c) => (
          <div key={c.id} className="border-b border-slate-100 py-2 last:border-0">
            <CustomerForm c={c} />
          </div>
        ))}
      </div>
    </div>
  );
}
