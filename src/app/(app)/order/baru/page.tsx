import Link from "next/link";
import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getOpenShift } from "@/lib/shift";
import { NewOrderForm } from "./form";

export default async function NewOrderPage() {
  const user = await requireUser(["KASIR", "OWNER"]);
  const shift = await getOpenShift(user.id);
  if (!shift && !hasRole(user, ["OWNER"])) {
    return (
      <div className="card max-w-md space-y-2">
        <p>Buka shift dulu sebelum membuat order.</p>
        <Link href="/kas" className="btn">Ke menu Kas</Link>
      </div>
    );
  }
  const [services, customers] = await Promise.all([
    prisma.service.findMany({ where: { active: true }, orderBy: { id: "asc" }, select: { id: true, name: true, unit: true, price: true, durationHours: true, minQuantity: true } }),
    prisma.customer.findMany({ orderBy: { updatedAt: "desc" }, take: 2000, select: { id: true, name: true, phone: true } }),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="page-title">Order baru</h1>
      <NewOrderForm services={services.map((s) => ({ ...s, minQuantity: Number(s.minQuantity) }))} customers={customers} />
    </div>
  );
}
