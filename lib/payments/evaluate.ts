import type { PaystackVerifyData } from "./paystack";

export type PaymentFacts = {
  reference: string;
  amount: number;
  currency: string;
  invoiceId: string;
  clientId: string;
};
export type InvoiceFacts = { id: string; amount: number; currency: string; clientId: string; status: string };

export type Evaluation =
  | { outcome: "success" }
  | { outcome: "failed" | "abandoned"; reason: string }
  | { outcome: "pending"; reason: string }
  | { outcome: "mismatch"; reason: string };

function metaOf(m: unknown): Record<string, unknown> {
  return m && typeof m === "object" ? (m as Record<string, unknown>) : {};
}

/**
 * Pure decision function: given what WE recorded and what PAYSTACK says, decide the outcome.
 * A payment is only "success" when every check passes.
 */
export function evaluateVerification(payment: PaymentFacts, invoice: InvoiceFacts, tx: PaystackVerifyData): Evaluation {
  if (tx.reference !== payment.reference) return { outcome: "mismatch", reason: "Reference does not match" };

  const s = tx.status;
  if (s === "failed") return { outcome: "failed", reason: tx.gateway_response ?? "Payment failed" };
  if (s === "abandoned") return { outcome: "abandoned", reason: "Payment was not completed" };
  if (s !== "success") return { outcome: "pending", reason: `Gateway status: ${s}` };

  if (invoice.id !== payment.invoiceId || invoice.clientId !== payment.clientId)
    return { outcome: "mismatch", reason: "Payment does not belong to this invoice/client" };
  if (invoice.status !== "issued") return { outcome: "mismatch", reason: `Invoice is ${invoice.status}, not payable` };
  if (!Number.isInteger(tx.amount) || tx.amount !== invoice.amount || tx.amount !== payment.amount)
    return { outcome: "mismatch", reason: `Amount mismatch (paid ${tx.amount}, expected ${invoice.amount})` };
  if (tx.currency !== invoice.currency || tx.currency !== payment.currency)
    return { outcome: "mismatch", reason: `Currency mismatch (paid ${tx.currency}, expected ${invoice.currency})` };

  const meta = metaOf(tx.metadata);
  if (meta.invoice_id !== invoice.id || meta.client_id !== invoice.clientId)
    return { outcome: "mismatch", reason: "Transaction metadata does not match the invoice" };

  return { outcome: "success" };
}
