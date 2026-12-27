import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth/session";
import { isStaff } from "@/lib/auth/permissions";
import { Container, Section } from "@/components/ui/section";
import { SignOutButton } from "@/components/account/forms";
import { PortalNav } from "@/components/account/portal";

export const dynamic = "force-dynamic"; // always reflects the signed-in visitor
export const metadata = { robots: { index: false, follow: false } };

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/account/login");
  return (
    <Section tone="soft" className="min-h-[70dvh] !py-10 sm:!py-12">
      <Container className="max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric-700">Client portal</p>
            <p className="text-sm text-ink-soft">{user.name} · {user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            {isStaff(user.role) && <Link href="/admin" className="text-sm font-medium text-electric-700 hover:underline">Admin dashboard</Link>}
            <SignOutButton />
          </div>
        </div>
        <PortalNav />
        <div className="mt-8 space-y-8">{children}</div>
      </Container>
    </Section>
  );
}
