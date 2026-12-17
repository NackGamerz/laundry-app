"use client";

import { useActionState } from "react";
import type { Role } from "@prisma/client";
import { createUser, updateUser, type FormState } from "./actions";

const ROLES: { v: Role; l: string }[] = [
  { v: "KASIR", l: "Kasir" },
  { v: "OWNER", l: "Owner" },
  { v: "ADMIN", l: "Admin" },
];

function RoleBoxes({ selected }: { selected?: Role[] }) {
  return (
    <div className="flex gap-3 text-sm">
      {ROLES.map((r) => (
        <label key={r.v} className="flex items-center gap-1">
          <input type="checkbox" name={`role_${r.v}`} defaultChecked={selected?.includes(r.v)} /> {r.l}
        </label>
      ))}
    </div>
  );
}

function Status({ s }: { s: FormState }) {
  if (s.error) return <span className="text-xs text-red-600">{s.error}</span>;
  if (s.ok) return <span className="text-xs text-green-700">Tersimpan</span>;
  return null;
}

export function NewUserForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createUser, {});
  return (
    <form action={action} className="card grid gap-3 sm:grid-cols-3">
      <input name="name" placeholder="Nama" className="input" required />
      <input name="username" placeholder="Username" autoCapitalize="none" className="input" required />
      <input name="password" type="password" placeholder="Password (min. 8)" autoComplete="new-password" className="input" required />
      <RoleBoxes selected={["KASIR"]} />
      <div className="flex items-center gap-2 sm:col-span-2">
        <button className="btn" disabled={pending}>Tambah pengguna</button>
        <Status s={state} />
      </div>
    </form>
  );
}

type UserRow = { id: number; name: string; username: string; roles: Role[]; active: boolean };

export function EditUserRow({ u }: { u: UserRow }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateUser, {});
  return (
    <form action={action} className="grid gap-2 border-b border-slate-100 py-3 last:border-0 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center">
      <input type="hidden" name="id" value={u.id} />
      <div>
        <input name="name" defaultValue={u.name} className="input" required />
        <p className="mt-1 text-xs text-slate-500">@{u.username}</p>
      </div>
      <div className="space-y-1">
        <RoleBoxes selected={u.roles} />
        <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="active" defaultChecked={u.active} /> Aktif</label>
      </div>
      <input name="password" type="password" placeholder="Password baru (kosongkan jika tetap)" autoComplete="new-password" className="input" />
      <div className="flex items-center gap-2">
        <button className="btn-secondary" disabled={pending}>Simpan</button>
        <Status s={state} />
      </div>
    </form>
  );
}
