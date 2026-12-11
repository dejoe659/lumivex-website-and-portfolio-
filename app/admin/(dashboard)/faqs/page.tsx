import Link from "next/link";
import { asc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table, btnOutline, btnPrimary } from "@/components/admin/ui";
import { MoveButtons, RowAction } from "@/components/admin/actions";
import { deleteEntity, moveEntity, setPublished } from "@/actions/admin/content";

export const metadata = { title: "FAQs" };

export default async function Page() {
  await requireAdminPage("faqs");
  const rows = await db.select().from(schema.faqs).orderBy(asc(schema.faqs.sortOrder));
  return (
    <>
      <PageHeader title="FAQs" actions={<Link href="/admin/faqs/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden /> Add FAQ</Link>} />
      <Table head={["Order", "Question", "Category", "Status", "Actions"]} empty={rows.length === 0 ? <EmptyRow message="No FAQs yet." /> : null}>
        {rows.map((f) => (
          <tr key={f.id}>
            <td className="px-4 py-3"><MoveButtons moveUp={moveEntity.bind(null, "faqs", f.id, "up")} moveDown={moveEntity.bind(null, "faqs", f.id, "down")} /></td>
            <td className="max-w-md px-4 py-3"><Link href={`/admin/faqs/${f.id}`} className="font-medium text-ink hover:text-electric-600">{f.question}</Link></td>
            <td className="px-4 py-3 text-ink-soft">{f.category ?? "General"}</td>
            <td className="px-4 py-3"><Badge tone={f.published ? "green" : "gray"}>{f.published ? "Published" : "Hidden"}</Badge></td>
            <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">
              <Link href={`/admin/faqs/${f.id}`} className={`${btnOutline} !h-8 !px-2.5 !text-xs`}>Edit</Link>
              <RowAction action={setPublished.bind(null, "faqs", f.id, !f.published)}>{f.published ? "Hide" : "Publish"}</RowAction>
              <RowAction variant="danger" confirm="Delete this FAQ?" confirmLabel="Delete" action={deleteEntity.bind(null, "faqs", f.id)}>Delete</RowAction>
            </div></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
