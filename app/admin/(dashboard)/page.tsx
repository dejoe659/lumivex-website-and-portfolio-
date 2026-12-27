import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { BarChart3, CreditCard, Users, FileText, FolderKanban, Inbox, Layers, Mail, MessageSquareQuote, Newspaper } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { Badge, Card, PageHeader, btnOutline } from "@/components/admin/ui";
import { formatDate } from "@/lib/utils";
import { cloudinaryConfigured } from "@/lib/cloudinary/server";
import { emailConfigured } from "@/lib/email/send";

const S = schema;
const count = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireAdminPage();
  const { denied } = await searchParams;

  const n = sql<number>`count(*)::int`;
  const [projects, publishedProjects, services, posts, inquiries, unread, quotes, subscribers, recent, recentLeads] = await Promise.all([
    count(db.select({ n }).from(S.projects)),
    count(db.select({ n }).from(S.projects).where(eq(S.projects.published, true))),
    count(db.select({ n }).from(S.services)),
    count(db.select({ n }).from(S.blogPosts).where(eq(S.blogPosts.status, "published"))),
    count(db.select({ n }).from(S.inquiries)),
    count(db.select({ n }).from(S.inquiries).where(eq(S.inquiries.isRead, false))),
    count(db.select({ n }).from(S.quoteRequests)),
    count(db.select({ n }).from(S.newsletterSubscribers).where(eq(S.newsletterSubscribers.status, "active"))),
    can(user.role, "activity") ? db.select().from(S.activityLogs).orderBy(desc(S.activityLogs.createdAt)).limit(8) : Promise.resolve([]),
    can(user.role, "inquiries") ? db.select().from(S.inquiries).orderBy(desc(S.inquiries.createdAt)).limit(5) : Promise.resolve([]),
  ]);

  const billing = can(user.role, "billing")
    ? await Promise.all([
        count(db.select({ n }).from(S.user).where(eq(S.user.role, "client"))),
        count(db.select({ n }).from(S.quotations).where(eq(S.quotations.status, "sent"))),
        count(db.select({ n }).from(S.invoices).where(eq(S.invoices.status, "issued"))),
        count(db.select({ n }).from(S.payments).where(eq(S.payments.status, "verification_failed"))),
      ])
    : null;

  const stats = [
    { label: "Total projects", value: projects, Icon: FolderKanban, href: "/admin/projects", r: "projects" as const },
    { label: "Published projects", value: publishedProjects, Icon: Layers, href: "/admin/projects", r: "projects" as const },
    { label: "Services", value: services, Icon: FileText, href: "/admin/services", r: "services" as const },
    { label: "Published articles", value: posts, Icon: Newspaper, href: "/admin/blog", r: "blog" as const },
    { label: "Inquiries", value: inquiries, Icon: Inbox, href: "/admin/inquiries", r: "inquiries" as const },
    { label: "Unread inquiries", value: unread, Icon: Mail, href: "/admin/inquiries?read=unread", r: "inquiries" as const, highlight: unread > 0 },
    { label: "Quote requests", value: quotes, Icon: MessageSquareQuote, href: "/admin/quotes", r: "quotes" as const },
    { label: "Active subscribers", value: subscribers, Icon: BarChart3, href: "/admin/newsletter", r: "newsletter" as const },
  ].filter((s) => can(user.role, s.r));
  const billingStats = billing
    ? [
        { label: "Client accounts", value: billing[0], Icon: Users, href: "/admin/clients" },
        { label: "Quotations awaiting client", value: billing[1], Icon: FileText, href: "/admin/quotations" },
        { label: "Unpaid invoices", value: billing[2], Icon: CreditCard, href: "/admin/payments" },
        { label: "Payments needing review", value: billing[3], Icon: CreditCard, href: "/admin/reports", highlight: billing[3] > 0 },
      ]
    : [];

  const checks = [
    { label: "Database", ok: true, note: "Connected" },
    { label: "Cloudinary uploads", ok: cloudinaryConfigured(), note: cloudinaryConfigured() ? "Configured" : "Set CLOUDINARY_* variables" },
    { label: "Email (Resend)", ok: emailConfigured(), note: emailConfigured() ? "Configured" : "Not configured: inquiries are saved but no emails are sent" },
    { label: "Analytics (GA4)", ok: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID), note: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ? "Tracking ID set" : "Not configured" },
  ];

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="An overview of your website content and enquiries. All figures come directly from your database." />
      {denied && <p role="alert" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Your role does not have access to that section.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, Icon, href, highlight }) => (
          <li key={label}>
            <Link href={href} className="block rounded-2xl border border-line bg-white p-5 transition hover:border-electric hover:shadow-card">
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-electric" aria-hidden />
                {highlight && <Badge tone="red">Needs attention</Badge>}
              </div>
              <p className="mt-4 font-heading text-3xl font-semibold text-ink">{value}</p>
              <p className="text-sm text-ink-soft">{label}</p>
            </Link>
          </li>
        ))}
      </ul>

      {billingStats.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 font-heading text-lg font-semibold text-ink">Billing &amp; clients</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {billingStats.map(({ label, value, Icon, href, highlight }) => (
              <li key={label}>
                <Link href={href} className="block rounded-2xl border border-line bg-white p-5 transition hover:border-electric hover:shadow-card">
                  <div className="flex items-center justify-between"><Icon className="h-5 w-5 text-electric" aria-hidden />{highlight && <Badge tone="red">Needs attention</Badge>}</div>
                  <p className="mt-4 font-heading text-3xl font-semibold text-ink">{value}</p>
                  <p className="text-sm text-ink-soft">{label}</p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold text-ink">Recent inquiries</h2>
            {can(user.role, "inquiries") && <Link href="/admin/inquiries" className={`${btnOutline} !h-8 !text-xs`}>View all</Link>}
          </div>
          {recentLeads.length === 0 ? (
            <p className="mt-6 text-sm text-ink-soft">No inquiries yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentLeads.map((l) => (
                <li key={l.id}>
                  <Link href={`/admin/inquiries/${l.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-electric-600">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">{l.fullName}{!l.isRead && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-electric align-middle" aria-label="unread" />}</span>
                      <span className="block truncate text-sm text-ink-soft">{l.message}</span>
                    </span>
                    <span className="shrink-0 text-xs text-ink-soft">{formatDate(l.createdAt, { day: "numeric", month: "short" })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-heading text-lg font-semibold text-ink">System status</h2>
          <ul className="mt-4 space-y-3">
            {checks.map((s) => (
              <li key={s.label} className="flex items-start gap-3 text-sm">
                <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${s.ok ? "bg-emerald-500" : "bg-amber-500"}`} />
                <span><span className="font-medium text-ink">{s.label}</span><span className="block text-ink-soft">{s.note}</span></span>
              </li>
            ))}
          </ul>
          {can(user.role, "analytics") && <Link href="/admin/analytics" className="mt-5 inline-block text-sm font-semibold text-electric-600">Website traffic →</Link>}
        </Card>
      </div>

      {recent.length > 0 && (
        <Card className="mt-6 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold text-ink">Recent activity</h2>
            <Link href="/admin/activity" className={`${btnOutline} !h-8 !text-xs`}>Full log</Link>
          </div>
          <ul className="mt-4 divide-y divide-line text-sm">
            {recent.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span><span className="font-medium text-ink">{a.actorName}</span> <span className="text-ink-soft">{a.summary}</span></span>
                <time className="text-xs text-ink-soft" dateTime={a.createdAt.toISOString()}>{formatDate(a.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
