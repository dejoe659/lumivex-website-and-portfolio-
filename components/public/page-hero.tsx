import type { ReactNode } from "react";
import { Container } from "@/components/ui/section";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

export function PageHero({
  eyebrow,
  title,
  description,
  crumbs,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  crumbs: Crumb[];
  children?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden bg-midnight text-white on-dark">
      <div aria-hidden className="bg-grid absolute inset-0" />
      <div aria-hidden className="absolute -top-40 right-[-10%] h-[28rem] w-[28rem] rounded-full bg-electric/20 blur-3xl" />
      <Container className="relative py-14 sm:py-20">
        <Breadcrumbs items={crumbs} />
        {eyebrow && (
          <p className="mt-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-sky">
            <span aria-hidden className="h-px w-6 bg-sky" />
            {eyebrow}
          </p>
        )}
        <h1 className={`${eyebrow ? "mt-3" : "mt-8"} max-w-3xl text-4xl font-semibold leading-[1.1] sm:text-5xl`}>{title}</h1>
        {description && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">{description}</p>}
        {children && <div className="mt-8">{children}</div>}
      </Container>
    </header>
  );
}
