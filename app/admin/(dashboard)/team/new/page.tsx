import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { TeamForm } from "@/components/admin/simple-forms";

export default async function Page() {
  await requireAdminPage("team");
  return (<><PageHeader title="New team profile" /><TeamForm /></>);
}
