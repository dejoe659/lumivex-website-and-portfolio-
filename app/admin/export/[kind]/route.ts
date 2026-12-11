import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { AuthorizationError, requirePermission } from "@/lib/auth/session";
import { logActivity } from "@/lib/activity";
import { toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const resource = kind === "inquiries" ? "inquiries" : kind === "quotes" ? "quotes" : kind === "subscribers" ? "newsletter" : null;
  if (!resource) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const user = await requirePermission(resource);
    let csv = "";
    if (kind === "inquiries") {
      const rows = await db.select().from(schema.inquiries).orderBy(desc(schema.inquiries.createdAt));
      csv = toCsv(["Reference", "Date", "Name", "Email", "Phone", "Organisation", "Service", "Budget", "Timeline", "Status", "Read", "Message", "Internal notes"], rows.map((r) => [r.reference, r.createdAt, r.fullName, r.email, r.phone, r.organisation, r.service, r.budget, r.timeline, r.status, r.isRead ? "yes" : "no", r.message, r.internalNotes]));
    } else if (kind === "quotes") {
      const rows = await db.select().from(schema.quoteRequests).orderBy(desc(schema.quoteRequests.createdAt));
      csv = toCsv(["Reference", "Date", "Name", "Email", "Phone", "Organisation", "Service", "Budget", "Timeline", "Status", "Read", "Description", "Internal notes"], rows.map((r) => [r.reference, r.createdAt, r.fullName, r.email, r.phone, r.organisation, r.serviceCategory, r.budget, r.timeline, r.status, r.isRead ? "yes" : "no", r.description, r.internalNotes]));
    } else {
      const activeOnly = new URL(request.url).searchParams.get("active") === "1";
      const rows = await db.select().from(schema.newsletterSubscribers).where(activeOnly ? eq(schema.newsletterSubscribers.status, "active") : undefined).orderBy(desc(schema.newsletterSubscribers.createdAt));
      csv = toCsv(["Email", "Status", "Consent given", "Consent source", "Unsubscribed at", "Subscribed"], rows.map((r) => [r.email, r.status, r.consentAt, r.consentSource, r.unsubscribedAt, r.createdAt]));
    }
    await logActivity(user, "export", kind, `Exported ${kind} to CSV`);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="lumivex-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthorizationError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Export failed." }, { status: 500 });
  }
}
