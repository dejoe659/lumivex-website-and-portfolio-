"use server";

import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ActionState } from "@/lib/action-state";
import { guarded } from "@/lib/admin-action";
import { logActivity } from "@/lib/activity";
import { leadUpdateSchema } from "@/lib/validations/admin";

const S = schema;
type Kind = "inquiries" | "quotes";
const T = (k: Kind) => (k === "inquiries" ? S.inquiries : S.quoteRequests);

export async function updateLead(kind: Kind, id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(kind, async (user) => {
    const d = leadUpdateSchema.parse(Object.fromEntries(fd));
    const t = T(kind);
    const res = await db.update(t).set({ status: d.status, internalNotes: d.internalNotes }).where(eq(t.id, id)).returning({ reference: t.reference });
    if (!res.length) return { ok: false, message: "That record no longer exists." };
    await logActivity(user, "update", kind === "inquiries" ? "inquiry" : "quote_request", `Updated ${res[0].reference}: status ${d.status}`, id);
    return { ok: true, message: "Saved." };
  });
}

export async function setLeadRead(kind: Kind, id: string, isRead: boolean): Promise<ActionState> {
  return guarded(kind, async () => {
    const t = T(kind);
    await db.update(t).set({ isRead }).where(eq(t.id, id));
    return { ok: true, message: isRead ? "Marked as read." : "Marked as unread." };
  });
}

export async function deleteLead(kind: Kind, id: string): Promise<ActionState> {
  return guarded(kind, async (user) => {
    const t = T(kind);
    const res = await db.delete(t).where(eq(t.id, id)).returning({ reference: t.reference });
    if (res.length) await logActivity(user, "delete", kind === "inquiries" ? "inquiry" : "quote_request", `Deleted ${res[0].reference}`, id);
    return { ok: true, message: "Deleted." };
  });
}

export async function setSubscriberStatus(id: string, status: "active" | "unsubscribed"): Promise<ActionState> {
  return guarded("newsletter", async (user) => {
    await db
      .update(S.newsletterSubscribers)
      .set(status === "active" ? { status, consentAt: new Date(), unsubscribedAt: null, consentSource: "admin" } : { status, unsubscribedAt: new Date() })
      .where(eq(S.newsletterSubscribers.id, id));
    await logActivity(user, "update", "subscriber", `Set a subscriber to ${status}`, id);
    return { ok: true, message: "Updated." };
  });
}

export async function deleteSubscriber(id: string): Promise<ActionState> {
  return guarded("newsletter", async (user) => {
    await db.delete(S.newsletterSubscribers).where(eq(S.newsletterSubscribers.id, id));
    await logActivity(user, "delete", "subscriber", "Removed a subscriber", id);
    return { ok: true, message: "Subscriber removed." };
  });
}
