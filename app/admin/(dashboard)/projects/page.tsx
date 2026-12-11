import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { Plus, Star } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table, btnOutline, btnPrimary } from "@/components/admin/ui";
import { MoveButtons, RowAction } from "@/components/admin/actions";
import { deleteEntity, moveEntity, setPublished, toggleFlag } from "@/actions/admin/content";
import { PROJECT_STATUS_LABELS } from "@/lib/utils";

export const metadata = { title: "Projects" };

export default async function ProjectsAdmin() {
  await requireAdminPage("projects");
  const rows = await db
    .select({ p: schema.projects, category: schema.projectCategories.name })
    .from(schema.projects)
    .leftJoin(schema.projectCategories, eq(schema.projectCategories.id, schema.projects.categoryId))
    .orderBy(asc(schema.projects.sortOrder), desc(schema.projects.createdAt));
  return (
    <>
      <PageHeader title="Projects" description="Portfolio projects and case studies. Published projects appear on the public site automatically." actions={<Link href="/admin/projects/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden /> New project</Link>} />
      <Table head={["Order", "Project", "Category", "Status", "Visibility", "Actions"]} empty={rows.length === 0 ? <EmptyRow message="No projects yet." action={<Link href="/admin/projects/new" className={btnPrimary}>Create the first project</Link>} /> : null}>
        {rows.map(({ p, category }) => (
          <tr key={p.id} className="align-middle">
            <td className="px-4 py-3"><MoveButtons moveUp={moveEntity.bind(null, "projects", p.id, "up")} moveDown={moveEntity.bind(null, "projects", p.id, "down")} /></td>
            <td className="px-4 py-3">
              <Link href={`/admin/projects/${p.id}`} className="font-medium text-ink hover:text-electric-600">{p.title}</Link>
              <p className="text-xs text-ink-soft">/projects/{p.slug}</p>
            </td>
            <td className="px-4 py-3 text-ink-soft">{category ?? "—"}</td>
            <td className="px-4 py-3"><Badge tone={p.status === "live" ? "green" : p.status === "completed" ? "blue" : p.status === "prototype" ? "violet" : "amber"}>{PROJECT_STATUS_LABELS[p.status]}</Badge></td>
            <td className="px-4 py-3">
              <Badge tone={p.published ? "green" : "gray"}>{p.published ? "Published" : "Draft"}</Badge>
              {p.featured && <Star className="ml-2 inline h-4 w-4 fill-amber-400 text-amber-500" aria-label="Featured" />}
            </td>
            <td className="px-4 py-3">
              <div className="flex flex-wrap gap-1.5">
                <Link href={`/admin/projects/${p.id}`} className={`${btnOutline} !h-8 !px-2.5 !text-xs`}>Edit</Link>
                <RowAction action={setPublished.bind(null, "projects", p.id, !p.published)}>{p.published ? "Unpublish" : "Publish"}</RowAction>
                <RowAction action={toggleFlag.bind(null, "projects", p.id, "featured", !p.featured)}>{p.featured ? "Unfeature" : "Feature"}</RowAction>
                <RowAction variant="danger" confirm={`Delete “${p.title}”? Its screenshots records and case study will be removed permanently.`} confirmLabel="Delete" action={deleteEntity.bind(null, "projects", p.id)}>Delete</RowAction>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
