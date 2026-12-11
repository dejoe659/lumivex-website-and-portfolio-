import "server-only";
import { db } from "@/db";

/**
 * Runs several statements atomically. The Neon HTTP driver executes a batch as a single
 * transaction, so related writes (e.g. project + screenshots) either all succeed or all roll back.
 */
export function runBatch(statements: unknown[]) {
  return db.batch(statements as unknown as Parameters<typeof db.batch>[0]);
}
