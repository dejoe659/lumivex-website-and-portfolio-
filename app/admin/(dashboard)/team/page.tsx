import Link from "next/link";
import { asc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table, btnOutline, btnPrimary } from "@/components/admin/ui";
import { MoveButtons, RowAction } from "@/components/admin/actions";
import { deleteEntity, moveEntity, setPublished } from "@/actions/admin/content";

export const metadata = { title: "Team" };

export default async function Page() {
  await requireAdminPage("team");
  const rows = await db.select().from(schema.teamMembers).orderBy(asc(schema.teamMembers.sortOrder));
  return (
    <>
      <PageHeader title="Team & founder" description="Edit the founder profile shown on the home and About pages, and add other team members." actions={<Link href="/admin/team/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden /> Add member</Link>} />
      <Table head={["Order", "Name", "Position", "Status", "Actions"]} empty={rows.length === 0 ? <EmptyRow message="No profiles yet. The public site uses the founder details from your brief until you add one here." action={<Link href="/admin/team/new" className={btnPrimary}>Add the founder profile</Link>} /> : null}>
        {rows.map((m) => (
          <tr key={m.id}>
            <td className="px-4 py-3"><MoveButtons moveUp={moveEntity.bind(null, "team", m.id, "up")} moveDown={moveEntity.bind(null, "team", m.id, "down")} /></td>
            <td className="px-4 py-3"><Link href={`/admin/team/${m.id}`} className="font-medium text-ink hover:text-electric-600">{m.name}</Link>{m.isFounder && <Badge tone="blue">Founder</Badge>}</td>
            <td className="px-4 py-3 text-ink-soft">{m.position}</td>
            <td className="px-4 py-3"><Badge tone={m.published ? "green" : "gray"}>{m.published ? "Visible" : "Hidden"}</Badge></td>
            <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">
              <Link href={`/admin/team/${m.id}`} className={`${btnOutline} !h-8 !px-2.5 !text-xs`}>Edit</Link>
              <RowAction action={setPublished.bind(null, "team", m.id, !m.published)}>{m.published ? "Hide" : "Show"}</RowAction>
              <RowAction variant="danger" confirm={`Delete ${m.name}'s profile?`} confirmLabel="Delete" action={deleteEntity.bind(null, "team", m.id)}>Delete</RowAction>
            </div></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
