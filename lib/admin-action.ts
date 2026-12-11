import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { AuthorizationError, requirePermission, type AdminUser } from "@/lib/auth/session";
import type { Resource } from "@/lib/auth/permissions";

/**
 * Wraps an admin server action: verifies the session and permission on the SERVER
 * (client role information is never trusted), then converts errors to friendly messages.
 */
export async function guarded(
  resource: Resource,
  fn: (user: AdminUser) => Promise<ActionState>,
): Promise<ActionState> {
  try {
    const user = await requirePermission(resource);
    return await fn(user);
  } catch (err) {
    if (err instanceof AuthorizationError) return { ok: false, message: err.message };
    if (err instanceof z.ZodError) {
      return { ok: false, message: "Please correct the highlighted fields.", fieldErrors: z.flattenError(err).fieldErrors };
    }
    const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") return { ok: false, message: "That value is already in use. Please choose a different slug or email." };
    if (code === "23503") return { ok: false, message: "This record is linked to other data and cannot be changed that way." };
    console.error("[admin-action]", err instanceof Error ? err.message : err);
    return { ok: false, message: "Something went wrong while saving. Please try again." };
  }
}

/** Re-renders public pages after content changes. */
export function refreshPublic() {
  revalidatePath("/", "layout");
}

export function fdString(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}
export function fdBool(fd: FormData, key: string) {
  return fd.get(key) === "on" || fd.get(key) === "true";
}
