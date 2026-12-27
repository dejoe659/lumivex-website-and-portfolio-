import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clientProjects, paymentMilestones } from "@/db/schema";
import { user } from "@/db/schema/auth";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table } from "@/components/admin/ui";
import { formatMoney } from "@/lib/payments/money";

export const metadata = { title: "Client projects" };

export default async function Page() {
  await requireAdminPage("billing");
  const rows = await db.select({ p: clientProjects, client: user.name }).from(clientProjects).innerJoin(user, eq(user.id, clientProjects.clientId)).orderBy(desc(clientProjects.createdAt)).limit(200);
  const ms = await db.select({ projectId: paymentMilestones.projectId, amount: paymentMilestones.amount, status: paymentMilestones.status }).from(paymentMilestones);
  const paidOf = (id: string) => ms.filter((m) => m.projectId === id && m.status === "paid").reduce((s, m) => s + m.amount, 0);
  return (
    <>
      <PageHeader title="Client projects" description="Projects are created when a client accepts a quotation." />
      <Table head={["Reference", "Client", "Project", "Total", "Verified paid", "Status"]} empty={rows.length === 0 ? <EmptyRow message="No client projects yet." /> : null}>
        {rows.map(({ p, client }) => (
          <tr key={p.id}>
            <td className="px-4 py-3"><Link href={`/admin/client-projects/${p.id}`} className="font-mono text-xs font-semibold text-electric-700 hover:underline">{p.reference}</Link></td>
            <td className="px-4 py-3">{client}</td><td className="px-4 py-3">{p.title}</td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(p.totalAmount, p.currency)}</td>
            <td className="px-4 py-3 tabular-nums">{Math.round((paidOf(p.id) / p.totalAmount) * 100)}%</td>
            <td className="px-4 py-3"><Badge tone="blue">{p.status.replaceAll("_", " ")}</Badge></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
