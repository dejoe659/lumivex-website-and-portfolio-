import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { quotations } from "@/db/schema";
import { user } from "@/db/schema/auth";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { QuotationForm } from "@/components/admin/billing-forms";
import { sendQuotation, withdrawQuotation } from "@/actions/admin/billing";
import { formatMoney } from "@/lib/payments/money";

export const metadata = { title: "Quotation" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("billing");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [q] = await db.select().from(quotations).where(eq(quotations.id, id)).limit(1);
  if (!q) notFound();
  const [c] = await db.select({ email: user.email }).from(user).where(eq(user.id, q.clientId)).limit(1);
  return (
    <>
      <PageHeader title={q.title} description={`${q.reference} · ${formatMoney(q.totalAmount, q.currency)}`} actions={<>
        <Badge tone={q.status === "accepted" ? "green" : "blue"}>{q.status}</Badge>
        {q.status === "draft" && <RowAction variant="primary" confirm="Send this quotation to the client now?" confirmLabel="Send" action={sendQuotation.bind(null, q.id)}>Send to client</RowAction>}
        {q.status === "sent" && <RowAction variant="danger" confirm="Withdraw this quotation?" confirmLabel="Withdraw" action={withdrawQuotation.bind(null, q.id)}>Withdraw</RowAction>}
      </>} />
      {q.status === "draft" ? <QuotationForm q={q} clientEmail={c?.email} /> : (
        <Card className="space-y-4 p-6 text-sm">
          <p><b>Client:</b> {c?.email}</p>
          <div><b>Scope</b><p className="mt-1 whitespace-pre-wrap text-ink-soft">{q.scope}</p></div>
          <div><b>Terms</b><p className="mt-1 whitespace-pre-wrap text-ink-soft">{q.terms}</p></div>
          {q.acceptedAt && <p className="text-emerald-800">Accepted {q.acceptedAt.toISOString().slice(0, 16).replace("T", " ")} UTC · terms fingerprint {q.acceptedTermsHash?.slice(0, 16)}…</p>}
        </Card>
      )}
    </>
  );
}
