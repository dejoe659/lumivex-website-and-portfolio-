import { eq } from "drizzle-orm";
import { db } from "@/db";
import { paystackEvents } from "@/db/schema";
import { verifyAndApply } from "@/lib/payments/apply";
import { isValidSignature } from "@/lib/payments/signature";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HANDLED = new Set(["charge.success", "charge.failed"]);

export async function POST(req: Request) {
  // The signature is computed over the RAW body, so read it as text before any parsing.
  const raw = await req.text();
  if (raw.length > 100_000) return new Response("Payload too large", { status: 413 });

  const valid = isValidSignature(raw, req.headers.get("x-paystack-signature"), process.env.PAYSTACK_SECRET_KEY);
  if (!valid) {
    // Forged or misconfigured: reject without touching any payment data.
    console.warn("[paystack-webhook] rejected: invalid signature");
    return new Response("Invalid signature", { status: 401 });
  }

  let body: { event?: string; data?: { id?: number; reference?: string } };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const event = String(body.event ?? "");
  const reference = body.data?.reference ? String(body.data.reference) : null;
  const eventKey = `${event}:${body.data?.id ?? reference ?? "none"}`;

  // Replay / duplicate protection: the unique eventKey makes a repeated delivery a no-op.
  const inserted = await db
    .insert(paystackEvents)
    .values({ eventKey, event, reference, signatureValid: true, payload: body })
    .onConflictDoNothing()
    .returning({ id: paystackEvents.id });

  let eventId: string;
  if (inserted.length > 0) {
    eventId = inserted[0].id;
  } else {
    // Already seen. Only re-run it if the earlier attempt never reached a final outcome
    // (e.g. Paystack was briefly unreachable); settled events are ignored.
    const [prev] = await db.select({ id: paystackEvents.id, outcome: paystackEvents.outcome }).from(paystackEvents).where(eq(paystackEvents.eventKey, eventKey)).limit(1);
    if (!prev || !["pending", "error", null].includes(prev.outcome)) return Response.json({ received: true, duplicate: true });
    eventId = prev.id;
  }

  const finish = (outcome: string, detail?: string) =>
    db.update(paystackEvents).set({ outcome, detail: detail ?? null, processedAt: new Date() }).where(eq(paystackEvents.id, eventId));

  if (!HANDLED.has(event) || !reference) {
    await finish("ignored");
    return Response.json({ received: true });
  }

  try {
    // Never trust the webhook body: ask Paystack and re-check everything.
    const result = await verifyAndApply(reference, "webhook");
    await finish(result.status === "success" ? "processed" : result.status, "reason" in result ? result.reason : undefined);
    // A transient verification problem should be retried by Paystack.
    if (result.status === "pending") return new Response("Retry", { status: 503 });
    return Response.json({ received: true });
  } catch (err) {
    console.error("[paystack-webhook] processing error:", err instanceof Error ? err.message : err);
    await finish("error", "processing error");
    return new Response("Error", { status: 500 });
  }
}
