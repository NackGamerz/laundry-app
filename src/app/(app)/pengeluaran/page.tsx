import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah, accLabel } from "@/lib/format";
import { METHOD_LABEL } from "@/lib/orders";
import { fmtDate } from "@/lib/time";
import { CapitalForm, ExpenseForm, VoidExpenseButton } from "./forms";

export default async function ExpensesPage() {
  const user = await requireUser(["KASIR", "OWNER"]);
  const isOwner = hasRole(user, ["OWNER"]);
  const [accounts, expenses] = await Promise.all([
    prisma.account.findMany({
      where: isOwner ? { OR: [{ type: "BEBAN" }, { code: { in: ["1-300", "1-500"] } }], NOT: { code: "5-600" } } : { type: "BEBAN", NOT: { code: "5-600" } },
      orderBy: { code: "asc" },
      select: { id: true, name: true },
    }),
    prisma.expense.findMany({
      where: isOwner ? {} : { userId: user.id },
      include: { account: { select: { name: true } }, user: { select: { name: true } } },
      orderBy: { date: "desc" },
      take: 100,
    }),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Pengeluaran</h1>
      <div className={`grid gap-4 ${isOwner ? "lg:grid-cols-2" : ""}`}>
        <ExpenseForm accounts={accounts} isOwner={isOwner} />
        {isOwner && <CapitalForm />}
      </div>
      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">Riwayat pengeluaran</h2>
        {expenses.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada pengeluaran.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr><th className="py-1">Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Oleh</th><th className="text-right">Jumlah</th><th /></tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id} className={`border-t border-slate-100 ${e.voidedAt ? "text-slate-400 line-through" : ""}`}>
                  <td className="py-1">{fmtDate(e.date)}</td>
                  <td>{accLabel(e.account.name)}</td>
                  <td>{e.description} <span className="text-xs text-slate-500">({METHOD_LABEL[e.method]})</span></td>
                  <td>{e.user.name}</td>
                  <td className="text-right">{rupiah(e.amount)}</td>
                  <td className="text-right">{isOwner && !e.voidedAt && <VoidExpenseButton id={e.id} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
