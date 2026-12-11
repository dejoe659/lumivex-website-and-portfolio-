import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { TestimonialForm } from "@/components/admin/simple-forms";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("testimonials");
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [row] = await db.select().from(schema.testimonials).where(eq(schema.testimonials.id, id)).limit(1);
  if (!row) notFound();
  return (<><PageHeader title="Edit testimonial" /><TestimonialForm t={row} /></>);
}
