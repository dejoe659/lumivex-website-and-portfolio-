import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageTitle({ title, intro, actions }: { title: string; intro?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {intro && <p className="mt-1 text-sm text-ink-soft">{intro}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-white shadow-sm", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          {title && <h2 className="font-heading text-base font-semibold text-ink">{title}</h2>}
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint, tone = "default" }: { label: string; value: ReactNode; hint?: string; tone?: "default" | "good" | "warn" }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</p>
      <p className={cn("mt-2 font-heading text-2xl font-semibold tabular-nums", tone === "good" && "text-emerald-700", tone === "warn" && "text-amber-700", tone === "default" && "text-ink")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

const TONES = {
  gray: "bg-slate-100 text-slate-700",
  blue: "bg-blue-50 text-blue-800",
  green: "bg-emerald-50 text-emerald-800",
  amber: "bg-amber-50 text-amber-900",
  red: "bg-red-50 text-red-800",
};
export function Pill({ children, tone = "gray" }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize", TONES[tone])}>{children}</span>;
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-offwhite/60 px-6 py-8 text-center">
      <p className="font-medium text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-700" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-slate-100", className)} />;
}

type Seg = { label: string; percent: number; status: "pending" | "due" | "invoiced" | "paid"; amount: string };

/** The 70 / 20 / 10 payment spine: segment width = share of the project cost, fill = verified state. */
export function PaymentSpine({ title, subtitle, segments, paidText, outstandingText }: { title: string; subtitle: string; segments: Seg[]; paidText: string; outstandingText: string }) {
  return (
    <section aria-label={`Payment tracker for ${title}`} className="on-dark overflow-hidden rounded-2xl bg-midnight p-6 text-white shadow-lg sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="font-heading text-xl font-semibold">{title}</h2><p className="mt-0.5 text-sm text-slate-400">{subtitle}</p></div>
        <div className="text-right"><p className="font-heading text-2xl font-semibold tabular-nums">{paidText}</p><p className="text-sm text-slate-400">Outstanding {outstandingText}</p></div>
      </div>
      <div className="mt-6 flex gap-1.5" role="list">
        {segments.map((s) => (
          <div key={s.label} role="listitem" style={{ flexGrow: s.percent, flexBasis: 0 }} className="min-w-0">
            <div className={cn("h-3 rounded-full", s.status === "paid" ? "bg-electric" : s.status === "invoiced" || s.status === "due" ? "bg-sky/30 ring-1 ring-inset ring-sky/60" : "bg-white/10")} />
            <p className="mt-2 truncate text-sm font-medium">{s.percent}% <span className="font-normal text-slate-400">{s.label}</span></p>
            <p className="truncate text-xs text-slate-400"><span className="tabular-nums">{s.amount}</span> · {s.status === "paid" ? "Paid & verified" : s.status === "invoiced" ? "Invoice issued" : s.status === "due" ? "Due" : "Not yet due"}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
