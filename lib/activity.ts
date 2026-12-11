import "server-only";
import { db, schema } from "@/db";
import type { AdminUser } from "@/lib/auth/session";

/** Records an administrative action. Never throws and never receives secrets. */
export async function logActivity(
  actor: Pick<AdminUser, "id" | "name">,
  action: string,
  entity: string,
  summary: string,
  entityId?: string,
) {
  try {
    await db.insert(schema.activityLogs).values({
      actorId: actor.id,
      actorName: actor.name,
      action,
      entity,
      entityId: entityId ?? null,
      summary: summary.slice(0, 300),
    });
  } catch (err) {
    console.error("[activity] failed to write log", err);
  }
}
