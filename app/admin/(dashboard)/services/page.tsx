import Link from "next/link";
import { asc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table, btnOutline, btnPrimary } from "@/components/admin/ui";
import { MoveButtons, RowAction } from "@/components/admin/actions";
import { deleteEntity, moveEntity, setPublished } from "@/actions/admin/content";

export const metadata = { title: "Services" };

export default async function ServicesAdmin() {
  await requireAdminPage("services");
  const rows = await db.select().from(schema.services).orderBy(asc(schema.services.sortOrder));
  return (
    <>
      <PageHeader title="Services" actions={<Link href="/admin/services/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden /> New service</Link>} />
      <Table head={["Order", "Service", "Category", "Status", "Actions"]} empty={rows.length === 0 ? <EmptyRow message="No services yet." action={<Link href="/admin/services/new" className={btnPrimary}>Add a service</Link>} /> : null}>
        {rows.map((s) => (
          <tr key={s.id}>
            <td className="px-4 py-3"><MoveButtons moveUp={moveEntity.bind(null, "services", s.id, "up")} moveDown={moveEntity.bind(null, "services", s.id, "down")} /></td>
            <td className="px-4 py-3"><Link href={`/admin/services/${s.id}`} className="font-medium text-ink hover:text-electric-600">{s.title}</Link><p className="max-w-md truncate text-xs text-ink-soft">{s.summary}</p></td>
            <td className="px-4 py-3 text-ink-soft">{s.category ?? "—"}</td>
            <td className="px-4 py-3"><Badge tone={s.published ? "green" : "gray"}>{s.published ? "Published" : "Draft"}</Badge></td>
            <td className="px-4 py-3">
              <div className="flex flex-wrap gap-1.5">
                <Link href={`/admin/services/${s.id}`} className={`${btnOutline} !h-8 !px-2.5 !text-xs`}>Edit</Link>
                <RowAction action={setPublished.bind(null, "services", s.id, !s.published)}>{s.published ? "Unpublish" : "Publish"}</RowAction>
                <RowAction variant="danger" confirm={`Delete the service “${s.title}”?`} confirmLabel="Delete" action={deleteEntity.bind(null, "services", s.id)}>Delete</RowAction>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
