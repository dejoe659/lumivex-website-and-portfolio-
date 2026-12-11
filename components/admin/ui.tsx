import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-line bg-white", className)}>{children}</div>;
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "blue" | "amber" | "red" | "violet" }) {
  const tones = {
    gray: "bg-slate-100 text-slate-700",
    green: "bg-emerald-50 text-emerald-800",
    blue: "bg-blue-50 text-blue-800",
    amber: "bg-amber-50 text-amber-900",
    red: "bg-red-50 text-red-800",
    violet: "bg-violet-50 text-violet-800",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export const btnLink =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition";
export const btnPrimary = `${btnLink} bg-electric-600 text-white hover:bg-electric-700`;
export const btnOutline = `${btnLink} border border-line bg-white text-ink hover:border-electric hover:text-electric-600`;

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-offwhite text-xs uppercase tracking-wider text-ink-soft">
            <tr>
              {head.map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">{children}</tbody>
        </table>
      </div>
      {empty}
    </Card>
  );
}

export function EmptyRow({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="text-ink-soft">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SearchBar({ q, placeholder = "Search…", hidden = {}, children }: { q?: string; placeholder?: string; hidden?: Record<string, string | undefined>; children?: ReactNode }) {
  return (
    <form role="search" className="mb-5 flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="admin-q">Search</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" aria-hidden />
        <input id="admin-q" name="q" defaultValue={q} placeholder={placeholder} className="h-10 w-64 rounded-lg border border-line bg-white pl-9 pr-3 text-sm focus:border-electric focus:outline-none" />
      </div>
      {Object.entries(hidden).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <button className="h-10 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-midnight">Search</button>
    </form>
  );
}

export function Pager({ page, pages, total, base }: { page: number; pages: number; total: number; base: (p: number) => string }) {
  if (pages <= 1) return <p className="mt-4 text-sm text-ink-soft">{total} total</p>;
  return (
    <nav aria-label="Pagination" className="mt-5 flex items-center justify-between text-sm">
      <p className="text-ink-soft">{total} total · Page {page} of {pages}</p>
      <div className="flex gap-2">
        {page > 1 && <Link href={base(page - 1)} className={`${btnOutline} !h-9`}><ChevronLeft className="h-4 w-4" aria-hidden /> Previous</Link>}
        {page < pages && <Link href={base(page + 1)} className={`${btnOutline} !h-9`}>Next <ChevronRight className="h-4 w-4" aria-hidden /></Link>}
      </div>
    </nav>
  );
}

export function parsePage(v: string | string[] | undefined) {
  const s = Array.isArray(v) ? v[0] : v;
  return Math.max(1, Number.parseInt(s ?? "1", 10) || 1);
}
export const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
