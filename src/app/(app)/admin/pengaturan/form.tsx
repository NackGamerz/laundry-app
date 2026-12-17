"use client";

import { useActionState } from "react";
import type { OutletSetting } from "@prisma/client";
import { saveSettings, type FormState } from "./actions";

export function SettingsForm({ s }: { s: OutletSetting | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, {});
  return (
    <form action={action} className="card max-w-xl space-y-3">
      <div><label className="label">Nama outlet</label><input name="name" defaultValue={s?.name} className="input" required /></div>
      <div><label className="label">Alamat</label><input name="address" defaultValue={s?.address} className="input" /></div>
      <div><label className="label">No. telepon / WA outlet</label><input name="phone" defaultValue={s?.phone} className="input" /></div>
      <div><label className="label">Catatan kaki nota</label><textarea name="receiptFooter" defaultValue={s?.receiptFooter} rows={3} className="input" /></div>
      <div>
        <label className="label">Lebar kertas nota</label>
        <select name="paperWidth" defaultValue={s?.paperWidth ?? 58} className="input">
          <option value={58}>58 mm</option>
          <option value={80}>80 mm</option>
        </select>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn" disabled={pending}>Simpan</button>
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state.ok && <span className="text-sm text-green-700">Tersimpan</span>}
      </div>
    </form>
  );
}
