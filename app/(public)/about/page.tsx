import { Target, Eye, Compass, Heart, ArrowRight } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { Container, Section, SectionHeading } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { FounderPhoto, SocialLinks } from "@/components/public/founder-card";
import { getSettings } from "@/lib/data/settings";
import { resolveFounder } from "@/lib/data/founder";
import { getTeam } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/public/json-ld";
import { absoluteUrl } from "@/lib/utils";
import Image from "next/image";

export const generateMetadata = () =>
  pageMetadata("about", {
    title: "About Us",
    description:
      "Learn about Lumivex Digital Solutions Ltd, a technology company in Nsukka, Nigeria building software, AI solutions and educational technology, and meet its founder, Eze Joshua Onyedika.",
    path: "/about",
  });

export default async function AboutPage() {
  const [s, founder, team] = await Promise.all([getSettings(), resolveFounder(), getTeam()]);
  const paragraphs = s.about.story.split(/\n{2,}/).filter(Boolean);

  return (
    <>
      <PageHero
        eyebrow="About us"
        title="A technology company built on practical innovation"
        description={s.company.tagline}
        crumbs={[{ label: "About" }]}
      />

      <Section aria-labelledby="who">
        <Container className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <SectionHeading id="who" eyebrow="Who we are" title={s.company.name} />
          </Reveal>
          <Reveal className="space-y-5 text-lg leading-relaxed text-ink-soft lg:col-span-7" delay={0.06}>
            <p>{s.company.description}</p>
            <p>
              Our focus is to help businesses, institutions, entrepreneurs and organisations leverage technology to improve productivity,
              simplify operations, enhance learning and achieve sustainable growth.
            </p>
          </Reveal>
        </Container>
      </Section>

      <Section tone="soft" aria-labelledby="story">
        <Container className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <SectionHeading id="story" eyebrow="Our story" title="Where Lumivex comes from" />
          </Reveal>
          <Reveal className="space-y-5 text-lg leading-relaxed text-ink-soft lg:col-span-7" delay={0.06}>
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </Reveal>
        </Container>
      </Section>

      <Section tone="dark" aria-labelledby="mission">
        <div aria-hidden className="bg-grid absolute inset-0 opacity-60" />
        <Container className="relative grid gap-6 md:grid-cols-2">
          {[
            { Icon: Target, label: "Our mission", body: s.company.mission },
            { Icon: Eye, label: "Our vision", body: s.company.vision },
          ].map(({ Icon, label, body }) => (
            <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 sm:p-10">
              <Icon className="h-7 w-7 text-sky" aria-hidden />
              <h2 id={label === "Our mission" ? "mission" : undefined} className="mt-5 text-2xl font-semibold text-white">
                {label}
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-slate-300">{body}</p>
            </div>
          ))}
        </Container>
      </Section>

      <Section aria-labelledby="values">
        <Container>
          <Reveal>
            <SectionHeading id="values" eyebrow="Our core values" title="The principles we hold ourselves to" />
          </Reveal>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {s.company.values.map((v, i) => (
              <li key={v} className="rounded-2xl border border-line bg-white p-6 shadow-card">
                <Heart className="h-5 w-5 text-electric" aria-hidden />
                <p className="mt-4 font-heading text-lg font-semibold text-ink">{v}</p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-mist">0{i + 1}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="soft" aria-labelledby="approach">
        <Container className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <SectionHeading id="approach" eyebrow="Our approach to technology" title="Tools in service of people" />
            <Compass className="mt-6 h-10 w-10 text-electric" aria-hidden />
          </Reveal>
          <Reveal className="space-y-5 text-lg leading-relaxed text-ink-soft lg:col-span-7" delay={0.06}>
            {s.about.approach.split(/\n{2,}/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </Reveal>
        </Container>
      </Section>

      <Section aria-labelledby="industries">
        <Container>
          <Reveal>
            <SectionHeading id="industries" eyebrow="Industries we serve" title="Where our work makes a difference" />
          </Reveal>
          <ul className="mt-10 flex flex-wrap gap-3">
            {s.home.industries.map((i) => (
              <li key={i} className="rounded-full border border-line bg-white px-5 py-2.5 font-medium text-ink shadow-sm">
                {i}
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="soft" id="founder" aria-labelledby="founder-heading">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <FounderPhoto founder={founder} size="lg" />
          </div>
          <div className="lg:col-span-8">
            <SectionHeading id="founder-heading" eyebrow="Our founder" title={founder.name} />
            <p className="mt-2 font-heading font-medium text-electric-600">{founder.position}</p>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft whitespace-pre-line">{founder.bio}</p>

            <dl className="mt-8 grid gap-6 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-mist">Education</dt>
                <dd className="mt-1.5 font-medium text-ink">{founder.education}</dd>
              </div>
              {founder.leadership && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-mist">Leadership</dt>
                  <dd className="mt-1.5 text-ink-soft whitespace-pre-line">{founder.leadership}</dd>
                </div>
              )}
            </dl>

            <h3 className="mt-8 text-sm font-semibold uppercase tracking-wider text-ink">Professional interests</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {founder.interests.map((i) => (
                <li key={i} className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-line">
                  {i}
                </li>
              ))}
            </ul>

            {founder.skills.length > 0 && (
              <>
                <h3 className="mt-8 text-sm font-semibold uppercase tracking-wider text-ink">Technical skills</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {founder.skills.map((i) => (
                    <li key={i} className="rounded-md bg-navy px-3 py-1.5 text-sm font-medium text-white">
                      {i}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {founder.achievements.length > 0 && (
              <>
                <h3 className="mt-8 text-sm font-semibold uppercase tracking-wider text-ink">Achievements</h3>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-soft">
                  {founder.achievements.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </>
            )}

            <div className="mt-8">
              <SocialLinks founder={founder} />
            </div>
          </div>
        </Container>
      </Section>

      {team.length > 0 && (
        <Section aria-labelledby="team">
          <Container>
            <SectionHeading id="team" eyebrow="Team" title="The people behind Lumivex" />
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {team.map((m) => (
                <li key={m.id} className="rounded-2xl border border-line bg-white p-6 shadow-card">
                  {m.photoUrl ? (
                    <Image src={m.photoUrl} alt={`Portrait of ${m.name}`} width={96} height={96} className="h-24 w-24 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="flex h-24 w-24 items-center justify-center rounded-full bg-navy font-heading text-2xl font-semibold text-white">
                      {m.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}
                    </span>
                  )}
                  <h3 className="mt-4 text-lg font-semibold text-ink">{m.name}</h3>
                  <p className="text-sm font-medium text-electric-600">{m.position}</p>
                  {m.bio && <p className="mt-3 text-sm leading-relaxed text-ink-soft">{m.bio}</p>}
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      <Section tone="dark">
        <Container className="text-center">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold sm:text-4xl">Let&apos;s build something that matters</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-300">Share your idea with us and we&apos;ll help you find the right path forward.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/contact" size="lg">
              Contact us <ArrowRight className="h-4 w-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="/projects" variant="outline-dark" size="lg">
              Explore our work
            </ButtonLink>
          </div>
        </Container>
      </Section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: `About ${s.company.name}`,
          url: absoluteUrl("/about"),
          mainEntity: { "@type": "Person", name: founder.name, jobTitle: founder.position, alumniOf: founder.education },
        }}
      />
    </>
  );
}
