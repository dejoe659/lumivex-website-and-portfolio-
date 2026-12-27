"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BarChart3, Briefcase, CreditCard, FileSignature, FileText, FolderKanban, History, Image as ImageIcon, Inbox, Landmark, Layers, LayoutDashboard, LineChart, LogOut, Mail, Menu, MessageSquareQuote, Newspaper, Scale, Search, Settings, ShieldCheck, UserRound, Users, X, CircleHelp, type LucideIcon } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; group: string; icon?: string };

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard, projects: FolderKanban, services: Layers, blog: Newspaper, testimonials: MessageSquareQuote, team: Users, faqs: CircleHelp,
  legal: Scale, media: ImageIcon, inquiries: Inbox, quotes: FileText, newsletter: Mail, settings: Settings, seo: Search, analytics: BarChart3,
  users: UserRound, activity: History, security: ShieldCheck, quotations: FileSignature, clientProjects: Briefcase, payments: CreditCard, reports: LineChart, clients: Landmark,
};

export function AdminNav({ items, user }: { items: NavItem[]; user: { name: string; email: string; roleLabel: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const groups = [...new Set(items.map((i) => i.group))];

  async function signOut() {
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  const nav = (
    <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
      {groups.map((g) => (
        <div key={g} className="mb-5">
          <p className="mb-1.5 px-3 text-xs font-medium text-slate-500">{g}</p>
          <ul className="space-y-0.5">
            {items.filter((i) => i.group === g).map((i) => (
              <li key={i.href}>
                <Link href={i.href} aria-current={active(i.href) ? "page" : undefined} className={cn("group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors", active(i.href) ? "bg-white/[0.08] text-white" : "text-slate-400 hover:bg-white/5 hover:text-white")}>
                  {active(i.href) && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-electric" />}
                  {(() => { const Icon = ICONS[i.icon ?? ""]; return Icon ? <Icon className={cn("h-[18px] w-[18px] shrink-0 transition-colors", active(i.href) ? "text-sky" : "text-slate-500 group-hover:text-slate-300")} aria-hidden /> : null; })()}
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  const account = (
    <div className="border-t border-white/10 p-4">
      <p className="truncate text-sm font-medium text-white">{user.name}</p>
      <p className="truncate text-xs text-slate-400">{user.email}</p>
      <p className="mt-1 text-xs font-medium text-sky">{user.roleLabel}</p>
      <div className="mt-3 flex gap-2">
        <Link href="/" target="_blank" className="flex-1 rounded-lg border border-white/15 px-3 py-2 text-center text-xs font-semibold text-slate-200 hover:border-sky">View site</Link>
        <button onClick={signOut} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-red-400 hover:text-red-300">
          <LogOut className="h-3.5 w-3.5" aria-hidden /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* desktop sidebar */}
      <aside className="on-dark fixed inset-y-0 left-0 hidden w-64 flex-col bg-midnight lg:flex">
        <Link href="/admin" className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4 text-white">
          <LogoMark /> <span className="font-heading font-semibold">Lumivex Admin</span>
        </Link>
        {nav}
        {account}
      </aside>

      {/* mobile top bar */}
      <div className="on-dark sticky top-0 z-40 flex h-14 items-center justify-between bg-midnight px-4 lg:hidden">
        <Link href="/admin" className="flex items-center gap-2 text-white"><LogoMark className="h-7 w-7" /><span className="font-heading font-semibold">Admin</span></Link>
        <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="rounded-md p-2 text-white"><Menu className="h-5 w-5" /></button>
      </div>
      {open && (
        <div className="on-dark fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-midnight">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white">
              <span className="font-heading font-semibold">Menu</span>
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-md p-1.5"><X className="h-5 w-5" /></button>
            </div>
            {nav}
            {account}
          </div>
        </div>
      )}
    </>
  );
}
