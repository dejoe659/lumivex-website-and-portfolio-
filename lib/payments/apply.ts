import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { clientProjects, financialAudit, invoices, notifications, paymentMilestones, payments, receipts } from "@/db/schema";
import { user } from "@/db/schema/auth";
import { runBatch } from "@/lib/db-helpers";
import { sendEmail } from "@/lib/email/send";
import { adminPaymentAlertEmail, paymentConfirmedEmail } from "@/lib/email/templates";
import { absoluteUrl } from "@/lib/utils";
import { evaluateVerification } from "./evaluate";
import { formatMoney } from "./money";
import { verifyTransaction, type PaystackVerifyData } from "./paystack";
import { makeRef } from "./refs";

export type ApplyResult =
  | { status: "success"; alreadyProcessed: boolean }
  | { status: "failed" | "abandoned" | "pending" | "verification_failed" | "unknown"; reason: string };

const SYSTEM = { id: null as string | null, name: "system:paystack-verification" };

/**
 * The ONLY code path that can mark a payment / invoice / milestone as paid.
 * It never trusts the caller: it asks Paystack directly and checks amount, currency,
 * reference and ownership before writing. Safe to call repeatedly and concurrently.
 */
export async function verifyAndApply(reference: string, source: "callback" | "webhook" | "admin_recheck", actor?: { id: string; name: string }): Promise<ApplyResult> {
  const [p] = await db.select().from(payments).where(eq(payments.reference, reference)).limit(1);
  if (!p) return { status: "unknown", reason: "Unknown reference" };
  if (p.status === "success") return { status: "success", alreadyProcessed: true };

  const [inv] = await db.select().from(invoices).where(eq(invoices.id, p.invoiceId)).limit(1);
  if (!inv) return { status: "unknown", reason: "Invoice not found" };

  let tx: PaystackVerifyData;
  try {
    tx = await verifyTransaction(reference);
  } catch (err) {
    await db.update(payments).set({ verificationAttempts: sql`${payments.verificationAttempts} + 1` }).where(eq(payments.reference, reference));
    return { status: "pending", reason: err instanceof Error ? err.message : "Could not verify with Paystack" };
  }

  const ev = evaluateVerification(
    { reference: p.reference, amount: p.amount, currency: p.currency, invoiceId: p.invoiceId, clientId: p.clientId },
    { id: inv.id, amount: inv.amount, currency: inv.currency, clientId: inv.clientId, status: inv.status },
    tx,
  );

  const who = actor ?? SYSTEM;
  const [client] = await db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, p.clientId)).limit(1);
  const amountText = formatMoney(p.amount, p.currency);
  const adminUrl = absoluteUrl(`/admin/payments/${p.id}`);

  if (ev.outcome === "pending") {
    await db.update(payments).set({ gatewayStatus: tx.status, verificationAttempts: sql`${payments.verificationAttempts} + 1` }).where(and(eq(payments.id, p.id), ne(payments.status, "success")));
    return { status: "pending", reason: ev.reason };
  }

  if (ev.outcome === "failed" || ev.outcome === "abandoned" || ev.outcome === "mismatch") {
    const status = ev.outcome === "mismatch" ? "verification_failed" : ev.outcome;
    const res = await runBatch([
      db
        .update(payments)
        .set({ status, gatewayStatus: tx.status, gatewayTransactionId: tx.id ? String(tx.id) : null, failureReason: ev.reason, verifiedAmount: tx.amount, verifiedCurrency: tx.currency, verificationAttempts: sql`${payments.verificationAttempts} + 1` })
        .where(and(eq(payments.id, p.id), ne(payments.status, "success")))
        .returning({ id: payments.id }),
      db
        .insert(financialAudit)
        .values({ auditKey: `payment_${status}:${reference}:${source}`, actorId: who.id, actorName: who.name, action: `payment.${status}`, entity: "payment", entityId: p.id, details: { reason: ev.reason, source, gatewayStatus: tx.status, paidAmount: tx.amount, paidCurrency: tx.currency } })
        .onConflictDoNothing(),
    ]);
    const changed = (res[0] as unknown as unknown[]).length > 0;
    if (changed && ev.outcome !== "abandoned") {
      const mail = adminPaymentAlertEmail({ kind: status === "failed" ? "failed" : "verification_failed", reference, invoiceNumber: inv.number, client: client?.name ?? p.clientId, amount: amountText, detail: ev.reason, url: adminUrl });
      await notifyAdmins(mail);
    }
    return { status, reason: ev.reason } as ApplyResult;
  }

  // ---- success: one atomic, idempotent batch -------------------------------------------------
  const now = new Date();
  const receiptNumber = makeRef("RCT");
  const [milestone] = await db.select().from(paymentMilestones).where(eq(paymentMilestones.id, p.milestoneId)).limit(1);
  const statements: unknown[] = [
    db
      .update(payments)
      .set({ status: "success", gatewayStatus: tx.status, gatewayTransactionId: tx.id ? String(tx.id) : null, channel: tx.channel ?? null, verifiedAmount: tx.amount, verifiedCurrency: tx.currency, paidAt: tx.paid_at ? new Date(tx.paid_at) : now, failureReason: null, verificationAttempts: sql`${payments.verificationAttempts} + 1` })
      .where(and(eq(payments.id, p.id), ne(payments.status, "success")))
      .returning({ id: payments.id }),
    db.update(invoices).set({ status: "paid", paidAt: now }).where(and(eq(invoices.id, inv.id), eq(invoices.status, "issued"))),
    db.update(paymentMilestones).set({ status: "paid", paidAt: now }).where(and(eq(paymentMilestones.id, p.milestoneId), ne(paymentMilestones.status, "paid"))),
    db
      .insert(receipts)
      .values({ number: receiptNumber, paymentId: p.id, invoiceId: inv.id, clientId: p.clientId, amount: tx.amount, currency: tx.currency })
      .onConflictDoNothing(),
    db
      .insert(financialAudit)
      .values({ auditKey: `payment_verified:${reference}`, actorId: who.id, actorName: who.name, action: "payment.verified", entity: "payment", entityId: p.id, details: { source, amount: tx.amount, currency: tx.currency, gatewayId: tx.id ?? null, invoice: inv.number } })
      .onConflictDoNothing(),
  ];
  // Stage 1 only: the verified deposit unlocks commencement. Later stages are Phase 2.
  if (milestone?.stage === "deposit") {
    statements.push(
      db.update(clientProjects).set({ status: "ready_to_commence", commencedAt: now }).where(and(eq(clientProjects.id, p.projectId), eq(clientProjects.status, "awaiting_deposit"))),
    );
  }
  if (milestone?.stage === "development") {
    statements.push(db.update(clientProjects).set({ status: "in_progress" }).where(and(eq(clientProjects.id, p.projectId), eq(clientProjects.status, "awaiting_second_payment"))));
  }
  if (milestone?.stage === "final") {
    statements.push(db.update(clientProjects).set({ status: "ready_for_delivery", completedAt: now }).where(and(eq(clientProjects.id, p.projectId), eq(clientProjects.status, "awaiting_final_payment"))));
  }
  const res = await runBatch(statements);

  const firstTime = (res[0] as unknown as unknown[]).length > 0;
  if (!firstTime) return { status: "success", alreadyProcessed: true };

  const [rc] = await db.select({ number: receipts.number }).from(receipts).where(eq(receipts.paymentId, p.id)).limit(1);
  const [proj] = await db.select({ title: clientProjects.title }).from(clientProjects).where(eq(clientProjects.id, p.projectId)).limit(1);
  await db.insert(notifications).values({
    userId: p.clientId,
    title: "Payment verified",
    body: `${amountText} for ${inv.number} was confirmed.`,
    href: "/account/payments",
  });
  if (client) {
    const mail = paymentConfirmedEmail({ name: client.name, invoiceNumber: inv.number, receiptNumber: rc?.number ?? receiptNumber, projectTitle: proj?.title ?? "", amount: amountText, reference, url: absoluteUrl("/account/payments"), commenced: milestone?.stage === "deposit" });
    await sendEmail({ to: client.email, ...mail });
  }
  await notifyAdmins(adminPaymentAlertEmail({ kind: "success", reference, invoiceNumber: inv.number, client: client?.name ?? p.clientId, amount: amountText, url: adminUrl }));
  return { status: "success", alreadyProcessed: false };
}

async function notifyAdmins(mail: { subject: string; html: string; text: string }) {
  const to = process.env.CONTACT_EMAIL;
  if (to) await sendEmail({ to, ...mail });
}
