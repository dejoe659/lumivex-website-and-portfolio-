import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { invoices, payments } from "@/db/schema";
import { user } from "@/db/schema/auth";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table } from "@/components/admin/ui";
import { formatMoney } from "@/lib/payments/money";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Payments" };
const tone = { initialized: "gray", success: "green", failed: "red", abandoned: "amber", verification_failed: "red" } as const;

export default async function Page() {
  await requireAdminPage("billing");
  const rows = await db.select({ p: payments, inv: invoices.number, client: user.name }).from(payments).innerJoin(invoices, eq(invoices.id, payments.invoiceId)).innerJoin(user, eq(user.id, payments.clientId)).orderBy(desc(payments.createdAt)).limit(200);
  return (
    <>
      <PageHeader title="Payments" description="Every transaction and its Paystack verification result. Status can only change through verification with Paystack." />
      <Table head={["Reference", "Client", "Invoice", "Amount", "Status", "Date"]} empty={rows.length === 0 ? <EmptyRow message="No payments yet." /> : null}>
        {rows.map(({ p, inv, client }) => (
          <tr key={p.id}>
            <td className="px-4 py-3"><Link href={`/admin/payments/${p.id}`} className="font-mono text-xs font-semibold text-electric-700 hover:underline">{p.reference}</Link></td>
            <td className="px-4 py-3">{client}</td>
            <td className="px-4 py-3 font-mono text-xs">{inv}</td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(p.amount, p.currency)}</td>
            <td className="px-4 py-3"><Badge tone={tone[p.status]}>{p.status.replaceAll("_", " ")}</Badge></td>
            <td className="px-4 py-3 text-ink-soft">{formatDate(p.createdAt)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
