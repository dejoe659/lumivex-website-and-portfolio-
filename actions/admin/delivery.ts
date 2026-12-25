"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { clientProjects, deliverables, financialAudit, invoices, notifications, paymentMilestones, payments, progressUpdates } from "@/db/schema";
import { user } from "@/db/schema/auth";
import type { ActionState } from "@/lib/action-state";
import { guarded } from "@/lib/admin-action";
import { runBatch } from "@/lib/db-helpers";
import { sendEmail } from "@/lib/email/send";
import { milestonePaymentRequestEmail, projectEventEmail } from "@/lib/email/templates";
import { canApproveNearCompletion, canAuthorizeDelivery, canCommence, canIssueFinal } from "@/lib/payments/guards";
import { formatMoney, STAGE_LABEL } from "@/lib/payments/money";
import { makeRef } from "@/lib/payments/refs";
import { absoluteUrl } from "@/lib/utils";

type Actor = { id: string; name: string };

async function load(projectId: string) {
  const [p] = await db.select().from(clientProjects).where(eq(clientProjects.id, projectId)).limit(1);
  if (!p) return null;
  const ms = await db.select().from(paymentMilestones).where(eq(paymentMilestones.projectId, projectId));
  const paid = await db.select({ amount: payments.amount, status: payments.status }).from(payments).where(and(eq(payments.projectId, projectId), eq(payments.status, "success")));
  const [c] = await db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, p.clientId)).limit(1);
  return { p, ms, verifiedPaid: paid.reduce((s, x) => s + x.amount, 0), c };
}

async function notify(p: { clientId: string; title: string; id: string }, client: { name: string; email: string } | undefined, heading: string, message: string) {
  await db.insert(notifications).values({ userId: p.clientId, title: heading, body: message, href: "/account/payments" });
  if (client) await sendEmail({ to: client.email, ...projectEventEmail({ name: client.name, projectTitle: p.title, heading, message, url: absoluteUrl("/account/payments") }) });
}

const audit = (a: Actor, action: string, projectId: string, details: Record<string, unknown> = {}) =>
  db.insert(financialAudit).values({ actorId: a.id, actorName: a.name, action, entity: "project", entityId: projectId, details });

export async function commenceProject(projectId: string): Promise<ActionState> {
  return guarded("billing", async (u) => {
    const d = await load(projectId);
    if (!d) return { ok: false, message: "Project not found." };
    const g = canCommence(d.p, d.ms);
    if (!g.ok) return { ok: false, message: g.reason };
    const res = await db.update(clientProjects).set({ status: "in_progress", commencedAt: d.p.commencedAt ?? new Date() }).where(and(eq(clientProjects.id, projectId), eq(clientProjects.status, "ready_to_commence"))).returning({ id: clientProjects.id });
    if (!res.length) return { ok: false, message: "Project is not ready to commence." };
    await audit(u, "project.commenced", projectId);
    await notify(d.p, d.c, "Development has started", "your deposit is verified and work on your project has now begun.");
    return { ok: true, message: "Project commenced." };
  });
}

const updateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().max(4000).optional().default(""),
  percentComplete: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(0).max(100).optional()),
  evidenceUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ })]).optional().default(""),
});

export async function addProgressUpdate(projectId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("billing", async (u) => {
    const d = await load(projectId);
    if (!d) return { ok: false, message: "Project not found." };
    if (!["in_progress", "awaiting_second_payment", "awaiting_final_payment"].includes(d.p.status)) return { ok: false, message: "Progress updates can only be added once the project has commenced." };
    const v = updateSchema.parse(Object.fromEntries(fd));
    await db.insert(progressUpdates).values({ projectId, authorId: u.id, title: v.title, body: v.body || null, percentComplete: v.percentComplete ?? null, evidenceUrl: v.evidenceUrl || null });
    return { ok: true, message: "Update posted to the client timeline." };
  });
}

async function issueMilestoneInvoice(u: Actor, projectId: string, stage: "development" | "final") {
  const d = await load(projectId);
  if (!d) return { ok: false as const, message: "Project not found." };
  const g = stage === "development" ? canApproveNearCompletion(d.p, d.ms) : canIssueFinal(d.p, d.ms);
  if (!g.ok) return { ok: false as const, message: g.reason };
  const ms = d.ms.find((x) => x.stage === stage)!;
  const invId = crypto.randomUUID();
  const number = makeRef("INV");
  const now = new Date();
  await runBatch([
    db.update(paymentMilestones).set({ status: "invoiced", approvedAt: now, approvedBy: u.id }).where(and(eq(paymentMilestones.id, ms.id), eq(paymentMilestones.status, "pending"))),
    db.insert(invoices).values({ id: invId, number, projectId, milestoneId: ms.id, clientId: d.p.clientId, description: STAGE_LABEL[stage], amount: ms.amount, currency: d.p.currency }),
    db.update(clientProjects).set({ status: stage === "development" ? "awaiting_second_payment" : "awaiting_final_payment" }).where(eq(clientProjects.id, projectId)),
    db.insert(financialAudit).values({ actorId: u.id, actorName: u.name, action: `milestone.${stage}.approved_invoice_issued`, entity: "project", entityId: projectId, details: { invoice: number, amount: ms.amount } }),
  ]);
  const amount = formatMoney(ms.amount, d.p.currency);
  await db.insert(notifications).values({ userId: d.p.clientId, title: stage === "development" ? "Near-completion payment requested" : "Final payment requested", body: `${STAGE_LABEL[stage]}: ${amount}`, href: "/account/payments" });
  if (d.c) await sendEmail({ to: d.c.email, ...milestonePaymentRequestEmail({ name: d.c.name, projectTitle: d.p.title, stageLabel: STAGE_LABEL[stage], invoiceNumber: number, amount, url: absoluteUrl("/account/payments"), final: stage === "final" }) });
  return { ok: true as const, message: "Milestone approved and invoice issued. The client chooses when to pay." };
}

export async function approveNearCompletion(projectId: string): Promise<ActionState> {
  return guarded("billing", (u) => issueMilestoneInvoice(u, projectId, "development"));
}
export async function readyForFinalSubmission(projectId: string): Promise<ActionState> {
  return guarded("billing", (u) => issueMilestoneInvoice(u, projectId, "final"));
}

export async function addDeliverable(projectId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("billing", async (u) => {
    const v = z.object({ label: z.string().trim().min(2).max(120), url: z.url({ protocol: /^https$/ }) }).parse(Object.fromEntries(fd));
    const [p] = await db.select({ id: clientProjects.id }).from(clientProjects).where(eq(clientProjects.id, projectId)).limit(1);
    if (!p) return { ok: false, message: "Project not found." };
    await db.insert(deliverables).values({ projectId, label: v.label, url: v.url, createdBy: u.id });
    return { ok: true, message: "Deliverable added. The client cannot see it until delivery is authorised." };
  });
}

/** Final handover. Allowed only when all three payments are verified and sum to the full cost. */
export async function authorizeDelivery(projectId: string): Promise<ActionState> {
  return guarded("billing", async (u) => {
    const d = await load(projectId);
    if (!d) return { ok: false, message: "Project not found." };
    const g = canAuthorizeDelivery(d.p, d.ms, d.verifiedPaid);
    if (!g.ok) return { ok: false, message: g.reason };
    const files = await db.select({ id: deliverables.id }).from(deliverables).where(eq(deliverables.projectId, projectId)).limit(1);
    if (!files.length) return { ok: false, message: "Add at least one deliverable first." };
    const res = await db.update(clientProjects).set({ status: "delivered" }).where(and(eq(clientProjects.id, projectId), eq(clientProjects.status, "ready_for_delivery"))).returning({ id: clientProjects.id });
    if (!res.length) return { ok: false, message: "Project is not ready for delivery." };
    await audit(u, "project.delivery_authorised", projectId, { verifiedPaid: d.verifiedPaid });
    await notify(d.p, d.c, "Your project has been delivered", "all payments are verified and your final deliverables are now available in your account.");
    return { ok: true, message: "Delivery authorised. Deliverables are now visible to the client." };
  });
}
