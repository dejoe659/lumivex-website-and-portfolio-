import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema/auth";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table } from "@/components/admin/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Clients" };

export default async function Page() {
  await requireAdminPage("billing");
  const rows = await db.select({ id: user.id, name: user.name, email: user.email, verified: user.emailVerified, active: user.active, createdAt: user.createdAt }).from(user).where(eq(user.role, "client")).orderBy(desc(user.createdAt)).limit(300);
  return (
    <>
      <PageHeader title="Clients" description="Email verification confirms control of an email address. It is not a government-ID (KYC) check." />
      <Table head={["Name", "Email", "Email verified", "Joined", ""]} empty={rows.length === 0 ? <EmptyRow message="No client accounts yet." /> : null}>
        {rows.map((c) => (
          <tr key={c.id}>
            <td className="px-4 py-3 font-medium">{c.name}</td>
            <td className="px-4 py-3">{c.email}</td>
            <td className="px-4 py-3"><Badge tone={c.verified ? "green" : "amber"}>{c.verified ? "Verified" : "Not verified"}</Badge></td>
            <td className="px-4 py-3 text-ink-soft">{formatDate(c.createdAt)}</td>
            <td className="px-4 py-3"><Link href={`/admin/clients/${c.id}`} className="text-xs font-semibold text-electric-700 hover:underline">Manage</Link> · <Link href={`/admin/quotations/new?email=${encodeURIComponent(c.email)}`} className="text-xs font-semibold text-electric-700 hover:underline">New quotation</Link></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
