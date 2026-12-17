import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { EditUserRow, NewUserForm } from "./forms";

export default async function UsersPage() {
  await requireUser(["ADMIN"]);
  const users = await prisma.user.findMany({
    select: { id: true, name: true, username: true, roles: true, active: true },
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Pengguna</h1>
      <NewUserForm />
      <div className="card">{users.map((u) => <EditUserRow key={u.id} u={u} />)}</div>
    </div>
  );
}
