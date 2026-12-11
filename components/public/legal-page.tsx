import { notFound } from "next/navigation";
import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { Markdown } from "@/components/ui/markdown";
import { getSitePage } from "@/lib/data/public";
import { LEGAL_DEFAULTS } from "@/lib/legal-defaults";
import { formatDate } from "@/lib/utils";

export async function LegalPage({ slug }: { slug: keyof typeof LEGAL_DEFAULTS }) {
  const row = await getSitePage(slug);
  const def = LEGAL_DEFAULTS[slug];
  if (!def) notFound();
  const title = row?.title ?? def.title;
  const content = row?.content || def.content;
  return (
    <>
      <PageHero title={title} crumbs={[{ label: title }]} />
      <Section>
        <Container className="max-w-3xl">
          {!row?.reviewed && (
            <p role="note" className="mb-8 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              This document is a starting draft and has not yet been reviewed by a legal professional.
            </p>
          )}
          <Markdown source={content} />
          {row && <p className="mt-10 text-sm text-ink-soft">Last updated: {formatDate(row.updatedAt)}</p>}
        </Container>
      </Section>
    </>
  );
}
