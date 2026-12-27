import { AdminNav, type NavItem } from "@/components/admin/admin-nav";
import { AdminTopbar } from "@/components/admin/admin-topbar";
import { requireAdminPage } from "@/lib/auth/session";
import { can, roleLabel, type Resource } from "@/lib/auth/permissions";

const NAV: Array<NavItem & { resource?: Resource }> = [
  { href: "/admin", icon: "dashboard", label: "Overview", group: "Dashboard" },
  { href: "/admin/projects", icon: "projects", label: "Projects", group: "Content", resource: "projects" },
  { href: "/admin/services", icon: "services", label: "Services", group: "Content", resource: "services" },
  { href: "/admin/blog", icon: "blog", label: "Blog", group: "Content", resource: "blog" },
  { href: "/admin/testimonials", icon: "testimonials", label: "Testimonials", group: "Content", resource: "testimonials" },
  { href: "/admin/team", icon: "team", label: "Team & Founder", group: "Content", resource: "team" },
  { href: "/admin/faqs", icon: "faqs", label: "FAQs", group: "Content", resource: "faqs" },
  { href: "/admin/pages", icon: "legal", label: "Legal pages", group: "Content", resource: "pages" },
  { href: "/admin/media", icon: "media", label: "Media library", group: "Content", resource: "media" },
  { href: "/admin/inquiries", icon: "inquiries", label: "Inquiries", group: "Leads", resource: "inquiries" },
  { href: "/admin/quotes", icon: "quotes", label: "Quote requests", group: "Leads", resource: "quotes" },
  { href: "/admin/quotations", icon: "quotations", label: "Quotations", group: "Billing", resource: "billing" },
  { href: "/admin/client-projects", icon: "clientProjects", label: "Client projects", group: "Billing", resource: "billing" },
  { href: "/admin/reports", icon: "reports", label: "Financial reports", group: "Billing", resource: "billing" },
  { href: "/admin/payments", icon: "payments", label: "Payments", group: "Billing", resource: "billing" },
  { href: "/admin/clients", icon: "clients", label: "Clients", group: "Billing", resource: "billing" },
  { href: "/admin/newsletter", icon: "newsletter", label: "Newsletter", group: "Leads", resource: "newsletter" },
  { href: "/admin/settings", icon: "settings", label: "Website settings", group: "Site", resource: "settings" },
  { href: "/admin/seo", icon: "seo", label: "SEO", group: "Site", resource: "seo" },
  { href: "/admin/analytics", icon: "analytics", label: "Analytics", group: "Site", resource: "analytics" },
  { href: "/admin/users", icon: "users", label: "Users & roles", group: "System", resource: "users" },
  { href: "/admin/security", icon: "security", label: "Security (2FA)", group: "System" },
  { href: "/admin/activity", icon: "activity", label: "Activity log", group: "System", resource: "activity" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Server-side gate: unauthenticated or deactivated users never reach any admin page.
  const user = await requireAdminPage();
  const items = NAV.filter((n) => !n.resource || can(user.role, n.resource)).map(({ href, label, group, icon }) => ({ href, label, group, icon }));
  return (
    <>
      <AdminNav items={items} user={{ name: user.name, email: user.email, roleLabel: roleLabel(user.role) }} />
      <div className="lg:pl-64">
        <AdminTopbar name={user.name} role={roleLabel(user.role)} />
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </>
  );
}
