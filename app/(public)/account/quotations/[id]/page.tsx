import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { quotations } from "@/db/schema";
import { user as userTable } from "@/db/schema/auth";
import { getSessionUser } from "@/lib/auth/session";
import { AuthShell } from "@/components/account/auth-shell";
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
  const me = await getSessionUser();
  if (!me) redirect("/account/login");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  // Ownership is enforced inside the query.
  const [q] = await db.select().from(quotations).where(and(eq(quotations.id, id), eq(quotations.clientId, me.id))).limit(1);
  if (!q || q.status === "draft") notFound();
  const [u] = await db.select({ v: userTable.emailVerified }).from(userTable).where(eq(userTable.id, me.id)).limit(1);
  const split = splitTotal(q.totalAmount);
  const expired = isExpired(q.validUntil);
  const canAccept = q.status === "sent" && !expired;

  return (
    <AuthShell wide title={q.title} intro={`Quotation ${q.reference}`}>
      <div className="space-y-6 text-sm">
        <div className="rounded-xl bg-offwhite p-4">
          <p className="text-ink-soft">Total</p>
          <p className="font-heading text-2xl font-semibold text-ink">{formatMoney(q.totalAmount, q.currency)}</p>
          {q.validUntil && <p className="mt-1 text-ink-soft">Valid until {formatDate(q.validUntil)}</p>}
        </div>
        <section><h2 className="font-heading text-base font-semibold text-ink">Scope</h2><p className="mt-2 whitespace-pre-wrap text-ink-soft">{q.scope}</p></section>
        <section><h2 className="font-heading text-base font-semibold text-ink">Project terms</h2><p className="mt-2 whitespace-pre-wrap text-ink-soft">{q.terms}</p></section>
        <section>
          <h2 className="font-heading text-base font-semibold text-ink">Payment schedule</h2>
          <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
            <li className="flex justify-between px-4 py-3"><span>70% deposit, due before development begins</span><b>{formatMoney(split.deposit, q.currency)}</b></li>
            <li className="flex justify-between px-4 py-3"><span>20% when the near-completion milestone is approved</span><b>{formatMoney(split.development, q.currency)}</b></li>
            <li className="flex justify-between px-4 py-3"><span>10% before final handover</span><b>{formatMoney(split.final, q.currency)}</b></li>
          </ul>
          <p className="mt-2 text-ink-soft">The 20% and 10% payments are only invoiced at those stages and are never charged automatically.</p>
        </section>
        {q.status === "accepted" && <p className="rounded-lg bg-green-50 p-3 text-green-800">You accepted this quotation on {q.acceptedAt ? formatDate(q.acceptedAt) : ""}. See <a className="underline" href="/account/payments">Payments</a>.</p>}
        {canAccept && (u?.v ? <AcceptQuotationForm quotationId={q.id} /> : (
          <div className="space-y-3 rounded-lg bg-amber-50 p-4 text-amber-900">
            <p>Please verify your email address to accept this quotation and pay online.</p>
            <ResendVerification />
          </div>
        ))}
        {!canAccept && q.status !== "accepted" && <p className="text-ink-soft">This quotation is {expired ? "expired" : q.status}. Please contact us if you need an updated one.</p>}
      </div>
    </AuthShell>
  );
}
