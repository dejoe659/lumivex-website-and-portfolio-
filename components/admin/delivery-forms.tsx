"use client";
import { addDeliverable, addProgressUpdate } from "@/actions/admin/delivery";
import { AdminForm, AInput, ATextarea } from "./fields";

export function ProgressForm({ projectId }: { projectId: string }) {
  return (
    <AdminForm action={addProgressUpdate.bind(null, projectId)} submitLabel="Post update" resetOnSuccess>
      <AInput name="title" label="Update title" required />
      <ATextarea name="body" label="Details" rows={3} />
      <AInput name="percentComplete" label="Percent complete (optional)" type="number" min={0} max={100} />
      <AInput name="evidenceUrl" label="Evidence link (https, optional)" hint="Screenshot, staging link or demo video of the work." />
    </AdminForm>
  );
}
export function DeliverableForm({ projectId }: { projectId: string }) {
  return (
    <AdminForm action={addDeliverable.bind(null, projectId)} submitLabel="Add deliverable" resetOnSuccess>
      <AInput name="label" label="Label" required />
      <AInput name="url" label="Download link (https)" required hint="Use a private or expiring link. Never share source repositories with write access or production credentials." />
    </AdminForm>
  );
}
