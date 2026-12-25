import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db } from "@/db";
import { quotations } from "@/db/schema";
import { user } from "@/db/schema/auth";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table, btnPrimary } from "@/components/admin/ui";
import { formatMoney } from "@/lib/payments/money";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Quotations" };
const tone = { draft: "gray", sent: "blue", accepted: "green", declined: "red", expired: "amber", withdrawn: "gray" } as const;

export default async function Page() {
  await requireAdminPage("billing");
  const rows = await db.select({ q: quotations, clientName: user.name, clientEmail: user.email }).from(quotations).innerJoin(user, eq(user.id, quotations.clientId)).orderBy(desc(quotations.createdAt)).limit(200);
  return (
    <>
      <PageHeader title="Quotations" description="Draft, send and track official quotations." actions={<Link href="/admin/quotations/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden /> New quotation</Link>} />
      <Table head={["Reference", "Client", "Project", "Total", "Status", "Created"]} empty={rows.length === 0 ? <EmptyRow message="No quotations yet." /> : null}>
        {rows.map(({ q, clientName, clientEmail }) => (
          <tr key={q.id}>
            <td className="px-4 py-3"><Link href={`/admin/quotations/${q.id}`} className="font-mono text-xs font-semibold text-electric-700 hover:underline">{q.reference}</Link></td>
            <td className="px-4 py-3">{clientName}<p className="text-xs text-ink-soft">{clientEmail}</p></td>
            <td className="px-4 py-3">{q.title}</td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(q.totalAmount, q.currency)}</td>
            <td className="px-4 py-3"><Badge tone={tone[q.status]}>{q.status}</Badge></td>
            <td className="px-4 py-3 text-ink-soft">{formatDate(q.createdAt)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
