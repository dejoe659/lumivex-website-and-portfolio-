"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { clientProjects, financialAudit, invoices, paymentCases, payments } from "@/db/schema";
import type { ActionState } from "@/lib/action-state";
import { guarded } from "@/lib/admin-action";

type Actor = { id: string; name: string };
const audit = (a: Actor, action: string, entity: string, entityId: string, details: Record<string, unknown>) =>
  db.insert(financialAudit).values({ actorId: a.id, actorName: a.name, action, entity, entityId, details });

const requestSchema = z.object({
  kind: z.enum(["refund", "dispute"]),
  reason: z.string().trim().min(10, "Explain the reason (at least 10 characters)").max(2000),
  amount: z.string().optional().default(""),
});

/** Any billing admin can open a refund request or record a dispute. */
export async function openCase(paymentId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("billing", async (u) => {
    const v = requestSchema.parse(Object.fromEntries(fd));
    const [p] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
    if (!p || p.status !== "success") return { ok: false, message: "Only verified payments can be refunded or disputed." };
    let amount: number | null = null;
    if (v.kind === "refund") {
      const { toMinor } = await import("@/lib/payments/money");
      amount = v.amount ? toMinor(v.amount) : p.verifiedAmount ?? p.amount;
      if (!amount) return { ok: false, message: "Enter a valid refund amount.", fieldErrors: { amount: ["Invalid amount"] } };
      const [{ committed }] = await db
        .select({ committed: sql<number>`coalesce(sum(${paymentCases.amount}), 0)::bigint` })
        .from(paymentCases)
        .where(and(eq(paymentCases.paymentId, paymentId), eq(paymentCases.kind, "refund"), inArray(paymentCases.status, ["requested", "approved", "processed"])));
      if (Number(committed) + amount > (p.verifiedAmount ?? p.amount)) return { ok: false, message: "Total refunds would exceed the verified payment amount." };
    }
    const [row] = await db.insert(paymentCases).values({ kind: v.kind, paymentId, amount, reason: v.reason, requestedBy: u.id }).returning({ id: paymentCases.id });
    await audit(u, `case.${v.kind}.opened`, "payment", paymentId, { caseId: row.id, amount, reason: v.reason });
    return { ok: true, message: v.kind === "refund" ? "Refund request submitted for Super Admin approval." : "Dispute recorded.", redirectTo: `/admin/payments/${paymentId}` };
  });
}

/** Super Admin only (resource "users" is Super Admin only). The requester cannot approve their own request. */
export async function decideCase(caseId: string, approve: boolean, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users", async (u) => {
    const note = String(fd.get("note") ?? "").trim();
    if (note.length < 10) return { ok: false, message: "A documented reason is required (at least 10 characters)." };
    const [c] = await db.select().from(paymentCases).where(eq(paymentCases.id, caseId)).limit(1);
    if (!c || c.status !== "requested") return { ok: false, message: "This case is not awaiting a decision." };
    if (c.requestedBy === u.id) return { ok: false, message: "You cannot decide a case you opened yourself." };
    const res = await db.update(paymentCases).set({ status: approve ? "approved" : "rejected", decidedBy: u.id, decisionNote: note, decidedAt: new Date() }).where(and(eq(paymentCases.id, caseId), eq(paymentCases.status, "requested"))).returning({ id: paymentCases.id });
    if (!res.length) return { ok: false, message: "This case was already decided." };
    await audit(u, approve ? "case.approved" : "case.rejected", "payment", c.paymentId, { caseId, note });
    return { ok: true, message: approve ? "Approved. Now execute the refund in the Paystack dashboard and record its reference." : "Rejected." };
  });
}

/** Refunds are executed in the Paystack dashboard; here we record the gateway reference for reconciliation. */
export async function markCaseProcessed(caseId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users", async (u) => {
    const ref = String(fd.get("gatewayRef") ?? "").trim();
    if (ref.length < 4) return { ok: false, message: "Enter the Paystack refund reference or id." };
    const res = await db.update(paymentCases).set({ status: "processed", gatewayRefundRef: ref, processedAt: new Date() }).where(and(eq(paymentCases.id, caseId), eq(paymentCases.status, "approved"))).returning({ paymentId: paymentCases.paymentId });
    if (!res.length) return { ok: false, message: "Only approved cases can be marked processed." };
    await audit(u, "case.processed", "payment", res[0].paymentId, { caseId, gatewayRef: ref });
    return { ok: true, message: "Recorded as processed." };
  });
}

/**
 * Exceptional adjustment: voids an UNPAID invoice and cancels its project. Super Admin only, reason mandatory,
 * permanent audit record. There is intentionally no equivalent that marks anything as paid.
 */
export async function voidInvoice(invoiceId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users", async (u) => {
    const reason = String(fd.get("reason") ?? "").trim();
    if (reason.length < 15) return { ok: false, message: "A documented reason is required (at least 15 characters)." };
    const res = await db.update(invoices).set({ status: "void" }).where(and(eq(invoices.id, invoiceId), eq(invoices.status, "issued"))).returning({ projectId: invoices.projectId, number: invoices.number });
    if (!res.length) return { ok: false, message: "Only unpaid, issued invoices can be voided." };
    await db.update(clientProjects).set({ status: "cancelled" }).where(eq(clientProjects.id, res[0].projectId));
    await audit(u, "invoice.voided", "invoice", invoiceId, { reason, number: res[0].number });
    return { ok: true, message: "Invoice voided and project cancelled (recorded in the audit log)." };
  });
}
