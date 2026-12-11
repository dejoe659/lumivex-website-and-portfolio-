import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { FaqList } from "@/components/public/faq-list";
import { EmptyState } from "@/components/public/cards";
import { JsonLd } from "@/components/public/json-ld";
import { getPublishedFaqs } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () =>
  pageMetadata("faq", {
    title: "Frequently Asked Questions",
    description: "Answers about Lumivex services, project development, payment arrangements, delivery timelines, maintenance, AI integration and support.",
    path: "/faq",
  });

export default async function FaqPage() {
  const faqs = await getPublishedFaqs();
  const groups = new Map<string, typeof faqs>();
  for (const f of faqs) {
    const k = f.category || "General";
    groups.set(k, [...(groups.get(k) ?? []), f]);
  }
  return (
    <>
      <PageHero eyebrow="FAQ" title="Frequently asked questions" description="Can't find what you need? Contact us and we'll be happy to help." crumbs={[{ label: "FAQ" }]} />
      <Section>
        <Container className="max-w-3xl space-y-12">
          {faqs.length === 0 && <EmptyState title="FAQs are being prepared" action={<ButtonLink href="/contact">Ask us a question</ButtonLink>} />}
          {[...groups.entries()].map(([cat, items]) => (
            <div key={cat}>
              <h2 className="mb-4 text-xl font-semibold text-ink">{cat}</h2>
              <FaqList items={items} />
            </div>
          ))}
        </Container>
      </Section>
      {faqs.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) }} />
      )}
    </>
  );
}
