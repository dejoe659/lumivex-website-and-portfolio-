import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { financialAudit, paymentCases, paystackEvents, payments } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { recheckPayment } from "@/actions/admin/billing";
import { formatMoney } from "@/lib/payments/money";
import { OpenCaseForm, DecideForm, ProcessedForm } from "@/components/admin/case-forms";
import { getAdminUser } from "@/lib/auth/session";

export const metadata = { title: "Transaction" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("billing");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p] = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  if (!p) notFound();
  const me = await getAdminUser();
  const cases = await db.select().from(paymentCases).where(eq(paymentCases.paymentId, p.id)).orderBy(desc(paymentCases.createdAt));
  const [events, audit] = await Promise.all([
    db.select().from(paystackEvents).where(eq(paystackEvents.reference, p.reference)).orderBy(desc(paystackEvents.receivedAt)),
    db.select().from(financialAudit).where(eq(financialAudit.entityId, p.id)).orderBy(desc(financialAudit.createdAt)),
  ]);
  const rows: [string, string][] = [
    ["Expected", formatMoney(p.amount, p.currency)],
    ["Paystack reported", p.verifiedAmount != null ? `${formatMoney(p.verifiedAmount, p.verifiedCurrency ?? p.currency)}` : "—"],
    ["Gateway status", p.gatewayStatus ?? "—"],
    ["Channel", p.channel ?? "—"],
    ["Gateway transaction id", p.gatewayTransactionId ?? "—"],
    ["Verification attempts", String(p.verificationAttempts)],
    ["Failure / review reason", p.failureReason ?? "—"],
  ];
  return (
    <>
      <PageHeader title={p.reference} actions={<>
        <Badge tone={p.status === "success" ? "green" : "amber"}>{p.status.replaceAll("_", " ")}</Badge>
        {p.status !== "success" && <RowAction action={recheckPayment.bind(null, p.id)}>Re-verify with Paystack</RowAction>}
      </>} description="There is deliberately no way to mark a payment as paid by hand. Only a successful verification with Paystack can do that." />
      <Card className="mb-6 divide-y divide-line text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-5 py-3"><span className="text-ink-soft">{k}</span><span className="text-right font-medium">{v}</span></div>)}</Card>
      {p.status === "success" && (
        <>
          <h2 className="mb-2 font-heading text-lg font-semibold">Refunds &amp; disputes</h2>
          <Card className="mb-6 space-y-5 p-5 text-sm">
            {cases.map((c) => (
              <div key={c.id} className="space-y-2 border-b border-line pb-4">
                <p><b className="capitalize">{c.kind}</b> · <Badge tone={c.status === "processed" ? "green" : "amber"}>{c.status}</Badge>{c.amount ? ` · ${formatMoney(c.amount, p.currency)}` : ""}</p>
                <p className="text-ink-soft">{c.reason}{c.decisionNote ? ` — Decision: ${c.decisionNote}` : ""}{c.gatewayRefundRef ? ` — Paystack ref ${c.gatewayRefundRef}` : ""}</p>
                {me?.role === "super_admin" && c.status === "requested" && c.requestedBy !== me.id && <div className="grid gap-4 md:grid-cols-2"><DecideForm caseId={c.id} approve /><DecideForm caseId={c.id} approve={false} /></div>}
                {me?.role === "super_admin" && c.status === "approved" && <ProcessedForm caseId={c.id} />}
              </div>
            ))}
            <div className="grid gap-4 md:grid-cols-2"><div><p className="mb-2 font-medium">Request a refund</p><OpenCaseForm paymentId={p.id} kind="refund" /></div><div><p className="mb-2 font-medium">Record a dispute</p><OpenCaseForm paymentId={p.id} kind="dispute" /></div></div>
            <p className="text-xs text-ink-soft">Refunds need Super Admin approval (not by the requester) and are executed in the Paystack dashboard. The original payment record is never altered.</p>
          </Card>
        </>
      )}
      <h2 className="mb-2 font-heading text-lg font-semibold">Webhook events</h2>
      <Card className="mb-6 divide-y divide-line text-sm">{events.length === 0 ? <p className="p-5 text-ink-soft">None received.</p> : events.map((e) => <div key={e.id} className="flex justify-between gap-4 px-5 py-3"><span>{e.event}</span><span className="text-ink-soft">{e.outcome ?? "pending"}{e.detail ? ` · ${e.detail}` : ""}</span></div>)}</Card>
      <h2 className="mb-2 font-heading text-lg font-semibold">Audit trail</h2>
      <Card className="divide-y divide-line text-sm">{audit.length === 0 ? <p className="p-5 text-ink-soft">No entries.</p> : audit.map((a) => <div key={a.id} className="flex justify-between gap-4 px-5 py-3"><span>{a.action} · {a.actorName}</span><span className="text-ink-soft">{a.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span></div>)}</Card>
    </>
  );
}
