import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/format";
import { AppNav, type NavItem } from "@/components/app-nav";
import { logout } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const isStaff = hasRole(user, ["KASIR", "OWNER"]);
  const isOwner = hasRole(user, ["OWNER"]);
  const isAdmin = hasRole(user, ["ADMIN"]);
  const [pendingVoids, outlet] = await Promise.all([
    isOwner ? prisma.voidRequest.count({ where: { status: "MENUNGGU" } }) : 0,
    prisma.outletSetting.findUnique({ where: { id: 1 }, select: { name: true } }),
  ]);

  const items: NavItem[] = [
    { href: "/", label: "Beranda", icon: "home" },
    ...(isStaff ? ([
      { href: "/order", label: "Order", icon: "order" },
      { href: "/kas", label: "Kas", icon: "kas" },
      { href: "/pengeluaran", label: "Pengeluaran", icon: "expense" },
      { href: "/pelanggan", label: "Pelanggan", icon: "customer" },
    ] as NavItem[]) : []),
    ...(isOwner ? ([
      { href: "/laporan", label: "Laporan", icon: "report" },
      { href: "/persetujuan", label: "Persetujuan", icon: "approve", badge: pendingVoids },
    ] as NavItem[]) : []),
    { href: "/layanan", label: isOwner || isAdmin ? "Layanan & harga" : "Daftar harga", icon: "service" },
    ...(isAdmin ? ([
      { href: "/admin/pengguna", label: "Pengguna", icon: "users" },
      { href: "/admin/pengaturan", label: "Pengaturan", icon: "settings" },
    ] as NavItem[]) : []),
    ...(isOwner || isAdmin ? ([{ href: "/log", label: "Log aktivitas", icon: "log" }] as NavItem[]) : []),
    { href: "/akun", label: "Akun saya", icon: "account" },
  ];

  return (
    <div className="lg:flex">
      <AppNav
        items={items}
        outletName={outlet?.name ?? "FreshPol"}
        userName={user.name}
        roleLabel={user.roles.map((r) => ROLE_LABEL[r]).join(", ")}
        logout={logout}
        canOrder={isStaff}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-28 sm:p-6 md:pb-8">{children}</main>
    </div>
  );
}
