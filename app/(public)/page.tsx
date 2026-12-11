import Link from "next/link";
import { ArrowRight, Lightbulb, GraduationCap, Rocket, Lock, Layers, MessageSquare, MapPin } from "lucide-react";
import { HeroArt } from "@/components/public/hero-art";
import { ButtonLink } from "@/components/ui/button";
import { Container, Section, SectionHeading } from "@/components/ui/section";
import { Reveal } from "@/components/ui/reveal";
import { ProjectCard, ServiceCard, EmptyState } from "@/components/public/cards";
import { FaqList } from "@/components/public/faq-list";
import { FounderPhoto, SocialLinks } from "@/components/public/founder-card";
import { getFeaturedProjects, getPublishedFaqs, getPublishedServices, getPublishedTestimonials } from "@/lib/data/public";
import { getSettings } from "@/lib/data/settings";
import { resolveFounder } from "@/lib/data/founder";
import { pageMetadata } from "@/lib/seo";
import { PROCESS_STEPS } from "@/lib/site-defaults";
import { JsonLd } from "@/components/public/json-ld";
import { absoluteUrl } from "@/lib/utils";
import Image from "next/image";

export async function generateMetadata() {
  const s = await getSettings();
  return pageMetadata("home", { title: s.seo.siteTitle, description: s.seo.description, path: "/", absoluteTitle: true });
}

const STRENGTH_ICONS = [Lightbulb, GraduationCap, Rocket, Lock, Layers, MessageSquare];

export default async function HomePage() {
  const [s, services, projects, faqs, testimonials, founder] = await Promise.all([
    getSettings(),
    getPublishedServices(),
    getFeaturedProjects(3),
    getPublishedFaqs(),
    getPublishedTestimonials(),
    resolveFounder(),
  ]);
  const strengths = s.home.strengths.map((l) => {
    const [title, ...rest] = l.split("|");
    return { title: title.trim(), body: rest.join("|").trim() };
  });
  const homeFaqs = faqs.slice(0, 5);

  return (
    <>
      {/* HERO */}
      <section className="on-dark relative overflow-hidden bg-midnight text-white">
        <div aria-hidden className="bg-grid absolute inset-0" />
        <div aria-hidden className="absolute -left-40 top-0 h-[34rem] w-[34rem] rounded-full bg-electric/20 blur-[120px]" />
        <Container className="relative grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:py-28">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-sky/30 bg-sky/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-sky">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-sky" />
              {s.company.tagline}
            </p>
            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.2rem]">{s.home.heroHeadline}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300 sm:text-xl">{s.home.heroSubtext}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/contact" size="lg">
                {s.home.primaryCta} <ArrowRight className="h-4 w-4" aria-hidden />
              </ButtonLink>
              <ButtonLink href="/projects" variant="outline-dark" size="lg">
                {s.home.secondaryCta}
              </ButtonLink>
            </div>
            <p className="mt-10 flex items-center gap-2 text-sm text-slate-400">
              <MapPin className="h-4 w-4 text-sky" aria-hidden /> {s.contact.location}
            </p>
          </div>
          <div className="lg:col-span-5">
            <HeroArt className="mx-auto w-full max-w-md lg:max-w-none" />
          </div>
        </Container>
      </section>

      {/* INTRO */}
      <Section>
        <Container className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <SectionHeading eyebrow="Who we are" title="Technology built around real problems" />
          </Reveal>
          <Reveal className="lg:col-span-7" delay={0.08}>
            <p className="text-lg leading-relaxed text-ink-soft">{s.company.description}</p>
            <p className="mt-5 leading-relaxed text-ink-soft">{s.company.mission}</p>
            <Link href="/about" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-electric-600">
              More about Lumivex <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Reveal>
        </Container>
      </Section>

      {/* SERVICES */}
      <Section tone="soft" aria-labelledby="home-services">
        <Container>
          <Reveal>
            <SectionHeading id="home-services" eyebrow="What we do" title="Services for every stage of a digital product" description="From a first website to custom software and AI-powered tools, we cover the full journey." />
          </Reveal>
          {services.length ? (
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {services.slice(0, 8).map((svc, i) => (
                <Reveal key={svc.id} delay={(i % 4) * 0.05}>
                  <ServiceCard service={svc} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-12">
              <EmptyState title="Services are being updated" body="Please check back shortly or get in touch to discuss what you need." />
            </div>
          )}
          <div className="mt-10">
            <ButtonLink href="/services" variant="secondary">
              Explore all services
            </ButtonLink>
          </div>
        </Container>
      </Section>

      {/* FEATURED PROJECTS */}
      <Section aria-labelledby="home-work">
        <Container>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <Reveal>
              <SectionHeading id="home-work" eyebrow="Our work" title="Products we are building" description="A selection of platforms across education, campus services and business." />
            </Reveal>
            <ButtonLink href="/projects" variant="secondary">
              View all projects
            </ButtonLink>
          </div>
          {projects.length ? (
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.06}>
                  <ProjectCard project={p} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-12">
              <EmptyState title="Projects coming soon" body="Our portfolio is being prepared." />
            </div>
          )}
        </Container>
      </Section>

      {/* STRENGTHS */}
      <Section tone="dark" aria-labelledby="home-why">
        <div aria-hidden className="bg-grid absolute inset-0 opacity-60" />
        <Container className="relative">
          <Reveal>
            <SectionHeading id="home-why" tone="dark" eyebrow="Why Lumivex" title="How we work and what you can expect" />
          </Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {strengths.map((st, i) => {
              const Ico = STRENGTH_ICONS[i % STRENGTH_ICONS.length];
              return (
                <div key={st.title} className="bg-midnight p-8 transition hover:bg-navy/60">
                  <Ico className="h-6 w-6 text-sky" aria-hidden />
                  <h3 className="mt-5 text-lg font-semibold text-white">{st.title}</h3>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-slate-300">{st.body}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* TECH STACK */}
      <Section aria-labelledby="home-tech">
        <Container>
          <Reveal>
            <SectionHeading id="home-tech" eyebrow="Technology" title="A modern, proven stack" description="We choose dependable tools that keep products fast, secure and maintainable." align="center" />
          </Reveal>
          <ul className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-3">
            {s.home.techStack.map((t) => (
              <li key={t} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink shadow-sm">
                {t}
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* PROCESS */}
      <Section tone="soft" aria-labelledby="home-process">
        <Container>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <Reveal>
              <SectionHeading id="home-process" eyebrow="Our process" title="From first conversation to long-term support" />
            </Reveal>
            <ButtonLink href="/process" variant="secondary">
              See the full process
            </ButtonLink>
          </div>
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((step, i) => (
              <li key={step.title} className="rounded-2xl border border-line bg-white p-6">
                <span className="font-heading text-sm font-semibold text-electric-600">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-base font-semibold text-ink">{step.title}</h3>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {/* INDUSTRIES */}
      <Section aria-labelledby="home-industries">
        <Container className="grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <SectionHeading id="home-industries" eyebrow="Industries" title="Who we build for" description="Organisations that want technology to simplify operations, improve learning and support growth." />
          </Reveal>
          <ul className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {s.home.industries.map((ind) => (
              <li key={ind} className="flex items-center gap-3 rounded-xl border border-line bg-white px-5 py-4 font-medium text-ink shadow-card">
                <span aria-hidden className="h-2 w-2 rounded-full bg-electric" />
                {ind}
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* FOUNDER */}
      <Section tone="soft" aria-labelledby="home-founder">
        <Container className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <FounderPhoto founder={founder} />
          </div>
          <Reveal className="lg:col-span-8">
            <SectionHeading id="home-founder" eyebrow="Meet the founder" title={founder.name} />
            <p className="mt-2 font-heading font-medium text-electric-600">{founder.position}</p>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">{founder.bio}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {founder.interests.map((i) => (
                <li key={i} className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-line">
                  {i}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink href="/about#founder" variant="secondary">
                Read full profile
              </ButtonLink>
              <SocialLinks founder={founder} />
            </div>
          </Reveal>
        </Container>
      </Section>

      {/* TESTIMONIALS (only genuine, approved entries) */}
      {testimonials.length > 0 && (
        <Section aria-labelledby="home-testimonials">
          <Container>
            <SectionHeading id="home-testimonials" eyebrow="Testimonials" title="What clients say" />
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.slice(0, 3).map((t) => (
                <figure key={t.id} className="flex h-full flex-col rounded-2xl border border-line bg-white p-7 shadow-card">
                  <blockquote className="flex-1 leading-relaxed text-ink-soft">“{t.quote}”</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3">
                    {t.photoUrl && <Image src={t.photoUrl} alt={`${t.clientName}`} width={44} height={44} className="h-11 w-11 rounded-full object-cover" />}
                    <span>
                      <span className="block font-semibold text-ink">{t.clientName}</span>
                      <span className="block text-sm text-ink-soft">{[t.role, t.organisation].filter(Boolean).join(", ")}</span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* FAQ */}
      {homeFaqs.length > 0 && (
        <Section tone={testimonials.length ? "soft" : "light"} aria-labelledby="home-faq">
          <Container className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading id="home-faq" eyebrow="FAQ" title="Common questions" />
              <Link href="/faq" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-electric-600">
                See all questions <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <div className="lg:col-span-8">
              <FaqList items={homeFaqs} />
            </div>
          </Container>
        </Section>
      )}

      {/* CTA */}
      <Section tone="dark" className="overflow-hidden">
        <div aria-hidden className="bg-grid absolute inset-0" />
        <div aria-hidden className="absolute -bottom-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-electric/30 blur-[110px]" />
        <Container className="relative text-center">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold sm:text-4xl">Have an idea or a problem worth solving?</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-300">Tell us what you want to build. We&apos;ll help you shape it and reply with a clear next step.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/contact" size="lg">
              Start a Project <ArrowRight className="h-4 w-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="/quote" variant="outline-dark" size="lg">
              Request a Quote
            </ButtonLink>
          </div>
        </Container>
      </Section>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebPage", name: s.seo.siteTitle, url: absoluteUrl("/"), description: s.seo.description }} />
    </>
  );
}
