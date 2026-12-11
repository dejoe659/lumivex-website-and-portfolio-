import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table, btnOutline, btnPrimary } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { approveTestimonial, deleteEntity, setPublished } from "@/actions/admin/content";

export const metadata = { title: "Testimonials" };

export default async function Page() {
  await requireAdminPage("testimonials");
  const rows = await db.select().from(schema.testimonials).orderBy(asc(schema.testimonials.sortOrder), desc(schema.testimonials.createdAt));
  return (
    <>
      <PageHeader title="Testimonials" description="Only approved and published testimonials appear on the website. Never add testimonials that were not given by a real client." actions={<Link href="/admin/testimonials/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden /> Add testimonial</Link>} />
      <Table head={["Client", "Testimonial", "Status", "Actions"]} empty={rows.length === 0 ? <EmptyRow message="No testimonials yet. The homepage hides this section until a genuine one is published." /> : null}>
        {rows.map((t) => (
          <tr key={t.id}>
            <td className="px-4 py-3"><Link href={`/admin/testimonials/${t.id}`} className="font-medium text-ink hover:text-electric-600">{t.clientName}</Link><p className="text-xs text-ink-soft">{[t.role, t.organisation].filter(Boolean).join(", ")}</p></td>
            <td className="max-w-sm px-4 py-3 text-ink-soft"><p className="line-clamp-2">{t.quote}</p></td>
            <td className="px-4 py-3"><div className="flex flex-col items-start gap-1"><Badge tone={t.approved ? "green" : "amber"}>{t.approved ? "Approved" : "Pending approval"}</Badge><Badge tone={t.published ? "blue" : "gray"}>{t.published ? "Published" : "Hidden"}</Badge></div></td>
            <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">
              <Link href={`/admin/testimonials/${t.id}`} className={`${btnOutline} !h-8 !px-2.5 !text-xs`}>Edit</Link>
              <RowAction action={approveTestimonial.bind(null, t.id, !t.approved)}>{t.approved ? "Unapprove" : "Approve"}</RowAction>
              {t.approved && <RowAction action={setPublished.bind(null, "testimonials", t.id, !t.published)}>{t.published ? "Unpublish" : "Publish"}</RowAction>}
              <RowAction variant="danger" confirm={`Remove the testimonial from ${t.clientName}?`} confirmLabel="Remove" action={deleteEntity.bind(null, "testimonials", t.id)}>Remove</RowAction>
            </div></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
