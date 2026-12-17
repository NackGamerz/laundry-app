"use client";

import { useActionState } from "react";
import { changePassword, type FormState } from "./actions";

export default function AccountPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, {});
  return (
    <form action={action} className="card max-w-sm space-y-3">
      <h1 className="text-lg font-semibold">Ganti password</h1>
      <input name="current" type="password" placeholder="Password lama" autoComplete="current-password" className="input" required />
      <input name="next" type="password" placeholder="Password baru (min. 8)" autoComplete="new-password" className="input" required />
      <input name="confirm" type="password" placeholder="Ulangi password baru" autoComplete="new-password" className="input" required />
      <div className="flex items-center gap-3">
        <button className="btn" disabled={pending}>Simpan</button>
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state.ok && <span className="text-sm text-green-700">Password diganti</span>}
      </div>
    </form>
  );
}
