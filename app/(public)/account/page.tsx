import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { isStaff } from "@/lib/auth/permissions";
import { AuthShell } from "@/components/account/auth-shell";
import { ChangePasswordForm, SignOutButton } from "@/components/account/forms";
import { formatDate } from "@/lib/utils";
import { formatMoney } from "@/lib/payments/money";
import { ResendVerification } from "@/components/account/billing";
import { user as userTable } from "@/db/schema/auth";

export const dynamic = "force-dynamic"; // depends on the visitor's session, so never cache

export const metadata = { title: "My account", robots: { index: false, follow: false } };

const STATUS: Record<string, string> = { new: "Received", contacted: "We've been in touch", in_discussion: "In discussion", converted: "Project started", closed: "Closed" };

type Row = { ref: string; at: Date; topic: string | null; status: string };

function List({ title, rows, empty, cta }: { title: string; rows: Row[]; empty: string; cta: { href: string; label: string } }) {
return (
  <section>
    <h2 className="font-heading text-lg font-semibold text-ink">{title}</h2>
    {rows.length === 0 ? (
      <p className="mt-2 text-sm text-ink-soft">{empty} <Link href={cta.href} className="font-medium text-electric-700 underline">{cta.label}</Link></p>
    ) : (
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
        {rows.map((r) => (
          <li key={r.ref} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <div><p className="font-mono text-xs font-semibold text-ink">{r.ref}</p><p className="text-ink-soft">{r.topic || "General enquiry"} · {formatDate(r.at)}</p></div>
            <span className="rounded-full bg-offwhite px-2.5 py-1 text-xs font-semibold text-ink">{STATUS[r.status] ?? r.status}</span>
          </li>
        ))}
      </ul>
    )}
  </section>
);
}

export default async function Page() {
  const user = await getSessionUser();
  if (!user) redirect("/account/login");
  // Only records submitted while signed in to this account. Never matched by email address.
  const [vrow] = await db.select({ v: userTable.emailVerified }).from(userTable).where(eq(userTable.id, user.id)).limit(1);
  const [myQuotations, myInvoices] = await Promise.all([
    db.select().from(schema.quotations).where(eq(schema.quotations.clientId, user.id)).orderBy(desc(schema.quotations.createdAt)).limit(20),
    db.select().from(schema.invoices).where(eq(schema.invoices.clientId, user.id)).orderBy(desc(schema.invoices.issuedAt)).limit(20),
  ]);
  const shownQuotations = myQuotations.filter((q) => q.status !== "draft");
  const unpaid = myInvoices.filter((i) => i.status === "issued");
  const [inquiries, quotes] = await Promise.all([
    db.select({ ref: schema.inquiries.reference, at: schema.inquiries.createdAt, topic: schema.inquiries.service, status: schema.inquiries.status }).from(schema.inquiries).where(eq(schema.inquiries.userId, user.id)).orderBy(desc(schema.inquiries.createdAt)).limit(50),
    db.select({ ref: schema.quoteRequests.reference, at: schema.quoteRequests.createdAt, topic: schema.quoteRequests.serviceCategory, status: schema.quoteRequests.status }).from(schema.quoteRequests).where(eq(schema.quoteRequests.userId, user.id)).orderBy(desc(schema.quoteRequests.createdAt)).limit(50),
  ]);
  return (
    <AuthShell wide title={`Hello, ${user.name.split(" ")[0]}`} intro={user.email}>
      <div className="space-y-8">
        {!vrow?.v ? (
          <div className="space-y-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            <p>Your email address is not verified yet. Verify it to accept quotations and pay online.</p>
            <ResendVerification />
          </div>
        ) : null}
        {(shownQuotations.length > 0 || unpaid.length > 0) && (
          <section aria-label="Quotations and invoices" className="space-y-3">
            <h2 className="font-heading text-lg font-semibold text-ink">Quotations &amp; invoices</h2>
            <ul className="divide-y divide-line rounded-xl border border-electric-200 bg-electric-50/40">
              {shownQuotations.map((q) => (
                <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div><p className="font-medium text-ink">{q.title}</p><p className="text-ink-soft">Quotation {q.reference} · {formatMoney(q.totalAmount, q.currency)} · <span className="capitalize">{q.status}</span></p></div>
                  <Link href={`/account/quotations/${q.id}`} className="inline-flex h-9 items-center rounded-lg bg-electric-600 px-4 font-semibold text-white hover:bg-electric-700">{q.status === "sent" ? "Review & accept" : "View"}</Link>
                </li>
              ))}
              {unpaid.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div><p className="font-medium text-ink">Invoice {i.number}</p><p className="text-ink-soft">{i.description} · {formatMoney(i.amount, i.currency)} · awaiting payment</p></div>
                  <Link href="/account/payments" className="inline-flex h-9 items-center rounded-lg bg-electric-600 px-4 font-semibold text-white hover:bg-electric-700">View &amp; pay</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p><Link href="/account/payments" className="font-medium text-electric-700 underline">Projects, invoices &amp; payments →</Link></p>
        <List title="Your enquiries" rows={inquiries} empty="You haven't sent any enquiries while signed in." cta={{ href: "/contact", label: "Contact us" }} />
        <List title="Your quote requests" rows={quotes} empty="No quote requests yet." cta={{ href: "/quote", label: "Request a quote" }} />
        <section>
          <h2 className="mb-3 font-heading text-lg font-semibold text-ink">Change password</h2>
          <ChangePasswordForm />
        </section>
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
          <SignOutButton />
          {isStaff(user.role) && <Link href="/admin" className="text-sm font-medium text-electric-700 hover:underline">Go to admin dashboard</Link>}
        </div>
      </div>
    </AuthShell>
  );
}
