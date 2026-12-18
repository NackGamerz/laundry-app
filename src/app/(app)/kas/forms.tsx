"use client";

import { useActionState } from "react";
import { closeShift, openShift, type FormState } from "./actions";

export function OpenShiftForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(openShift, {});
  return (
    <form action={action} className="card max-w-sm space-y-3">
      <h2 className="font-semibold">Buka shift</h2>
      <div>
        <label className="label">Uang di laci saat mulai (Rp)</label>
        <input name="openingCash" type="number" min={0} step={1000} defaultValue={0} className="input" required />
      </div>
      <button className="btn" disabled={pending}>Buka shift</button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}

export function CloseShiftForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(closeShift, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Tutup shift sekarang? Setelah ditutup, uang di laci tidak bisa diubah lagi.")) e.preventDefault();
      }}
      className="card max-w-sm space-y-3"
    >
      <h2 className="font-semibold">Tutup shift</h2>
      <div>
        <label className="label">Uang yang dihitung di laci (Rp)</label>
        <input name="countedCash" type="number" min={0} step={500} className="input" required />
      </div>
      <button className="btn" disabled={pending}>Tutup shift</button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
