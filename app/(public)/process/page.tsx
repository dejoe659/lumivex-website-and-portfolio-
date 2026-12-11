import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { PROCESS_STEPS } from "@/lib/site-defaults";
import { pageMetadata } from "@/lib/seo";
import { Check } from "lucide-react";

export const generateMetadata = () =>
  pageMetadata("process", {
    title: "Our Process",
    description:
      "How Lumivex delivers software: discovery, planning, UI/UX design, development, quality assurance, deployment and ongoing support.",
    path: "/process",
  });

export default function ProcessPage() {
  return (
    <>
      <PageHero
        eyebrow="Our process"
        title="A clear path from idea to launch and beyond"
        description="Seven stages that keep projects transparent, predictable and focused on outcomes."
        crumbs={[{ label: "Process" }]}
      />
      <Section>
        <Container>
          <ol className="relative mx-auto max-w-4xl">
            <span aria-hidden className="absolute bottom-4 left-[1.4rem] top-4 w-px bg-gradient-to-b from-electric via-sky/60 to-line sm:left-[1.9rem]" />
            {PROCESS_STEPS.map((step, i) => (
              <li key={step.title} className="relative pb-12 pl-16 last:pb-0 sm:pl-24">
                <span className="absolute left-0 top-0 flex h-11 w-11 items-center justify-center rounded-full bg-navy font-heading text-sm font-semibold text-white ring-4 ring-white sm:h-[3.8rem] sm:w-[3.8rem] sm:text-lg">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Reveal>
                  <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
                    <h2 className="text-2xl font-semibold text-ink">{step.title}</h2>
                    <p className="mt-3 text-[1.02rem] leading-relaxed text-ink-soft">{step.body}</p>
                    <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${step.title} deliverables`}>
                      {step.outputs.map((o) => (
                        <li key={o} className="inline-flex items-center gap-1.5 rounded-full bg-offwhite px-3 py-1.5 text-sm font-medium text-ink">
                          <Check className="h-3.5 w-3.5 text-electric" aria-hidden /> {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </Section>
      <Section tone="dark">
        <Container className="text-center">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold sm:text-4xl">Ready to begin with discovery?</h2>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/contact" size="lg">Start a Project</ButtonLink>
            <ButtonLink href="/quote" variant="outline-dark" size="lg">Request a quote</ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
