import { and, desc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { clientProjects, deliverables, paymentMilestones, payments, progressUpdates } from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { AuthShell } from "@/components/account/auth-shell";
import { deliverablesUnlocked } from "@/lib/payments/guards";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Project", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getSessionUser();
  if (!me) redirect("/account/login");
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
    <AuthShell wide title={p.title} intro={`${p.reference} · ${p.status.replaceAll("_", " ")}`}>
      <div className="space-y-8 text-sm">
        <section>
          <h2 className="font-heading text-lg font-semibold text-ink">Progress timeline</h2>
          {ups.length === 0 ? <p className="mt-2 text-ink-soft">No updates yet.</p> : (
            <ol className="mt-3 space-y-3 border-l-2 border-line pl-4">
              {ups.map((u) => (
                <li key={u.id}><p className="font-semibold text-ink">{u.title}{u.percentComplete != null && ` · ${u.percentComplete}%`}</p><p className="text-xs text-ink-soft">{formatDate(u.createdAt)}</p>{u.body && <p className="mt-1 whitespace-pre-wrap text-ink-soft">{u.body}</p>}{u.evidenceUrl && <a className="text-electric-700 underline" href={u.evidenceUrl} rel="noopener noreferrer" target="_blank">View evidence</a>}</li>
              ))}
            </ol>
          )}
        </section>
        <section>
          <h2 className="font-heading text-lg font-semibold text-ink">Deliverables</h2>
          {!unlocked ? <p className="mt-2 text-ink-soft">Deliverables are released after all three payments are verified and final delivery is authorised.</p> : (
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line">{files.map((f) => <li key={f.id} className="flex justify-between px-4 py-3"><span>{f.label}</span><a className="font-medium text-electric-700 underline" href={`/api/deliverables/${f.id}`}>Download</a></li>)}</ul>
          )}
        </section>
      </div>
    </AuthShell>
  );
}
