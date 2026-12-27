import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { clientProjects, invoices, paymentMilestones, payments, quotations, receipts } from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { PayButton } from "@/components/account/billing";
import { Empty, PageTitle, Panel, Pill, ProgressBar } from "@/components/account/portal-ui";
import { btn } from "@/components/ui/button";
import { formatMoney, STAGE_LABEL } from "@/lib/payments/money";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Projects & payments" };

const MS: Record<string, { label: string; tone: "gray" | "blue" | "green" | "amber" }> = {
  pending: { label: "Awaiting milestone", tone: "gray" },
  due: { label: "Due", tone: "amber" },
  invoiced: { label: "Invoice issued", tone: "blue" },
  paid: { label: "Paid & verified", tone: "green" },
};
const PAY_TONE = { initialized: "gray", success: "green", failed: "red", abandoned: "amber", verification_failed: "red" } as const;

export default async function Page() {
  const me = (await getSessionUser())!; // the portal layout guarantees a session
  const [qs, projects, invs, pays, rcs] = await Promise.all([
    db.select().from(quotations).where(eq(quotations.clientId, me.id)).orderBy(desc(quotations.createdAt)),
    db.select().from(clientProjects).where(eq(clientProjects.clientId, me.id)).orderBy(desc(clientProjects.createdAt)),
    db.select().from(invoices).where(eq(invoices.clientId, me.id)).orderBy(desc(invoices.issuedAt)),
    db.select().from(payments).where(eq(payments.clientId, me.id)).orderBy(desc(payments.createdAt)).limit(50),
    db.select().from(receipts).where(eq(receipts.clientId, me.id)).orderBy(desc(receipts.issuedAt)),
  ]);
  const ms = projects.length ? await db.select().from(paymentMilestones).where(inArray(paymentMilestones.projectId, projects.map((p) => p.id))) : [];
  const visibleQs = qs.filter((q) => q.status !== "draft");
  const order = { deposit: 0, development: 1, final: 2 } as const;

  return (
    <>
      <PageTitle title="Projects & payments" intro="Every figure here comes from payments we verified directly with Paystack." />

      <Panel title="Quotations">
        {visibleQs.length === 0 ? <Empty title="No quotations yet" body="Request a quote and we will send you an official quotation to review." action={<Link href="/quote" className={btn("secondary", "sm")}>Request a quote</Link>} /> : (
          <ul className="divide-y divide-line">
            {visibleQs.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0"><Link className="font-medium text-ink hover:text-electric-700" href={`/account/quotations/${q.id}`}>{q.title}</Link><p className="text-sm text-ink-soft">{q.reference} · {formatMoney(q.totalAmount, q.currency)}</p></div>
                <Pill tone={q.status === "accepted" ? "green" : q.status === "sent" ? "blue" : "gray"}>{q.status}</Pill>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {projects.map((p) => {
        const m = ms.filter((x) => x.projectId === p.id).sort((a, b) => order[a.stage] - order[b.stage]);
        const paid = m.filter((x) => x.status === "paid").reduce((s, x) => s + x.amount, 0);
        const pct = Math.round((paid / p.totalAmount) * 100);
        return (
          <Panel key={p.id} title={p.title} action={<Link className="text-sm font-medium text-electric-700 hover:underline" href={`/account/projects/${p.id}`}>Timeline &amp; deliverables →</Link>}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <Pill tone="blue">{p.status.replaceAll("_", " ")}</Pill>
              <span className="font-mono text-xs text-ink-soft">{p.reference}</span>
            </div>
            <div className="mt-5 flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-emerald-700">{pct}% paid</span>
              <span className="text-sm font-semibold tabular-nums text-ink">{formatMoney(paid, p.currency)} <span className="font-normal text-ink-soft">/ {formatMoney(p.totalAmount, p.currency)}</span></span>
            </div>
            <div className="mt-2"><ProgressBar percent={pct} label="Verified payment progress" /></div>
            <ul className="mt-5 space-y-2.5 text-sm">
              {m.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-ink">{STAGE_LABEL[x.stage]} <span className="tabular-nums text-ink-soft">· {formatMoney(x.amount, p.currency)}</span></span>
                  <Pill tone={MS[x.status].tone}>{MS[x.status].label}</Pill>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm"><b className="text-ink">Outstanding balance</b><b className="tabular-nums text-ink">{formatMoney(p.totalAmount - paid, p.currency)}</b></p>
          </Panel>
        );
      })}

      <Panel title="Invoices">
        {invs.length === 0 ? <Empty title="No invoices yet" body="Your first invoice (the 70% deposit) is created when you accept a quotation." /> : (
          <ul className="divide-y divide-line">
            {invs.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0"><p className="font-mono text-xs font-semibold text-ink">{i.number}</p><p className="text-sm text-ink-soft">{i.description} · {formatMoney(i.amount, i.currency)} · {formatDate(i.issuedAt)}</p></div>
                {i.status === "issued" ? <PayButton invoiceId={i.id} label="Pay with Paystack" /> : <Pill tone={i.status === "paid" ? "green" : "gray"}>{i.status}</Pill>}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Payment history">
        {pays.length === 0 ? <Empty title="No payments yet" body="Verified payments and downloadable receipts will appear here." /> : (
          <ul className="divide-y divide-line">
            {pays.map((p) => {
              const rc = rcs.find((r) => r.paymentId === p.id);
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0"><p className="break-all font-mono text-xs text-ink">{p.reference}</p><p className="text-sm text-ink-soft">{formatMoney(p.amount, p.currency)} · {formatDate(p.createdAt)}</p></div>
                  <div className="flex items-center gap-3">
                    <Pill tone={PAY_TONE[p.status]}>{p.status === "success" ? "Verified" : p.status.replaceAll("_", " ")}</Pill>
                    {rc && <a className="text-sm font-medium text-electric-700 hover:underline" href={`/api/receipts/${rc.id}`}>Receipt</a>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
