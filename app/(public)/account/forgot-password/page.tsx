import { AuthShell } from "@/components/account/auth-shell";
import { ForgotPasswordForm } from "@/components/account/forms";

export const metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <AuthShell title="Forgot your password?" intro="Enter your email and we'll send you a link to choose a new one.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
