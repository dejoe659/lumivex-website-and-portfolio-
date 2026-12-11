import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Clock, ExternalLink } from "lucide-react";
import { Github } from "@/components/ui/brand-icons";
import { Icon } from "@/components/ui/icon";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProjectCover } from "./project-cover";
import { formatDate } from "@/lib/utils";
import type { PostCard as PostCardData, ProjectCard as ProjectCardData, ServiceWithFeatures } from "@/lib/data/public";

export function ProjectCard({ project, priority }: { project: ProjectCardData; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <ProjectCover src={project.coverUrl} title={project.title} slug={project.slug} priority={priority} />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-electric-600">
            {project.categoryName ?? "Project"}
          </span>
          <StatusBadge status={project.status} />
        </div>
        <h3 className="mt-3 text-xl font-semibold text-ink">
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {project.title}
          </Link>
        </h3>
        <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-ink-soft">{project.summary}</p>
        {project.technologies.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies used">
            {project.technologies.slice(0, 5).map((t) => (
              <li key={t} className="rounded-md bg-offwhite px-2 py-1 text-xs font-medium text-ink-soft">
                {t}
              </li>
            ))}
            {project.technologies.length > 5 && (
              <li className="rounded-md bg-offwhite px-2 py-1 text-xs font-medium text-ink-soft">+{project.technologies.length - 5}</li>
            )}
          </ul>
        )}
        <div className="relative z-10 mt-5 flex items-center justify-between border-t border-line pt-4">
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-electric-600">
            View case study <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
          </span>
          <span className="flex items-center gap-1">
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={`${project.title} live site (opens in a new tab)`} className="rounded-md p-1.5 text-ink-soft hover:bg-offwhite hover:text-electric-600">
                <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
            )}
            {project.githubUrl && (
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={`${project.title} source code on GitHub (opens in a new tab)`} className="rounded-md p-1.5 text-ink-soft hover:bg-offwhite hover:text-electric-600">
                <Github className="h-4 w-4" aria-hidden />
              </a>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}

export function ServiceCard({ service }: { service: ServiceWithFeatures }) {
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-line bg-white p-7 shadow-card transition duration-300 hover:-translate-y-1 hover:border-electric/40 hover:shadow-lift">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-sky transition group-hover:bg-electric-600 group-hover:text-white">
        <Icon name={service.icon} className="h-6 w-6" />
      </span>
      <h3 className="mt-5 text-xl font-semibold text-ink">{service.title}</h3>
      <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-ink-soft">{service.summary}</p>
      <Link href={`/services#${service.slug}`} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-electric-600">
        Learn more <ArrowUpRight className="h-4 w-4" aria-hidden />
      </Link>
    </article>
  );
}

export function PostCard({ post, priority }: { post: PostCardData; priority?: boolean }) {
  const date = post.publishedAt ?? post.createdAt;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      {post.coverUrl ? (
        <div className="relative aspect-[16/9] overflow-hidden bg-offwhite">
          <Image src={post.coverUrl} alt={`Cover image for ${post.title}`} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" priority={priority} className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        </div>
      ) : (
        <ProjectCover title={post.title} slug={post.slug} className="aspect-[16/9]" />
      )}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-3 text-xs">
          {post.categoryName && <span className="font-semibold uppercase tracking-wider text-electric-600">{post.categoryName}</span>}
          <span className="inline-flex items-center gap-1 text-ink-soft">
            <Clock className="h-3.5 w-3.5" aria-hidden /> {post.readingMinutes} min read
          </span>
        </div>
        <h3 className="mt-3 text-lg font-semibold leading-snug text-ink">
          <Link href={`/insights/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </h3>
        <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-ink-soft">{post.excerpt}</p>
        <p className="mt-4 text-xs text-ink-soft">
          {post.authorName} · <time dateTime={new Date(date).toISOString()}>{formatDate(date)}</time>
        </p>
      </div>
    </article>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-offwhite px-6 py-14 text-center">
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {body && <p className="mx-auto mt-2 max-w-md text-ink-soft">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
