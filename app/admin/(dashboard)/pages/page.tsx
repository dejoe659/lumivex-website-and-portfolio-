import { db, hasDatabase, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { LEGAL_DEFAULTS } from "@/lib/legal-defaults";
import { saveLegalPage } from "@/actions/admin/system";
import { PageHeader } from "@/components/admin/ui";
import { AdminForm, ACheck, AInput, ATextarea, FormSection } from "@/components/admin/fields";

export const metadata = { title: "Legal pages" };

export default async function Page() {
  await requireAdminPage("pages");
  const rows = hasDatabase() ? await db.select().from(schema.sitePages) : [];
  const by = new Map(rows.map((r) => [r.slug, r]));
  return (
    <>
      <PageHeader title="Legal pages" description="Privacy Policy, Terms and Cookie Policy. The starter text is a draft only: have a qualified professional review it, then tick “Reviewed” to remove the draft notice on the public page." />
      <div className="space-y-10">
        {(Object.keys(LEGAL_DEFAULTS) as Array<keyof typeof LEGAL_DEFAULTS>).map((slug) => {
          const saved = by.get(slug);
          const def = LEGAL_DEFAULTS[slug];
          return (
            <AdminForm key={slug} action={saveLegalPage.bind(null, slug)} submitLabel={`Save ${def.title}`}>
              <FormSection title={def.title} description={`Public address: /${slug}. Markdown is supported (## headings, - lists, **bold**).`}>
                <AInput name="title" label="Page title" required defaultValue={saved?.title ?? def.title} />
                <ACheck name="reviewed" label="Reviewed by a qualified professional" hint="Only tick once the content has actually been reviewed." defaultChecked={saved?.reviewed} />
                <ATextarea name="content" label="Content" rows={18} mono defaultValue={saved?.content || def.content} className="sm:col-span-2" />
              </FormSection>
            </AdminForm>
          );
        })}
      </div>
    </>
  );
}
