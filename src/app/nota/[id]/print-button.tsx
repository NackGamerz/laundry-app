"use client";

export function PrintButton() {
  return (
    <div className="flex gap-2">
      <button className="btn" onClick={() => window.print()}>Cetak</button>
      <button className="btn-secondary" onClick={() => window.close()}>Tutup</button>
    </div>
  );
}
