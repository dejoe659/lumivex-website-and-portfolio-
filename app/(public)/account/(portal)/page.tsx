import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { user as userTable } from "@/db/schema/auth";
import { getSessionUser } from "@/lib/auth/session";
import { ResendVerification } from "@/components/account/billing";
import { Empty, PageTitle, PaymentSpine, Panel, Pill, Stat } from "@/components/account/portal-ui";
import { btn } from "@/components/ui/button";
import { formatMoney } from "@/lib/payments/money";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "My account" };

const LEAD_STATUS: Record<string, string> = { new: "Received", contacted: "We've been in touch", in_discussion: "In discussion", converted: "Project started", closed: "Closed" };

export default async function Page() {
  const me = (await getSessionUser())!; // the portal layout guarantees a session
  const S = schema;
  const [vrow] = await db.select({ v: userTable.emailVerified }).from(userTable).where(eq(userTable.id, me.id)).limit(1);
  const [qs, invs, projects, pays, notes, inquiries, quoteReqs, allMs] = await Promise.all([
    db.select().from(S.quotations).where(eq(S.quotations.clientId, me.id)).orderBy(desc(S.quotations.createdAt)).limit(20),
    db.select().from(S.invoices).where(eq(S.invoices.clientId, me.id)).orderBy(desc(S.invoices.issuedAt)).limit(20),
    db.select().from(S.clientProjects).where(eq(S.clientProjects.clientId, me.id)).orderBy(desc(S.clientProjects.createdAt)),
    db.select({ amount: S.payments.verifiedAmount, currency: S.payments.currency }).from(S.payments).where(eq(S.payments.clientId, me.id)),
    db.select().from(S.notifications).where(eq(S.notifications.userId, me.id)).orderBy(desc(S.notifications.createdAt)).limit(5),
    db.select({ ref: S.inquiries.reference, at: S.inquiries.createdAt, topic: S.inquiries.service, status: S.inquiries.status }).from(S.inquiries).where(eq(S.inquiries.userId, me.id)).orderBy(desc(S.inquiries.createdAt)).limit(10),
    db.select({ ref: S.quoteRequests.reference, at: S.quoteRequests.createdAt, topic: S.quoteRequests.serviceCategory, status: S.quoteRequests.status }).from(S.quoteRequests).where(eq(S.quoteRequests.userId, me.id)).orderBy(desc(S.quoteRequests.createdAt)).limit(10),
    db.select({ m: S.paymentMilestones }).from(S.paymentMilestones).innerJoin(S.clientProjects, eq(S.clientProjects.id, S.paymentMilestones.projectId)).where(eq(S.clientProjects.clientId, me.id)),
  ]);

  const quotations = qs.filter((q) => q.status !== "draft");
  const toAccept = quotations.filter((q) => q.status === "sent");
  const unpaid = invs.filter((i) => i.status === "issued");
  const active = projects.filter((p) => p.status !== "delivered" && p.status !== "cancelled");
  const currency = projects[0]?.currency ?? "NGN";
  const paidTotal = pays.filter((p) => p.amount != null).reduce((s, p) => s + (p.amount ?? 0), 0);
  const actions = toAccept.length + unpaid.length;
  const spineProject = active[0];
  const spineMs = spineProject ? allMs.map((x) => x.m).filter((m) => m.projectId === spineProject.id) : [];
  const stageOrder = { deposit: 0, development: 1, final: 2 } as const;
  const stageName = { deposit: "Deposit", development: "Near completion", final: "Final handover" } as const;
  const spinePaid = spineMs.filter((m) => m.status === "paid").reduce((s, m) => s + m.amount, 0);

  return (
    <>
      <PageTitle title={`Welcome back, ${me.name.split(" ")[0]}`} intro="Your quotations, projects, invoices and payments in one place." />

      {!vrow?.v && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <p><b>Verify your email</b> to accept quotations and pay online.</p>
          <ResendVerification />
        </div>
      )}

      {spineProject && spineMs.length === 3 && (
        <PaymentSpine
          title={spineProject.title}
          subtitle={`${spineProject.reference} · ${spineProject.status.replaceAll("_", " ")}`}
          paidText={`${formatMoney(spinePaid, spineProject.currency)} paid`}
          outstandingText={formatMoney(spineProject.totalAmount - spinePaid, spineProject.currency)}
          segments={spineMs.sort((a, b) => stageOrder[a.stage] - stageOrder[b.stage]).map((m) => ({ label: stageName[m.stage], percent: m.percent, status: m.status, amount: formatMoney(m.amount, spineProject.currency) }))}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Active projects" value={active.length} />
        <Stat label="Awaiting your action" value={actions} tone={actions > 0 ? "warn" : "default"} hint={actions > 0 ? "Quotations to accept or invoices to pay" : "Nothing needs your attention"} />
        <Stat label="Verified payments" value={formatMoney(paidTotal, currency)} tone="good" hint="Confirmed directly with Paystack" />
        <Stat label="Quotations" value={quotations.length} />
      </div>

      <Panel title="Action needed">
        {actions === 0 ? (
          <Empty title="You're all caught up" body="When we send a quotation or an invoice, it will appear here with a button to act on it." action={<Link href="/quote" className={btn("secondary", "sm")}>Request a new quote</Link>} />
        ) : (
          <ul className="divide-y divide-line">
            {toAccept.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0"><p className="font-medium text-ink">{q.title}</p><p className="text-sm text-ink-soft">Quotation {q.reference} · {formatMoney(q.totalAmount, q.currency)}</p></div>
                <Link href={`/account/quotations/${q.id}`} className={btn("primary", "sm")}>Review &amp; accept</Link>
              </li>
            ))}
            {unpaid.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0"><p className="font-medium text-ink">Invoice {i.number}</p><p className="text-sm text-ink-soft">{i.description} · {formatMoney(i.amount, i.currency)}</p></div>
                <Link href="/account/payments" className={btn("primary", "sm")}>View &amp; pay</Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Notifications">
          {notes.length === 0 ? <Empty title="No notifications yet" body="Payment confirmations and project updates will show up here." /> : (
            <ul className="divide-y divide-line">{notes.map((n) => <li key={n.id} className="py-3 first:pt-0 last:pb-0"><p className="text-sm font-medium text-ink">{n.title}</p><p className="text-sm text-ink-soft">{n.body}</p><p className="mt-0.5 text-xs text-ink-soft">{formatDate(n.createdAt)}</p></li>)}</ul>
          )}
        </Panel>
        <Panel title="Your enquiries" action={<Link href="/contact" className="text-sm font-medium text-electric-700 hover:underline">New enquiry</Link>}>
          {inquiries.length + quoteReqs.length === 0 ? <Empty title="No enquiries yet" body="Enquiries and quote requests you send while signed in appear here." /> : (
            <ul className="divide-y divide-line">
              {[...inquiries.map((r) => ({ ...r, kind: "Enquiry" })), ...quoteReqs.map((r) => ({ ...r, kind: "Quote request" }))].sort((a, b) => b.at.getTime() - a.at.getTime()).map((r) => (
                <li key={r.ref} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0"><p className="truncate text-sm font-medium text-ink">{r.topic || r.kind}</p><p className="font-mono text-xs text-ink-soft">{r.ref} · {formatDate(r.at)}</p></div>
                  <Pill tone="blue">{LEAD_STATUS[r.status] ?? r.status}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
