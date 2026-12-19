"use client";

import { useActionState } from "react";
import type { Service } from "@prisma/client";

type ServiceRow = Omit<Service, "minQuantity"> & { minQuantity: number };
import { createService, updateService, type FormState } from "./actions";

const units = [
  { v: "KG", l: "per kg" },
  { v: "PCS", l: "per pcs" },
  { v: "PAKET", l: "per paket" },
];

export function NewServiceForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createService, {});
  return (
    <form action={action} className="card grid gap-3 sm:grid-cols-6 sm:items-end">
      <div className="sm:col-span-2">
        <label className="label">Nama layanan</label>
        <input name="name" className="input" required />
      </div>
      <div>
        <label className="label">Satuan</label>
        <select name="unit" className="input">{units.map((u) => <option key={u.v} value={u.v}>{u.l}</option>)}</select>
      </div>
      <div>
        <label className="label">Harga (Rp)</label>
        <input name="price" type="number" min={0} step={500} className="input" required />
      </div>
      <div>
        <label className="label">Lama (jam)</label>
        <input name="durationHours" type="number" min={1} defaultValue={48} className="input" required />
      </div>
      <div>
        <label className="label">Minimal</label>
        <input name="minQuantity" type="number" min={0} step={0.5} defaultValue={0} className="input" />
      </div>
      <div className="sm:col-span-6 flex items-center gap-3">
        <button className="btn" disabled={pending}>Tambah layanan</button>
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state.ok && <span className="text-sm text-green-700">Tersimpan</span>}
      </div>
    </form>
  );
}

export function EditServiceRow({ s }: { s: ServiceRow }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateService, {});
  return (
    <form action={action} className="grid gap-2 border-b border-slate-100 py-2 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto_auto] sm:items-center">
      <input type="hidden" name="id" value={s.id} />
      <input name="name" defaultValue={s.name} className="input" required />
      <select name="unit" defaultValue={s.unit} className="input">{units.map((u) => <option key={u.v} value={u.v}>{u.l}</option>)}</select>
      <input name="price" type="number" min={0} step={500} defaultValue={s.price} className="input" required />
      <input name="durationHours" type="number" min={1} defaultValue={s.durationHours} className="input" required />
      <input name="minQuantity" type="number" min={0} step={0.5} defaultValue={s.minQuantity} className="input" title="Minimal (kg/pcs)" />
      <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="active" defaultChecked={s.active} /> Aktif</label>
      <div className="flex items-center gap-2">
        <button className="btn-secondary" disabled={pending}>Simpan</button>
        {state.error && <span className="text-xs text-red-600">{state.error}</span>}
        {state.ok && <span className="text-xs text-green-700">✓</span>}
      </div>
    </form>
  );
}
