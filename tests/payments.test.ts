// These are SIMULATED tests: Paystack is mocked. They exercise our own verification rules,
// not the real Paystack service. Real end-to-end checks must be done in Paystack TEST mode.
import { test } from "node:test";
import assert from "node:assert/strict";
import { splitTotal, toMinor, formatMoneyPlain } from "../lib/payments/money";
import { computeSignature, isValidSignature } from "../lib/payments/signature";
import { evaluateVerification } from "../lib/payments/evaluate";
import { makeRef } from "../lib/payments/refs";
import { termsHash } from "../lib/payments/terms";
import { can } from "../lib/auth/permissions";
import { verifyTransaction } from "../lib/payments/paystack";

const pay = { reference: "LVX-PAY-1", amount: 70_000_000, currency: "NGN", invoiceId: "inv1", clientId: "c1" };
const inv = { id: "inv1", amount: 70_000_000, currency: "NGN", clientId: "c1", status: "issued" };
const tx = (o: object = {}) => ({ status: "success", reference: "LVX-PAY-1", amount: 70_000_000, currency: "NGN", metadata: { invoice_id: "inv1", client_id: "c1" }, ...o });

test("70/20/10 split always sums to the total", () => {
  const s = splitTotal(100_000_000);
  assert.deepEqual(s, { deposit: 70_000_000, development: 20_000_000, final: 10_000_000 });
  for (const t of [101, 9_999_999, 123_456_789]) { const x = splitTotal(t); assert.equal(x.deposit + x.development + x.final, t); }
});
test("amount parsing is exact and rejects junk", () => {
  assert.equal(toMinor("1,000,000.50"), 100_000_050);
  assert.equal(toMinor("0"), null);
  assert.equal(toMinor("-5"), null);
  assert.equal(toMinor("1e9"), null);
  assert.equal(formatMoneyPlain(70_000_000, "NGN"), "NGN 700,000.00");
});
test("successful 70% payment is accepted", () => assert.equal(evaluateVerification(pay, inv, tx()).outcome, "success"));
test("failed and cancelled payments are never success", () => {
  assert.equal(evaluateVerification(pay, inv, tx({ status: "failed" })).outcome, "failed");
  assert.equal(evaluateVerification(pay, inv, tx({ status: "abandoned" })).outcome, "abandoned");
  assert.equal(evaluateVerification(pay, inv, tx({ status: "ongoing" })).outcome, "pending");
});
test("wrong amount is rejected", () => {
  assert.equal(evaluateVerification(pay, inv, tx({ amount: 1_000 })).outcome, "mismatch");
  assert.equal(evaluateVerification(pay, inv, tx({ amount: 70_000_001 })).outcome, "mismatch");
});
test("wrong currency is rejected", () => assert.equal(evaluateVerification(pay, inv, tx({ currency: "USD" })).outcome, "mismatch"));
test("reference mismatch, foreign metadata and non-payable invoice are rejected", () => {
  assert.equal(evaluateVerification(pay, inv, tx({ reference: "other" })).outcome, "mismatch");
  assert.equal(evaluateVerification(pay, inv, tx({ metadata: { invoice_id: "inv2", client_id: "c1" } })).outcome, "mismatch");
  assert.equal(evaluateVerification(pay, inv, tx({ metadata: undefined })).outcome, "mismatch");
  assert.equal(evaluateVerification(pay, { ...inv, status: "paid" }, tx()).outcome, "mismatch");
  assert.equal(evaluateVerification(pay, { ...inv, clientId: "c2" }, tx()).outcome, "mismatch");
});
test("webhook signature: valid, forged, missing, tampered body", () => {
  const body = JSON.stringify({ event: "charge.success", data: { reference: "LVX-PAY-1" } });
  const sig = computeSignature(body, "sk_test_x");
  assert.equal(isValidSignature(body, sig, "sk_test_x"), true);
  assert.equal(isValidSignature(body, computeSignature(body, "attacker"), "sk_test_x"), false);
  assert.equal(isValidSignature(body + " ", sig, "sk_test_x"), false);
  assert.equal(isValidSignature(body, null, "sk_test_x"), false);
  assert.equal(isValidSignature(body, "zz", "sk_test_x"), false);
  assert.equal(isValidSignature(body, sig, undefined), false);
});
test("references are unique and unpredictable-looking", () => {
  const set = new Set(Array.from({ length: 2000 }, () => makeRef("PAY")));
  assert.equal(set.size, 2000);
  assert.match(makeRef("INV"), /^LVX-INV-\d{6}-[A-Z2-9]{8}$/);
});
test("terms hash changes when terms or amount change", () => {
  const a = termsHash({ scope: "s", terms: "t", totalAmount: 1, currency: "NGN" });
  assert.notEqual(a, termsHash({ scope: "s", terms: "t2", totalAmount: 1, currency: "NGN" }));
  assert.notEqual(a, termsHash({ scope: "s", terms: "t", totalAmount: 2, currency: "NGN" }));
});
test("only admin and super_admin may manage billing; clients and editors may not", () => {
  assert.equal(can("super_admin", "billing"), true);
  assert.equal(can("admin", "billing"), true);
  assert.equal(can("editor", "billing"), false);
  assert.equal(can("client", "billing"), false);
});
test("Paystack client sends the secret only as a server header and surfaces gateway errors (mocked fetch)", async () => {
  const real = globalThis.fetch;
  let seen: { url: string; auth: string | null } | null = null;
  process.env.PAYSTACK_SECRET_KEY = "sk_test_mock";
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    seen = { url, auth: new Headers(init.headers).get("authorization") };
    return new Response(JSON.stringify({ status: true, data: tx() }), { status: 200 });
  }) as typeof fetch;
  const r = await verifyTransaction("LVX/PAY 1");
  assert.equal(r.status, "success");
  assert.equal(seen!.url, "https://api.paystack.co/transaction/verify/LVX%2FPAY%201");
  assert.equal(seen!.auth, "Bearer sk_test_mock");
  globalThis.fetch = (async () => new Response(JSON.stringify({ status: false, message: "Transaction reference not found" }), { status: 400 })) as typeof fetch;
  await assert.rejects(() => verifyTransaction("x"), /not found/);
  globalThis.fetch = real;
});

import { canApproveNearCompletion, canAuthorizeDelivery, canCommence, canIssueFinal, deliverablesUnlocked } from "../lib/payments/guards";
type S = "pending" | "due" | "invoiced" | "paid";
const mk = (d: S, v: S, f: S) => [
  { stage: "deposit" as const, status: d, amount: 70 },
  { stage: "development" as const, status: v, amount: 20 },
  { stage: "final" as const, status: f, amount: 10 },
];
test("no verified 70% deposit, no commencement or milestone approval", () => {
  assert.equal(canCommence({ status: "ready_to_commence", totalAmount: 100 }, mk("invoiced", "pending", "pending")).ok, false);
  assert.equal(canCommence({ status: "ready_to_commence", totalAmount: 100 }, mk("paid", "pending", "pending")).ok, true);
  assert.equal(canApproveNearCompletion({ status: "awaiting_deposit", totalAmount: 100 }, mk("invoiced", "pending", "pending")).ok, false);
});
test("20% invoice only once; 10% invoice only after the 20% is verified paid", () => {
  const p = { status: "in_progress", totalAmount: 100 };
  assert.equal(canApproveNearCompletion(p, mk("paid", "pending", "pending")).ok, true);
  assert.equal(canApproveNearCompletion(p, mk("paid", "invoiced", "pending")).ok, false);
  assert.equal(canIssueFinal(p, mk("paid", "invoiced", "pending")).ok, false);
  assert.equal(canIssueFinal(p, mk("paid", "paid", "pending")).ok, true);
  assert.equal(canIssueFinal(p, mk("paid", "paid", "invoiced")).ok, false);
});
test("final delivery is blocked without full verified payment", () => {
  const p = { status: "ready_for_delivery", totalAmount: 100 };
  assert.equal(canAuthorizeDelivery(p, mk("paid", "paid", "invoiced"), 90).ok, false);
  assert.equal(canAuthorizeDelivery(p, mk("paid", "paid", "paid"), 90).ok, false);
  assert.equal(canAuthorizeDelivery({ ...p, status: "in_progress" }, mk("paid", "paid", "paid"), 100).ok, false);
  assert.equal(canAuthorizeDelivery(p, mk("paid", "paid", "paid"), 100).ok, true);
  assert.equal(deliverablesUnlocked({ status: "delivered", totalAmount: 100 }, mk("paid", "paid", "paid"), 100), true);
  assert.equal(deliverablesUnlocked({ status: "ready_for_delivery", totalAmount: 100 }, mk("paid", "paid", "paid"), 100), false);
  assert.equal(deliverablesUnlocked({ status: "delivered", totalAmount: 100 }, mk("paid", "paid", "paid"), 70), false);
});
