import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10", className)}>{children}</div>;
}

export function Section({
  tone = "light",
  className,
  children,
  id,
  "aria-labelledby": labelledBy,
}: {
  tone?: "light" | "soft" | "dark" | "navy";
  className?: string;
  children: ReactNode;
  id?: string;
  "aria-labelledby"?: string;
}) {
  const tones = {
    light: "bg-white",
    soft: "bg-offwhite",
    dark: "bg-midnight text-white on-dark",
    navy: "bg-navy text-white on-dark",
  };
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("relative py-20 sm:py-24", tones[tone], className)}>
      {children}
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "light",
  id,
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  id?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && (
        <p
          className={cn(
            "mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]",
            tone === "dark" ? "text-sky" : "text-electric-600",
          )}
        >
          <span aria-hidden className={cn("h-px w-6", tone === "dark" ? "bg-sky" : "bg-electric-600")} />
          {eyebrow}
        </p>
      )}
      <Tag
        id={id}
        className={cn(
          "text-3xl font-semibold leading-tight sm:text-4xl",
          tone === "dark" ? "text-white" : "text-ink",
        )}
      >
        {title}
      </Tag>
      {description && (
        <p className={cn("mt-4 text-lg leading-relaxed", tone === "dark" ? "text-slate-300" : "text-ink-soft")}>
          {description}
        </p>
      )}
    </div>
  );
}
