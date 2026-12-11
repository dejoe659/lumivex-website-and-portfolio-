"use client";

import { useMemo, useState } from "react";
import { ProjectCard, EmptyState } from "./cards";
import type { ProjectCard as ProjectCardData } from "@/lib/data/public";
import { cn } from "@/lib/utils";

export function ProjectFilter({
  projects,
  categories,
}: {
  projects: ProjectCardData[];
  categories: { id: string; name: string; slug: string }[];
}) {
  const [active, setActive] = useState<string>("all");
  const visible = useMemo(
    () => (active === "all" ? projects : projects.filter((p) => p.categorySlug === active)),
    [active, projects],
  );
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of projects) if (p.categorySlug) m.set(p.categorySlug, (m.get(p.categorySlug) ?? 0) + 1);
    return m;
  }, [projects]);

  const chip = (id: string, label: string, count: number) => (
    <button
      key={id}
      type="button"
      onClick={() => setActive(id)}
      aria-pressed={active === id}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition",
        active === id ? "border-electric-600 bg-electric-600 text-white" : "border-line bg-white text-ink hover:border-electric hover:text-electric-600",
      )}
    >
      {label}
      <span className={cn("rounded-full px-1.5 text-xs", active === id ? "bg-white/20" : "bg-offwhite text-ink-soft")}>{count}</span>
    </button>
  );

  return (
    <div>
      <div role="group" aria-label="Filter projects by category" className="flex flex-wrap gap-2">
        {chip("all", "All Projects", projects.length)}
        {categories.map((c) => chip(c.slug, c.name, counts.get(c.slug) ?? 0))}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        Showing {visible.length} {visible.length === 1 ? "project" : "projects"}
      </p>
      {visible.length ? (
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((p, i) => (
            <li key={p.id}>
              <ProjectCard project={p} priority={i < 3} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10">
          <EmptyState title="No projects in this category yet" body="Try another category or view all projects." />
        </div>
      )}
    </div>
  );
}
