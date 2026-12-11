import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { resetUserPassword } from "@/actions/admin/system";
import { PageHeader } from "@/components/admin/ui";
import { AdminForm, AInput, FormSection } from "@/components/admin/fields";

export const metadata = { title: "Reset password" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("users");
  const { id } = await params;
  const [u] = await db.select().from(schema.user).where(eq(schema.user.id, id)).limit(1);
  if (!u) notFound();
  return (
    <>
      <PageHeader title={`Reset password: ${u.name}`} description="The user is signed out of every device and must use the new password." />
      <AdminForm action={resetUserPassword.bind(null, u.id)} submitLabel="Reset password" cancelHref="/admin/users">
        <FormSection title="New password">
          <AInput name="password" label="New password" type="password" required hint="At least 12 characters." />
        </FormSection>
      </AdminForm>
    </>
  );
}
