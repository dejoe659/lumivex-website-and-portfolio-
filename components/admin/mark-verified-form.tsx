"use client";
import { markEmailVerifiedByAdmin } from "@/actions/admin/billing";
import { AdminForm, ATextarea } from "./fields";

export function MarkVerifiedForm({ clientId }: { clientId: string }) {
  return (
    <AdminForm action={markEmailVerifiedByAdmin.bind(null, clientId)} submitLabel="Mark verified">
      <ATextarea name="reason" label="Reason" required rows={3} />
    </AdminForm>
  );
}
