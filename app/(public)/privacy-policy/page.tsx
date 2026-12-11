import { LegalPage } from "@/components/public/legal-page";
import { LEGAL_DEFAULTS } from "@/lib/legal-defaults";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () =>
  pageMetadata("privacy-policy", { title: LEGAL_DEFAULTS["privacy-policy"].title, description: "privacy-policy for Lumivex Digital Solutions Ltd.", path: "/privacy-policy" });

export default function Page() {
  return <LegalPage slug="privacy-policy" />;
}
