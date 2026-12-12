import { redirect } from "next/navigation";
import { LogoMark } from "@/components/ui/logo";
import Link from "next/link";
import { getAdminUser, getSessionUser } from "@/lib/auth/session";
import { hasDatabase } from "@/db";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getAdminUser()) redirect("/admin");
  const signedInClient = await getSessionUser(); // signed in, but not staff
  const configured = hasDatabase() && Boolean(process.env.BETTER_AUTH_SECRET);
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <LogoMark className="h-12 w-12" />
          <h1 className="mt-4 font-heading text-2xl font-semibold text-ink">Lumivex Admin</h1>
          <p className="mt-1 text-sm text-ink-soft">Sign in to manage the website.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-7 shadow-card">
          {signedInClient ? (
            <p role="alert" className="text-sm text-ink-soft">
              You are signed in with a client account, which does not have access to the admin dashboard. <Link href="/account" className="font-medium text-electric-700 underline">Go to My account</Link>
            </p>
          ) : configured ? (
            <LoginForm />
          ) : (
            <p role="alert" className="text-sm text-amber-900">
              The admin area is not configured yet. Set <code>DATABASE_URL</code> and <code>BETTER_AUTH_SECRET</code>, run the database migrations and create a Super Admin with <code>npm run admin:create</code>.
            </p>
          )}
        </div>
        <p className="mt-6 text-center text-xs text-ink-soft">Access is limited to authorised administrators. Accounts are created by a Super Admin.</p>
      </div>
    </main>
  );
}
