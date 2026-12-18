import { db } from "@/server/db";
import { auditLogs } from "@/server/db/schema";

export async function recordAuditLog(params: {
  actorUserId: number | null;
  action: string;
  entityType: string;
  entityId: string | number;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await db.insert(auditLogs).values({
    actorUserId: params.actorUserId,
    action: params.action,
    entityType: params.entityType,
    entityId: String(params.entityId),
    metadata: params.metadata ?? null,
  });
}
