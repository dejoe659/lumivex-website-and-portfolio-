import Link from "next/link";
import { Search } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { PostCard, EmptyState } from "@/components/public/cards";
import { getBlogCategories, getFeaturedPosts, getPublishedPosts } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const generateMetadata = () =>
  pageMetadata("insights", {
    title: "Insights",
    description: "Articles on software engineering, web development, AI, educational technology and digital transformation from the Lumivex team.",
    path: "/insights",
  });

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function InsightsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q)?.slice(0, 80);
  const category = one(sp.category);
  const tag = one(sp.tag);
  const page = Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1);
  const filtering = Boolean(q || category || tag || page > 1);

  const [categories, result, featured] = await Promise.all([
    getBlogCategories(),
    getPublishedPosts({ page, pageSize: 9, categorySlug: category, tagSlug: tag, q }),
    filtering ? Promise.resolve([]) : getFeaturedPosts(3),
  ]);
  const featuredIds = new Set(featured.map((f) => f.id));
  const posts = result.posts.filter((p) => !featuredIds.has(p.id) || filtering);

  const href = (params: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, category, tag, ...params })) if (v !== undefined && v !== "") u.set(k, String(v));
    const s = u.toString();
    return s ? `/insights?${s}` : "/insights";
  };

  return (
    <>
      <PageHero eyebrow="Insights" title="Ideas on building better technology" description="Practical articles on software, AI, education technology and digital transformation." crumbs={[{ label: "Insights" }]}>
        <form action="/insights" role="search" className="flex max-w-lg gap-2">
          <label htmlFor="blog-search" className="sr-only">Search articles</label>
          <input id="blog-search" name="q" defaultValue={q} placeholder="Search articles…" className="h-12 min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-4 text-white placeholder:text-slate-400 focus:border-sky focus:outline-none" />
          {category && <input type="hidden" name="category" value={category} />}
          <button type="submit" className="inline-flex h-12 items-center gap-2 rounded-lg bg-electric-600 px-5 font-semibold text-white hover:bg-electric-700">
            <Search className="h-4 w-4" aria-hidden /> Search
          </button>
        </form>
      </PageHero>

      <Section>
        <Container>
          {categories.length > 0 && (
            <nav aria-label="Article categories" className="flex flex-wrap gap-2">
              <Link href={href({ category: undefined, page: undefined })} aria-current={!category ? "page" : undefined} className={cn("rounded-full border px-4 py-2 text-sm font-medium", !category ? "border-electric-600 bg-electric-600 text-white" : "border-line bg-white text-ink hover:border-electric")}>
                All
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={href({ category: c.slug, page: undefined })} aria-current={category === c.slug ? "page" : undefined} className={cn("rounded-full border px-4 py-2 text-sm font-medium", category === c.slug ? "border-electric-600 bg-electric-600 text-white" : "border-line bg-white text-ink hover:border-electric")}>
                  {c.name}
                </Link>
              ))}
            </nav>
          )}

          {(q || tag) && (
            <p className="mt-6 text-ink-soft" role="status">
              {result.total} {result.total === 1 ? "result" : "results"}
              {q && <> for “{q}”</>}
              {tag && <> tagged “{tag}”</>} ·{" "}
              <Link href="/insights" className="font-medium text-electric-600 underline">Clear</Link>
            </p>
          )}

          {featured.length > 0 && (
            <div className="mt-10">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-electric-600">Featured</h2>
              <ul className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {featured.map((p, i) => (
                  <li key={p.id}><PostCard post={p} priority={i < 3} /></li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-12">
            {featured.length > 0 && posts.length > 0 && <h2 className="text-sm font-semibold uppercase tracking-wider text-electric-600">Latest</h2>}
            {posts.length ? (
              <ul className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {posts.map((p) => (
                  <li key={p.id}><PostCard post={p} /></li>
                ))}
              </ul>
            ) : featured.length === 0 ? (
              <EmptyState title={filtering ? "No articles found" : "No articles published yet"} body={filtering ? "Try a different search or category." : "New articles are coming soon."} />
            ) : null}
          </div>

          {result.pages > 1 && (
            <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-2">
              {page > 1 && <Link href={href({ page: page - 1 })} rel="prev" className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:border-electric">Previous</Link>}
              <span className="px-3 text-sm text-ink-soft">Page {page} of {result.pages}</span>
              {page < result.pages && <Link href={href({ page: page + 1 })} rel="next" className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:border-electric">Next</Link>}
            </nav>
          )}
        </Container>
      </Section>
    </>
  );
}
