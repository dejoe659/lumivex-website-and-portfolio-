"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

const LABELS: Record<string, string> = {
  admin: "Overview", projects: "Projects", services: "Services", blog: "Blog", testimonials: "Testimonials", team: "Team & founder", faqs: "FAQs", pages: "Legal pages",
  media: "Media library", inquiries: "Inquiries", quotes: "Quote requests", newsletter: "Newsletter", settings: "Website settings", seo: "SEO", analytics: "Analytics",
  users: "Users & roles", activity: "Activity log", security: "Security", quotations: "Quotations", "client-projects": "Client projects", payments: "Payments", reports: "Financial reports",
  clients: "Clients", new: "New",
};

/** Desktop top bar: where you are, and who is signed in. */
export function AdminTopbar({ name, role }: { name: string; role: string }) {
  const parts = usePathname().split("/").filter(Boolean); // ["admin", "payments", "<id>"]
  const crumbs = parts.slice(0, 3).map((p, i) => ({ label: LABELS[p] ?? (i === 0 ? "Admin" : "Details"), href: "/" + parts.slice(0, i + 1).join("/") }));
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <header className="sticky top-0 z-30 hidden h-14 items-center justify-between border-b border-line bg-white/85 px-8 backdrop-blur lg:flex">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
        {crumbs.map((c, i) => (
          <span key={c.href} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-mist" aria-hidden />}
            {i === crumbs.length - 1 ? <span aria-current="page" className="font-semibold text-ink">{c.label}</span> : <Link href={c.href} className="text-ink-soft hover:text-ink">{c.label}</Link>}
          </span>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <div className="text-right leading-tight"><p className="text-sm font-medium text-ink">{name}</p><p className="text-xs text-ink-soft">{role}</p></div>
        <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white ring-2 ring-electric/30">{initials}</span>
      </div>
    </header>
  );
}
