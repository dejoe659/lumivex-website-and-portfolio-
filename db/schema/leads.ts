import { boolean, index, pgEnum, pgTable, text, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const leadStatus = pgEnum("lead_status", [
  "new",
  "contacted",
  "in_discussion",
  "converted",
  "closed",
]);

export const subscriberStatus = pgEnum("subscriber_status", ["active", "unsubscribed"]);

const stamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    organisation: text("organisation"),
    service: text("service"),
    budget: text("budget"),
    timeline: text("timeline"),
    message: text("message").notNull(),
    status: leadStatus("status").notNull().default("new"),
    isRead: boolean("is_read").notNull().default(false),
    internalNotes: text("internal_notes"),
    // Hashed (salted) client IP, used only for abuse throttling. Raw IPs are never stored.
    ipHash: text("ip_hash"),
    contentHash: text("content_hash"),
    emailStatus: text("email_status").notNull().default("pending"),
    // Set only when the visitor was signed in at submission time (never matched by email).
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    ...stamps,
  },
  (t) => [
    index("inquiries_user_idx").on(t.userId),
    index("inquiries_status_idx").on(t.status, t.createdAt),
    index("inquiries_read_idx").on(t.isRead),
    index("inquiries_ip_idx").on(t.ipHash, t.createdAt),
    index("inquiries_content_idx").on(t.contentHash),
  ],
);

export const quoteRequests = pgTable(
  "quote_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    organisation: text("organisation"),
    serviceCategory: text("service_category").notNull(),
    description: text("description").notNull(),
    budget: text("budget"),
    timeline: text("timeline"),
    status: leadStatus("status").notNull().default("new"),
    isRead: boolean("is_read").notNull().default(false),
    internalNotes: text("internal_notes"),
    ipHash: text("ip_hash"),
    contentHash: text("content_hash"),
    emailStatus: text("email_status").notNull().default("pending"),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    ...stamps,
  },
  (t) => [
    index("quote_requests_user_idx").on(t.userId),
    index("quote_requests_status_idx").on(t.status, t.createdAt),
    index("quote_requests_ip_idx").on(t.ipHash, t.createdAt),
    index("quote_requests_content_idx").on(t.contentHash),
  ],
);

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    status: subscriberStatus("status").notNull().default("active"),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull().defaultNow(),
    consentSource: text("consent_source").notNull().default("website"),
    unsubscribeToken: text("unsubscribe_token").notNull().unique(),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("newsletter_status_idx").on(t.status)],
);

/* ───────── Site configuration ───────── */

// Key/value store: company, contact, social, footer, seo defaults…
export const websiteSettings = pgTable("website_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// Editable pages (legal content) and per-path SEO overrides.
export const sitePages = pgTable("site_pages", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(), // "privacy-policy", "terms", "cookie-policy", or a path key like "home", "about"
  title: text("title").notNull(),
  content: text("content").notNull().default(""),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  ogImageUrl: text("og_image_url"),
  canonicalUrl: text("canonical_url"),
  reviewed: boolean("reviewed").notNull().default(false),
  ...stamps,
});

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorName: text("actor_name").notNull(),
    action: text("action").notNull(), // e.g. "login", "create", "update", "delete", "publish"
    entity: text("entity").notNull(), // e.g. "project", "blog_post"
    entityId: text("entity_id"),
    summary: text("summary").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_logs_created_idx").on(t.createdAt), index("activity_logs_actor_idx").on(t.actorId)],
);
