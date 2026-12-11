import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const projectStatus = pgEnum("project_status", [
  "completed",
  "live",
  "in_development",
  "prototype",
]);
export const postStatus = pgEnum("post_status", ["draft", "scheduled", "published"]);

/* ───────── Media ───────── */

export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    url: text("url").notNull(),
    publicId: text("public_id").notNull().unique(),
    format: text("format"),
    width: integer("width"),
    height: integer("height"),
    bytes: integer("bytes"),
    alt: text("alt"),
    folder: text("folder"),
    uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_created_idx").on(t.createdAt)],
);

/* ───────── Projects ───────── */

export const projectCategories = pgTable("project_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    overview: text("overview"),
    problem: text("problem"),
    solution: text("solution"),
    features: text("features").array().notNull().default([]),
    process: text("process"),
    challenges: text("challenges"),
    outcomes: text("outcomes"),
    technologies: text("technologies").array().notNull().default([]),
    categoryId: uuid("category_id").references(() => projectCategories.id, {
      onDelete: "set null",
    }),
    status: projectStatus("status").notNull().default("in_development"),
    liveUrl: text("live_url"),
    githubUrl: text("github_url"),
    coverUrl: text("cover_url"),
    coverPublicId: text("cover_public_id"),
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ...timestamps,
  },
  (t) => [
    index("projects_published_idx").on(t.published, t.sortOrder),
    index("projects_category_idx").on(t.categoryId),
  ],
);

export const projectImages = pgTable(
  "project_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    publicId: text("public_id"),
    alt: text("alt").notNull().default(""),
    caption: text("caption"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("project_images_project_idx").on(t.projectId, t.sortOrder)],
);

/* ───────── Services ───────── */

export const services = pgTable(
  "services",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    description: text("description"),
    icon: text("icon").notNull().default("Code2"),
    category: text("category"),
    imageUrl: text("image_url"),
    imagePublicId: text("image_public_id"),
    benefits: text("benefits").array().notNull().default([]),
    published: boolean("published").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ...timestamps,
  },
  (t) => [index("services_published_idx").on(t.published, t.sortOrder)],
);

export const serviceFeatures = pgTable(
  "service_features",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("service_features_service_idx").on(t.serviceId, t.sortOrder)],
);

// Related projects for a service (many-to-many).
export const serviceProjects = pgTable(
  "service_projects",
  {
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.serviceId, t.projectId] })],
);

/* ───────── Blog ───────── */

export const blogCategories = pgTable("blog_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const blogTags = pgTable("blog_tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    content: text("content").notNull().default(""),
    coverUrl: text("cover_url"),
    coverPublicId: text("cover_public_id"),
    categoryId: uuid("category_id").references(() => blogCategories.id, {
      onDelete: "set null",
    }),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    authorTitle: text("author_title"),
    status: postStatus("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    featured: boolean("featured").notNull().default(false),
    readingMinutes: integer("reading_minutes").notNull().default(1),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ...timestamps,
  },
  (t) => [
    index("blog_posts_status_idx").on(t.status, t.publishedAt),
    index("blog_posts_category_idx").on(t.categoryId),
  ],
);

export const blogPostTags = pgTable(
  "blog_post_tags",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => blogPosts.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => blogTags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] }), index("blog_post_tags_tag_idx").on(t.tagId)],
);

/* ───────── Testimonials, team, FAQ ───────── */

export const testimonials = pgTable(
  "testimonials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientName: text("client_name").notNull(),
    organisation: text("organisation"),
    role: text("role"),
    quote: text("quote").notNull(),
    photoUrl: text("photo_url"),
    photoPublicId: text("photo_public_id"),
    approved: boolean("approved").notNull().default(false),
    published: boolean("published").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("testimonials_public_idx").on(t.approved, t.published)],
);

export const teamMembers = pgTable(
  "team_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    position: text("position").notNull(),
    bio: text("bio"),
    photoUrl: text("photo_url"),
    photoPublicId: text("photo_public_id"),
    isFounder: boolean("is_founder").notNull().default(false),
    education: text("education"),
    skills: text("skills").array().notNull().default([]),
    interests: text("interests").array().notNull().default([]),
    leadership: text("leadership"),
    achievements: text("achievements").array().notNull().default([]),
    linkedinUrl: text("linkedin_url"),
    githubUrl: text("github_url"),
    twitterUrl: text("twitter_url"),
    published: boolean("published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("team_members_published_idx").on(t.published, t.sortOrder)],
);

export const faqs = pgTable(
  "faqs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    category: text("category"),
    published: boolean("published").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("faqs_published_idx").on(t.published, t.sortOrder)],
);

/* ───────── Relations ───────── */

export const projectRelations = relations(projects, ({ one, many }) => ({
  category: one(projectCategories, {
    fields: [projects.categoryId],
    references: [projectCategories.id],
  }),
  images: many(projectImages),
  services: many(serviceProjects),
}));
export const projectCategoryRelations = relations(projectCategories, ({ many }) => ({
  projects: many(projects),
}));
export const projectImageRelations = relations(projectImages, ({ one }) => ({
  project: one(projects, { fields: [projectImages.projectId], references: [projects.id] }),
}));
export const serviceRelations = relations(services, ({ many }) => ({
  features: many(serviceFeatures),
  projects: many(serviceProjects),
}));
export const serviceFeatureRelations = relations(serviceFeatures, ({ one }) => ({
  service: one(services, { fields: [serviceFeatures.serviceId], references: [services.id] }),
}));
export const serviceProjectRelations = relations(serviceProjects, ({ one }) => ({
  service: one(services, { fields: [serviceProjects.serviceId], references: [services.id] }),
  project: one(projects, { fields: [serviceProjects.projectId], references: [projects.id] }),
}));
export const blogPostRelations = relations(blogPosts, ({ one, many }) => ({
  category: one(blogCategories, {
    fields: [blogPosts.categoryId],
    references: [blogCategories.id],
  }),
  tags: many(blogPostTags),
}));
export const blogCategoryRelations = relations(blogCategories, ({ many }) => ({
  posts: many(blogPosts),
}));
export const blogPostTagRelations = relations(blogPostTags, ({ one }) => ({
  post: one(blogPosts, { fields: [blogPostTags.postId], references: [blogPosts.id] }),
  tag: one(blogTags, { fields: [blogPostTags.tagId], references: [blogTags.id] }),
}));
export const blogTagRelations = relations(blogTags, ({ many }) => ({
  posts: many(blogPostTags),
}));

export { uniqueIndex };
