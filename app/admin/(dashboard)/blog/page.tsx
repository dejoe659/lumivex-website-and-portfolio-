import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Plus, Star } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, Card, EmptyRow, PageHeader, Table, btnOutline, btnPrimary } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { AdminForm, AInput } from "@/components/admin/fields";
import { deleteBlogCategory, deleteEntity, saveBlogCategory, setPublished, toggleFlag } from "@/actions/admin/content";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Blog" };

export default async function BlogAdmin() {
  await requireAdminPage("blog");
  const [rows, categories] = await Promise.all([
    db
      .select({ p: schema.blogPosts, category: schema.blogCategories.name })
      .from(schema.blogPosts)
      .leftJoin(schema.blogCategories, eq(schema.blogCategories.id, schema.blogPosts.categoryId))
      .orderBy(desc(schema.blogPosts.updatedAt)),
    db.select().from(schema.blogCategories).orderBy(schema.blogCategories.name),
  ]);
  const tone = { published: "green", scheduled: "blue", draft: "gray" } as const;
  return (
    <>
      <PageHeader title="Blog articles" description="Create drafts, schedule or publish articles. Only published articles appear publicly." actions={<Link href="/admin/blog/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden /> New article</Link>} />
      <Table head={["Article", "Category", "Status", "Date", "Actions"]} empty={rows.length === 0 ? <EmptyRow message="No articles yet." action={<Link href="/admin/blog/new" className={btnPrimary}>Write the first article</Link>} /> : null}>
        {rows.map(({ p, category }) => (
          <tr key={p.id}>
            <td className="px-4 py-3"><Link href={`/admin/blog/${p.id}`} className="font-medium text-ink hover:text-electric-600">{p.title}</Link>{p.featured && <Star className="ml-2 inline h-4 w-4 fill-amber-400 text-amber-500" aria-label="Featured" />}<p className="text-xs text-ink-soft">/insights/{p.slug}</p></td>
            <td className="px-4 py-3 text-ink-soft">{category ?? "—"}</td>
            <td className="px-4 py-3"><Badge tone={tone[p.status]}>{p.status[0].toUpperCase() + p.status.slice(1)}</Badge></td>
            <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{formatDate(p.publishedAt ?? p.updatedAt, { day: "numeric", month: "short", year: "numeric" })}</td>
            <td className="px-4 py-3">
              <div className="flex flex-wrap gap-1.5">
                <Link href={`/admin/blog/${p.id}`} className={`${btnOutline} !h-8 !px-2.5 !text-xs`}>Edit</Link>
                <RowAction action={setPublished.bind(null, "blog", p.id, p.status !== "published")}>{p.status === "published" ? "Unpublish" : "Publish"}</RowAction>
                <RowAction action={toggleFlag.bind(null, "blog", p.id, "featured", !p.featured)}>{p.featured ? "Unfeature" : "Feature"}</RowAction>
                <RowAction variant="danger" confirm={`Delete “${p.title}” permanently?`} confirmLabel="Delete" action={deleteEntity.bind(null, "blog", p.id)}>Delete</RowAction>
              </div>
            </td>
          </tr>
        ))}
      </Table>

      <Card className="mt-10 p-6">
        <h2 className="font-heading text-lg font-semibold text-ink">Categories</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-2 rounded-full border border-line bg-offwhite py-1 pl-3.5 pr-1.5 text-sm">
              {c.name}
              <RowAction variant="danger" className="!h-6 !px-2" confirm={`Delete the category “${c.name}”? Articles in it become uncategorised.`} confirmLabel="Delete" action={deleteBlogCategory.bind(null, c.id)}>×<span className="sr-only"> delete {c.name}</span></RowAction>
            </li>
          ))}
        </ul>
        <div className="mt-5 max-w-sm">
          <AdminForm action={saveBlogCategory} submitLabel="Add category" resetOnSuccess>
            <AInput name="name" label="New category" />
          </AdminForm>
        </div>
      </Card>
    </>
  );
}
