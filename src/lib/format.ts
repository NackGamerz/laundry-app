export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const ROLE_LABEL = { KASIR: "Kasir", OWNER: "Owner", ADMIN: "Admin" } as const;
export const UNIT_LABEL = { KG: "kg", PCS: "pcs", PAKET: "paket" } as const;

/** "Beban listrik" → "Listrik" untuk tampilan kategori pengeluaran. */
export const accLabel = (name: string) => {
  const s = name.replace(/^Beban /, "");
  return s.charAt(0).toUpperCase() + s.slice(1);
};
