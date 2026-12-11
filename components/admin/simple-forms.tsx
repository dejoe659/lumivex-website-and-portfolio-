import { schema } from "@/db";
import { saveFaq, saveTeamMember, saveTestimonial } from "@/actions/admin/content";
import { AdminForm, ACheck, AInput, ATextarea, FormSection } from "./fields";
import { ImageField } from "./image-field";

export function TestimonialForm({ t }: { t?: typeof schema.testimonials.$inferSelect }) {
  return (
    <AdminForm action={saveTestimonial.bind(null, t?.id ?? null)} cancelHref="/admin/testimonials">
      <FormSection title="Testimonial" description="Only add genuine testimonials from real clients, with their permission.">
        <AInput name="clientName" label="Client name" required defaultValue={t?.clientName} />
        <AInput name="role" label="Role / job title" defaultValue={t?.role} />
        <AInput name="organisation" label="Organisation" defaultValue={t?.organisation} className="sm:col-span-2" />
        <ATextarea name="quote" label="Testimonial" required rows={5} defaultValue={t?.quote} className="sm:col-span-2" />
        <ImageField label="Client photograph or logo" urlName="photoUrl" publicIdName="photoPublicId" defaultUrl={t?.photoUrl} defaultPublicId={t?.photoPublicId} className="sm:col-span-2" />
      </FormSection>
      <FormSection title="Visibility">
        <ACheck name="approved" label="Approved" hint="Confirms the client agreed to be quoted." defaultChecked={t?.approved} />
        <ACheck name="published" label="Published" hint="Requires approval. Shown on the homepage." defaultChecked={t?.published} />
        <AInput name="sortOrder" label="Display order" type="number" min={0} defaultValue={t?.sortOrder ?? 0} />
      </FormSection>
    </AdminForm>
  );
}

export function TeamForm({ m }: { m?: typeof schema.teamMembers.$inferSelect }) {
  return (
    <AdminForm action={saveTeamMember.bind(null, m?.id ?? null)} cancelHref="/admin/team">
      <FormSection title="Profile">
        <AInput name="name" label="Full name" required defaultValue={m?.name} />
        <AInput name="position" label="Position" required defaultValue={m?.position} />
        <AInput name="slug" label="Slug" defaultValue={m?.slug} hint="Leave blank to generate." />
        <ACheck name="isFounder" label="This is the founder" hint="Shown in the founder section of the home and About pages. Only one person can be the founder." defaultChecked={m?.isFounder} />
        <ImageField label="Photograph" urlName="photoUrl" publicIdName="photoPublicId" defaultUrl={m?.photoUrl} defaultPublicId={m?.photoPublicId} className="sm:col-span-2" hint="Portrait orientation works best." />
        <ATextarea name="bio" label="Biography" rows={6} defaultValue={m?.bio} className="sm:col-span-2" />
        <AInput name="education" label="Education" defaultValue={m?.education} className="sm:col-span-2" />
      </FormSection>
      <FormSection title="Experience (optional)" description="Empty fields are hidden. Only list achievements that can be verified.">
        <ATextarea name="skills" label="Technical skills" rows={5} defaultValue={m?.skills.join("\n")} hint="One per line." />
        <ATextarea name="interests" label="Professional interests" rows={5} defaultValue={m?.interests.join("\n")} hint="One per line." />
        <ATextarea name="leadership" label="Leadership experience" rows={4} defaultValue={m?.leadership} className="sm:col-span-2" />
        <ATextarea name="achievements" label="Verified achievements" rows={4} defaultValue={m?.achievements.join("\n")} hint="One per line. Leave blank if none." className="sm:col-span-2" />
      </FormSection>
      <FormSection title="Links & visibility">
        <AInput name="linkedinUrl" label="LinkedIn URL" type="url" defaultValue={m?.linkedinUrl} />
        <AInput name="githubUrl" label="GitHub URL" type="url" defaultValue={m?.githubUrl} />
        <AInput name="twitterUrl" label="X / Twitter URL" type="url" defaultValue={m?.twitterUrl} />
        <AInput name="sortOrder" label="Display order" type="number" min={0} defaultValue={m?.sortOrder ?? 0} />
        <ACheck name="published" label="Published" defaultChecked={m?.published ?? true} />
      </FormSection>
    </AdminForm>
  );
}

export function FaqForm({ f }: { f?: typeof schema.faqs.$inferSelect }) {
  return (
    <AdminForm action={saveFaq.bind(null, f?.id ?? null)} cancelHref="/admin/faqs">
      <FormSection title="Question">
        <AInput name="question" label="Question" required defaultValue={f?.question} className="sm:col-span-2" />
        <ATextarea name="answer" label="Answer" required rows={6} defaultValue={f?.answer} className="sm:col-span-2" />
        <AInput name="category" label="Category" defaultValue={f?.category} hint="e.g. Services, Payments, Support." />
        <AInput name="sortOrder" label="Display order" type="number" min={0} defaultValue={f?.sortOrder ?? 0} />
        <ACheck name="published" label="Published" defaultChecked={f?.published ?? true} />
        <ACheck name="featured" label="Show on homepage" defaultChecked={f?.featured} />
      </FormSection>
    </AdminForm>
  );
}
