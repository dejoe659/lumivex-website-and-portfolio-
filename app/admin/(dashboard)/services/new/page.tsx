import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { ServiceForm } from "@/components/admin/service-form";

export const metadata = { title: "New service" };

export default async function NewService() {
  await requireAdminPage("services");
  return (
    <>
      <PageHeader title="New service" />
      <ServiceForm />
    </>
  );
}
