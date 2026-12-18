import { prisma } from "./db";

export function getOpenShift(userId: number) {
  return prisma.cashShift.findFirst({ where: { userId, closedAt: null }, orderBy: { openedAt: "desc" } });
}

/** Kas yang seharusnya ada di laci: saldo awal + semua pembayaran tunai di shift ini (refund tercatat negatif). */
export async function expectedCash(shiftId: number) {
  const shift = await prisma.cashShift.findUniqueOrThrow({ where: { id: shiftId } });
  const [pay, exp] = await Promise.all([
    prisma.payment.aggregate({ where: { shiftId, method: "TUNAI" }, _sum: { amount: true } }),
    prisma.expense.aggregate({ where: { shiftId, method: "TUNAI" }, _sum: { amount: true } }),
  ]);
  return shift.openingCash + (pay._sum.amount ?? 0) - (exp._sum.amount ?? 0);
}
