import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { WhatsAppFloat } from "@/components/layout/whatsapp-button";
import { AnalyticsConsent } from "@/components/public/cookie-consent";
import { JsonLd } from "@/components/public/json-ld";
import { getSettings } from "@/lib/data/settings";
import { resolveFounder } from "@/lib/data/founder";
import { absoluteUrl } from "@/lib/utils";

// Incremental static regeneration: pages are cached and refreshed every 5 minutes.
// Admin mutations also call revalidatePath() so edits appear immediately.
export const revalidate = 300;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [s, founder] = await Promise.all([getSettings(), resolveFounder()]);
  const sameAs = Object.values(s.social).filter(Boolean);
  return (
    <>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <WhatsAppFloat number={s.contact.whatsapp} />
      <AnalyticsConsent measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? ""} />
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: s.company.name,
            url: absoluteUrl("/"),
            description: s.company.description,
            slogan: s.company.tagline,
            email: s.contact.email,
            telephone: s.contact.phone,
            ...(s.company.logoUrl ? { logo: s.company.logoUrl } : {}),
            address: { "@type": "PostalAddress", addressLocality: "Nsukka", addressRegion: "Enugu State", addressCountry: "NG" },
            founder: { "@type": "Person", name: founder.name, jobTitle: founder.position },
            sameAs,
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: s.company.name,
            url: absoluteUrl("/"),
            description: s.seo.description,
          },
        ]}
      />
    </>
  );
}
