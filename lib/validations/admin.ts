import { z } from "zod";
import { slugify, lines } from "@/lib/utils";

const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));
const optUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => !v || /^https?:\/\//i.test(v), "Enter a full URL starting with https://");
const optImage = z
  .string()
  .trim()
  .max(600)
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => !v || /^https:\/\//i.test(v), "Image URL must be https.");
const bool = z.union([z.literal("on"), z.literal("true"), z.undefined()]).transform((v) => v === "on" || v === "true");
const int = z.coerce.number().int().min(0).max(100000).default(0);
const list = z.string().optional().transform((v) => lines(v));
const slugField = z.string().trim().max(80).optional();

const withSlug = <T extends { slug?: string }>(d: T, from: string) => ({ ...d, slug: slugify(d.slug || from) });

export const projectSchema = z
  .object({
    title: text(120).min(2, "Title is required."),
    slug: slugField,
    summary: text(400).min(10, "Add a short summary (10+ characters)."),
    overview: optText(8000),
    problem: optText(8000),
    solution: optText(8000),
    features: list,
    process: optText(8000),
    challenges: optText(8000),
    outcomes: optText(8000),
    technologies: z.string().optional().transform((v) => (v ?? "").split(/[,\n]/).map((t) => t.trim()).filter(Boolean)),
    categoryId: z.string().uuid().optional().or(z.literal("")).transform((v) => v || null),
    status: z.enum(["completed", "live", "in_development", "prototype"]),
    liveUrl: optUrl,
    githubUrl: optUrl,
    coverUrl: optImage,
    coverPublicId: optText(300),
    featured: bool,
    published: bool,
    sortOrder: int,
    seoTitle: optText(70),
    seoDescription: optText(170),
    images: z.string().optional().transform((v, ctx) => {
      if (!v) return [] as { url: string; publicId: string | null; alt: string; caption: string | null }[];
      try {
        const arr = z
          .array(z.object({ url: z.string().url().startsWith("https://"), publicId: z.string().nullable().optional(), alt: z.string().max(200).default(""), caption: z.string().max(300).nullable().optional() }))
          .max(20)
          .parse(JSON.parse(v));
        return arr.map((i) => ({ url: i.url, publicId: i.publicId ?? null, alt: i.alt, caption: i.caption || null }));
      } catch {
        ctx.addIssue({ code: "custom", message: "Screenshot data is invalid." });
        return z.NEVER;
      }
    }),
  })
  .transform((d) => withSlug(d, d.title));

export const serviceSchema = z
  .object({
    title: text(120).min(2, "Title is required."),
    slug: slugField,
    summary: text(300).min(10, "Add a short description (10+ characters)."),
    description: optText(10000),
    icon: text(40).default("Code2"),
    category: optText(80),
    imageUrl: optImage,
    imagePublicId: optText(300),
    benefits: list,
    features: list,
    projectIds: z.array(z.string().uuid()).default([]),
    published: bool,
    sortOrder: int,
    seoTitle: optText(70),
    seoDescription: optText(170),
  })
  .transform((d) => withSlug(d, d.title));

export const postSchema = z
  .object({
    title: text(160).min(3, "Title is required."),
    slug: slugField,
    excerpt: text(400).min(10, "Add an excerpt (10+ characters)."),
    content: z.string().max(100000).default(""),
    coverUrl: optImage,
    coverPublicId: optText(300),
    categoryId: z.string().uuid().optional().or(z.literal("")).transform((v) => v || null),
    tags: z.string().optional().transform((v) => (v ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12)),
    authorName: text(100).min(2, "Author name is required."),
    authorTitle: optText(100),
    status: z.enum(["draft", "scheduled", "published"]),
    publishedAt: z.string().optional().transform((v) => (v ? new Date(v) : null)),
    featured: bool,
    seoTitle: optText(70),
    seoDescription: optText(170),
  })
  .transform((d) => withSlug(d, d.title))
  .superRefine((d, ctx) => {
    if (d.publishedAt && Number.isNaN(d.publishedAt.getTime())) ctx.addIssue({ code: "custom", path: ["publishedAt"], message: "Invalid date." });
    if (d.status === "scheduled" && (!d.publishedAt || d.publishedAt.getTime() <= Date.now()))
      ctx.addIssue({ code: "custom", path: ["publishedAt"], message: "Choose a future date and time to schedule." });
    if (d.status === "published" && d.content.trim().length < 20) ctx.addIssue({ code: "custom", path: ["content"], message: "Write some content before publishing." });
  });

export const testimonialSchema = z.object({
  clientName: text(120).min(2, "Client name is required."),
  organisation: optText(150),
  role: optText(120),
  quote: text(1500).min(10, "Enter the testimonial text."),
  photoUrl: optImage,
  photoPublicId: optText(300),
  approved: bool,
  published: bool,
  sortOrder: int,
});

export const teamSchema = z
  .object({
    name: text(120).min(2, "Name is required."),
    slug: slugField,
    position: text(120).min(2, "Position is required."),
    bio: optText(4000),
    photoUrl: optImage,
    photoPublicId: optText(300),
    isFounder: bool,
    education: optText(300),
    skills: list,
    interests: list,
    leadership: optText(3000),
    achievements: list,
    linkedinUrl: optUrl,
    githubUrl: optUrl,
    twitterUrl: optUrl,
    published: bool,
    sortOrder: int,
  })
  .transform((d) => withSlug(d, d.name));

export const faqSchema = z.object({
  question: text(300).min(5, "Enter the question."),
  answer: text(5000).min(5, "Enter the answer."),
  category: optText(80),
  published: bool,
  featured: bool,
  sortOrder: int,
});

export const leadUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "in_discussion", "converted", "closed"]),
  internalNotes: optText(5000),
});

export const userCreateSchema = z.object({
  name: text(100).min(2, "Name is required."),
  email: z.email("Enter a valid email."),
  role: z.enum(["super_admin", "admin", "editor"]), // staff only: clients register themselves
  password: z.string().min(12, "Password must be at least 12 characters.").max(128),
});

export const settingsSchema = z.object({
  company: z.object({
    name: text(120).min(2),
    tagline: text(160),
    description: text(1500),
    mission: text(1000),
    vision: text(1000),
    values: list,
    logoUrl: optImage.transform((v) => v ?? ""),
    foundedNote: text(300).optional().default(""),
  }),
  contact: z.object({
    email: z.email("Enter a valid contact email."),
    phone: text(30),
    whatsapp: text(30),
    location: text(160),
  }),
  social: z.object({
    linkedin: optUrl.transform((v) => v ?? ""),
    github: optUrl.transform((v) => v ?? ""),
    twitter: optUrl.transform((v) => v ?? ""),
    facebook: optUrl.transform((v) => v ?? ""),
    instagram: optUrl.transform((v) => v ?? ""),
  }),
  footer: z.object({ blurb: text(400), copyright: text(200) }),
  home: z.object({
    heroHeadline: text(120),
    heroSubtext: text(400),
    primaryCta: text(40),
    secondaryCta: text(40),
    strengths: list,
    techStack: list,
    industries: list,
  }),
  about: z.object({ story: text(6000), approach: text(4000) }),
});

export const seoSettingsSchema = z.object({
  siteTitle: text(80).min(3),
  titleTemplate: text(80).refine((v) => v.includes("%s"), "Template must contain %s."),
  description: text(200),
  keywords: text(400),
  ogImageUrl: optImage.transform((v) => v ?? ""),
  twitterHandle: text(40),
});

export const pageSeoSchema = z.object({
  seoTitle: optText(70),
  seoDescription: optText(170),
  ogImageUrl: optImage,
  canonicalUrl: optUrl,
});

export const legalPageSchema = z.object({
  title: text(120).min(2),
  content: z.string().max(60000),
  reviewed: bool,
});
