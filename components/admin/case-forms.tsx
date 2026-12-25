"use client";
import { decideCase, markCaseProcessed, openCase, voidInvoice } from "@/actions/admin/cases";
import { AdminForm, AInput, ATextarea } from "./fields";

export function OpenCaseForm({ paymentId, kind }: { paymentId: string; kind: "refund" | "dispute" }) {
  return (
    <AdminForm action={async (p, fd) => { fd.set("kind", kind); return openCase(paymentId, p, fd); }} submitLabel={kind === "refund" ? "Request refund" : "Record dispute"}>
      {kind === "refund" && <AInput name="amount" label="Refund amount (blank = full)" hint="Major units, e.g. 50000.00" />}
      <ATextarea name="reason" label="Reason" required rows={3} />
    </AdminForm>
  );
}
export function DecideForm({ caseId, approve }: { caseId: string; approve: boolean }) {
  return (
    <AdminForm action={decideCase.bind(null, caseId, approve)} submitLabel={approve ? "Approve" : "Reject"}>
      <ATextarea name="note" label="Decision note (required)" required rows={2} />
    </AdminForm>
  );
}
export function ProcessedForm({ caseId }: { caseId: string }) {
  return (
    <AdminForm action={markCaseProcessed.bind(null, caseId)} submitLabel="Mark processed">
      <AInput name="gatewayRef" label="Paystack refund reference / id" required />
    </AdminForm>
  );
}
export function VoidForm({ invoiceId }: { invoiceId: string }) {
  return (
    <AdminForm action={voidInvoice.bind(null, invoiceId)} submitLabel="Void invoice">
      <ATextarea name="reason" label="Documented reason (permanent audit record)" required rows={3} />
    </AdminForm>
  );
}
