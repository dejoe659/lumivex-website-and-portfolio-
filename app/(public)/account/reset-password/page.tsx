import { AuthShell } from "@/components/account/auth-shell";
import { ResetPasswordForm } from "@/components/account/forms";

export const metadata = { title: "Reset password", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Choose a new password">
      <ResetPasswordForm token={sp.error ? "" : (sp.token ?? "")} />
    </AuthShell>
  );
}
