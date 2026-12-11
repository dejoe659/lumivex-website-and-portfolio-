import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { ServiceForm } from "@/components/admin/service-form";

export const metadata = { title: "Edit service" };

export default async function EditService({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("services");
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [service] = await db.select().from(schema.services).where(eq(schema.services.id, id)).limit(1);
  if (!service) notFound();
  return (
    <>
      <PageHeader title={service.title} />
      <ServiceForm service={service} />
    </>
  );
}
