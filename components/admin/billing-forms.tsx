import { quotations } from "@/db/schema";
import { saveQuotation } from "@/actions/admin/billing";
import { AdminForm, AInput, ATextarea, FormSection } from "./fields";

const DEFAULT_TERMS = `Payment: 70% deposit before development begins; 20% when the near-completion milestone is approved; 10% before final handover.
Final deliverables are released only after 100% of the project cost has been verified as paid.
Scope changes are quoted separately and require written agreement.`;

export function QuotationForm({ q, clientEmail, quoteRequestId }: { q?: typeof quotations.$inferSelect; clientEmail?: string; quoteRequestId?: string }) {
  return (
    <AdminForm action={saveQuotation.bind(null, q?.id ?? null)} cancelHref="/admin/quotations" submitLabel={q ? "Save draft" : "Create draft"}>
      <FormSection title="Quotation" description="Saved as a draft first. The client only sees it after you press Send.">
        <AInput name="clientEmail" label="Client account email" type="email" required defaultValue={clientEmail} hint="The client must already have a registered account." className="sm:col-span-2" />
        <AInput name="title" label="Project title" required defaultValue={q?.title} className="sm:col-span-2" />
        <AInput name="serviceCategory" label="Service category" defaultValue={q?.serviceCategory} />
        <AInput name="validDays" label="Valid for (days)" type="number" min={1} max={180} defaultValue={30} />
        <AInput name="amount" label="Total project cost" required defaultValue={q ? (q.totalAmount / 100).toFixed(2) : ""} hint="Major units, e.g. 1000000 or 1000000.50. Split automatically 70/20/10." />
        <AInput name="currency" label="Currency" defaultValue={q?.currency ?? "NGN"} hint="NGN (USD only if enabled)." />
        <ATextarea name="scope" label="Scope of work" required rows={8} defaultValue={q?.scope} className="sm:col-span-2" />
        <ATextarea name="terms" label="Project terms" required rows={6} defaultValue={q?.terms ?? DEFAULT_TERMS} className="sm:col-span-2" />
        <input type="hidden" name="quoteRequestId" value={q?.quoteRequestId ?? quoteRequestId ?? ""} />
      </FormSection>
    </AdminForm>
  );
}
