import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { saveProject } from "@/actions/admin/content";
import { AdminForm, ACheck, AInput, ASelect, ATextarea, FormSection } from "./fields";
import { GalleryField, ImageField } from "./image-field";

type Project = typeof schema.projects.$inferSelect;
type Image = typeof schema.projectImages.$inferSelect;

export async function ProjectForm({ project, images = [] }: { project?: Project; images?: Image[] }) {
  const categories = await db.select().from(schema.projectCategories).orderBy(asc(schema.projectCategories.sortOrder));
  const action = saveProject.bind(null, project?.id ?? null);
  return (
    <AdminForm action={action} cancelHref="/admin/projects" submitLabel={project ? "Save project" : "Create project"}>
      <FormSection title="Basics">
        <AInput name="title" label="Title" required defaultValue={project?.title} />
        <AInput name="slug" label="URL slug" hint="Leave blank to generate from the title, e.g. /projects/edutest-cbt" defaultValue={project?.slug} />
        <ATextarea name="summary" label="Short description" required rows={3} defaultValue={project?.summary} hint="Shown on project cards and in search results." className="sm:col-span-2" />
        <ASelect name="categoryId" label="Category" defaultValue={project?.categoryId} placeholder="No category" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <ASelect name="status" label="Project status" required defaultValue={project?.status ?? "in_development"} options={[{ value: "completed", label: "Completed" }, { value: "live", label: "Live" }, { value: "in_development", label: "In Development" }, { value: "prototype", label: "Prototype" }]} hint="Be accurate: only mark Live if it is publicly deployed." />
        <AInput name="technologies" label="Technologies" defaultValue={project?.technologies.join(", ")} hint="Comma separated, e.g. Next.js, PostgreSQL, Tailwind CSS" className="sm:col-span-2" />
        <AInput name="liveUrl" label="Live project URL" type="url" defaultValue={project?.liveUrl} placeholder="https://" hint="Only add if it is genuinely live." />
        <AInput name="githubUrl" label="GitHub repository URL" type="url" defaultValue={project?.githubUrl} placeholder="https://github.com/…" hint="Only add if the repository is public." />
      </FormSection>

      <FormSection title="Images">
        <ImageField label="Cover image" urlName="coverUrl" publicIdName="coverPublicId" defaultUrl={project?.coverUrl} defaultPublicId={project?.coverPublicId} className="sm:col-span-2" hint="Used on cards and the case study header. Without one, a branded graphic is shown." />
        <GalleryField name="images" label="Screenshots" defaultImages={images.map((i) => ({ url: i.url, publicId: i.publicId, alt: i.alt, caption: i.caption }))} />
      </FormSection>

      <FormSection title="Case study" description="Supports simple Markdown (**bold**, lists, links). Empty sections are hidden on the public page, so only fill in what is true.">
        <ATextarea name="overview" label="Project overview" rows={5} defaultValue={project?.overview} className="sm:col-span-2" />
        <ATextarea name="problem" label="Problem statement" rows={4} defaultValue={project?.problem} className="sm:col-span-2" />
        <ATextarea name="solution" label="Proposed solution" rows={4} defaultValue={project?.solution} className="sm:col-span-2" />
        <ATextarea name="features" label="Key features" rows={6} defaultValue={project?.features.join("\n")} hint="One feature per line." className="sm:col-span-2" />
        <ATextarea name="process" label="Development process" rows={4} defaultValue={project?.process} className="sm:col-span-2" />
        <ATextarea name="challenges" label="Challenges" rows={4} defaultValue={project?.challenges} className="sm:col-span-2" />
        <ATextarea name="outcomes" label="Results or outcomes" rows={4} defaultValue={project?.outcomes} hint="Verified results only. Leave blank if none." className="sm:col-span-2" />
      </FormSection>

      <FormSection title="Publishing & SEO">
        <ACheck name="published" label="Published" hint="Visible on the public portfolio." defaultChecked={project?.published} />
        <ACheck name="featured" label="Featured" hint="Shown in the homepage showcase." defaultChecked={project?.featured} />
        <AInput name="sortOrder" label="Display order" type="number" min={0} defaultValue={project?.sortOrder ?? 0} hint="Lower numbers appear first. You can also reorder from the list." />
        <span />
        <AInput name="seoTitle" label="SEO title" maxLength={70} defaultValue={project?.seoTitle} hint="Optional. Max 70 characters." />
        <AInput name="seoDescription" label="SEO description" maxLength={170} defaultValue={project?.seoDescription} hint="Optional. Max 170 characters." />
      </FormSection>
    </AdminForm>
  );
}
