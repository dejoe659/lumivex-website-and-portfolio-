import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Markdown } from "@/components/ui/markdown";
import { EmptyState } from "@/components/public/cards";
import { StatusBadge } from "@/components/ui/status-badge";
import { getPublishedServices, getServiceRelatedProjects } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/public/json-ld";
import { absoluteUrl } from "@/lib/utils";
import Image from "next/image";

export const generateMetadata = () =>
  pageMetadata("services", {
    title: "Services",
    description:
      "Web development, custom software, AI solutions, UI/UX design, mobile apps, educational technology, digital transformation and IT consulting from Lumivex Digital Solutions in Nigeria.",
    path: "/services",
  });

export default async function ServicesPage() {
  const services = await getPublishedServices();
  const related = await Promise.all(services.map((s) => getServiceRelatedProjects(s.id)));

  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Digital services designed around your goals"
        description="Whether you need a website, a custom system or an intelligent automation, we plan, design, build and support it end to end."
        crumbs={[{ label: "Services" }]}
      />

      {services.length > 1 && (
        <nav aria-label="Services" className="sticky top-16 z-30 border-b border-line bg-white/90 backdrop-blur">
          <Container>
            <ul className="no-scrollbar flex gap-1 overflow-x-auto py-3 text-sm">
              {services.map((s) => (
                <li key={s.id} className="shrink-0">
                  <a href={`#${s.slug}`} className="rounded-full px-3.5 py-1.5 font-medium text-ink-soft hover:bg-offwhite hover:text-electric-600">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </Container>
        </nav>
      )}

      {services.length === 0 ? (
        <Section>
          <Container>
            <EmptyState title="Services are being updated" body="Please check back soon, or contact us to discuss what you need." action={<ButtonLink href="/contact">Contact us</ButtonLink>} />
          </Container>
        </Section>
      ) : (
        services.map((svc, idx) => (
          <Section key={svc.id} id={svc.slug} tone={idx % 2 ? "soft" : "light"} aria-labelledby={`${svc.slug}-title`} className="scroll-mt-28">
            <Container className="grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-sky">
                  <Icon name={svc.icon} className="h-7 w-7" />
                </span>
                <h2 id={`${svc.slug}-title`} className="mt-6 text-3xl font-semibold text-ink sm:text-4xl">
                  {svc.title}
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-ink-soft">{svc.summary}</p>
                {svc.imageUrl && (
                  <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-2xl border border-line">
                    <Image src={svc.imageUrl} alt={`${svc.title} illustration`} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
                  </div>
                )}
                <div className="mt-8">
                  <ButtonLink href={`/quote?service=${encodeURIComponent(svc.title)}`}>
                    Request a quote <ArrowRight className="h-4 w-4" aria-hidden />
                  </ButtonLink>
                </div>
              </div>

              <div className="space-y-10 lg:col-span-7">
                {svc.description && <Markdown source={svc.description} />}

                {svc.features.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-ink">What&apos;s included</h3>
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                      {svc.features.map((f) => (
                        <li key={f.id} className="flex gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-[0.95rem] text-ink">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-electric" aria-hidden />
                          {f.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {svc.benefits.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-ink">Benefits</h3>
                    <ul className="mt-4 space-y-2.5 text-ink-soft">
                      {svc.benefits.map((b) => (
                        <li key={b} className="flex gap-2.5">
                          <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {related[idx].length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-ink">Related projects</h3>
                    <ul className="mt-4 space-y-2">
                      {related[idx].map((p) => (
                        <li key={p.id}>
                          <Link href={`/projects/${p.slug}`} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 transition hover:border-electric">
                            <span className="font-medium text-ink">{p.title}</span>
                            <StatusBadge status={p.status} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Container>
          </Section>
        ))
      )}

      <Section tone="dark">
        <Container className="text-center">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold sm:text-4xl">Not sure which service you need?</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-300">Describe your goal and we&apos;ll recommend the right approach.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/contact" size="lg">Talk to us</ButtonLink>
            <ButtonLink href="/quote" variant="outline-dark" size="lg">Request a quote</ButtonLink>
          </div>
        </Container>
      </Section>
      {services.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: services.map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: { "@type": "Service", name: s.title, description: s.summary, provider: { "@type": "Organization", name: "Lumivex Digital Solutions Ltd" }, url: absoluteUrl(`/services#${s.slug}`) },
            })),
          }}
        />
      )}
    </>
  );
}
