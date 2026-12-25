/**
 * Minimal server-side Paystack client. The secret key is read from the environment and is only
 * ever used here, on the server. Never import this from a client component.
 */
if (typeof window !== "undefined") throw new Error("paystack client must not run in the browser");

const BASE = "https://api.paystack.co";

export type PaystackVerifyData = {
  id?: number;
  status: string; // success | failed | abandoned | ongoing | pending | reversed | queued
  reference: string;
  amount: number; // minor units
  currency: string;
  channel?: string;
  paid_at?: string | null;
  gateway_response?: string;
  metadata?: unknown;
};

export class PaystackError extends Error {}

export function paystackConfigured() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new PaystackError("Payments are not configured.");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      cache: "no-store",
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
    if (!res.ok || !json?.status || !json.data) {
      throw new PaystackError(json?.message ?? `Paystack responded with ${res.status}`);
    }
    return json.data;
  } catch (err) {
    if (err instanceof PaystackError) throw err;
    throw new PaystackError("Could not reach Paystack.");
  } finally {
    clearTimeout(timer);
  }
}

export function initializeTransaction(input: {
  email: string;
  amount: number;
  currency: string;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, string>;
}) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amount,
      currency: input.currency,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
}

export function verifyTransaction(reference: string) {
  return call<PaystackVerifyData>(`/transaction/verify/${encodeURIComponent(reference)}`);
}
