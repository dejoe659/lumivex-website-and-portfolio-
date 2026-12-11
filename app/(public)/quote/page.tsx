import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { QuoteForm } from "@/components/public/lead-forms";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () =>
  pageMetadata("quote", {
    title: "Request a Quote",
    description: "Request a tailored quotation for your web, software, AI or educational technology project from Lumivex Digital Solutions.",
    path: "/quote",
  });

export default async function QuotePage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <PageHero eyebrow="Pricing" title="Request a quote" description="Every project is different, so we don't list fixed prices. Share your requirements and we'll prepare a quotation that fits your scope and budget." crumbs={[{ label: "Request a Quote" }]} />
      <Section>
        <Container className="max-w-3xl">
          <QuoteForm defaultService={sp.service} />
        </Container>
      </Section>
    </>
  );
}
