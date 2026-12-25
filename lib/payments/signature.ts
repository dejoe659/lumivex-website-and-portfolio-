import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack signs the RAW request body with HMAC-SHA512 using the secret key and sends the
 * hex digest in `x-paystack-signature`. Compare in constant time.
 */
export function computeSignature(rawBody: string, secret: string) {
  return createHmac("sha512", secret).update(rawBody, "utf8").digest("hex");
}

export function isValidSignature(rawBody: string, header: string | null | undefined, secret: string | undefined) {
  if (!secret || !header) return false;
  const expected = Buffer.from(computeSignature(rawBody, secret), "hex");
  let given: Buffer;
  try {
    given = Buffer.from(header.trim(), "hex");
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}
