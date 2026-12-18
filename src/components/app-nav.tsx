"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3, CheckCircle2, ClipboardList, History, Home, LogOut, Menu, Plus, Settings, Shirt, UserCog, UserRound, Users, Wallet, Receipt, X,
} from "lucide-react";

const ICONS = { home: Home, order: ClipboardList, kas: Wallet, expense: Receipt, customer: Users, report: BarChart3, approve: CheckCircle2, service: Shirt, users: UserCog, settings: Settings, log: History, account: UserRound } as const;
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number };

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

function Brand({ outletName }: { outletName: string }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <Image src="/logo.png" alt="" width={40} height={40} className="rounded-full shadow-sm" priority />
      <div className="leading-tight">
        <p className="font-extrabold tracking-tight text-brand-600">{outletName}</p>
        <p className="text-[11px] font-medium text-navy/70">Laundry Andalan Kamu</p>
      </div>
    </Link>
  );
}

function NavLinks({ items, path, onClick }: { items: NavItem[]; path: string; onClick?: () => void }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((it) => {
        const Icon = ICONS[it.icon];
        const active = isActive(path, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            onClick={onClick}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`}
          >
            <Icon size={18} className={active ? "text-brand-600" : "text-slate-400"} />
            <span className="flex-1">{it.label}</span>
            {!!it.badge && <span className="rounded-full bg-red-600 px-1.5 text-xs text-white">{it.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppNav({
  items, outletName, userName, roleLabel, logout, canOrder,
}: { items: NavItem[]; outletName: string; userName: string; roleLabel: string; logout: () => Promise<void>; canOrder: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const userBox = (
    <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-mint-400 text-sm font-bold text-white">
        {userName.charAt(0).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold">{userName}</p>
        <p className="text-xs text-slate-500">{roleLabel}</p>
      </div>
      <form action={logout}>
        <button className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-red-600" title="Keluar" aria-label="Keluar"><LogOut size={18} /></button>
      </form>
    </div>
  );

  // Tab bawah di HP: menu yang paling sering dipakai kasir.
  const tabs = items.filter((i) => ["/", "/order", "/kas"].includes(i.href) || (!canOrder && i.href !== "/akun")).slice(0, 4);

  return (
    <>
      {/* Sidebar tablet besar & PC */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white/90 p-4 backdrop-blur lg:flex">
        <div className="mb-6 px-1"><Brand outletName={outletName} /></div>
        {canOrder && <Link href="/order/baru" className="btn mb-4 w-full"><Plus size={18} /> Order baru</Link>}
        <div className="flex-1 overflow-y-auto"><NavLinks items={items} path={path} /></div>
        {userBox}
      </aside>

      {/* Bar atas HP & tablet */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur lg:hidden">
        <Brand outletName={outletName} />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Buka menu"><Menu size={24} /></button>
      </header>

      {/* Laci menu HP */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-72 flex-col bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <Brand outletName={outletName} />
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Tutup menu"><X size={22} /></button>
            </div>
            <div className="flex-1 overflow-y-auto"><NavLinks items={items} path={path} onClick={() => setOpen(false)} /></div>
            {userBox}
          </div>
        </div>
      )}

      {/* Tab bawah HP */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md items-end justify-around px-2">
          {tabs.slice(0, 2).map((t) => <Tab key={t.href} item={t} active={isActive(path, t.href)} />)}
          {canOrder && (
            <Link href="/order/baru" className="-mt-5 flex flex-col items-center gap-0.5 px-2 pb-1.5 text-[11px] font-semibold text-brand-700">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-mint-500 text-white shadow-lg ring-4 ring-white"><Plus size={28} /></span>
              Order baru
            </Link>
          )}
          {tabs.slice(2).map((t) => <Tab key={t.href} item={t} active={isActive(path, t.href)} />)}
          <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 px-3 py-2 text-[11px] font-medium text-slate-500">
            <Menu size={22} /> Lainnya
          </button>
        </div>
      </nav>
    </>
  );
}

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = ICONS[item.icon];
  return (
    <Link href={item.href} className={`relative flex flex-col items-center gap-0.5 px-3 py-2 text-[11px] font-medium ${active ? "text-brand-700" : "text-slate-500"}`}>
      <Icon size={22} />
      {item.label}
      {!!item.badge && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-600" />}
    </Link>
  );
}
