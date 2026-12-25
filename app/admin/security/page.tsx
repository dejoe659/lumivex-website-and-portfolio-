import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminUser, mfaRequired } from "@/lib/auth/session";
import { MfaSetup } from "./mfa-setup";

export const metadata = { title: "Security" };

export default async function Page({ searchParams }: { searchParams: Promise<{ required?: string }> }) {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  const sp = await searchParams;
  return (
    <main className="mx-auto max-w-lg px-5 py-12">
      <h1 className="font-heading text-2xl font-semibold text-ink">Two-factor authentication</h1>
      {(sp.required || mfaRequired()) && !user.twoFactorEnabled && (
        <p role="alert" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Administrators must enable two-factor authentication before using the dashboard.</p>
      )}
      <div className="mt-6 rounded-2xl border border-line bg-white p-6">
        <MfaSetup enabled={user.twoFactorEnabled} />
      </div>
      <p className="mt-6 text-sm"><Link className="font-medium text-electric-700 underline" href="/admin">Back to dashboard</Link></p>
    </main>
  );
}
