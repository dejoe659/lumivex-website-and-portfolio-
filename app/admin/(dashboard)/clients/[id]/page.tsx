import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { user } from "@/db/schema/auth";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { MarkVerifiedForm } from "@/components/admin/mark-verified-form";

export const metadata = { title: "Client" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("billing");
  const { id } = await params;
  const [c] = await db.select().from(user).where(and(eq(user.id, id), eq(user.role, "client"))).limit(1);
  if (!c) notFound();
  return (
    <>
      <PageHeader title={c.name} description={c.email} actions={<Badge tone={c.emailVerified ? "green" : "amber"}>{c.emailVerified ? "Email verified" : "Email not verified"}</Badge>} />
      {!c.emailVerified && (
        <Card className="p-6">
          <h2 className="font-heading text-lg font-semibold">Mark email as verified (manual)</h2>
          <p className="mb-4 mt-1 text-sm text-ink-soft">Use only if the client cannot receive the verification email and you have confirmed their identity another way. A reason is required and a permanent audit record is written.</p>
          <MarkVerifiedForm clientId={c.id} />
        </Card>
      )}
    </>
  );
}
