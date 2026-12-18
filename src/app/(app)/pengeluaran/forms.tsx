"use client";

import { accLabel } from "@/lib/format";
import { useActionState, useTransition } from "react";
import { createExpense, recordCapital, voidExpense, type FormState } from "./actions";

type Acc = { id: number; name: string };

export function ExpenseForm({ accounts, isOwner }: { accounts: Acc[]; isOwner: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createExpense, {});
  return (
    <form action={action} className="card grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Catat pengeluaran{isOwner ? "" : " (kas kecil dari laci)"}</h2>
      <div>
        <label className="label">Kategori</label>
        <select name="accountId" className="input">{accounts.map((a) => <option key={a.id} value={a.id}>{accLabel(a.name)}</option>)}</select>
      </div>
      <div>
        <label className="label">Jumlah (Rp)</label>
        <input name="amount" inputMode="numeric" className="input" required />
      </div>
      <div className="sm:col-span-2">
        <label className="label">Keterangan</label>
        <input name="description" className="input" placeholder="mis. beli deterjen 5 liter" required />
      </div>
      {isOwner && (
        <>
          <div>
            <label className="label">Dibayar dengan</label>
            <select name="method" className="input" defaultValue="TUNAI">
              <option value="TUNAI">Tunai</option>
              <option value="TRANSFER">Transfer / rekening</option>
              <option value="QRIS">QRIS</option>
            </select>
          </div>
          <div>
            <label className="label">Tanggal (kosongkan = hari ini)</label>
            <input name="date" type="date" className="input" />
          </div>
        </>
      )}
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn" disabled={pending}>Simpan</button>
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state.ok && <span className="text-sm text-green-700">Tersimpan</span>}
      </div>
    </form>
  );
}

export function CapitalForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(recordCapital, {});
  return (
    <form action={action} className="card grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Modal dan prive</h2>
      <p className="text-xs text-slate-500 sm:col-span-2">Saat pertama memakai aplikasi, catat uang yang sudah ada di laci dan di rekening usaha sebagai setoran modal, agar saldo kas di laporan benar.</p>
      <div>
        <label className="label">Jenis</label>
        <select name="kind" className="input">
          <option value="MODAL">Setoran modal (uang pribadi masuk ke usaha)</option>
          <option value="PRIVE">Prive (uang usaha diambil untuk pribadi)</option>
        </select>
      </div>
      <div>
        <label className="label">Jumlah (Rp)</label>
        <input name="amount" inputMode="numeric" className="input" required />
      </div>
      <div>
        <label className="label">Lewat</label>
        <select name="method" className="input">
          <option value="TUNAI">Tunai</option>
          <option value="TRANSFER">Rekening</option>
        </select>
      </div>
      <div>
        <label className="label">Keterangan</label>
        <input name="description" className="input" />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn" disabled={pending}>Simpan</button>
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state.ok && <span className="text-sm text-green-700">Tersimpan</span>}
      </div>
    </form>
  );
}

export function VoidExpenseButton({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="text-xs text-red-600 underline disabled:opacity-50"
      disabled={pending}
      onClick={() => {
        if (!confirm("Batalkan pengeluaran ini?")) return;
        start(async () => {
          try { await voidExpense(id); } catch (e) { alert((e as Error).message); }
        });
      }}
    >
      batalkan
    </button>
  );
}
