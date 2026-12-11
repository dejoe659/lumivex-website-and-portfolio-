import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { absoluteUrl } from "@/lib/utils";
import { JsonLd } from "./json-ld";

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items, tone = "dark" }: { items: Crumb[]; tone?: "dark" | "light" }) {
  const all: Crumb[] = [{ label: "Home", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className={tone === "dark" ? "text-slate-300" : "text-ink-soft"}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm">
          {all.map((c, i) => (
            <li key={c.label} className="flex items-center gap-1.5">
              {c.href && i < all.length - 1 ? (
                <Link href={c.href} className="hover:text-sky hover:underline underline-offset-4">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className={tone === "dark" ? "text-white" : "text-ink"}>
                  {c.label}
                </span>
              )}
              {i < all.length - 1 && <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden />}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.label,
            ...(c.href ? { item: absoluteUrl(c.href) } : {}),
          })),
        }}
      />
    </>
  );
}
