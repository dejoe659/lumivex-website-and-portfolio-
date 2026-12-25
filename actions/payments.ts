"use server";

import { and, eq, gt, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { clientProjects, financialAudit, invoices, paymentMilestones, payments, quotations } from "@/db/schema";
import { user as userTable } from "@/db/schema/auth";
import type { ActionState } from "@/lib/action-state";
import { getAuth } from "@/lib/auth/auth";
import { getSessionUser } from "@/lib/auth/session";
import { runBatch } from "@/lib/db-helpers";
import { sendEmail } from "@/lib/email/send";
import { invoiceIssuedEmail } from "@/lib/email/templates";
import { getClientIp, hashValue } from "@/lib/security";
import { formatMoney, isAllowedCurrency, splitTotal, STAGE_LABEL } from "@/lib/payments/money";
import { initializeTransaction, PaystackError, paystackConfigured } from "@/lib/payments/paystack";
import { makeRef } from "@/lib/payments/refs";
import { termsHash } from "@/lib/payments/terms";
import { absoluteUrl } from "@/lib/utils";

async function requireClient() {
  const u = await getSessionUser();
  if (!u) redirect("/account/login");
  const [row] = await db.select({ emailVerified: userTable.emailVerified }).from(userTable).where(eq(userTable.id, u.id)).limit(1);
  return { ...u, emailVerified: Boolean(row?.emailVerified) };
}

export async function resendVerificationEmail(): Promise<ActionState> {
  const u = await requireClient();
  if (u.emailVerified) return { ok: true, message: "Your email is already verified." };
  try {
    await getAuth().api.sendVerificationEmail({ body: { email: u.email, callbackURL: "/account?verified=1" } });
    return { ok: true, message: "Verification email sent. Please check your inbox (and spam)." };
  } catch {
    return { ok: false, message: "We could not send the email right now. Please try again later." };
  }
}

/** Client accepts an official quotation + terms. Creates the project, the 70/20/10 milestones and the 70% invoice. */
export async function acceptQuotation(quotationId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireClient();
  if (!u.emailVerified) return { ok: false, message: "Please verify your email address before accepting a quotation." };
  if (fd.get("agree") !== "on") return { ok: false, message: "Please tick the box to confirm you accept the quotation and terms." };

  // Ownership is part of the query: a client can only ever load their own quotation.
  const [q] = await db.select().from(quotations).where(and(eq(quotations.id, quotationId), eq(quotations.clientId, u.id))).limit(1);
  if (!q) return { ok: false, message: "Quotation not found." };
  if (q.status !== "sent") return { ok: false, message: "This quotation can no longer be accepted." };
  if (q.validUntil && q.validUntil.getTime() < Date.now()) return { ok: false, message: "This quotation has expired. Please contact us for an updated one." };
  if (!isAllowedCurrency(q.currency)) return { ok: false, message: "This currency is not currently supported for online payment." };

  const split = splitTotal(q.totalAmount);
  const now = new Date();
  const projectId = crypto.randomUUID();
  const msId = { deposit: crypto.randomUUID(), development: crypto.randomUUID(), final: crypto.randomUUID() };
  const invoiceId = crypto.randomUUID();
  const invoiceNumber = makeRef("INV");
  const ipHash = hashValue(await getClientIp());

  try {
    await runBatch([
      db.update(quotations).set({ status: "accepted", acceptedAt: now, acceptedTermsHash: termsHash(q), acceptedIpHash: ipHash }).where(and(eq(quotations.id, q.id), eq(quotations.status, "sent"))),
      db.insert(clientProjects).values({ id: projectId, reference: makeRef("PRJ"), clientId: u.id, quotationId: q.id, title: q.title, totalAmount: q.totalAmount, currency: q.currency }),
      db.insert(paymentMilestones).values([
        { id: msId.deposit, projectId, stage: "deposit", percent: 70, amount: split.deposit, status: "invoiced" },
        { id: msId.development, projectId, stage: "development", percent: 20, amount: split.development, status: "pending" },
        { id: msId.final, projectId, stage: "final", percent: 10, amount: split.final, status: "pending" },
      ]),
      db.insert(invoices).values({ id: invoiceId, number: invoiceNumber, projectId, milestoneId: msId.deposit, clientId: u.id, description: STAGE_LABEL.deposit, amount: split.deposit, currency: q.currency }),
      db.insert(financialAudit).values({ auditKey: `quotation_accepted:${q.id}`, actorId: u.id, actorName: u.name, action: "quotation.accepted", entity: "quotation", entityId: q.id, details: { total: q.totalAmount, currency: q.currency, termsHash: termsHash(q), invoice: invoiceNumber } }),
    ]);
  } catch (err) {
    console.error("[accept-quotation]", err instanceof Error ? err.message : err);
    return { ok: false, message: "We could not process the acceptance. It may already have been accepted." };
  }

  const mail = invoiceIssuedEmail({ name: u.name, invoiceNumber, projectTitle: q.title, description: STAGE_LABEL.deposit, amount: formatMoney(split.deposit, q.currency), url: absoluteUrl("/account/payments") });
  await sendEmail({ to: u.email, ...mail });
  return { ok: true, message: "Quotation accepted. Your 70% deposit invoice is ready.", redirectTo: "/account/payments" };
}

const MAX_ATTEMPTS_PER_10_MIN = 5;

/** Starts a Paystack checkout for one of the signed-in client's own invoices. Returns via redirect. */
export async function startPayment(invoiceId: string): Promise<ActionState> {
  const u = await requireClient();
  if (!u.emailVerified) return { ok: false, message: "Please verify your email address before making a payment." };
  if (!paystackConfigured()) return { ok: false, message: "Online payment is not available yet. Please contact us." };

  const [inv] = await db.select().from(invoices).where(and(eq(invoices.id, invoiceId), eq(invoices.clientId, u.id))).limit(1);
  if (!inv) return { ok: false, message: "Invoice not found." };
  if (inv.status !== "issued") return { ok: false, message: "This invoice is not payable." };
  if (!isAllowedCurrency(inv.currency)) return { ok: false, message: "This currency is not currently supported for online payment." };

  const recent = await db
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.invoiceId, inv.id), gt(payments.createdAt, new Date(Date.now() - 10 * 60_000))));
  if (recent.length >= MAX_ATTEMPTS_PER_10_MIN) return { ok: false, message: "Too many attempts. Please wait a few minutes and try again." };

  const reference = makeRef("PAY");
  // Save the reference against client/project/invoice/milestone BEFORE going to Paystack.
  await db.insert(payments).values({ reference, invoiceId: inv.id, milestoneId: inv.milestoneId, projectId: inv.projectId, clientId: u.id, amount: inv.amount, currency: inv.currency });

  let url: string;
  try {
    const init = await initializeTransaction({
      email: u.email,
      amount: inv.amount,
      currency: inv.currency,
      reference,
      callbackUrl: absoluteUrl("/account/payments/callback"),
      metadata: { invoice_id: inv.id, client_id: u.id, project_id: inv.projectId, invoice_number: inv.number },
    });
    url = init.authorization_url;
    await db.update(payments).set({ authorizationUrl: url }).where(eq(payments.reference, reference));
  } catch (err) {
    await db.update(payments).set({ status: "failed", failureReason: "Could not start checkout" }).where(and(eq(payments.reference, reference), ne(payments.status, "success")));
    return { ok: false, message: err instanceof PaystackError ? "We could not start the payment. Please try again shortly." : "Something went wrong. Please try again." };
  }
  redirect(url);
}
