import { requireUser, hasRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rupiah, UNIT_LABEL } from "@/lib/format";
import { EditServiceRow, NewServiceForm } from "./forms";

export default async function ServicesPage() {
  const user = await requireUser();
  const canEdit = hasRole(user, ["OWNER", "ADMIN"]);
  const services = await prisma.service.findMany({
    where: canEdit ? {} : { active: true },
    orderBy: [{ active: "desc" }, { id: "asc" }],
  });

  return (
    <div className="space-y-4">
      <h1 className="page-title">{canEdit ? "Layanan dan harga" : "Daftar harga"}</h1>
      {canEdit ? (
        <>
          <NewServiceForm />
          <div className="card">
            <div className="hidden gap-2 pb-2 text-xs font-medium text-slate-500 sm:grid sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto_auto]">
              <span>Nama</span><span>Satuan</span><span>Harga (Rp)</span><span>Lama (jam)</span><span>Minimal</span><span /><span />
            </div>
            {services.map((s) => <EditServiceRow key={s.id} s={{ ...s, minQuantity: Number(s.minQuantity) }} />)}
          </div>
        </>
      ) : (
        <div className="card divide-y divide-slate-100">
          {services.map((s) => (
            <div key={s.id} className="flex justify-between py-2 text-sm">
              <span>{s.name}</span>
              <span className="text-right font-medium">{rupiah(s.price)} / {UNIT_LABEL[s.unit]}{Number(s.minQuantity) > 0 && <span className="block text-xs font-normal text-slate-500">min. {Number(s.minQuantity)} {UNIT_LABEL[s.unit]}</span>}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
