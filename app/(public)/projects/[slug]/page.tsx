import { notFound } from "next/navigation";
import Image from "next/image";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { Github } from "@/components/ui/brand-icons";
import { Container, Section } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Markdown } from "@/components/ui/markdown";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ProjectCover } from "@/components/public/project-cover";
import { ProjectCard } from "@/components/public/cards";
import { JsonLd } from "@/components/public/json-ld";
import { getProjectBySlug, getRelatedProjects } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  if (!p) return { title: "Project not found", robots: { index: false } };
  return pageMetadata(`project:${slug}`, {
    title: p.seoTitle || `${p.title} – Case Study`,
    description: p.seoDescription || p.summary,
    path: `/projects/${slug}`,
    image: p.coverUrl,
  });
}

function TextSection({ id, title, body }: { id: string; title: string; body?: string | null }) {
  if (!body?.trim()) return null;
  return (
    <section aria-labelledby={id} className="scroll-mt-28">
      <h2 id={id} className="text-2xl font-semibold text-ink">
        {title}
      </h2>
      <Markdown source={body} className="prose-lumivex mt-3" />
    </section>
  );
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  const related = await getRelatedProjects(project.id, project.categoryId, 3);

  return (
    <>
      <header className="on-dark relative overflow-hidden bg-midnight text-white">
        <div aria-hidden className="bg-grid absolute inset-0" />
        <Container className="relative py-14 sm:py-20">
          <Breadcrumbs items={[{ label: "Our Work", href: "/projects" }, { label: project.title }]} />
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {project.categoryName && <span className="text-xs font-semibold uppercase tracking-[0.18em] text-sky">{project.categoryName}</span>}
            <StatusBadge status={project.status} />
          </div>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.1] sm:text-5xl">{project.title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">{project.summary}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {project.liveUrl && (
              <ButtonLink href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                Visit live project <ExternalLink className="h-4 w-4" aria-hidden />
              </ButtonLink>
            )}
            {project.githubUrl && (
              <ButtonLink href={project.githubUrl} target="_blank" rel="noopener noreferrer" variant="outline-dark">
                <Github className="h-4 w-4" aria-hidden /> View on GitHub
              </ButtonLink>
            )}
          </div>
        </Container>
      </header>

      <Section>
        <Container className="grid gap-12 lg:grid-cols-12">
          <article className="space-y-12 lg:col-span-8">
            {project.coverUrl && (
              <div className="overflow-hidden rounded-2xl border border-line shadow-card">
                <ProjectCover src={project.coverUrl} title={project.title} slug={project.slug} priority sizes="(min-width: 1024px) 66vw, 100vw" />
              </div>
            )}

            <TextSection id="overview" title="Project overview" body={project.overview} />
            <TextSection id="problem" title="The problem" body={project.problem} />
            <TextSection id="solution" title="Our solution" body={project.solution} />

            {project.features.length > 0 && (
              <section aria-labelledby="features">
                <h2 id="features" className="text-2xl font-semibold text-ink">
                  Key features
                </h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {project.features.map((f) => (
                    <li key={f} className="flex gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-ink">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-electric" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <TextSection id="process" title="Development process" body={project.process} />

            {project.images.length > 0 && (
              <section aria-labelledby="screens">
                <h2 id="screens" className="text-2xl font-semibold text-ink">
                  Screenshots
                </h2>
                <ul className="mt-5 grid gap-5 sm:grid-cols-2">
                  {project.images.map((img) => (
                    <li key={img.id}>
                      <figure>
                        <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-line bg-offwhite">
                          <Image src={img.url} alt={img.alt || `${project.title} screenshot`} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" loading="lazy" />
                        </div>
                        {img.caption && <figcaption className="mt-2 text-sm text-ink-soft">{img.caption}</figcaption>}
                      </figure>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <TextSection id="challenges" title="Challenges" body={project.challenges} />
            <TextSection id="outcomes" title="Results and outcomes" body={project.outcomes} />
          </article>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 space-y-6 rounded-2xl border border-line bg-offwhite p-6">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-mist">Status</h2>
                <div className="mt-2">
                  <StatusBadge status={project.status} />
                </div>
              </div>
              {project.technologies.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-mist">Technologies</h2>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {project.technologies.map((t) => (
                      <li key={t} className="rounded-md bg-white px-2.5 py-1 text-sm font-medium text-ink ring-1 ring-line">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(project.liveUrl || project.githubUrl) && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-mist">Links</h2>
                  <ul className="mt-2 space-y-1.5 text-sm font-medium">
                    {project.liveUrl && (
                      <li>
                        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-electric-600 hover:underline">
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Live project
                        </a>
                      </li>
                    )}
                    {project.githubUrl && (
                      <li>
                        <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-electric-600 hover:underline">
                          <Github className="h-3.5 w-3.5" aria-hidden /> GitHub repository
                        </a>
                      </li>
                    )}
                  </ul>
                </div>
              )}
              <ButtonLink href={`/contact`} className="w-full">
                Discuss a similar project <ArrowRight className="h-4 w-4" aria-hidden />
              </ButtonLink>
            </div>
          </aside>
        </Container>
      </Section>

      {related.length > 0 && (
        <Section tone="soft" aria-labelledby="related">
          <Container>
            <h2 id="related" className="text-2xl font-semibold text-ink sm:text-3xl">
              Related projects
            </h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.id}>
                  <ProjectCard project={p} />
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: project.title,
          description: project.summary,
          url: absoluteUrl(`/projects/${project.slug}`),
          creator: { "@type": "Organization", name: "Lumivex Digital Solutions Ltd" },
          ...(project.coverUrl ? { image: project.coverUrl } : {}),
          ...(project.technologies.length ? { keywords: project.technologies.join(", ") } : {}),
        }}
      />
    </>
  );
}
