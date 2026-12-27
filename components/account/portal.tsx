"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/account", label: "Overview" },
  { href: "/account/payments", label: "Projects & payments" },
  { href: "/account/security", label: "Security" },
];

export function PortalNav() {
  const pathname = usePathname();
  const active = (href: string) => (href === "/account" ? pathname === "/account" : pathname.startsWith(href) || (href === "/account/payments" && /^\/account\/(quotations|projects)/.test(pathname)));
  return (
    <nav aria-label="Account" className="-mx-1 flex gap-1 overflow-x-auto border-b border-line px-1">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined} className={cn("whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors", active(t.href) ? "border-electric-600 text-electric-700" : "border-transparent text-ink-soft hover:text-ink")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
