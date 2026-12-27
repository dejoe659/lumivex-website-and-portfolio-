import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { quotations } from "@/db/schema";
import { user as userTable } from "@/db/schema/auth";
import { getSessionUser } from "@/lib/auth/session";
import { PageTitle, Panel, Pill } from "@/components/account/portal-ui";
import { AcceptQuotationForm, ResendVerification } from "@/components/account/billing";
import { formatMoney, splitTotal } from "@/lib/payments/money";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quotation", robots: { index: false, follow: false } };

function isExpired(d: Date | null) {
  return d ? d.getTime() < Date.now() : false;
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = (await getSessionUser())!; // the portal layout guarantees a session
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  // Ownership is enforced inside the query.
  const [q] = await db.select().from(quotations).where(and(eq(quotations.id, id), eq(quotations.clientId, me.id))).limit(1);
  if (!q || q.status === "draft") notFound();
  const [u] = await db.select({ v: userTable.emailVerified }).from(userTable).where(eq(userTable.id, me.id)).limit(1);
  const split = splitTotal(q.totalAmount);
  const expired = isExpired(q.validUntil);
  const canAccept = q.status === "sent" && !expired;

  return (
    <>
      <PageTitle title={q.title} intro={`Quotation ${q.reference}`} actions={<Pill tone={q.status === "accepted" ? "green" : q.status === "sent" ? "blue" : "gray"}>{q.status}</Pill>} />
      <Panel>
        <p className="text-sm text-ink-soft">Total</p>
        <p className="font-heading text-3xl font-semibold tabular-nums text-ink">{formatMoney(q.totalAmount, q.currency)}</p>
        {q.validUntil && <p className="mt-1 text-sm text-ink-soft">Valid until {formatDate(q.validUntil)}</p>}
      </Panel>
      <Panel title="Scope of work"><p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{q.scope}</p></Panel>
      <Panel title="Project terms"><p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{q.terms}</p></Panel>
      <Panel title="Payment schedule">
        <ul className="divide-y divide-line text-sm">
          <li className="flex justify-between gap-4 py-3 first:pt-0"><span>70% deposit, due before development begins</span><b className="tabular-nums">{formatMoney(split.deposit, q.currency)}</b></li>
          <li className="flex justify-between gap-4 py-3"><span>20% when the near-completion milestone is approved</span><b className="tabular-nums">{formatMoney(split.development, q.currency)}</b></li>
          <li className="flex justify-between gap-4 py-3 last:pb-0"><span>10% before final handover</span><b className="tabular-nums">{formatMoney(split.final, q.currency)}</b></li>
        </ul>
        <p className="mt-3 text-xs text-ink-soft">The 20% and 10% payments are only invoiced at those stages and are never charged automatically.</p>
      </Panel>
      {q.status === "accepted" && <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">You accepted this quotation{q.acceptedAt ? ` on ${formatDate(q.acceptedAt)}` : ""}. Continue on <Link className="font-semibold underline" href="/account/payments">Projects &amp; payments</Link>.</p>}
      {canAccept && (
        <Panel title="Accept this quotation">
          {u?.v ? <AcceptQuotationForm quotationId={q.id} /> : (
            <div className="space-y-3 text-sm text-amber-900"><p>Please verify your email address to accept this quotation and pay online.</p><ResendVerification /></div>
          )}
        </Panel>
      )}
      {!canAccept && q.status !== "accepted" && <p className="text-sm text-ink-soft">This quotation is {expired ? "expired" : q.status}. Please contact us if you need an updated one.</p>}
    </>
  );
}
