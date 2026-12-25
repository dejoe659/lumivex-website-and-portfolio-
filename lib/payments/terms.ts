import { createHash } from "node:crypto";

/** Fingerprint of exactly what a client agreed to (scope + terms + amount + currency). */
export function termsHash(q: { scope: string; terms: string; totalAmount: number; currency: string }) {
  return createHash("sha256").update(JSON.stringify([q.scope, q.terms, q.totalAmount, q.currency])).digest("hex");
}
