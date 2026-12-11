import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { Container, Section } from "@/components/ui/section";
import { Markdown } from "@/components/ui/markdown";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { PostCard } from "@/components/public/cards";
import { ShareLinks } from "@/components/public/share-links";
import { JsonLd } from "@/components/public/json-ld";
import { getPostBySlug, getRelatedPosts } from "@/lib/data/public";
import { getSettings } from "@/lib/data/settings";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, formatDate } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Article not found", robots: { index: false } };
  return pageMetadata(`post:${slug}`, {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    path: `/insights/${slug}`,
    image: post.coverUrl,
    type: "article",
  });
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const [post, settings] = await Promise.all([getPostBySlug(slug), getSettings()]);
  if (!post) notFound();
  const related = await getRelatedPosts(post.id, post.categoryId, 3);
  const date = post.publishedAt ?? post.createdAt;
  const url = absoluteUrl(`/insights/${post.slug}`);

  return (
    <>
      <header className="on-dark relative overflow-hidden bg-midnight text-white">
        <div aria-hidden className="bg-grid absolute inset-0" />
        <Container className="relative max-w-4xl py-14 sm:py-20">
          <Breadcrumbs items={[{ label: "Insights", href: "/insights" }, { label: post.title }]} />
          {post.categoryName && (
            <Link href={`/insights?category=${post.categorySlug}`} className="mt-8 inline-block text-xs font-semibold uppercase tracking-[0.18em] text-sky hover:underline">
              {post.categoryName}
            </Link>
          )}
          <h1 className="mt-3 text-4xl font-semibold leading-[1.12] sm:text-5xl">{post.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-300">{post.excerpt}</p>
          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-300">
            <span>
              By <span className="font-medium text-white">{post.authorName}</span>
              {post.authorTitle && <>, {post.authorTitle}</>}
            </span>
            <time dateTime={new Date(date).toISOString()}>{formatDate(date)}</time>
            <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden /> {post.readingMinutes} min read</span>
          </p>
        </Container>
      </header>

      <Section className="!pt-12">
        <Container className="max-w-3xl">
          {post.coverUrl && (
            <div className="relative -mt-4 mb-10 aspect-[16/9] overflow-hidden rounded-2xl border border-line shadow-card">
              <Image src={post.coverUrl} alt={`Cover image for ${post.title}`} fill priority sizes="(min-width: 768px) 48rem, 100vw" className="object-cover" />
            </div>
          )}
          <article>
            <Markdown source={post.content} />
          </article>

          {post.tags.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-2" aria-label="Tags">
              {post.tags.map((t) => (
                <li key={t.id}>
                  <Link href={`/insights?tag=${t.slug}`} className="rounded-full bg-offwhite px-3 py-1.5 text-sm font-medium text-ink-soft hover:text-electric-600">
                    #{t.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-10 flex flex-col gap-6 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-navy font-heading font-semibold text-white">
                {post.authorName.split(" ").slice(0, 2).map((w) => w[0]).join("")}
              </span>
              <div>
                <p className="font-semibold text-ink">{post.authorName}</p>
                <p className="text-sm text-ink-soft">{post.authorTitle ?? settings.company.name}</p>
              </div>
            </div>
            <ShareLinks url={url} title={post.title} />
          </div>
        </Container>
      </Section>

      {related.length > 0 && (
        <Section tone="soft" aria-labelledby="related-posts">
          <Container>
            <h2 id="related-posts" className="text-2xl font-semibold text-ink sm:text-3xl">Related articles</h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.id}><PostCard post={p} /></li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.excerpt,
          datePublished: new Date(date).toISOString(),
          dateModified: new Date(post.updatedAt).toISOString(),
          mainEntityOfPage: url,
          author: { "@type": "Person", name: post.authorName },
          publisher: { "@type": "Organization", name: settings.company.name, ...(settings.company.logoUrl ? { logo: { "@type": "ImageObject", url: settings.company.logoUrl } } : {}) },
          ...(post.coverUrl ? { image: post.coverUrl } : {}),
          ...(post.categoryName ? { articleSection: post.categoryName } : {}),
        }}
      />
    </>
  );
}
