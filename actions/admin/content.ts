"use server";

import { asc, eq, inArray, ne, sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import type { ActionState } from "@/lib/action-state";
import { guarded, refreshPublic } from "@/lib/admin-action";
import { logActivity } from "@/lib/activity";
import { runBatch } from "@/lib/db-helpers";
import type { Resource } from "@/lib/auth/permissions";
import {
  faqSchema,
  postSchema,
  projectSchema,
  serviceSchema,
  teamSchema,
  testimonialSchema,
} from "@/lib/validations/admin";
import { readingMinutes, slugify } from "@/lib/utils";

const S = schema;
const raw = (fd: FormData) => Object.fromEntries(Array.from(fd.entries()).filter(([, v]) => typeof v === "string"));

/* ───────── Projects ───────── */

export async function saveProject(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("projects", async (user) => {
    const d = projectSchema.parse(raw(fd));
    const projectId = id ?? crypto.randomUUID();
    let wasPublished = false;
    if (id) {
      const [existing] = await db.select({ published: S.projects.published }).from(S.projects).where(eq(S.projects.id, id)).limit(1);
      if (!existing) return { ok: false, message: "That project no longer exists." };
      wasPublished = existing.published;
    }
    const values = {
      slug: d.slug, title: d.title, summary: d.summary, overview: d.overview, problem: d.problem, solution: d.solution,
      features: d.features, process: d.process, challenges: d.challenges, outcomes: d.outcomes, technologies: d.technologies,
      categoryId: d.categoryId, status: d.status, liveUrl: d.liveUrl, githubUrl: d.githubUrl, coverUrl: d.coverUrl,
      coverPublicId: d.coverPublicId, featured: d.featured, published: d.published, sortOrder: d.sortOrder,
      seoTitle: d.seoTitle, seoDescription: d.seoDescription,
    };
    const stmts: unknown[] = [
      id ? db.update(S.projects).set(values).where(eq(S.projects.id, projectId)) : db.insert(S.projects).values({ id: projectId, ...values }),
      db.delete(S.projectImages).where(eq(S.projectImages.projectId, projectId)),
    ];
    if (d.images.length) stmts.push(db.insert(S.projectImages).values(d.images.map((im, i) => ({ projectId, url: im.url, publicId: im.publicId, alt: im.alt, caption: im.caption, sortOrder: i }))));
    await runBatch(stmts);
    await logActivity(user, !wasPublished && d.published ? "publish" : id ? "update" : "create", "project", `${id ? "Updated" : "Created"} project “${d.title}”`, projectId);
    refreshPublic();
    return { ok: true, message: "Project saved.", redirectTo: id ? undefined : `/admin/projects/${projectId}` };
  });
}

/* ───────── Services ───────── */

export async function saveService(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("services", async (user) => {
    const d = serviceSchema.parse({ ...raw(fd), projectIds: fd.getAll("projectIds").filter((v) => typeof v === "string") });
    const serviceId = id ?? crypto.randomUUID();
    let wasPublished = false;
    if (id) {
      const [existing] = await db.select({ published: S.services.published }).from(S.services).where(eq(S.services.id, id)).limit(1);
      if (!existing) return { ok: false, message: "That service no longer exists." };
      wasPublished = existing.published;
    }
    const values = {
      slug: d.slug, title: d.title, summary: d.summary, description: d.description, icon: d.icon, category: d.category,
      imageUrl: d.imageUrl, imagePublicId: d.imagePublicId, benefits: d.benefits, published: d.published, sortOrder: d.sortOrder,
      seoTitle: d.seoTitle, seoDescription: d.seoDescription,
    };
    const stmts: unknown[] = [
      id ? db.update(S.services).set(values).where(eq(S.services.id, serviceId)) : db.insert(S.services).values({ id: serviceId, ...values }),
      db.delete(S.serviceFeatures).where(eq(S.serviceFeatures.serviceId, serviceId)),
      db.delete(S.serviceProjects).where(eq(S.serviceProjects.serviceId, serviceId)),
    ];
    if (d.features.length) stmts.push(db.insert(S.serviceFeatures).values(d.features.map((text, i) => ({ serviceId, text, sortOrder: i }))));
    if (d.projectIds.length) stmts.push(db.insert(S.serviceProjects).values(d.projectIds.map((projectId) => ({ serviceId, projectId }))));
    await runBatch(stmts);
    await logActivity(user, !wasPublished && d.published ? "publish" : id ? "update" : "create", "service", `${id ? "Updated" : "Created"} service “${d.title}”`, serviceId);
    refreshPublic();
    return { ok: true, message: "Service saved.", redirectTo: id ? undefined : `/admin/services/${serviceId}` };
  });
}

/* ───────── Blog ───────── */

export async function savePost(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("blog", async (user) => {
    const d = postSchema.parse(raw(fd));
    const postId = id ?? crypto.randomUUID();
    let prevStatus: string | null = null;
    let prevPublishedAt: Date | null = null;
    if (id) {
      const [existing] = await db.select({ status: S.blogPosts.status, publishedAt: S.blogPosts.publishedAt }).from(S.blogPosts).where(eq(S.blogPosts.id, id)).limit(1);
      if (!existing) return { ok: false, message: "That article no longer exists." };
      prevStatus = existing.status;
      prevPublishedAt = existing.publishedAt;
    }
    // Publication date: explicit value wins; publishing for the first time defaults to now.
    const publishedAt = d.status === "draft" ? d.publishedAt : d.publishedAt ?? prevPublishedAt ?? new Date();

    // Tags: upsert then link (separate round trip because we need their ids).
    const tagRows = [...new Map(d.tags.map((t) => [slugify(t), t])).entries()].filter(([slug]) => slug);
    if (tagRows.length) {
      await db.insert(S.blogTags).values(tagRows.map(([slug, name]) => ({ slug, name }))).onConflictDoNothing({ target: S.blogTags.slug });
    }
    const tags = tagRows.length ? await db.select({ id: S.blogTags.id }).from(S.blogTags).where(inArray(S.blogTags.slug, tagRows.map(([s]) => s))) : [];

    const values = {
      slug: d.slug, title: d.title, excerpt: d.excerpt, content: d.content, coverUrl: d.coverUrl, coverPublicId: d.coverPublicId,
      categoryId: d.categoryId, authorName: d.authorName, authorTitle: d.authorTitle, status: d.status, publishedAt,
      featured: d.featured, readingMinutes: readingMinutes(d.content), seoTitle: d.seoTitle, seoDescription: d.seoDescription,
    };
    const stmts: unknown[] = [
      id ? db.update(S.blogPosts).set(values).where(eq(S.blogPosts.id, postId)) : db.insert(S.blogPosts).values({ id: postId, authorId: user.id, ...values }),
      db.delete(S.blogPostTags).where(eq(S.blogPostTags.postId, postId)),
    ];
    if (tags.length) stmts.push(db.insert(S.blogPostTags).values(tags.map((t) => ({ postId, tagId: t.id }))));
    await runBatch(stmts);
    await logActivity(user, d.status === "published" && prevStatus !== "published" ? "publish" : id ? "update" : "create", "blog_post", `${id ? "Updated" : "Created"} article “${d.title}” (${d.status})`, postId);
    refreshPublic();
    return { ok: true, message: d.status === "published" ? "Article saved and published." : "Article saved.", redirectTo: id ? undefined : `/admin/blog/${postId}` };
  });
}

export async function saveBlogCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("blog", async (user) => {
    const name = String(fd.get("name") ?? "").trim();
    if (name.length < 2 || name.length > 60) return { ok: false, message: "Enter a category name (2–60 characters).", fieldErrors: { name: ["Enter a category name."] } };
    await db.insert(S.blogCategories).values({ name, slug: slugify(name) }).onConflictDoNothing({ target: S.blogCategories.slug });
    await logActivity(user, "create", "blog_category", `Added blog category “${name}”`);
    refreshPublic();
    return { ok: true, message: "Category added." };
  });
}

export async function deleteBlogCategory(id: string): Promise<ActionState> {
  return guarded("blog", async (user) => {
    await db.delete(S.blogCategories).where(eq(S.blogCategories.id, id));
    await logActivity(user, "delete", "blog_category", "Deleted a blog category", id);
    refreshPublic();
    return { ok: true, message: "Category deleted. Articles in it are now uncategorised." };
  });
}

/* ───────── Testimonials / Team / FAQs ───────── */

export async function saveTestimonial(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("testimonials", async (user) => {
    const d = testimonialSchema.parse(raw(fd));
    if (d.published && !d.approved) return { ok: false, message: "A testimonial must be approved before it can be published.", fieldErrors: { published: ["Approve it first."] } };
    const tid = id ?? crypto.randomUUID();
    if (id) await db.update(S.testimonials).set(d).where(eq(S.testimonials.id, id));
    else await db.insert(S.testimonials).values({ id: tid, ...d });
    await logActivity(user, id ? "update" : "create", "testimonial", `${id ? "Updated" : "Added"} testimonial from ${d.clientName}`, tid);
    refreshPublic();
    return { ok: true, message: "Testimonial saved.", redirectTo: id ? undefined : `/admin/testimonials/${tid}` };
  });
}

export async function saveTeamMember(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("team", async (user) => {
    const d = teamSchema.parse(raw(fd));
    const mid = id ?? crypto.randomUUID();
    const stmts: unknown[] = [];
    // Only one founder at a time.
    if (d.isFounder) stmts.push(db.update(S.teamMembers).set({ isFounder: false }).where(ne(S.teamMembers.id, mid)));
    stmts.push(id ? db.update(S.teamMembers).set(d).where(eq(S.teamMembers.id, id)) : db.insert(S.teamMembers).values({ id: mid, ...d }));
    await runBatch(stmts);
    await logActivity(user, id ? "update" : "create", "team_member", `${id ? "Updated" : "Added"} team profile for ${d.name}`, mid);
    refreshPublic();
    return { ok: true, message: "Profile saved.", redirectTo: id ? undefined : `/admin/team/${mid}` };
  });
}

export async function saveFaq(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("faqs", async (user) => {
    const d = faqSchema.parse(raw(fd));
    const fid = id ?? crypto.randomUUID();
    if (id) await db.update(S.faqs).set(d).where(eq(S.faqs.id, id));
    else await db.insert(S.faqs).values({ id: fid, ...d });
    await logActivity(user, id ? "update" : "create", "faq", `${id ? "Updated" : "Added"} FAQ “${d.question.slice(0, 60)}”`, fid);
    refreshPublic();
    return { ok: true, message: "FAQ saved.", redirectTo: id ? undefined : `/admin/faqs/${fid}` };
  });
}

/* ───────── Generic row actions (publish, delete, reorder) ───────── */

type Entity = {
  table: PgTable;
  id: PgColumn;
  title: PgColumn;
  sortOrder?: PgColumn;
  resource: Resource;
  label: string;
  publishKey?: "published";
};
const ENTITIES: Record<string, Entity> = {
  projects: { table: S.projects, id: S.projects.id, title: S.projects.title, sortOrder: S.projects.sortOrder, resource: "projects", label: "project", publishKey: "published" },
  services: { table: S.services, id: S.services.id, title: S.services.title, sortOrder: S.services.sortOrder, resource: "services", label: "service", publishKey: "published" },
  blog: { table: S.blogPosts, id: S.blogPosts.id, title: S.blogPosts.title, resource: "blog", label: "article" },
  testimonials: { table: S.testimonials, id: S.testimonials.id, title: S.testimonials.clientName, sortOrder: S.testimonials.sortOrder, resource: "testimonials", label: "testimonial", publishKey: "published" },
  team: { table: S.teamMembers, id: S.teamMembers.id, title: S.teamMembers.name, sortOrder: S.teamMembers.sortOrder, resource: "team", label: "team profile", publishKey: "published" },
  faqs: { table: S.faqs, id: S.faqs.id, title: S.faqs.question, sortOrder: S.faqs.sortOrder, resource: "faqs", label: "FAQ", publishKey: "published" },
};

async function titleOf(e: Entity, id: string) {
  const [row] = await db.select({ t: e.title }).from(e.table).where(eq(e.id, id)).limit(1);
  return row ? String(row.t) : null;
}

export async function setPublished(entity: string, id: string, value: boolean): Promise<ActionState> {
  const e = ENTITIES[entity];
  if (!e) return { ok: false, message: "Unknown item." };
  return guarded(e.resource, async (user) => {
    const title = await titleOf(e, id);
    if (!title) return { ok: false, message: "That item no longer exists." };
    if (entity === "blog") {
      await db
        .update(S.blogPosts)
        .set(value ? { status: "published", publishedAt: sql`coalesce(${S.blogPosts.publishedAt}, now())` } : { status: "draft" })
        .where(eq(S.blogPosts.id, id));
    } else if (entity === "testimonials") {
      if (value) {
        const [t] = await db.select({ approved: S.testimonials.approved }).from(S.testimonials).where(eq(S.testimonials.id, id)).limit(1);
        if (!t?.approved) return { ok: false, message: "Approve the testimonial before publishing it." };
      }
      await db.update(S.testimonials).set(value ? { published: true } : { published: false }).where(eq(S.testimonials.id, id));
    } else {
      await db.update(e.table).set({ published: value } as never).where(eq(e.id, id));
    }
    await logActivity(user, value ? "publish" : "unpublish", entity, `${value ? "Published" : "Unpublished"} ${e.label} “${title.slice(0, 80)}”`, id);
    refreshPublic();
    return { ok: true, message: value ? "Published." : "Unpublished." };
  });
}

export async function approveTestimonial(id: string, value: boolean): Promise<ActionState> {
  return guarded("testimonials", async (user) => {
    await db.update(S.testimonials).set(value ? { approved: true } : { approved: false, published: false }).where(eq(S.testimonials.id, id));
    await logActivity(user, "update", "testimonial", `${value ? "Approved" : "Unapproved"} a testimonial`, id);
    refreshPublic();
    return { ok: true, message: value ? "Approved." : "Approval removed (and unpublished)." };
  });
}

export async function deleteEntity(entity: string, id: string): Promise<ActionState> {
  const e = ENTITIES[entity];
  if (!e) return { ok: false, message: "Unknown item." };
  return guarded(e.resource, async (user) => {
    const title = await titleOf(e, id);
    if (!title) return { ok: false, message: "That item no longer exists." };
    await db.delete(e.table).where(eq(e.id, id));
    await logActivity(user, "delete", entity, `Deleted ${e.label} “${title.slice(0, 80)}”`, id);
    refreshPublic();
    return { ok: true, message: "Deleted." };
  });
}

export async function moveEntity(entity: string, id: string, direction: "up" | "down"): Promise<ActionState> {
  const e = ENTITIES[entity];
  if (!e?.sortOrder) return { ok: false, message: "This item cannot be reordered." };
  return guarded(e.resource, async (user) => {
    const rows = await db.select({ id: e.id }).from(e.table).orderBy(asc(e.sortOrder!), asc(e.id));
    const ids = rows.map((r) => String(r.id));
    const i = ids.indexOf(id);
    const j = direction === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
    [ids[i], ids[j]] = [ids[j], ids[i]];
    // Re-number sequentially so ordering is always unambiguous.
    await runBatch(ids.map((rid, n) => db.update(e.table).set({ sortOrder: n } as never).where(eq(e.id, rid))));
    await logActivity(user, "update", entity, `Reordered ${e.label}s`, id);
    refreshPublic();
    return { ok: true };
  });
}

export async function toggleFlag(entity: "projects" | "blog" | "services", id: string, flag: "featured", value: boolean): Promise<ActionState> {
  const e = ENTITIES[entity];
  return guarded(e.resource, async (user) => {
    if (entity === "projects") await db.update(S.projects).set({ featured: value }).where(eq(S.projects.id, id));
    else if (entity === "blog") await db.update(S.blogPosts).set({ featured: value }).where(eq(S.blogPosts.id, id));
    else return { ok: false, message: "Not supported." };
    await logActivity(user, "update", entity, `${value ? "Featured" : "Unfeatured"} a ${e.label}`, id);
    refreshPublic();
    return { ok: true, message: value ? "Marked as featured." : "Removed from featured." };
  });
}

