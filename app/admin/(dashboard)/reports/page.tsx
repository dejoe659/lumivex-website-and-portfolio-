import Link from "next/link";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { clientProjects, invoices, paymentCases, paymentMilestones, payments, receipts } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { Card, EmptyRow, PageHeader, Table } from "@/components/admin/ui";
import { formatMoney } from "@/lib/payments/money";

export const metadata = { title: "Financial reports" };

export default async function Page() {
  await requireAdminPage("billing");
  const [verified, outstanding, monthly, refunds] = await Promise.all([
    db.select({ currency: payments.currency, total: sql<number>`coalesce(sum(${payments.verifiedAmount}),0)::bigint`, n: sql<number>`count(*)::int` }).from(payments).where(eq(payments.status, "success")).groupBy(payments.currency),
    db.select({ currency: invoices.currency, total: sql<number>`coalesce(sum(${invoices.amount}),0)::bigint`, n: sql<number>`count(*)::int` }).from(invoices).where(eq(invoices.status, "issued")).groupBy(invoices.currency),
    db.select({ month: sql<string>`to_char(${payments.paidAt}, 'YYYY-MM')`, currency: payments.currency, total: sql<number>`sum(${payments.verifiedAmount})::bigint` }).from(payments).where(eq(payments.status, "success")).groupBy(sql`1`, payments.currency).orderBy(sql`1 desc`).limit(12),
    db.select({ currency: payments.currency, total: sql<number>`coalesce(sum(${paymentCases.amount}),0)::bigint` }).from(paymentCases).innerJoin(payments, eq(payments.id, paymentCases.paymentId)).where(and(eq(paymentCases.kind, "refund"), eq(paymentCases.status, "processed"))).groupBy(payments.currency),
  ]);

  // Reconciliation: our own records must agree with each other.
  const [noReceipt, paidNoPayment, paidMsMismatch, failedVerif] = await Promise.all([
    db.select({ ref: payments.reference }).from(payments).leftJoin(receipts, eq(receipts.paymentId, payments.id)).where(and(eq(payments.status, "success"), isNull(receipts.id))),
    db.select({ n: invoices.number }).from(invoices).leftJoin(payments, and(eq(payments.invoiceId, invoices.id), eq(payments.status, "success"))).where(and(eq(invoices.status, "paid"), isNull(payments.id))),
    db.select({ id: invoices.id, n: invoices.number }).from(invoices).innerJoin(paymentMilestones, eq(paymentMilestones.id, invoices.milestoneId)).where(and(eq(invoices.status, "paid"), ne(paymentMilestones.status, "paid"))),
    db.select({ id: payments.id, ref: payments.reference, reason: payments.failureReason }).from(payments).where(eq(payments.status, "verification_failed")),
  ]);
  const [{ active }] = await db.select({ active: sql<number>`count(*)::int` }).from(clientProjects).where(ne(clientProjects.status, "delivered"));
  const issues = noReceipt.length + paidNoPayment.length + paidMsMismatch.length + failedVerif.length;

  return (
    <>
      <PageHeader title="Financial reports" description="All figures come from payments verified with Paystack. Amounts are per currency (never mixed)." />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-ink-soft">Verified revenue</p>{verified.length === 0 ? <p className="mt-1 font-semibold">—</p> : verified.map((v) => <p key={v.currency} className="mt-1 font-heading text-xl font-semibold">{formatMoney(Number(v.total), v.currency)} <span className="text-xs font-normal text-ink-soft">({v.n} payments)</span></p>)}</Card>
        <Card className="p-5"><p className="text-sm text-ink-soft">Outstanding invoices</p>{outstanding.length === 0 ? <p className="mt-1 font-semibold">—</p> : outstanding.map((v) => <p key={v.currency} className="mt-1 font-heading text-xl font-semibold">{formatMoney(Number(v.total), v.currency)} <span className="text-xs font-normal text-ink-soft">({v.n})</span></p>)}</Card>
        <Card className="p-5"><p className="text-sm text-ink-soft">Refunds processed / active projects</p><p className="mt-1 font-heading text-xl font-semibold">{refunds.length ? refunds.map((r) => formatMoney(Number(r.total), r.currency)).join(", ") : "None"}</p><p className="text-sm text-ink-soft">{active} projects not yet delivered</p></Card>
      </div>
      <h2 className="mb-2 font-heading text-lg font-semibold">Verified revenue by month</h2>
      <Table head={["Month", "Currency", "Total"]} empty={monthly.length === 0 ? <EmptyRow message="No verified payments yet." /> : null}>
        {monthly.map((m) => <tr key={m.month + m.currency}><td className="px-4 py-3">{m.month}</td><td className="px-4 py-3">{m.currency}</td><td className="px-4 py-3 tabular-nums">{formatMoney(Number(m.total), m.currency)}</td></tr>)}
      </Table>
      <h2 className="mb-2 mt-8 font-heading text-lg font-semibold">Reconciliation</h2>
      <Card className="space-y-2 p-5 text-sm">
        <p className={issues ? "font-semibold text-red-800" : "font-semibold text-green-800"}>{issues ? `${issues} item(s) need attention` : "No inconsistencies found in our own records."}</p>
        {noReceipt.length > 0 && <p>Verified payments without a receipt: {noReceipt.map((x) => x.ref).join(", ")}</p>}
        {paidNoPayment.length > 0 && <p>Invoices marked paid with no verified payment: {paidNoPayment.map((x) => x.n).join(", ")}</p>}
        {paidMsMismatch.length > 0 && <p>Paid invoices whose milestone is not paid: {paidMsMismatch.map((x) => x.n).join(", ")}</p>}
        {failedVerif.map((f) => <p key={f.id}>Verification failed: <Link className="text-electric-700 underline" href={`/admin/payments/${f.id}`}>{f.ref}</Link> — {f.reason}</p>)}
        <p className="text-xs text-ink-soft">This compares our records with each other. Compare totals with your Paystack dashboard settlements regularly to reconcile with the gateway itself.</p>
      </Card>
    </>
  );
}
