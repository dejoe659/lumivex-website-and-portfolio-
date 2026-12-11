import { LegalPage } from "@/components/public/legal-page";
import { LEGAL_DEFAULTS } from "@/lib/legal-defaults";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () =>
  pageMetadata("terms", { title: LEGAL_DEFAULTS["terms"].title, description: "terms for Lumivex Digital Solutions Ltd.", path: "/terms" });

export default function Page() {
  return <LegalPage slug="terms" />;
}
