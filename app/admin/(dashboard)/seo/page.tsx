import { inArray } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { getSettings } from "@/lib/data/settings";
import { saveSeoSettings } from "@/actions/admin/system";
import { PageHeader } from "@/components/admin/ui";
import { AdminForm, AInput, ATextarea, FormSection } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";

export const metadata = { title: "SEO" };

const PAGES: Array<[string, string]> = [
  ["home", "Home"], ["about", "About"], ["services", "Services"], ["projects", "Our Work"], ["process", "Process"],
  ["insights", "Insights"], ["contact", "Contact"], ["quote", "Request a quote"], ["faq", "FAQ"],
];

export default async function Page() {
  await requireAdminPage("seo");
  const s = await getSettings();
  const rows = hasDatabase() ? await db.select().from(schema.sitePages).where(inArray(schema.sitePages.slug, PAGES.map(([k]) => k))) : [];
  const by = new Map(rows.map((r) => [r.slug, r]));
  return (
    <>
      <PageHeader title="SEO" description="Search and social sharing information. Leave page fields empty to use the automatic defaults." />
      <AdminForm action={saveSeoSettings}>
        <FormSection title="Site-wide">
          <AInput name="seo.siteTitle" label="Website title" required defaultValue={s.seo.siteTitle} hint="Used on the homepage. Keep under 60 characters if you can." className="sm:col-span-2" />
          <AInput name="seo.titleTemplate" label="Title template" required defaultValue={s.seo.titleTemplate} hint="Must contain %s, which is replaced by the page title." />
          <AInput name="seo.twitterHandle" label="X / Twitter handle" defaultValue={s.seo.twitterHandle} placeholder="@lumivex" />
          <ATextarea name="seo.description" label="Default meta description" rows={3} defaultValue={s.seo.description} hint="Around 150 to 160 characters." className="sm:col-span-2" />
          <ATextarea name="seo.keywords" label="Keywords" rows={2} defaultValue={s.seo.keywords} hint="Comma separated. Use sparingly; search engines give them little weight." className="sm:col-span-2" />
          <ImageField label="Default social sharing image" urlName="seo.ogImageUrl" defaultUrl={s.seo.ogImageUrl} hint="1200×630 works best." className="sm:col-span-2" />
        </FormSection>
        {PAGES.map(([key, label]) => {
          const r = by.get(key);
          return (
            <FormSection key={key} title={label} description={`Overrides for /${key === "home" ? "" : key}`}>
              <AInput name={`page.${key}.seoTitle`} label="SEO title" defaultValue={r?.seoTitle} maxLength={70} />
              <AInput name={`page.${key}.canonicalUrl`} label="Canonical URL" type="url" defaultValue={r?.canonicalUrl} />
              <ATextarea name={`page.${key}.seoDescription`} label="Meta description" rows={2} defaultValue={r?.seoDescription} className="sm:col-span-2" />
              <ImageField label="Social sharing image" urlName={`page.${key}.ogImageUrl`} defaultUrl={r?.ogImageUrl} className="sm:col-span-2" />
            </FormSection>
          );
        })}
      </AdminForm>
    </>
  );
}
