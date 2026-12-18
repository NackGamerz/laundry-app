"use client";

import { useActionState, useState, useTransition } from "react";
import type { OrderStatus } from "@prisma/client";
import { changeStatus, payOrder, pickUpOrder, requestVoid, type FormState } from "../actions";

export function StatusButtons({ orderId, options }: { orderId: number; options: { value: OrderStatus; label: string }[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  if (options.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="text-sm text-slate-600">Ubah status ke:</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            className="btn-secondary"
            disabled={pending}
            onClick={() => start(async () => {
              setError("");
              try { await changeStatus(orderId, o.value); } catch (e) { setError((e as Error).message); }
            })}
          >
            {o.label}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function PickUpButton({ orderId, disabled }: { orderId: number; disabled: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div>
      <button
        className="btn"
        disabled={disabled || pending}
        onClick={() => {
          if (!confirm("Tandai cucian sudah diambil pelanggan?")) return;
          start(async () => {
            setError("");
            try { await pickUpOrder(orderId); } catch (e) { setError((e as Error).message); }
          });
        }}
      >
        Serahkan ke pelanggan (diambil)
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function PayForm({ orderId, remaining }: { orderId: number; remaining: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(payOrder, {});
  const [amount, setAmount] = useState(String(remaining));
  return (
    <form action={action} className="card space-y-2">
      <h2 className="font-semibold">Terima pembayaran</h2>
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid grid-cols-2 gap-2">
        <input name="amount" inputMode="numeric" className="input" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} required />
        <select name="method" className="input" defaultValue="TUNAI">
          <option value="TUNAI">Tunai</option>
          <option value="QRIS">QRIS</option>
          <option value="TRANSFER">Transfer</option>
        </select>
      </div>
      <button className="btn" disabled={pending}>Simpan pembayaran</button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-green-700">Pembayaran tersimpan</p>}
    </form>
  );
}

export function VoidForm({ orderId, isOwner }: { orderId: number; isOwner: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestVoid, {});
  const [show, setShow] = useState(false);
  if (!show) return <button className="btn-secondary" onClick={() => setShow(true)}>{isOwner ? "Batalkan order" : "Ajukan pembatalan"}</button>;
  return (
    <form
      action={action}
      onSubmit={(e) => { if (isOwner && !confirm("Batalkan order ini? Uang yang sudah dibayar dicatat sebagai dikembalikan.")) e.preventDefault(); }}
      className="space-y-2"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <input name="reason" className="input" placeholder="Alasan pembatalan" required />
      <div className="flex gap-2">
        <button className="btn" disabled={pending}>{isOwner ? "Batalkan" : "Kirim ke owner"}</button>
        <button type="button" className="btn-secondary" onClick={() => setShow(false)}>Tutup</button>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-green-700">{isOwner ? "Order dibatalkan" : "Pengajuan terkirim ke owner"}</p>}
    </form>
  );
}
