import { eq } from "drizzle-orm";
import { db } from "@/db";
import { clientProjects, invoices, payments, receipts } from "@/db/schema";
import { user } from "@/db/schema/auth";
import { getSessionUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { buildReceiptPdf } from "@/lib/payments/receipt-pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const me = await getSessionUser();
  if (!me) return new Response("Unauthorized", { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const [r] = await db.select().from(receipts).where(eq(receipts.id, id)).limit(1);
  // Same 404 for "missing" and "not yours" so ids cannot be probed.
  if (!r || (r.clientId !== me.id && !can(me.role, "billing"))) return new Response("Not found", { status: 404 });

  const [[inv], [pay], [c]] = await Promise.all([
    db.select().from(invoices).where(eq(invoices.id, r.invoiceId)).limit(1),
    db.select().from(payments).where(eq(payments.id, r.paymentId)).limit(1),
    db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, r.clientId)).limit(1),
  ]);
  const [proj] = await db.select().from(clientProjects).where(eq(clientProjects.id, inv.projectId)).limit(1);
  const bytes = await buildReceiptPdf({
    number: r.number, issuedAt: r.issuedAt, clientName: c.name, clientEmail: c.email, invoiceNumber: inv.number, description: inv.description,
    projectTitle: proj.title, projectReference: proj.reference, amount: r.amount, currency: r.currency, paymentReference: pay.reference, channel: pay.channel,
  });
  return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${r.number}.pdf"`, "Cache-Control": "private, no-store" } });
}
