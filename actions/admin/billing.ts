"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { financialAudit, payments, quotations } from "@/db/schema";
import { user as userTable } from "@/db/schema/auth";
import type { ActionState } from "@/lib/action-state";
import { guarded } from "@/lib/admin-action";
import { sendEmail } from "@/lib/email/send";
import { quotationSentEmail } from "@/lib/email/templates";
import { verifyAndApply } from "@/lib/payments/apply";
import { formatMoney, isAllowedCurrency } from "@/lib/payments/money";
import { makeRef } from "@/lib/payments/refs";
import { quotationSchema } from "@/lib/validations/billing";
import { absoluteUrl } from "@/lib/utils";

const audit = (u: { id: string; name: string }, action: string, entity: string, entityId: string, details: Record<string, unknown>) =>
  db.insert(financialAudit).values({ actorId: u.id, actorName: u.name, action, entity, entityId, details });

export async function saveQuotation(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("billing", async (user) => {
    const d = quotationSchema.parse(Object.fromEntries(fd));
    if (!isAllowedCurrency(d.currency)) return { ok: false, message: "USD is not enabled for this Paystack account.", fieldErrors: { currency: ["Not enabled"] } };
    const [client] = await db.select({ id: userTable.id, role: userTable.role }).from(userTable).where(eq(userTable.email, d.clientEmail)).limit(1);
    if (!client || client.role !== "client") return { ok: false, message: "No client account with that email.", fieldErrors: { clientEmail: ["No client account with this email"] } };

    const values = {
      clientId: client.id,
      title: d.title,
      serviceCategory: d.serviceCategory || null,
      scope: d.scope,
      terms: d.terms,
      totalAmount: d.amount,
      currency: d.currency,
      validUntil: new Date(Date.now() + d.validDays * 86_400_000),
      quoteRequestId: d.quoteRequestId || null,
    };
    if (id) {
      const res = await db.update(quotations).set(values).where(and(eq(quotations.id, id), eq(quotations.status, "draft"))).returning({ id: quotations.id });
      if (!res.length) return { ok: false, message: "Only draft quotations can be edited." };
      return { ok: true, message: "Draft saved.", redirectTo: `/admin/quotations/${id}` };
    }
    const [row] = await db.insert(quotations).values({ ...values, reference: makeRef("QTN"), createdBy: user.id }).returning({ id: quotations.id });
    await audit(user, "quotation.created", "quotation", row.id, { total: d.amount, currency: d.currency });
    return { ok: true, message: "Draft created.", redirectTo: `/admin/quotations/${row.id}` };
  });
}

export async function sendQuotation(id: string): Promise<ActionState> {
  return guarded("billing", async (user) => {
    const [q] = await db.select().from(quotations).where(eq(quotations.id, id)).limit(1);
    if (!q) return { ok: false, message: "Quotation not found." };
    const res = await db.update(quotations).set({ status: "sent", sentAt: new Date() }).where(and(eq(quotations.id, id), eq(quotations.status, "draft"))).returning({ id: quotations.id });
    if (!res.length) return { ok: false, message: "Only draft quotations can be sent." };
    await audit(user, "quotation.sent", "quotation", id, { total: q.totalAmount });
    const [c] = await db.select({ name: userTable.name, email: userTable.email }).from(userTable).where(eq(userTable.id, q.clientId)).limit(1);
    if (c) {
      const m = quotationSentEmail({ name: c.name, reference: q.reference, title: q.title, amount: formatMoney(q.totalAmount, q.currency), url: absoluteUrl(`/account/quotations/${q.id}`) });
      await sendEmail({ to: c.email, ...m });
    }
    return { ok: true, message: "Quotation sent to the client." };
  });
}

export async function withdrawQuotation(id: string): Promise<ActionState> {
  return guarded("billing", async (user) => {
    const res = await db.update(quotations).set({ status: "withdrawn" }).where(and(eq(quotations.id, id), eq(quotations.status, "sent"))).returning({ id: quotations.id });
    if (!res.length) return { ok: false, message: "Only sent, unaccepted quotations can be withdrawn." };
    await audit(user, "quotation.withdrawn", "quotation", id, {});
    return { ok: true, message: "Quotation withdrawn." };
  });
}

/** Re-asks Paystack about a transaction. This cannot mark anything paid unless Paystack confirms it. */
export async function recheckPayment(paymentId: string): Promise<ActionState> {
  return guarded("billing", async (user) => {
    const [p] = await db.select({ reference: payments.reference }).from(payments).where(eq(payments.id, paymentId)).limit(1);
    if (!p) return { ok: false, message: "Payment not found." };
    const r = await verifyAndApply(p.reference, "admin_recheck", { id: user.id, name: user.name });
    if (r.status === "success") return { ok: true, message: "Paystack confirms this payment." };
    return { ok: false, message: `Not confirmed: ${r.reason}` };
  });
}

/** Fallback while email delivery is not configured. Audited, and it never touches payments. */
export async function markEmailVerifiedByAdmin(clientId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("billing", async (user) => {
    const reason = String(fd.get("reason") ?? "").trim();
    if (reason.length < 10) return { ok: false, message: "Please record a reason (at least 10 characters).", fieldErrors: { reason: ["Required"] } };
    const res = await db.update(userTable).set({ emailVerified: true }).where(and(eq(userTable.id, clientId), eq(userTable.role, "client"))).returning({ id: userTable.id });
    if (!res.length) return { ok: false, message: "Client not found." };
    await audit(user, "client.email_marked_verified", "client", clientId, { reason });
    return { ok: true, message: "Marked as verified (recorded in the audit log)." };
  });
}
