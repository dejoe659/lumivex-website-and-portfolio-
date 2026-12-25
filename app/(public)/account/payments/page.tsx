import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { clientProjects, invoices, notifications, paymentMilestones, payments, quotations, receipts } from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { AuthShell } from "@/components/account/auth-shell";
import { PayButton } from "@/components/account/billing";
import { formatMoney, STAGE_LABEL } from "@/lib/payments/money";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Projects & payments", robots: { index: false, follow: false } };

const MS: Record<string, string> = { pending: "Awaiting milestone", due: "Due", invoiced: "Invoice issued", paid: "Paid (verified)" };

export default async function Page() {
  const me = await getSessionUser();
  if (!me) redirect("/account/login");
  const [qs, projects, invs, pays, rcs, notes] = await Promise.all([
    db.select().from(quotations).where(eq(quotations.clientId, me.id)).orderBy(desc(quotations.createdAt)),
    db.select().from(clientProjects).where(eq(clientProjects.clientId, me.id)).orderBy(desc(clientProjects.createdAt)),
    db.select().from(invoices).where(eq(invoices.clientId, me.id)).orderBy(desc(invoices.issuedAt)),
    db.select().from(payments).where(eq(payments.clientId, me.id)).orderBy(desc(payments.createdAt)).limit(50),
    db.select().from(receipts).where(eq(receipts.clientId, me.id)).orderBy(desc(receipts.issuedAt)),
    db.select().from(notifications).where(eq(notifications.userId, me.id)).orderBy(desc(notifications.createdAt)).limit(8),
  ]);
  const ms = projects.length ? await db.select().from(paymentMilestones).where(inArray(paymentMilestones.projectId, projects.map((p) => p.id))) : [];
  const visibleQs = qs.filter((q) => q.status !== "draft");

  return (
    <AuthShell wide title="Projects & payments" intro="Figures below come from payments we have verified directly with Paystack.">
      <div className="space-y-10 text-sm">
        {notes.length > 0 && (
          <section>
            <h2 className="font-heading text-lg font-semibold text-ink">Notifications</h2>
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line">{notes.map((n) => <li key={n.id} className="px-4 py-3"><p className="font-medium text-ink">{n.title}</p><p className="text-ink-soft">{n.body} · {formatDate(n.createdAt)}</p></li>)}</ul>
          </section>
        )}
        <section>
          <h2 className="font-heading text-lg font-semibold text-ink">Quotations</h2>
          {visibleQs.length === 0 ? <p className="mt-2 text-ink-soft">No quotations yet.</p> : (
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
              {visibleQs.map((q) => (
                <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div><Link className="font-medium text-electric-700 underline" href={`/account/quotations/${q.id}`}>{q.title}</Link><p className="text-ink-soft">{q.reference} · {formatMoney(q.totalAmount, q.currency)}</p></div>
                  <span className="rounded-full bg-offwhite px-2.5 py-1 text-xs font-semibold capitalize">{q.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {projects.map((p) => {
          const m = ms.filter((x) => x.projectId === p.id);
          const paid = m.filter((x) => x.status === "paid").reduce((s, x) => s + x.amount, 0);
          const pct = Math.round((paid / p.totalAmount) * 100);
          const order = { deposit: 0, development: 1, final: 2 } as const;
          return (
            <section key={p.id} className="rounded-xl border border-line p-5">
              <div className="flex flex-wrap justify-between gap-2"><h2 className="font-heading text-lg font-semibold text-ink">{p.title}</h2><Link className="text-electric-700 underline" href={`/account/projects/${p.id}`}>{p.reference} · timeline &amp; deliverables</Link></div>
              <p className="mt-1 text-ink-soft">Status: <b className="capitalize text-ink">{p.status.replaceAll("_", " ")}</b></p>
              <div className="mt-4 flex justify-between"><span className="font-medium text-green-700">{pct}% paid</span><span className="font-semibold tabular-nums">{formatMoney(paid, p.currency)} / {formatMoney(p.totalAmount, p.currency)}</span></div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-offwhite" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Verified payment progress"><div className="h-full rounded-full bg-green-600" style={{ width: `${pct}%` }} /></div>
              <ul className="mt-4 space-y-2">
                {m.sort((a, b) => order[a.stage] - order[b.stage]).map((x) => (
                  <li key={x.id} className="flex justify-between gap-3"><span>{STAGE_LABEL[x.stage]} · {formatMoney(x.amount, p.currency)}</span><span className="text-ink-soft">{MS[x.status]}</span></li>
                ))}
              </ul>
              <p className="mt-4 flex justify-between border-t border-line pt-3"><b>Outstanding balance</b><b>{formatMoney(p.totalAmount - paid, p.currency)}</b></p>
            </section>
          );
        })}

        <section>
          <h2 className="font-heading text-lg font-semibold text-ink">Invoices</h2>
          {invs.length === 0 ? <p className="mt-2 text-ink-soft">No invoices yet.</p> : (
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
              {invs.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div><p className="font-mono text-xs font-semibold">{i.number}</p><p className="text-ink-soft">{i.description} · {formatMoney(i.amount, i.currency)} · {formatDate(i.issuedAt)}</p></div>
                  {i.status === "issued" ? <PayButton invoiceId={i.id} label="Pay with Paystack" /> : <span className="rounded-full bg-offwhite px-2.5 py-1 text-xs font-semibold capitalize">{i.status}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="font-heading text-lg font-semibold text-ink">Payment history</h2>
          {pays.length === 0 ? <p className="mt-2 text-ink-soft">No payments yet.</p> : (
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
              {pays.map((p) => {
                const rc = rcs.find((r) => r.paymentId === p.id);
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div><p className="font-mono text-xs">{p.reference}</p><p className="text-ink-soft">{formatMoney(p.amount, p.currency)} · {formatDate(p.createdAt)}</p></div>
                    <div className="flex items-center gap-3"><span className="rounded-full bg-offwhite px-2.5 py-1 text-xs font-semibold capitalize">{p.status === "success" ? "Verified" : p.status.replaceAll("_", " ")}</span>{rc && <a className="font-medium text-electric-700 underline" href={`/api/receipts/${rc.id}`}>Receipt</a>}</div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AuthShell>
  );
}
