/* eslint-disable @next/next/no-html-link-for-pages -- CSV download route handlers, not pages */
import { and, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { Download } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Pager, SearchBar, Table, btnOutline, first, parsePage } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { deleteSubscriber, setSubscriberStatus } from "@/actions/admin/leads";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Newsletter" };
const PAGE = 25;

export default async function NewsletterAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("newsletter");
  const sp = await searchParams;
  const q = first(sp.q)?.trim().slice(0, 80);
  const status = first(sp.status);
  const page = parsePage(sp.page);
  const conds: SQL[] = [];
  if (q) conds.push(ilike(schema.newsletterSubscribers.email, `%${q.replace(/[%_\\]/g, "\\$&")}%`));
  if (status === "active" || status === "unsubscribed") conds.push(eq(schema.newsletterSubscribers.status, status));
  const where = conds.length ? and(...conds) : undefined;
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(schema.newsletterSubscribers).where(where);
  const rows = await db.select().from(schema.newsletterSubscribers).where(where).orderBy(desc(schema.newsletterSubscribers.createdAt)).limit(PAGE).offset((page - 1) * PAGE);
  const href = (p: number) => `/admin/newsletter?${new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;
  return (
    <>
      <PageHeader title="Newsletter subscribers" description="Everyone here ticked the consent box. Each welcome email contains an unsubscribe link." actions={<><a href="/admin/export/subscribers?active=1" className={btnOutline}><Download className="h-4 w-4" aria-hidden /> Export active</a><a href="/admin/export/subscribers" className={btnOutline}>Export all</a></>} />
      <SearchBar q={q} placeholder="Search email…">
        <select name="status" defaultValue={status ?? ""} aria-label="Status" className="h-10 rounded-lg border border-line bg-white px-3 text-sm">
          <option value="">All</option><option value="active">Active</option><option value="unsubscribed">Unsubscribed</option>
        </select>
      </SearchBar>
      <Table head={["Email", "Status", "Consent given", "Source", "Actions"]} empty={rows.length === 0 ? <EmptyRow message="No subscribers found." /> : null}>
        {rows.map((s) => (
          <tr key={s.id}>
            <td className="px-4 py-3 font-medium text-ink">{s.email}</td>
            <td className="px-4 py-3"><Badge tone={s.status === "active" ? "green" : "gray"}>{s.status === "active" ? "Active" : "Unsubscribed"}</Badge></td>
            <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{formatDate(s.consentAt)}</td>
            <td className="px-4 py-3 text-ink-soft">{s.consentSource}</td>
            <td className="px-4 py-3"><div className="flex gap-1.5">
              <RowAction action={setSubscriberStatus.bind(null, s.id, s.status === "active" ? "unsubscribed" : "active")}>{s.status === "active" ? "Unsubscribe" : "Reactivate"}</RowAction>
              <RowAction variant="danger" confirm={`Remove ${s.email} permanently?`} confirmLabel="Remove" action={deleteSubscriber.bind(null, s.id)}>Remove</RowAction>
            </div></td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} base={href} />
    </>
  );
}
