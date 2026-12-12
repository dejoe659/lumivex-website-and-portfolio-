import { requireAdminPage } from "@/lib/auth/session";
import { createUser } from "@/actions/admin/system";
import { STAFF_ROLES } from "@/lib/auth/permissions";
import { PageHeader } from "@/components/admin/ui";
import { AdminForm, AInput, ASelect, FormSection } from "@/components/admin/fields";

export const metadata = { title: "Add user" };

export default async function Page() {
  await requireAdminPage("users");
  return (
    <>
      <PageHeader title="Add user" description="Create an account with a temporary password and share it through a secure channel." />
      <AdminForm action={createUser} submitLabel="Create account" cancelHref="/admin/users">
        <FormSection title="Account">
          <AInput name="name" label="Full name" required />
          <AInput name="email" label="Email" type="email" required />
          <ASelect name="role" label="Role" required defaultValue="editor" options={STAFF_ROLES.map((r) => ({ value: r.value, label: r.label }))} />
          <AInput name="password" label="Temporary password" type="password" required hint="At least 12 characters." />
        </FormSection>
      </AdminForm>
    </>
  );
}
