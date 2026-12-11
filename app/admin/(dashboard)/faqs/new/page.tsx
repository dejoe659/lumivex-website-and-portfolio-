import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { FaqForm } from "@/components/admin/simple-forms";

export default async function Page() {
  await requireAdminPage("faqs");
  return (<><PageHeader title="New FAQ" /><FaqForm /></>);
}
