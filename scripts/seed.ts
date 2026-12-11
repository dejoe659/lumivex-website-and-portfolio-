/**
 * Safe, idempotent seed. Only INSERTS rows that do not exist (matched by slug / unique key).
 * It never updates, truncates or drops anything, so it can be re-run on a live database.
 *
 *   npm run db:seed
 *
 * Content is deliberately factual: no invented features, outcomes, statistics, clients or screenshots.
 * Project statuses are conservative placeholders. Confirm each one in Admin → Projects.
 */
import "dotenv/config";
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import * as schema from "../db/schema";
import { BLOG_CATEGORY_NAMES, FOUNDER_DEFAULT, PROJECT_CATEGORY_NAMES } from "../lib/site-defaults";
import { LEGAL_DEFAULTS } from "../lib/legal-defaults";
import { slugify } from "../lib/utils";

config({ path: ".env.local" });
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local first.");
  process.exit(1);
}
const db = drizzle(neon(url), { schema });
const S = schema;

const SERVICES: Array<{ title: string; icon: string; category: string; summary: string; description: string; features: string[]; benefits: string[] }> = [
  { title: "Web Development", icon: "Globe", category: "Web Development", summary: "Fast, secure and maintainable websites and web applications.", description: "We design and build corporate sites, business sites, online stores and custom web applications with modern frameworks, so they load quickly, work on every device and are easy for your team to update.", features: ["Corporate websites", "Business websites", "E-commerce websites", "Web applications", "Custom websites"], benefits: ["A professional online presence", "Content you can edit without a developer", "Search-engine-friendly structure"] },
  { title: "Software Development", icon: "Code2", category: "Software Development", summary: "Custom software built around the way your organisation actually works.", description: "From internal tools to full management platforms, we build software that replaces spreadsheets and paperwork with reliable, secure workflows.", features: ["Custom software", "Business management systems", "School management platforms", "Inventory management systems", "Enterprise applications"], benefits: ["Fewer manual processes", "One source of truth for your data", "Software that fits your workflow"] },
  { title: "Artificial Intelligence Solutions", icon: "Brain", category: "AI Solutions", summary: "Practical AI that automates work and helps people decide faster.", description: "We help you identify where AI genuinely helps, then integrate it into your products and processes responsibly.", features: ["AI-powered applications", "Intelligent automation", "AI integration", "AI chatbots", "Machine learning applications"], benefits: ["Less repetitive work", "Faster answers for customers and staff", "A clear, honest view of what AI can and cannot do"] },
  { title: "UI/UX Design", icon: "PenTool", category: "Web Development", summary: "Interfaces that are clear, accessible and pleasant to use.", description: "We research how people use your product, then design interfaces and flows that are easy to learn and consistent across devices.", features: ["User interface design", "User experience design", "Wireframing", "Prototyping", "Product design"], benefits: ["Products people understand quickly", "Fewer costly changes during development", "A consistent brand experience"] },
  { title: "Mobile Application Development", icon: "Smartphone", category: "Software Development", summary: "Mobile apps for Android, iOS or both.", description: "We build mobile applications that are fast, reliable on real-world networks and aligned with your web platform.", features: ["Android applications", "iOS applications", "Cross-platform applications"], benefits: ["Reach users where they are", "One codebase where it makes sense", "Designed for variable connectivity"] },
  { title: "Educational Technology", icon: "GraduationCap", category: "Educational Technology", summary: "Digital platforms for schools, universities and learners.", description: "We build examination, learning and student-management platforms informed by hands-on experience in Computer and Robotics Education.", features: ["CBT examination platforms", "Learning management systems", "Student management platforms", "Digital learning applications"], benefits: ["Faster, fairer assessment and results", "Better access to learning resources", "Less administrative burden for staff"] },
  { title: "Digital Transformation", icon: "Workflow", category: "Business Solutions", summary: "Move manual processes onto dependable digital workflows.", description: "We map how work is done today and automate the slow, error-prone steps, introducing change at a pace your team can adopt.", features: ["Business automation", "Digital workflow systems", "Organisational digital solutions"], benefits: ["Time saved on routine tasks", "Clearer visibility of progress", "Fewer errors and lost paperwork"] },
  { title: "IT Consulting", icon: "Compass", category: "Business Solutions", summary: "Independent technical advice before you commit to a build.", description: "We review your goals and constraints and give practical recommendations on architecture, tools and priorities.", features: ["Technical consulting", "Software architecture", "Technology strategy", "Digital product planning"], benefits: ["Make technology decisions with confidence", "Avoid over-engineering and unnecessary cost", "A clear plan before development starts"] },
];

const PROJECTS: Array<{ title: string; category: string; summary: string; overview: string; tech: string[] }> = [
  { title: "EduTest CBT", category: "Educational Technology", summary: "A computer-based testing and school result management platform designed to support primary and secondary educational institutions.", overview: "EduTest CBT is a computer-based testing and school result management platform designed to support primary and secondary educational institutions.", tech: [] },
  { title: "ClearanceHub", category: "Educational Technology", summary: "A digital student clearance management system designed to simplify and organise institutional clearance processes.", overview: "ClearanceHub is a digital student clearance management system designed to simplify and organise institutional clearance processes.", tech: [] },
  { title: "DCF UNN Website", category: "Web Development", summary: "A digital platform for Dunamis Campus Fellowship, University of Nigeria, Nsukka.", overview: "A digital platform for Dunamis Campus Fellowship, University of Nigeria, Nsukka.", tech: [] },
  { title: "CRE Learning Hub", category: "Educational Technology", summary: "A digital learning platform designed to improve access to Computer and Robotics Education learning resources.", overview: "CRE Learning Hub is a digital learning platform designed to improve access to Computer and Robotics Education learning resources.", tech: [] },
  { title: "Campus Food Ordering Platform", category: "Business Solutions", summary: "A digital platform designed to simplify food ordering and vendor services within a university environment.", overview: "A digital platform designed to simplify food ordering and vendor services within a university environment.", tech: [] },
  { title: "SellPilot", category: "Business Solutions", summary: "A digital business and selling platform designed to support online business operations.", overview: "SellPilot is a digital business and selling platform designed to support online business operations.", tech: [] },
  { title: "Lumivex Corporate Website", category: "Web Development", summary: "The official corporate website of Lumivex Digital Solutions Ltd.", overview: "The official corporate website of Lumivex Digital Solutions Ltd.", tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "PostgreSQL", "Drizzle ORM", "Better Auth"] },
];

const FAQS: Array<[string, string, string]> = [
  ["Services", "What services does Lumivex offer?", "We offer web development, custom software development, AI solutions, UI/UX design, mobile app development, educational technology, digital transformation and IT consulting. See the Services page for details."],
  ["Project development", "How does a project work from start to finish?", "Every project follows the same stages: discovery, planning and strategy, UI/UX design, development, testing and quality assurance, deployment, then maintenance and support. The Process page explains each stage."],
  ["Payments", "How do payment arrangements work?", "Payment terms depend on the scope of the project and are agreed in writing before work begins, typically tied to milestones. We do not publish fixed prices because every project differs. Request a quote and we will respond with a proposal."],
  ["Timelines", "How long will my project take?", "It depends on scope and complexity. After discovery we give a realistic timeline with milestones. If you have a deadline, tell us early so we can plan around it."],
  ["Maintenance", "Do you provide maintenance after launch?", "Yes. We offer ongoing maintenance and support, including fixes, updates and improvements. The arrangement is agreed with you before launch."],
  ["Websites", "Can I update my website content myself?", "Yes. Where it makes sense we build an admin dashboard so your team can update pages, images and other content without a developer."],
  ["Custom software", "Can you build software specific to my organisation?", "Yes. We build custom software, from management systems to internal tools, around your own processes instead of forcing you into a generic product."],
  ["AI integration", "Can you add AI to an existing product?", "Often, yes. We first check whether AI will genuinely help and what data and safeguards it needs, then integrate it in a way that can be monitored and improved."],
  ["Support", "How can I get support or ask a question?", "Use the contact form, email us, or message us on WhatsApp. Our details are on the Contact page."],
];

async function main() {
  const counts: Record<string, number> = {};
  const bump = (k: string, n = 1) => (counts[k] = (counts[k] ?? 0) + n);

  // Categories
  for (const [i, name] of PROJECT_CATEGORY_NAMES.entries()) {
    const r = await db.insert(S.projectCategories).values({ name, slug: slugify(name), sortOrder: i }).onConflictDoNothing().returning({ id: S.projectCategories.id });
    bump("projectCategories", r.length);
  }
  for (const [i, name] of BLOG_CATEGORY_NAMES.entries()) {
    const r = await db.insert(S.blogCategories).values({ name, slug: slugify(name), sortOrder: i }).onConflictDoNothing().returning({ id: S.blogCategories.id });
    bump("blogCategories", r.length);
  }

  // Services (+ features only for newly inserted services)
  for (const [i, s] of SERVICES.entries()) {
    const [row] = await db.insert(S.services).values({ slug: slugify(s.title), title: s.title, summary: s.summary, description: s.description, icon: s.icon, category: s.category, benefits: s.benefits, published: true, sortOrder: i }).onConflictDoNothing().returning({ id: S.services.id });
    if (!row) continue;
    bump("services");
    await db.insert(S.serviceFeatures).values(s.features.map((text, n) => ({ serviceId: row.id, text, sortOrder: n })));
  }

  // Projects. Statuses are conservative; no URLs, screenshots, features or outcomes are invented.
  const cats = await db.select().from(S.projectCategories);
  for (const [i, p] of PROJECTS.entries()) {
    const cat = cats.find((c) => c.name === p.category);
    const r = await db.insert(S.projects).values({ slug: slugify(p.title), title: p.title, summary: p.summary, overview: p.overview, technologies: p.tech, categoryId: cat?.id, status: "in_development", featured: i < 3, published: true, sortOrder: i }).onConflictDoNothing().returning({ id: S.projects.id });
    bump("projects", r.length);
  }

  // FAQs (skip entirely if any exist, so edits and deletions are respected)
  const existingFaqs = await db.select({ id: S.faqs.id }).from(S.faqs).limit(1);
  if (existingFaqs.length === 0) {
    await db.insert(S.faqs).values(FAQS.map(([category, question, answer], n) => ({ category, question, answer, sortOrder: n, published: true, featured: n < 5 })));
    bump("faqs", FAQS.length);
  }

  // Legal drafts (never overwrite an existing page)
  for (const [slug, p] of Object.entries(LEGAL_DEFAULTS)) {
    const r = await db.insert(S.sitePages).values({ slug, title: p.title, content: p.content, reviewed: false }).onConflictDoNothing().returning({ id: S.sitePages.id });
    bump("legalPages", r.length);
  }

  // Founder profile (only if no founder exists). No photo or achievements are invented.
  const founder = await db.select({ id: S.teamMembers.id }).from(S.teamMembers).where(eq(S.teamMembers.isFounder, true)).limit(1);
  if (founder.length === 0) {
    await db.insert(S.teamMembers).values({ slug: slugify(FOUNDER_DEFAULT.name), name: FOUNDER_DEFAULT.name, position: FOUNDER_DEFAULT.position, education: FOUNDER_DEFAULT.education, interests: FOUNDER_DEFAULT.interests, linkedinUrl: "https://linkedin.com/in/joshua-eze-96a647288", githubUrl: "https://github.com/dejoe659", isFounder: true, published: true }).onConflictDoNothing();
    bump("founder");
  }

  console.log("Seed complete. Rows inserted:", counts);
  console.log("Next: confirm each project's status and add screenshots, URLs and case-study details in Admin → Projects.");
}

main().catch((e) => {
  console.error("Seed failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
