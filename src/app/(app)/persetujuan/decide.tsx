"use client";

import { useTransition } from "react";
import { decideVoid } from "../order/actions";

export function DecideButtons({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-2">
      <button className="btn" disabled={pending} onClick={() => confirm("Setujui pembatalan?") && start(() => decideVoid(id, true))}>Setujui</button>
      <button className="btn-secondary" disabled={pending} onClick={() => start(() => decideVoid(id, false))}>Tolak</button>
    </div>
  );
}
