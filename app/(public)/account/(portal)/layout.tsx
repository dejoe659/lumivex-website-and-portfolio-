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
  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="bg-offwhite">
      <div className="on-dark border-b border-white/10 bg-navy">
        <Container className="max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-3 pt-6">
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-midnight text-sm font-semibold text-white ring-2 ring-electric/40">{initials}</span>
              <div className="leading-tight">
                <p className="font-heading text-lg font-semibold text-white">{user.name}</p>
                <p className="text-sm text-slate-300">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {isStaff(user.role) && <Link href="/admin" className="text-sm font-medium text-sky hover:text-white">Admin dashboard</Link>}
              <SignOutButton />
            </div>
          </div>
          <div className="mt-5"><PortalNav /></div>
        </Container>
      </div>
      <Section tone="soft" className="min-h-[60dvh] !py-10 sm:!py-12">
        <Container className="max-w-5xl"><div className="space-y-8">{children}</div></Container>
      </Section>
    </div>
  );
}
