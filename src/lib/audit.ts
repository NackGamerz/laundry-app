import { Prisma } from "@prisma/client";
import { prisma } from "./db";

export async function audit(
  userId: number | null,
  action: string,
  entity: string,
  entityId: string | number | null,
  before?: unknown,
  after?: unknown,
) {
  await prisma.auditLog.create({
    data: {
      userId,
      action,
      entity,
      entityId: entityId == null ? null : String(entityId),
      before: before === undefined ? Prisma.JsonNull : (before as Prisma.InputJsonValue),
      after: after === undefined ? Prisma.JsonNull : (after as Prisma.InputJsonValue),
    },
  });
}
