import Link from "next/link";
import { asc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdminPage } from "@/lib/auth/session";
import { Badge, EmptyRow, PageHeader, Table, btnOutline, btnPrimary } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { RoleSelect } from "@/components/admin/user-actions";
import { deleteUser, setUserActive } from "@/actions/admin/system";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Users" };

export default async function Page() {
  const me = await requireAdminPage("users");
  const rows = await db.select().from(schema.user).orderBy(asc(schema.user.createdAt));
  return (
    <>
      <PageHeader title="Users & roles" description="Super Admin: everything. Administrator: all content, inquiries and settings. Editor: projects, blog and media only. There is no public sign-up." actions={<Link href="/admin/users/new" className={btnPrimary}><Plus className="h-4 w-4" aria-hidden /> Add user</Link>} />
      <Table head={["Name", "Email", "Role", "Status", "Created", "Actions"]} empty={rows.length === 0 ? <EmptyRow message="No users." /> : null}>
        {rows.map((u) => (
          <tr key={u.id}>
            <td className="px-4 py-3 font-medium text-ink">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-ink-soft">(you)</span>}</td>
            <td className="px-4 py-3 text-ink-soft">{u.email}</td>
            <td className="px-4 py-3"><RoleSelect id={u.id} role={u.role} disabled={u.id === me.id} /></td>
            <td className="px-4 py-3"><Badge tone={u.active ? "green" : "red"}>{u.active ? "Active" : "Deactivated"}</Badge></td>
            <td className="px-4 py-3 text-ink-soft">{formatDate(u.createdAt)}</td>
            <td className="px-4 py-3">
              <div className="flex flex-wrap gap-1.5">
                <Link href={`/admin/users/${u.id}`} className={`${btnOutline} !h-8 !px-2.5 !text-xs`}>Reset password</Link>
                {u.id !== me.id && (
                  <>
                    <RowAction confirm={u.active ? "Deactivate this account and sign them out everywhere?" : undefined} confirmLabel="Deactivate" action={setUserActive.bind(null, u.id, !u.active)}>{u.active ? "Deactivate" : "Reactivate"}</RowAction>
                    <RowAction variant="danger" confirm="Permanently delete this account?" confirmLabel="Delete" action={deleteUser.bind(null, u.id)}>Delete</RowAction>
                  </>
                )}
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
