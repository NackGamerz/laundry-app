"use client";

import Image from "next/image";
import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-brand-100 via-white to-mint-100 p-4">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-200/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-mint-300/40 blur-3xl" />
      <form action={action} className="relative w-full max-w-sm space-y-4 rounded-3xl border border-white bg-white/85 p-6 shadow-xl backdrop-blur sm:p-8">
        <div className="flex flex-col items-center text-center">
          <Image src="/logo.png" alt="FreshPol Laundry" width={128} height={128} className="rounded-full shadow-md" priority />
          <p className="mt-3 text-sm text-slate-500">Masuk untuk melanjutkan</p>
        </div>
        <div>
          <label className="label" htmlFor="username">Username</label>
          <input id="username" name="username" className="input" autoComplete="username" autoCapitalize="none" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
        </div>
        {state.error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{state.error}</p>}
        <button className="btn w-full py-3" disabled={pending}>{pending ? "Memeriksa..." : "Masuk"}</button>
      </form>
    </main>
  );
}
