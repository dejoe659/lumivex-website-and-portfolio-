import { AdminNav, type NavItem } from "@/components/admin/admin-nav";
import { requireAdminPage } from "@/lib/auth/session";
import { can, roleLabel, type Resource } from "@/lib/auth/permissions";

const NAV: Array<NavItem & { resource?: Resource }> = [
  { href: "/admin", label: "Overview", group: "Dashboard" },
  { href: "/admin/projects", label: "Projects", group: "Content", resource: "projects" },
  { href: "/admin/services", label: "Services", group: "Content", resource: "services" },
  { href: "/admin/blog", label: "Blog", group: "Content", resource: "blog" },
  { href: "/admin/testimonials", label: "Testimonials", group: "Content", resource: "testimonials" },
  { href: "/admin/team", label: "Team & Founder", group: "Content", resource: "team" },
  { href: "/admin/faqs", label: "FAQs", group: "Content", resource: "faqs" },
  { href: "/admin/pages", label: "Legal pages", group: "Content", resource: "pages" },
  { href: "/admin/media", label: "Media library", group: "Content", resource: "media" },
  { href: "/admin/inquiries", label: "Inquiries", group: "Leads", resource: "inquiries" },
  { href: "/admin/quotes", label: "Quote requests", group: "Leads", resource: "quotes" },
  { href: "/admin/quotations", label: "Quotations", group: "Billing", resource: "billing" },
  { href: "/admin/client-projects", label: "Client projects", group: "Billing", resource: "billing" },
  { href: "/admin/reports", label: "Financial reports", group: "Billing", resource: "billing" },
  { href: "/admin/payments", label: "Payments", group: "Billing", resource: "billing" },
  { href: "/admin/clients", label: "Clients", group: "Billing", resource: "billing" },
  { href: "/admin/newsletter", label: "Newsletter", group: "Leads", resource: "newsletter" },
  { href: "/admin/settings", label: "Website settings", group: "Site", resource: "settings" },
  { href: "/admin/seo", label: "SEO", group: "Site", resource: "seo" },
  { href: "/admin/analytics", label: "Analytics", group: "Site", resource: "analytics" },
  { href: "/admin/users", label: "Users & roles", group: "System", resource: "users" },
  { href: "/admin/security", label: "Security (2FA)", group: "System" },
  { href: "/admin/activity", label: "Activity log", group: "System", resource: "activity" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Server-side gate: unauthenticated or deactivated users never reach any admin page.
  const user = await requireAdminPage();
  const items = NAV.filter((n) => !n.resource || can(user.role, n.resource)).map(({ href, label, group }) => ({ href, label, group }));
  return (
    <>
      <AdminNav items={items} user={{ name: user.name, email: user.email, roleLabel: roleLabel(user.role) }} />
      <div className="lg:pl-64">
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </>
  );
}
