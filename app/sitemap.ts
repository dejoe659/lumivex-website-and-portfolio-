import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/data/public";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const statics = ["", "/about", "/services", "/projects", "/process", "/insights", "/contact", "/quote", "/faq", "/privacy-policy", "/terms", "/cookie-policy"];
  const dyn = await getSitemapEntries().catch(() => ({ projects: [], posts: [], services: [] }));
  return [
    ...statics.map((p) => ({ url: absoluteUrl(p || "/"), lastModified: now, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 })),
    ...dyn.projects.map((p) => ({ url: absoluteUrl(`/projects/${p.slug}`), lastModified: p.updatedAt, priority: 0.8 })),
    ...dyn.posts.map((p) => ({ url: absoluteUrl(`/insights/${p.slug}`), lastModified: p.updatedAt, priority: 0.6 })),
  ];
}
