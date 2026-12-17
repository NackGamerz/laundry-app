"use client";

import { useActionState } from "react";
import type { Customer } from "@prisma/client";
import { saveCustomer, type FormState } from "./actions";

export function CustomerForm({ c }: { c?: Customer }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCustomer, {});
  return (
    <form action={action} className="grid gap-2 sm:grid-cols-[1.2fr_1fr_1.5fr_1fr_auto] sm:items-center">
      {c && <input type="hidden" name="id" value={c.id} />}
      <input name="name" placeholder="Nama" defaultValue={c?.name} className="input" required />
      <input name="phone" placeholder="No. HP (08...)" inputMode="tel" defaultValue={c?.phone} className="input" required />
      <input name="address" placeholder="Alamat" defaultValue={c?.address} className="input" />
      <input name="note" placeholder="Catatan" defaultValue={c?.note} className="input" />
      <div className="flex items-center gap-2">
        <button className={c ? "btn-secondary" : "btn"} disabled={pending}>{c ? "Simpan" : "Tambah"}</button>
        {state.error && <span className="text-xs text-red-600">{state.error}</span>}
        {state.ok && <span className="text-xs text-green-700">✓</span>}
      </div>
    </form>
  );
}
