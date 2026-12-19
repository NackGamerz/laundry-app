"use client";

import { useActionState, useMemo, useState } from "react";
import type { ServiceUnit } from "@prisma/client";
import { createOrder, type FormState } from "../actions";

type Svc = { id: number; name: string; unit: ServiceUnit; price: number; durationHours: number; minQuantity: number };
type Cust = { id: number; name: string; phone: string };
type Line = { serviceId: number; quantity: string };

const rp = (n: number) => "Rp" + n.toLocaleString("id-ID");
const unitLabel = { KG: "kg", PCS: "pcs", PAKET: "paket" } as const;

export function NewOrderForm({ services, customers }: { services: Svc[]; customers: Cust[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createOrder, {});
  const [q, setQ] = useState("");
  const [customer, setCustomer] = useState<Cust | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [lines, setLines] = useState<Line[]>([{ serviceId: services[0]?.id ?? 0, quantity: "" }]);
  const [note, setNote] = useState("");
  const [dp, setDp] = useState("");
  const [dpMethod, setDpMethod] = useState("TUNAI");

  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2) return [];
    const digits = t.replace(/\D/g, "").replace(/^0/, "");
    return customers.filter((c) => c.name.toLowerCase().includes(t) || (digits.length >= 3 && c.phone.includes(digits))).slice(0, 8);
  }, [q, customers]);

  const priced = lines.map((l) => {
    const svc = services.find((s) => s.id === Number(l.serviceId));
    const qty = Number(l.quantity.replace(",", ".")) || 0;
    const billed = svc && qty > 0 ? Math.max(qty, svc.minQuantity) : qty;
    return { svc, qty, billed, subtotal: svc ? Math.round(billed * svc.price) : 0 };
  });
  const total = priced.reduce((a, p) => a + p.subtotal, 0);
  const dpNum = Number(dp) || 0;

  const payload = JSON.stringify({
    customerId: isNew ? undefined : customer?.id,
    newName: isNew ? newName : undefined,
    newPhone: isNew ? newPhone : undefined,
    note,
    items: priced.filter((p) => p.svc && p.qty > 0).map((p) => ({ serviceId: p.svc!.id, quantity: p.qty })),
    dp: dpNum,
    dpMethod,
  });

  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="payload" value={payload} />

      <section className="card space-y-2">
        <h2 className="font-semibold">Pelanggan</h2>
        {customer && !isNew ? (
          <div className="flex items-center justify-between rounded-md bg-brand-50 p-2 text-sm">
            <span><b>{customer.name}</b> · {customer.phone}</span>
            <button type="button" className="btn-secondary" onClick={() => setCustomer(null)}>Ganti</button>
          </div>
        ) : isNew ? (
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input className="input" placeholder="Nama pelanggan" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <input className="input" placeholder="No. HP (08...)" inputMode="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
            <button type="button" className="btn-secondary" onClick={() => setIsNew(false)}>Cari pelanggan lama</button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <input className="input" placeholder="Cari nama atau nomor HP" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
              <button type="button" className="btn-secondary whitespace-nowrap" onClick={() => { setIsNew(true); setNewName(/\d/.test(q) ? "" : q); setNewPhone(/\d/.test(q) ? q : ""); }}>
                + Pelanggan baru
              </button>
            </div>
            {matches.map((c) => (
              <button type="button" key={c.id} onClick={() => setCustomer(c)} className="block w-full rounded-md border border-slate-200 p-2 text-left text-sm hover:bg-slate-50">
                <b>{c.name}</b> · {c.phone}
              </button>
            ))}
            {q.trim().length >= 2 && matches.length === 0 && <p className="text-sm text-slate-500">Tidak ditemukan. Tambahkan sebagai pelanggan baru.</p>}
          </div>
        )}
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Layanan</h2>
        {lines.map((l, i) => {
          const p = priced[i];
          return (
            <div key={i} className="space-y-1">
            <div className="grid grid-cols-[1fr_6rem_auto] items-center gap-2 sm:grid-cols-[1fr_7rem_8rem_auto]">
              <select className="input" value={l.serviceId} onChange={(e) => setLine(i, { serviceId: Number(e.target.value) })}>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({rp(s.price)}/{unitLabel[s.unit]}{s.minQuantity > 0 ? `, min ${s.minQuantity} ${unitLabel[s.unit]}` : ""})</option>)}
              </select>
              <div className="flex items-center gap-1">
                <input className="input" inputMode="decimal" placeholder="0" value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} />
                <span className="text-sm text-slate-500">{p.svc ? unitLabel[p.svc.unit] : ""}</span>
              </div>
              <span className="hidden text-right text-sm sm:block">{rp(p.subtotal)}</span>
              <button type="button" className="btn-secondary" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label="Hapus baris">✕</button>
            </div>
            {p.svc && p.billed > p.qty && (
              <p className="text-xs text-amber-700">Di bawah minimal: ditagih {p.billed} {unitLabel[p.svc.unit]} = {rp(p.subtotal)}</p>
            )}
            </div>
          );
        })}
        <button type="button" className="btn-secondary" onClick={() => setLines((ls) => [...ls, { serviceId: services[0]?.id ?? 0, quantity: "" }])}>+ Tambah layanan</button>
        <textarea className="input" rows={2} placeholder="Catatan (mis. noda di kemeja putih, jangan diberi pewangi)" value={note} onChange={(e) => setNote(e.target.value)} />
      </section>

      <section className="card space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Total</h2>
          <span className="text-2xl font-semibold">{rp(total)}</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <div>
            <label className="label">Bayar sekarang / DP (Rp)</label>
            <input className="input" inputMode="numeric" placeholder="0" value={dp} onChange={(e) => setDp(e.target.value.replace(/\D/g, ""))} />
          </div>
          <div>
            <label className="label">Metode</label>
            <select className="input" value={dpMethod} onChange={(e) => setDpMethod(e.target.value)}>
              <option value="TUNAI">Tunai</option>
              <option value="QRIS">QRIS</option>
              <option value="TRANSFER">Transfer</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" className="btn-secondary" onClick={() => setDp(String(total))}>Lunas</button>
          </div>
        </div>
        {dpNum > 0 && <p className="text-sm text-slate-600">Sisa dibayar saat ambil: {rp(Math.max(0, total - dpNum))}</p>}
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button className="btn w-full" disabled={pending || total === 0 || (!customer && !isNew)}>
          {pending ? "Menyimpan..." : "Simpan order"}
        </button>
      </section>
    </form>
  );
}
