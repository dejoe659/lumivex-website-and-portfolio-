import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { ProjectForm } from "@/components/admin/project-form";

export const metadata = { title: "New project" };

export default async function NewProject() {
  await requireAdminPage("projects");
  return (
    <>
      <PageHeader title="New project" />
      <ProjectForm />
    </>
  );
}
