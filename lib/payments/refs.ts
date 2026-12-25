import { randomBytes } from "node:crypto";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export type RefKind = "QTN" | "PRJ" | "INV" | "RCT" | "PAY";

/** Unpredictable, server-generated identifier: LVX-<KIND>-YYMMDD-XXXXXXXX (≈40 bits of randomness). */
export function makeRef(kind: RefKind) {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const suffix = Array.from(randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `LVX-${kind}-${ymd}-${suffix}`;
}
