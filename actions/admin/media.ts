"use server";

import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { ActionState } from "@/lib/action-state";
import { guarded } from "@/lib/admin-action";
import { logActivity } from "@/lib/activity";
import { ALLOWED_IMAGE_FORMATS, MAX_IMAGE_BYTES, deleteCloudinaryImage, isOurCloudinaryUrl } from "@/lib/cloudinary/server";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/url";
import { requirePermission } from "@/lib/auth/session";

const S = schema;
export type MediaItem = typeof S.media.$inferSelect;

const registerSchema = z.object({
  url: z.string().url().startsWith("https://"),
  publicId: z.string().min(3).max(300).startsWith("lumivex/"),
  format: z.string().toLowerCase().refine((f) => ALLOWED_IMAGE_FORMATS.includes(f), "Unsupported image format."),
  width: z.number().int().positive().max(20000).optional(),
  height: z.number().int().positive().max(20000).optional(),
  bytes: z.number().int().positive().max(MAX_IMAGE_BYTES, "Image is larger than 5 MB.").optional(),
});

/** Called after a browser upload completes. We only accept URLs from our own Cloudinary account. */
export async function registerMedia(input: unknown): Promise<ActionState & { item?: MediaItem }> {
  const result = await guarded("media", async (user) => {
    const d = registerSchema.parse(input);
    if (!isOurCloudinaryUrl(d.url)) return { ok: false, message: "That image does not belong to this site's Cloudinary account." };
    const url = optimizeCloudinaryUrl(d.url);
    await db
      .insert(S.media)
      .values({ url, publicId: d.publicId, format: d.format, width: d.width, height: d.height, bytes: d.bytes, folder: "lumivex", uploadedBy: user.id })
      .onConflictDoNothing({ target: S.media.publicId });
    await logActivity(user, "create", "media", `Uploaded image ${d.publicId.split("/").pop()}`);
    return { ok: true };
  });
  if (!result.ok) return result;
  const [item] = await db.select().from(S.media).where(eq(S.media.publicId, (input as { publicId: string }).publicId)).limit(1);
  return { ok: true, item };
}

export async function listMedia(q = "", page = 1): Promise<{ items: MediaItem[]; total: number; error?: string }> {
  try {
    await requirePermission("media");
  } catch {
    return { items: [], total: 0, error: "Not authorised." };
  }
  const term = q.trim() ? `%${q.trim().replace(/[%_\\]/g, "\\$&")}%` : null;
  const where = term ? or(ilike(S.media.publicId, term), ilike(S.media.alt, term)) : undefined;
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(S.media).where(where);
  const items = await db.select().from(S.media).where(where).orderBy(desc(S.media.createdAt)).limit(24).offset((Math.max(1, page) - 1) * 24);
  return { items, total };
}

export async function deleteMedia(id: string): Promise<ActionState> {
  return guarded("media", async (user) => {
    const [item] = await db.select().from(S.media).where(eq(S.media.id, id)).limit(1);
    if (!item) return { ok: false, message: "That image no longer exists." };
    await deleteCloudinaryImage(item.publicId);
    await db.delete(S.media).where(eq(S.media.id, id));
    await logActivity(user, "delete", "media", `Deleted image ${item.publicId.split("/").pop()}`, id);
    return { ok: true, message: "Image deleted. Pages that still reference it will show a missing image until updated." };
  });
}

export async function updateMediaAlt(id: string, alt: string): Promise<ActionState> {
  return guarded("media", async () => {
    await db.update(S.media).set({ alt: alt.trim().slice(0, 200) || null }).where(eq(S.media.id, id));
    return { ok: true, message: "Alt text saved." };
  });
}
