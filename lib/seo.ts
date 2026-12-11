import "server-only";
import type { Metadata } from "next";
import { getSettings } from "@/lib/data/settings";
import { getSitePage } from "@/lib/data/public";
import { absoluteUrl } from "@/lib/utils";

/**
 * Builds page metadata. Administrators can override title, description, canonical URL and
 * Open Graph image per page from Admin → SEO (stored in `site_pages` under `key`).
 */
export async function pageMetadata(
  key: string,
  fallback: { title: string; description: string; path: string; image?: string | null; absoluteTitle?: boolean; type?: "website" | "article" },
): Promise<Metadata> {
  const [settings, override] = await Promise.all([getSettings(), getSitePage(key)]);
  const title = override?.seoTitle || fallback.title;
  const description = override?.seoDescription || fallback.description;
  const canonical = override?.canonicalUrl || absoluteUrl(fallback.path);
  const image = override?.ogImageUrl || fallback.image || settings.seo.ogImageUrl || undefined;
  const fullTitle = fallback.absoluteTitle ? title : settings.seo.titleTemplate.replace("%s", title);
  return {
    title: fallback.absoluteTitle ? { absolute: title } : title,
    description,
    keywords: settings.seo.keywords || undefined,
    alternates: { canonical },
    openGraph: {
      type: fallback.type ?? "website",
      siteName: settings.company.name,
      title: fullTitle,
      description,
      url: canonical,
      locale: "en_NG",
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      ...(settings.seo.twitterHandle ? { site: settings.seo.twitterHandle } : {}),
      ...(image ? { images: [image] } : {}),
    },
  };
}
