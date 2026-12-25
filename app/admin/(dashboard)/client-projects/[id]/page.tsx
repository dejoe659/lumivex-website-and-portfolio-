import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { clientProjects, deliverables, invoices, paymentMilestones, progressUpdates } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import { VoidForm } from "@/components/admin/case-forms";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { ProgressForm, DeliverableForm } from "@/components/admin/delivery-forms";
import { approveNearCompletion, authorizeDelivery, commenceProject, readyForFinalSubmission } from "@/actions/admin/delivery";
import { formatMoney, STAGE_LABEL } from "@/lib/payments/money";

export const metadata = { title: "Client project" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("billing");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p] = await db.select().from(clientProjects).where(eq(clientProjects.id, id)).limit(1);
  if (!p) notFound();
  const me = await requireAdminPage("billing");
  const open = me.role === "super_admin" ? await db.select().from(invoices).where(eq(invoices.projectId, id)) : [];
  const [ms, ups, files] = await Promise.all([
    db.select().from(paymentMilestones).where(eq(paymentMilestones.projectId, id)),
    db.select().from(progressUpdates).where(eq(progressUpdates.projectId, id)).orderBy(desc(progressUpdates.createdAt)),
    db.select().from(deliverables).where(eq(deliverables.projectId, id)),
  ]);
  const order = { deposit: 0, development: 1, final: 2 } as const;
  return (
    <>
      <PageHeader title={p.title} description={`${p.reference} · ${formatMoney(p.totalAmount, p.currency)}`} actions={<Badge tone="blue">{p.status.replaceAll("_", " ")}</Badge>} />
      <Card className="mb-6 divide-y divide-line text-sm">
        {ms.sort((a, b) => order[a.stage] - order[b.stage]).map((m) => (
          <div key={m.id} className="flex justify-between gap-4 px-5 py-3"><span>{STAGE_LABEL[m.stage]} · {formatMoney(m.amount, p.currency)}</span><Badge tone={m.status === "paid" ? "green" : "amber"}>{m.status === "paid" ? "paid (verified)" : m.status}</Badge></div>
        ))}
      </Card>
      <Card className="mb-6 flex flex-wrap gap-2 p-5">
        <RowAction variant="primary" confirm="Start development? The 70% deposit is verified." confirmLabel="Commence" action={commenceProject.bind(null, id)}>Commence project</RowAction>
        <RowAction confirm="Approve the near-completion milestone and issue the 20% invoice to the client?" confirmLabel="Approve & invoice" action={approveNearCompletion.bind(null, id)}>Approve near-completion (issue 20%)</RowAction>
        <RowAction confirm="Mark ready for final submission and issue the 10% invoice?" confirmLabel="Issue final invoice" action={readyForFinalSubmission.bind(null, id)}>Ready for final (issue 10%)</RowAction>
        <RowAction variant="primary" confirm="Authorise final delivery? This releases deliverables to the client." confirmLabel="Authorise" action={authorizeDelivery.bind(null, id)}>Authorise final delivery</RowAction>
        <p className="w-full text-xs text-ink-soft">Each button is checked on the server: it refuses unless the required payments are verified as paid.</p>
      </Card>
      <h2 className="mb-2 font-heading text-lg font-semibold">Post a progress update</h2>
      <Card className="mb-6 p-5"><ProgressForm projectId={id} /></Card>
      <h2 className="mb-2 font-heading text-lg font-semibold">Timeline</h2>
      <Card className="mb-6 divide-y divide-line text-sm">{ups.length === 0 ? <p className="p-5 text-ink-soft">No updates yet.</p> : ups.map((u) => <div key={u.id} className="px-5 py-3"><b>{u.title}</b>{u.percentComplete != null && ` · ${u.percentComplete}%`}<p className="text-ink-soft">{u.body}</p></div>)}</Card>
      <h2 className="mb-2 font-heading text-lg font-semibold">Deliverables</h2>
      <Card className="mb-4 divide-y divide-line text-sm">{files.length === 0 ? <p className="p-5 text-ink-soft">None added.</p> : files.map((f) => <div key={f.id} className="px-5 py-3">{f.label}</div>)}</Card>
      <Card className="mb-8 p-5"><DeliverableForm projectId={id} /></Card>
      {open.filter((i) => i.status === "issued").map((i) => (
        <Card key={i.id} className="mb-4 border-red-200 p-5">
          <h2 className="font-heading text-lg font-semibold text-red-800">Exceptional adjustment (Super Admin): void {i.number}</h2>
          <p className="mb-3 text-sm text-ink-soft">Voids this unpaid invoice and cancels the project. Cannot be undone. There is no way to mark an invoice paid by hand.</p>
          <VoidForm invoiceId={i.id} />
        </Card>
      ))}
    </>
  );
}
