import { requireAdminPage } from "@/lib/auth/session";
import { getSettings } from "@/lib/data/settings";
import { saveSettings } from "@/actions/admin/system";
import { PageHeader } from "@/components/admin/ui";
import { AdminForm, AInput, ATextarea, FormSection } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/image-field";

export const metadata = { title: "Website settings" };

export default async function Page() {
  await requireAdminPage("settings");
  const s = await getSettings();
  const nl = (a: string[]) => a.join("\n");
  return (
    <>
      <PageHeader title="Website settings" description="Company information shown across the public website. Changes appear within a few minutes." />
      <AdminForm action={saveSettings}>
        <FormSection title="Company">
          <AInput name="company.name" label="Company name" required defaultValue={s.company.name} />
          <AInput name="company.tagline" label="Tagline" defaultValue={s.company.tagline} />
          <ATextarea name="company.description" label="Company description" rows={4} defaultValue={s.company.description} className="sm:col-span-2" />
          <ATextarea name="company.mission" label="Mission" rows={3} defaultValue={s.company.mission} />
          <ATextarea name="company.vision" label="Vision" rows={3} defaultValue={s.company.vision} />
          <ATextarea name="company.values" label="Core values" rows={7} defaultValue={nl(s.company.values)} hint="One per line." />
          <ImageField label="Logo" urlName="company.logoUrl" defaultUrl={s.company.logoUrl} hint="Optional. The built-in wordmark is used when empty." />
        </FormSection>
        <FormSection title="Contact">
          <AInput name="contact.email" label="Contact email" type="email" required defaultValue={s.contact.email} />
          <AInput name="contact.phone" label="Phone number" defaultValue={s.contact.phone} />
          <AInput name="contact.whatsapp" label="WhatsApp number" defaultValue={s.contact.whatsapp} hint="International format, e.g. +2349033790211." />
          <AInput name="contact.location" label="Location" defaultValue={s.contact.location} />
        </FormSection>
        <FormSection title="Social links" description="Empty links are hidden.">
          <AInput name="social.linkedin" label="LinkedIn" type="url" defaultValue={s.social.linkedin} />
          <AInput name="social.github" label="GitHub" type="url" defaultValue={s.social.github} />
          <AInput name="social.twitter" label="X / Twitter" type="url" defaultValue={s.social.twitter} />
          <AInput name="social.facebook" label="Facebook" type="url" defaultValue={s.social.facebook} />
          <AInput name="social.instagram" label="Instagram" type="url" defaultValue={s.social.instagram} />
        </FormSection>
        <FormSection title="Footer">
          <ATextarea name="footer.blurb" label="Footer text" rows={3} defaultValue={s.footer.blurb} />
          <AInput name="footer.copyright" label="Copyright text" defaultValue={s.footer.copyright} hint="The year is added automatically." />
        </FormSection>
        <FormSection title="Homepage">
          <AInput name="home.heroHeadline" label="Hero headline" defaultValue={s.home.heroHeadline} className="sm:col-span-2" />
          <ATextarea name="home.heroSubtext" label="Hero supporting text" rows={3} defaultValue={s.home.heroSubtext} className="sm:col-span-2" />
          <AInput name="home.primaryCta" label="Primary button" defaultValue={s.home.primaryCta} />
          <AInput name="home.secondaryCta" label="Secondary button" defaultValue={s.home.secondaryCta} />
          <ATextarea name="home.strengths" label="Company strengths" rows={8} defaultValue={nl(s.home.strengths)} hint="One per line, as Title|Description." className="sm:col-span-2" />
          <ATextarea name="home.techStack" label="Technology stack" rows={6} defaultValue={nl(s.home.techStack)} hint="One per line." />
          <ATextarea name="home.industries" label="Industries served" rows={6} defaultValue={nl(s.home.industries)} hint="One per line." />
        </FormSection>
        <FormSection title="About page">
          <ATextarea name="about.story" label="Our story" rows={8} defaultValue={s.about.story} hint="Separate paragraphs with a blank line." className="sm:col-span-2" />
          <ATextarea name="about.approach" label="Approach to technology" rows={6} defaultValue={s.about.approach} className="sm:col-span-2" />
        </FormSection>
      </AdminForm>
    </>
  );
}
