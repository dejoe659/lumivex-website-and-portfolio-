import { redirect } from "next/navigation";
import { AuthShell } from "@/components/account/auth-shell";
import { SignInForm } from "@/components/account/forms";
import { getSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic"; // depends on the visitor's session, so never cache

export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  if (await getSessionUser()) redirect("/account");
  const sp = await searchParams;
  return (
    <AuthShell title="Sign in" intro="Access your enquiries and quotes.">
      {sp.reset && <p role="status" className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Password updated. Please sign in.</p>}
      <SignInForm />
    </AuthShell>
  );
}
