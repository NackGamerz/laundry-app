export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const ROLE_LABEL = { KASIR: "Kasir", OWNER: "Owner", ADMIN: "Admin" } as const;
export const UNIT_LABEL = { KG: "kg", PCS: "pcs", PAKET: "paket" } as const;

/** "Beban listrik" → "Listrik" untuk tampilan kategori pengeluaran. */
export const accLabel = (name: string) => {
  const s = name.replace(/^Beban /, "");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Teks jumlah pada nota: "2 kg (ditagih min. 3 kg)" bila terkena minimal. */
export function qtyText(i: { quantity: unknown; billedQuantity?: unknown; unit: keyof typeof UNIT_LABEL }) {
  const q = Number(i.quantity);
  const b = i.billedQuantity == null ? q : Number(i.billedQuantity);
  const u = UNIT_LABEL[i.unit];
  return b > q ? `${q} ${u} (ditagih min. ${b} ${u})` : `${q} ${u}`;
}
