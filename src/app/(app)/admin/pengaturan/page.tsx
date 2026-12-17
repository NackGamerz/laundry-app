import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SettingsForm } from "./form";

export default async function SettingsPage() {
  await requireUser(["ADMIN"]);
  const s = await prisma.outletSetting.findUnique({ where: { id: 1 } });
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Pengaturan outlet</h1>
      <SettingsForm s={s} />
    </div>
  );
}
