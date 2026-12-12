import { redirect } from "next/navigation";
import { AuthShell } from "@/components/account/auth-shell";
import { RegisterForm } from "@/components/account/forms";
import { getSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic"; // depends on the visitor's session, so never cache

export const metadata = { title: "Create an account", robots: { index: false, follow: false } };

export default async function Page() {
  if (await getSessionUser()) redirect("/account");
  return (
    <AuthShell title="Create an account" intro="Track the enquiries and quote requests you send us. Having an account is optional; you can always contact us without one.">
      <RegisterForm />
    </AuthShell>
  );
}
