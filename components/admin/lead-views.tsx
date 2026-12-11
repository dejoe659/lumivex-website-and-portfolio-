import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { Download, Mail, MessageCircle } from "lucide-react";
import { db, schema } from "@/db";
import { Badge, Card, EmptyRow, PageHeader, Pager, SearchBar, Table, btnOutline, first, parsePage } from "./ui";
import { AdminForm, ASelect, ATextarea } from "./fields";
import { MarkReadOnMount, RowAction } from "./actions";
import { deleteLead, setLeadRead, updateLead } from "@/actions/admin/leads";
import { LEAD_STATUS_LABELS, formatDate, whatsappUrl } from "@/lib/utils";

type Kind = "inquiries" | "quotes";
const PAGE = 20;
const tone = { new: "blue", contacted: "amber", in_discussion: "violet", converted: "green", closed: "gray" } as const;

function cfg(kind: Kind) {
  return kind === "inquiries"
    ? { t: schema.inquiries, title: "Inquiries", singular: "inquiry", service: schema.inquiries.service, body: schema.inquiries.message }
    : { t: schema.quoteRequests, title: "Quote requests", singular: "quote request", service: schema.quoteRequests.serviceCategory, body: schema.quoteRequests.description };
}

export async function LeadList({ kind, sp }: { kind: Kind; sp: Record<string, string | string[] | undefined> }) {
  const c = cfg(kind);
  const q = first(sp.q)?.trim().slice(0, 80);
  const status = first(sp.status);
  const read = first(sp.read);
  const page = parsePage(sp.page);

  const conds: SQL[] = [];
  if (q) {
    const term = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    conds.push(or(ilike(c.t.fullName, term), ilike(c.t.email, term), ilike(c.t.organisation, term), ilike(c.t.reference, term), ilike(c.body, term))!);
  }
  if (status && status in LEAD_STATUS_LABELS) conds.push(eq(c.t.status, status as keyof typeof LEAD_STATUS_LABELS));
  if (read === "unread") conds.push(eq(c.t.isRead, false));
  if (read === "read") conds.push(eq(c.t.isRead, true));
  const where = conds.length ? and(...conds) : undefined;

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(c.t).where(where);
  const rows = await db.select().from(c.t).where(where).orderBy(desc(c.t.createdAt)).limit(PAGE).offset((page - 1) * PAGE);
  const href = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (status) u.set("status", status);
    if (read) u.set("read", read);
    if (p > 1) u.set("page", String(p));
    return `/admin/${kind}${u.size ? `?${u}` : ""}`;
  };

  return (
    <>
      <PageHeader title={c.title} description="Submissions from the public website. Nothing is lost if email delivery fails; every submission is stored here." actions={<a href={`/admin/export/${kind}`} className={btnOutline}><Download className="h-4 w-4" aria-hidden /> Export CSV</a>} />
      <SearchBar q={q} placeholder="Search name, email, reference, message…">
        <label className="sr-only" htmlFor="f-status">Status</label>
        <select id="f-status" name="status" defaultValue={status ?? ""} className="h-10 rounded-lg border border-line bg-white px-3 text-sm">
          <option value="">All statuses</option>
          {Object.entries(LEAD_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="sr-only" htmlFor="f-read">Read state</label>
        <select id="f-read" name="read" defaultValue={read ?? ""} className="h-10 rounded-lg border border-line bg-white px-3 text-sm">
          <option value="">Read &amp; unread</option>
          <option value="unread">Unread only</option>
          <option value="read">Read only</option>
        </select>
      </SearchBar>
      <Table head={["From", "Service", "Message", "Status", "Received"]} empty={rows.length === 0 ? <EmptyRow message={q || status || read ? "Nothing matches your filters." : `No ${c.title.toLowerCase()} yet.`} /> : null}>
        {rows.map((r) => (
          <tr key={r.id} className={r.isRead ? "" : "bg-blue-50/40"}>
            <td className="px-4 py-3">
              <Link href={`/admin/${kind}/${r.id}`} className="font-medium text-ink hover:text-electric-600">
                {!r.isRead && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-electric align-middle" aria-label="Unread" />}
                {r.fullName}
              </Link>
              <p className="text-xs text-ink-soft">{r.email}</p>
              <p className="font-mono text-[0.7rem] text-mist">{r.reference}</p>
            </td>
            <td className="px-4 py-3 text-ink-soft">{(kind === "inquiries" ? (r as typeof schema.inquiries.$inferSelect).service : (r as typeof schema.quoteRequests.$inferSelect).serviceCategory) ?? "—"}</td>
            <td className="max-w-xs px-4 py-3 text-ink-soft"><p className="line-clamp-2">{kind === "inquiries" ? (r as typeof schema.inquiries.$inferSelect).message : (r as typeof schema.quoteRequests.$inferSelect).description}</p></td>
            <td className="px-4 py-3"><Badge tone={tone[r.status]}>{LEAD_STATUS_LABELS[r.status]}</Badge></td>
            <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{formatDate(r.createdAt, { day: "numeric", month: "short", year: "numeric" })}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / PAGE))} total={total} base={href} />
    </>
  );
}

export async function LeadDetail({ kind, id }: { kind: Kind; id: string }) {
  if (!z.string().uuid().safeParse(id).success) notFound();
  const c = cfg(kind);
  const [r] = (await db.select().from(c.t).where(eq(c.t.id, id)).limit(1)) as Array<typeof schema.inquiries.$inferSelect & typeof schema.quoteRequests.$inferSelect>;
  if (!r) notFound();
  const service = kind === "inquiries" ? r.service : r.serviceCategory;
  const body = kind === "inquiries" ? r.message : r.description;
  const rows: Array<[string, string | null | undefined]> = [
    ["Reference", r.reference], ["Received", formatDate(r.createdAt, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })],
    ["Email", r.email], ["Phone", r.phone], ["Organisation", r.organisation], ["Service", service], ["Budget", r.budget], ["Timeline", r.timeline],
  ];
  const emailBadge = r.emailStatus === "sent" ? <Badge tone="green">Emails sent</Badge> : r.emailStatus === "not_configured" ? <Badge tone="amber">Email not configured</Badge> : r.emailStatus === "failed" ? <Badge tone="red">Email delivery failed</Badge> : <Badge>Email pending</Badge>;

  return (
    <>
      {!r.isRead && <MarkReadOnMount action={setLeadRead.bind(null, kind, id, true)} />}
      <p className="mb-2 text-sm"><Link href={`/admin/${kind}`} className="text-electric-600 hover:underline">← Back to {c.title.toLowerCase()}</Link></p>
      <PageHeader
        title={r.fullName}
        description={`${c.singular[0].toUpperCase()}${c.singular.slice(1)} ${r.reference}`}
        actions={
          <>
            <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: your enquiry to Lumivex (${r.reference})`)}`} className={btnOutline}><Mail className="h-4 w-4" aria-hidden /> Reply by email</a>
            {r.phone && <a href={whatsappUrl(r.phone)} target="_blank" rel="noopener noreferrer" className={btnOutline}><MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp</a>}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2"><Badge tone={tone[r.status]}>{LEAD_STATUS_LABELS[r.status]}</Badge>{emailBadge}</div>
            <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {rows.filter(([, v]) => v).map(([k, v]) => (
                <div key={k}><dt className="text-xs font-semibold uppercase tracking-wider text-mist">{k}</dt><dd className="mt-0.5 break-words text-ink">{v}</dd></div>
              ))}
            </dl>
            <h2 className="mt-6 text-xs font-semibold uppercase tracking-wider text-mist">{kind === "inquiries" ? "Message" : "Project description"}</h2>
            {/* Rendered as plain text by React: user input is escaped, never injected as HTML. */}
            <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-ink">{body}</p>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-4 font-heading text-lg font-semibold text-ink">Manage</h2>
            <AdminForm action={updateLead.bind(null, kind, id)} submitLabel="Save">
              <ASelect name="status" label="Status" defaultValue={r.status} options={Object.entries(LEAD_STATUS_LABELS).map(([value, label]) => ({ value, label }))} />
              <ATextarea name="internalNotes" label="Internal notes" rows={6} defaultValue={r.internalNotes} hint="Only visible to administrators." />
            </AdminForm>
            <div className="mt-2 flex flex-wrap gap-2 border-t border-line pt-4">
              <RowAction action={setLeadRead.bind(null, kind, id, !r.isRead)}>{r.isRead ? "Mark as unread" : "Mark as read"}</RowAction>
              <RowAction variant="danger" confirm="Delete this submission permanently? This cannot be undone." confirmLabel="Delete" redirectTo={`/admin/${kind}`} action={deleteLead.bind(null, kind, id)}>Delete (spam)</RowAction>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
