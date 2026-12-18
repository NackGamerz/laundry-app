// Jurnal otomatis. Setiap kejadian kasir memanggil postEntry di dalam transaksi database yang sama,
// sehingga data operasional dan pembukuan tidak pernah selisih.
import type { Prisma, PaymentMethod } from "@prisma/client";

export const ACC = {
  KAS: "1-100",
  BANK: "1-110",
  PIUTANG: "1-200",
  PENDAPATAN: "4-100",
  SELISIH_KAS: "5-600",
} as const;

export const cashAccount = (m: PaymentMethod) => (m === "TUNAI" ? ACC.KAS : ACC.BANK);

type Line = { code: string; debit?: number; credit?: number };

export async function postEntry(
  tx: Prisma.TransactionClient,
  reference: string,
  memo: string,
  lines: Line[],
  date: Date = new Date(),
) {
  const debit = lines.reduce((s, l) => s + (l.debit ?? 0), 0);
  const credit = lines.reduce((s, l) => s + (l.credit ?? 0), 0);
  if (debit !== credit) throw new Error(`Jurnal tidak seimbang (${reference}): debit ${debit} ≠ kredit ${credit}`);
  if (debit === 0) return null;

  const accounts = await tx.account.findMany({ where: { code: { in: lines.map((l) => l.code) } } });
  const idOf = (code: string) => {
    const a = accounts.find((x) => x.code === code);
    if (!a) throw new Error(`Akun ${code} belum ada. Jalankan npm run db:seed.`);
    return a.id;
  };

  return tx.journalEntry.create({
    data: {
      reference,
      memo,
      date,
      lines: {
        create: lines
          .filter((l) => (l.debit ?? 0) !== 0 || (l.credit ?? 0) !== 0)
          .map((l) => ({ accountId: idOf(l.code), debit: l.debit ?? 0, credit: l.credit ?? 0 })),
      },
    },
  });
}
