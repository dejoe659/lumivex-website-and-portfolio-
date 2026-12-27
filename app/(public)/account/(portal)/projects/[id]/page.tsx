import { and, desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { clientProjects, deliverables, paymentMilestones, payments, progressUpdates } from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { Empty, PageTitle, Panel, Pill } from "@/components/account/portal-ui";
import { deliverablesUnlocked } from "@/lib/payments/guards";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Project", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = (await getSessionUser())!; // the portal layout guarantees a session
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p] = await db.select().from(clientProjects).where(and(eq(clientProjects.id, id), eq(clientProjects.clientId, me.id))).limit(1);
  if (!p) notFound();
  const [ups, ms, paid, files] = await Promise.all([
    db.select().from(progressUpdates).where(and(eq(progressUpdates.projectId, id), eq(progressUpdates.visibleToClient, true))).orderBy(desc(progressUpdates.createdAt)),
    db.select().from(paymentMilestones).where(eq(paymentMilestones.projectId, id)),
    db.select({ amount: payments.amount, status: payments.status }).from(payments).where(eq(payments.projectId, id)),
    db.select().from(deliverables).where(eq(deliverables.projectId, id)),
  ]);
  const unlocked = deliverablesUnlocked(p, ms, paid.filter((x) => x.status === "success").reduce((s, x) => s + x.amount, 0));
  return (
    <>
      <PageTitle title={p.title} intro={p.reference} actions={<Pill tone="blue">{p.status.replaceAll("_", " ")}</Pill>} />
      <Panel title="Progress timeline">
        {ups.length === 0 ? <Empty title="No updates yet" body="We will post progress updates here once development begins." /> : (
          <ol className="space-y-5 border-l-2 border-line pl-5">
            {ups.map((u) => (
              <li key={u.id} className="relative">
                <span aria-hidden className="absolute -left-[1.62rem] top-1.5 h-2.5 w-2.5 rounded-full bg-electric-600 ring-4 ring-white" />
                <p className="text-sm font-semibold text-ink">{u.title}{u.percentComplete != null && <span className="ml-2 text-electric-700">{u.percentComplete}%</span>}</p>
                <p className="text-xs text-ink-soft">{formatDate(u.createdAt)}</p>
                {u.body && <p className="mt-1 whitespace-pre-wrap text-sm text-ink-soft">{u.body}</p>}
                {u.evidenceUrl && <a className="mt-1 inline-block text-sm font-medium text-electric-700 hover:underline" href={u.evidenceUrl} rel="noopener noreferrer" target="_blank">View evidence</a>}
              </li>
            ))}
          </ol>
        )}
      </Panel>
      <Panel title="Deliverables">
        {!unlocked ? <Empty title="Locked until delivery" body="Deliverables are released after all three payments are verified and final delivery is authorised." /> : (
          <ul className="divide-y divide-line">{files.map((f) => <li key={f.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-sm"><span>{f.label}</span><a className="font-semibold text-electric-700 hover:underline" href={`/api/deliverables/${f.id}`}>Download</a></li>)}</ul>
        )}
      </Panel>
    </>
  );
}
