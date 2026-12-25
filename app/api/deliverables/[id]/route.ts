import { eq } from "drizzle-orm";
import { db } from "@/db";
import { clientProjects, deliverables, paymentMilestones, payments } from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { deliverablesUnlocked } from "@/lib/payments/guards";

export const dynamic = "force-dynamic";

/** Redirects to a deliverable ONLY for its owner, after delivery is authorised and 100% is verified paid. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const me = await getSessionUser();
  if (!me) return new Response("Unauthorized", { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const [f] = await db.select().from(deliverables).where(eq(deliverables.id, id)).limit(1);
  if (!f) return new Response("Not found", { status: 404 });
  const [p] = await db.select().from(clientProjects).where(eq(clientProjects.id, f.projectId)).limit(1);
  if (!p || p.clientId !== me.id) return new Response("Not found", { status: 404 });
  const [ms, paid] = await Promise.all([
    db.select().from(paymentMilestones).where(eq(paymentMilestones.projectId, p.id)),
    db.select({ amount: payments.amount, status: payments.status }).from(payments).where(eq(payments.projectId, p.id)),
  ]);
  const total = paid.filter((x) => x.status === "success").reduce((s, x) => s + x.amount, 0);
  if (!deliverablesUnlocked(p, ms, total)) return new Response("Deliverables are locked until all payments are verified and delivery is authorised.", { status: 403 });
  return new Response(null, { status: 302, headers: { Location: f.url, "Cache-Control": "private, no-store" } });
}
