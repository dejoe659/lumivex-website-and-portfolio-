import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { TestimonialForm } from "@/components/admin/simple-forms";

export default async function Page() {
  await requireAdminPage("testimonials");
  return (<><PageHeader title="New testimonial" /><TestimonialForm /></>);
}
