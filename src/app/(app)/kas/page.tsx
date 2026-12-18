import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah } from "@/lib/format";
import { expectedCash, getOpenShift } from "@/lib/shift";
import { fmtDateTime } from "@/lib/time";
import { CloseShiftForm, OpenShiftForm } from "./forms";

export default async function CashPage() {
  const user = await requireUser(["KASIR", "OWNER"]);
  const shift = await getOpenShift(user.id);
  const isOwner = hasRole(user, ["OWNER"]);

  let summary: { tunai: number; nonTunai: number; expense: number; expected: number } | null = null;
  if (shift) {
    const [tunai, nonTunai, expense] = await Promise.all([
      prisma.payment.aggregate({ where: { shiftId: shift.id, method: "TUNAI" }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { shiftId: shift.id, method: { not: "TUNAI" } }, _sum: { amount: true } }),
      prisma.expense.aggregate({ where: { shiftId: shift.id, method: "TUNAI" }, _sum: { amount: true } }),
    ]);
    summary = {
      tunai: tunai._sum.amount ?? 0,
      nonTunai: nonTunai._sum.amount ?? 0,
      expense: expense._sum.amount ?? 0,
      expected: await expectedCash(shift.id),
    };
  }

  const history = await prisma.cashShift.findMany({
    where: { closedAt: { not: null }, ...(isOwner ? {} : { userId: user.id }) },
    include: { user: { select: { name: true } } },
    orderBy: { closedAt: "desc" },
    take: 20,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Kas shift</h1>
      {!shift && <OpenShiftForm />}
      {shift && summary && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card space-y-1 text-sm">
            <p className="font-semibold">Shift terbuka sejak {fmtDateTime(shift.openedAt)}</p>
            <p>Saldo awal: {rupiah(shift.openingCash)}</p>
            <p>Pembayaran tunai: {rupiah(summary.tunai)}</p>
            <p>Pengeluaran tunai dari laci: −{rupiah(summary.expense)}</p>
            <p>Pembayaran QRIS/transfer (tidak masuk laci): {rupiah(summary.nonTunai)}</p>
            <p className="pt-1 text-base font-semibold">Kas seharusnya di laci: {rupiah(summary.expected)}</p>
          </div>
          <CloseShiftForm />
        </div>
      )}

      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">Riwayat shift</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada shift yang ditutup.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr><th className="py-1">Kasir</th><th>Ditutup</th><th className="text-right">Seharusnya</th><th className="text-right">Dihitung</th><th className="text-right">Selisih</th></tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id} className="border-t border-slate-100">
                  <td className="py-1">{h.user.name}</td>
                  <td>{fmtDateTime(h.closedAt!)}</td>
                  <td className="text-right">{rupiah(h.expectedCash ?? 0)}</td>
                  <td className="text-right">{rupiah(h.countedCash ?? 0)}</td>
                  <td className={`text-right font-medium ${(h.difference ?? 0) < 0 ? "text-red-600" : (h.difference ?? 0) > 0 ? "text-amber-700" : "text-green-700"}`}>
                    {rupiah(h.difference ?? 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
