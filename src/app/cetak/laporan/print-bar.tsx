"use client";

import { useEffect } from "react";

export function PrintBar() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center justify-center gap-2 border-b border-slate-200 bg-white/95 p-3 text-sm print:hidden">
      <span className="text-slate-600">Di jendela cetak, pilih tujuan <b>Simpan sebagai PDF</b>.</span>
      <button className="btn" onClick={() => window.print()}>Simpan PDF</button>
      <button className="btn-secondary" onClick={() => window.close()}>Tutup</button>
    </div>
  );
}
