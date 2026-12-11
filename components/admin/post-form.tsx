import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { savePost } from "@/actions/admin/content";
import { requireAdminPage } from "@/lib/auth/session";
import { AdminForm, ACheck, AInput, ASelect, ATextarea, FormSection } from "./fields";
import { DateTimeField } from "./date-time-field";
import { ImageField } from "./image-field";

type Post = typeof schema.blogPosts.$inferSelect;

export async function PostForm({ post }: { post?: Post }) {
  const user = await requireAdminPage("blog");
  const [categories, tags] = await Promise.all([
    db.select().from(schema.blogCategories).orderBy(asc(schema.blogCategories.sortOrder), asc(schema.blogCategories.name)),
    post
      ? db.select({ name: schema.blogTags.name }).from(schema.blogPostTags).innerJoin(schema.blogTags, eq(schema.blogTags.id, schema.blogPostTags.tagId)).where(eq(schema.blogPostTags.postId, post.id))
      : Promise.resolve([]),
  ]);
  return (
    <AdminForm action={savePost.bind(null, post?.id ?? null)} cancelHref="/admin/blog" submitLabel={post ? "Save article" : "Create article"}>
      <FormSection title="Article">
        <AInput name="title" label="Title" required defaultValue={post?.title} className="sm:col-span-2" />
        <AInput name="slug" label="URL slug" defaultValue={post?.slug} hint="Leave blank to generate from the title." />
        <ASelect name="categoryId" label="Category" defaultValue={post?.categoryId} placeholder="Uncategorised" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <ATextarea name="excerpt" label="Excerpt" required rows={3} defaultValue={post?.excerpt} hint="Summary shown on cards and in search results." className="sm:col-span-2" />
        <ATextarea name="content" label="Content (Markdown)" rows={22} mono defaultValue={post?.content} className="sm:col-span-2" hint="Use ## for headings, **bold**, *italic*, - lists, [links](https://…), ![alt](https://image-url) and ``` code fences. Raw HTML is not rendered." />
        <ImageField label="Featured image" urlName="coverUrl" publicIdName="coverPublicId" defaultUrl={post?.coverUrl} defaultPublicId={post?.coverPublicId} className="sm:col-span-2" />
        <AInput name="tags" label="Tags" defaultValue={tags.map((t) => t.name).join(", ")} hint="Comma separated." className="sm:col-span-2" />
      </FormSection>
      <FormSection title="Author">
        <AInput name="authorName" label="Author name" required defaultValue={post?.authorName ?? user.name} />
        <AInput name="authorTitle" label="Author title" defaultValue={post?.authorTitle} />
      </FormSection>
      <FormSection title="Publishing" description="Drafts are never visible publicly. Scheduled articles go live automatically at the chosen time (within a few minutes).">
        <ASelect name="status" label="Status" required defaultValue={post?.status ?? "draft"} options={[{ value: "draft", label: "Draft" }, { value: "scheduled", label: "Scheduled" }, { value: "published", label: "Published" }]} />
        <DateTimeField name="publishedAt" label="Publication date" defaultIso={post?.publishedAt?.toISOString()} hint="Required for scheduling. Leave blank to publish immediately when set to Published." />
        <ACheck name="featured" label="Featured article" hint="Highlighted at the top of the Insights page." defaultChecked={post?.featured} />
      </FormSection>
      <FormSection title="SEO">
        <AInput name="seoTitle" label="SEO title" maxLength={70} defaultValue={post?.seoTitle} />
        <AInput name="seoDescription" label="SEO description" maxLength={170} defaultValue={post?.seoDescription} />
      </FormSection>
    </AdminForm>
  );
}
