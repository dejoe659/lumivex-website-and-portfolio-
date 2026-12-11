import { LegalPage } from "@/components/public/legal-page";
import { LEGAL_DEFAULTS } from "@/lib/legal-defaults";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () =>
  pageMetadata("cookie-policy", { title: LEGAL_DEFAULTS["cookie-policy"].title, description: "cookie-policy for Lumivex Digital Solutions Ltd.", path: "/cookie-policy" });

export default function Page() {
  return <LegalPage slug="cookie-policy" />;
}
