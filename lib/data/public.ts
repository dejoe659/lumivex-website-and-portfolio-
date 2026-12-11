import "server-only";
import { and, asc, desc, eq, ilike, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/db";

const {
  projects,
  projectCategories,
  projectImages,
  services,
  serviceFeatures,
  serviceProjects,
  blogPosts,
  blogCategories,
  blogTags,
  blogPostTags,
  testimonials,
  teamMembers,
  faqs,
  sitePages,
} = schema;

/* ───────── Projects ───────── */

export async function getProjectCategories() {
  if (!hasDatabase()) return [];
  return db.select().from(projectCategories).orderBy(asc(projectCategories.sortOrder), asc(projectCategories.name));
}

const projectCardColumns = {
  id: projects.id,
  slug: projects.slug,
  title: projects.title,
  summary: projects.summary,
  technologies: projects.technologies,
  status: projects.status,
  liveUrl: projects.liveUrl,
  githubUrl: projects.githubUrl,
  coverUrl: projects.coverUrl,
  featured: projects.featured,
  categoryId: projects.categoryId,
  categoryName: projectCategories.name,
  categorySlug: projectCategories.slug,
};
export type ProjectCard = Awaited<ReturnType<typeof getPublishedProjects>>[number];

export async function getPublishedProjects(limit?: number) {
  if (!hasDatabase()) return [];
  const q = db
    .select(projectCardColumns)
    .from(projects)
    .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .where(eq(projects.published, true))
    .orderBy(asc(projects.sortOrder), desc(projects.createdAt));
  return limit ? q.limit(limit) : q;
}

export async function getFeaturedProjects(limit = 3) {
  if (!hasDatabase()) return [];
  const featured = await db
    .select(projectCardColumns)
    .from(projects)
    .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .where(and(eq(projects.published, true), eq(projects.featured, true)))
    .orderBy(asc(projects.sortOrder))
    .limit(limit);
  if (featured.length >= limit) return featured;
  // Fall back to the first published projects so the section is never empty when some exist.
  return getPublishedProjects(limit);
}

export async function getProjectBySlug(slug: string) {
  if (!hasDatabase()) return null;
  const [project] = await db
    .select({
      project: projects,
      categoryName: projectCategories.name,
      categorySlug: projectCategories.slug,
    })
    .from(projects)
    .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .where(and(eq(projects.slug, slug), eq(projects.published, true)))
    .limit(1);
  if (!project) return null;
  const images = await db
    .select()
    .from(projectImages)
    .where(eq(projectImages.projectId, project.project.id))
    .orderBy(asc(projectImages.sortOrder));
  return { ...project.project, categoryName: project.categoryName, categorySlug: project.categorySlug, images };
}

export async function getRelatedProjects(projectId: string, categoryId: string | null, limit = 3) {
  if (!hasDatabase()) return [];
  const where: SQL[] = [eq(projects.published, true), ne(projects.id, projectId)];
  const base = db
    .select(projectCardColumns)
    .from(projects)
    .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id));
  if (categoryId) {
    const same = await base
      .where(and(...where, eq(projects.categoryId, categoryId)))
      .orderBy(asc(projects.sortOrder))
      .limit(limit);
    if (same.length >= limit) return same;
    const rest = await base
      .where(and(...where))
      .orderBy(asc(projects.sortOrder))
      .limit(limit);
    const seen = new Set(same.map((p) => p.id));
    return [...same, ...rest.filter((p) => !seen.has(p.id))].slice(0, limit);
  }
  return base.where(and(...where)).orderBy(asc(projects.sortOrder)).limit(limit);
}

/* ───────── Services ───────── */

export async function getPublishedServices() {
  if (!hasDatabase()) return [];
  const rows = await db.select().from(services).where(eq(services.published, true)).orderBy(asc(services.sortOrder));
  if (!rows.length) return [];
  const features = await db
    .select()
    .from(serviceFeatures)
    .where(inArray(serviceFeatures.serviceId, rows.map((r) => r.id)))
    .orderBy(asc(serviceFeatures.sortOrder));
  return rows.map((s) => ({ ...s, features: features.filter((f) => f.serviceId === s.id) }));
}
export type ServiceWithFeatures = Awaited<ReturnType<typeof getPublishedServices>>[number];

export async function getServiceRelatedProjects(serviceId: string) {
  if (!hasDatabase()) return [];
  return db
    .select(projectCardColumns)
    .from(serviceProjects)
    .innerJoin(projects, eq(serviceProjects.projectId, projects.id))
    .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .where(and(eq(serviceProjects.serviceId, serviceId), eq(projects.published, true)))
    .orderBy(asc(projects.sortOrder));
}

/* ───────── Blog ───────── */

/** Posts visible to the public: published, or scheduled with a publication date that has passed. */
function visiblePost(): SQL {
  const now = new Date();
  return or(
    and(eq(blogPosts.status, "published"), or(sql`${blogPosts.publishedAt} IS NULL`, lte(blogPosts.publishedAt, now))),
    and(eq(blogPosts.status, "scheduled"), lte(blogPosts.publishedAt, now)),
  )!;
}

const postCardColumns = {
  id: blogPosts.id,
  slug: blogPosts.slug,
  title: blogPosts.title,
  excerpt: blogPosts.excerpt,
  coverUrl: blogPosts.coverUrl,
  authorName: blogPosts.authorName,
  publishedAt: blogPosts.publishedAt,
  createdAt: blogPosts.createdAt,
  readingMinutes: blogPosts.readingMinutes,
  featured: blogPosts.featured,
  categoryName: blogCategories.name,
  categorySlug: blogCategories.slug,
};
export type PostCard = Awaited<ReturnType<typeof getPublishedPosts>>["posts"][number];

export async function getBlogCategories() {
  if (!hasDatabase()) return [];
  return db.select().from(blogCategories).orderBy(asc(blogCategories.sortOrder), asc(blogCategories.name));
}

export async function getPublishedPosts(opts: {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  tagSlug?: string;
  q?: string;
} = {}) {
  const pageSize = opts.pageSize ?? 9;
  const page = Math.max(1, opts.page ?? 1);
  if (!hasDatabase()) return { posts: [], total: 0, page, pageSize, pages: 1 };

  const conditions: SQL[] = [visiblePost()];
  if (opts.categorySlug) conditions.push(eq(blogCategories.slug, opts.categorySlug));
  if (opts.q?.trim()) {
    const term = `%${opts.q.trim().replace(/[%_\\]/g, "\\$&")}%`;
    conditions.push(or(ilike(blogPosts.title, term), ilike(blogPosts.excerpt, term), ilike(blogPosts.content, term))!);
  }
  if (opts.tagSlug) {
    conditions.push(
      sql`${blogPosts.id} IN (SELECT ${blogPostTags.postId} FROM ${blogPostTags} INNER JOIN ${blogTags} ON ${blogTags.id} = ${blogPostTags.tagId} WHERE ${blogTags.slug} = ${opts.tagSlug})`,
    );
  }
  const where = and(...conditions);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
    .where(where);

  const posts = await db
    .select(postCardColumns)
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
    .where(where)
    .orderBy(desc(sql`coalesce(${blogPosts.publishedAt}, ${blogPosts.createdAt})`))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { posts, total: count, page, pageSize, pages: Math.max(1, Math.ceil(count / pageSize)) };
}

export async function getFeaturedPosts(limit = 3) {
  if (!hasDatabase()) return [];
  return db
    .select(postCardColumns)
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
    .where(and(visiblePost(), eq(blogPosts.featured, true)))
    .orderBy(desc(sql`coalesce(${blogPosts.publishedAt}, ${blogPosts.createdAt})`))
    .limit(limit);
}

export async function getPostBySlug(slug: string) {
  if (!hasDatabase()) return null;
  const [row] = await db
    .select({ post: blogPosts, categoryName: blogCategories.name, categorySlug: blogCategories.slug })
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
    .where(and(eq(blogPosts.slug, slug), visiblePost()))
    .limit(1);
  if (!row) return null;
  const tags = await db
    .select({ id: blogTags.id, name: blogTags.name, slug: blogTags.slug })
    .from(blogPostTags)
    .innerJoin(blogTags, eq(blogTags.id, blogPostTags.tagId))
    .where(eq(blogPostTags.postId, row.post.id));
  return { ...row.post, categoryName: row.categoryName, categorySlug: row.categorySlug, tags };
}

export async function getRelatedPosts(postId: string, categoryId: string | null, limit = 3) {
  if (!hasDatabase()) return [];
  const conditions = [visiblePost(), ne(blogPosts.id, postId)];
  const q = db
    .select(postCardColumns)
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id));
  const same = categoryId
    ? await q
        .where(and(...conditions, eq(blogPosts.categoryId, categoryId)))
        .orderBy(desc(blogPosts.publishedAt))
        .limit(limit)
    : [];
  if (same.length >= limit) return same;
  const rest = await q
    .where(and(...conditions))
    .orderBy(desc(blogPosts.publishedAt))
    .limit(limit);
  const seen = new Set(same.map((p) => p.id));
  return [...same, ...rest.filter((p) => !seen.has(p.id))].slice(0, limit);
}

/* ───────── Misc public content ───────── */

export async function getPublishedFaqs() {
  if (!hasDatabase()) return [];
  return db.select().from(faqs).where(eq(faqs.published, true)).orderBy(asc(faqs.sortOrder));
}

export async function getPublishedTestimonials() {
  if (!hasDatabase()) return [];
  return db
    .select()
    .from(testimonials)
    .where(and(eq(testimonials.approved, true), eq(testimonials.published, true)))
    .orderBy(asc(testimonials.sortOrder), desc(testimonials.createdAt));
}

export async function getFounder() {
  if (!hasDatabase()) return null;
  const [row] = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.isFounder, true), eq(teamMembers.published, true)))
    .limit(1);
  return row ?? null;
}

export async function getTeam() {
  if (!hasDatabase()) return [];
  return db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.published, true), eq(teamMembers.isFounder, false)))
    .orderBy(asc(teamMembers.sortOrder));
}

export async function getSitePage(slug: string) {
  if (!hasDatabase()) return null;
  const [row] = await db.select().from(sitePages).where(eq(sitePages.slug, slug)).limit(1);
  return row ?? null;
}

/** For sitemap generation. */
export async function getSitemapEntries() {
  if (!hasDatabase()) return { projects: [], posts: [], services: [] };
  const [p, b, s] = await Promise.all([
    db.select({ slug: projects.slug, updatedAt: projects.updatedAt }).from(projects).where(eq(projects.published, true)),
    db
      .select({ slug: blogPosts.slug, updatedAt: blogPosts.updatedAt })
      .from(blogPosts)
      .where(visiblePost()),
    db.select({ slug: services.slug, updatedAt: services.updatedAt }).from(services).where(eq(services.published, true)),
  ]);
  return { projects: p, posts: b, services: s };
}
