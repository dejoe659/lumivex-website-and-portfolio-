import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { saveService } from "@/actions/admin/content";
import { ICON_NAMES } from "@/components/ui/icon";
import { AdminForm, ACheck, AInput, ASelect, ATextarea, FormSection } from "./fields";
import { ImageField } from "./image-field";

type Service = typeof schema.services.$inferSelect;

export async function ServiceForm({ service }: { service?: Service }) {
  const [projects, features, linked] = await Promise.all([
    db.select({ id: schema.projects.id, title: schema.projects.title }).from(schema.projects).orderBy(asc(schema.projects.title)),
    service ? db.select().from(schema.serviceFeatures).where(eq(schema.serviceFeatures.serviceId, service.id)).orderBy(asc(schema.serviceFeatures.sortOrder)) : Promise.resolve([]),
    service ? db.select().from(schema.serviceProjects).where(eq(schema.serviceProjects.serviceId, service.id)) : Promise.resolve([]),
  ]);
  const linkedIds = new Set(linked.map((l) => l.projectId));
  return (
    <AdminForm action={saveService.bind(null, service?.id ?? null)} cancelHref="/admin/services" submitLabel={service ? "Save service" : "Create service"}>
      <FormSection title="Basics">
        <AInput name="title" label="Title" required defaultValue={service?.title} />
        <AInput name="slug" label="URL slug" defaultValue={service?.slug} hint="Leave blank to generate from the title." />
        <ATextarea name="summary" label="Short description" required rows={3} defaultValue={service?.summary} className="sm:col-span-2" hint="Shown on cards." />
        <ASelect name="icon" label="Icon" defaultValue={service?.icon ?? "Code2"} options={ICON_NAMES} />
        <AInput name="category" label="Category" defaultValue={service?.category} hint="Optional grouping label." />
        <ImageField label="Service image" urlName="imageUrl" publicIdName="imagePublicId" defaultUrl={service?.imageUrl} defaultPublicId={service?.imagePublicId} className="sm:col-span-2" />
      </FormSection>
      <FormSection title="Details">
        <ATextarea name="description" label="Detailed explanation" rows={7} defaultValue={service?.description} hint="Simple Markdown supported." className="sm:col-span-2" />
        <ATextarea name="features" label="Features" rows={6} defaultValue={features.map((f) => f.text).join("\n")} hint="One per line." />
        <ATextarea name="benefits" label="Benefits" rows={6} defaultValue={service?.benefits.join("\n")} hint="One per line." />
      </FormSection>
      <FormSection title="Related projects" description="Shown under this service on the public Services page.">
        {projects.length === 0 ? (
          <p className="text-sm text-ink-soft">No projects exist yet.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {projects.map((p) => (
              <label key={p.id} className="flex items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-sm">
                <input type="checkbox" name="projectIds" value={p.id} defaultChecked={linkedIds.has(p.id)} className="h-4 w-4 accent-electric" />
                {p.title}
              </label>
            ))}
          </div>
        )}
      </FormSection>
      <FormSection title="Publishing & SEO">
        <ACheck name="published" label="Published" defaultChecked={service?.published} />
        <AInput name="sortOrder" label="Display order" type="number" min={0} defaultValue={service?.sortOrder ?? 0} />
        <AInput name="seoTitle" label="SEO title" maxLength={70} defaultValue={service?.seoTitle} />
        <AInput name="seoDescription" label="SEO description" maxLength={170} defaultValue={service?.seoDescription} />
      </FormSection>
    </AdminForm>
  );
}
