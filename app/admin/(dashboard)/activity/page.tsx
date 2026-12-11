import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Pager, SearchBar, Table, first, parsePage } from "@/components/admin/ui";

export const metadata = { title: "Activity log" };
const PAGE = 30;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("activity");
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const action = first(sp.action);
  const where = action ? eq(schema.activityLogs.action, action) : undefined;
  const [rows, [{ n }]] = await Promise.all([
    db.select().from(schema.activityLogs).where(where).orderBy(desc(schema.activityLogs.createdAt)).limit(PAGE).offset((page - 1) * PAGE),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.activityLogs).where(where),
  ]);
  const actions = ["login", "create", "update", "delete", "publish", "unpublish"];
  return (
    <>
      <PageHeader title="Activity log" description="Who did what, and when. Passwords and session data are never recorded." />
      <SearchBar placeholder="" >
        <label className="sr-only" htmlFor="action">Action</label>
        <select id="action" name="action" defaultValue={action ?? ""} className="h-10 rounded-lg border border-line bg-white px-3 text-sm">
          <option value="">All actions</option>
          {actions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </SearchBar>
      <Table head={["When", "Who", "Action", "Details"]} empty={rows.length === 0 ? <EmptyRow message="No activity recorded yet." /> : null}>
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{r.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })}</td>
            <td className="px-4 py-3 font-medium text-ink">{r.actorName}</td>
            <td className="px-4 py-3"><Badge tone={r.action === "delete" ? "red" : r.action === "login" ? "gray" : "blue"}>{r.action}</Badge> <span className="ml-1 text-xs text-ink-soft">{r.entity}</span></td>
            <td className="px-4 py-3 text-ink-soft">{r.summary}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.max(1, Math.ceil(n / PAGE))} total={n} base={(p) => `/admin/activity?page=${p}${action ? `&action=${action}` : ""}`} />
    </>
  );
}
