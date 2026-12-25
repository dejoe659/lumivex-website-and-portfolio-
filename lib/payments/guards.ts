/**
 * Pure business-rule guards for the three-stage payment flow. Every code path that issues an
 * invoice or releases a deliverable must pass through one of these.
 */
export type MilestoneLite = { stage: "deposit" | "development" | "final"; status: "pending" | "due" | "invoiced" | "paid"; amount: number };
export type ProjectLite = { status: string; totalAmount: number };

const m = (ms: MilestoneLite[], s: MilestoneLite["stage"]) => ms.find((x) => x.stage === s);
export type Check = { ok: true } | { ok: false; reason: string };
const no = (reason: string): Check => ({ ok: false, reason });

export function canCommence(p: ProjectLite, ms: MilestoneLite[]): Check {
  if (m(ms, "deposit")?.status !== "paid") return no("The 70% deposit has not been verified as paid.");
  if (p.status !== "ready_to_commence") return no("Project is not ready to commence.");
  return { ok: true };
}

/** Admin approves the near-completion milestone -> 20% invoice may be issued. */
export function canApproveNearCompletion(p: ProjectLite, ms: MilestoneLite[]): Check {
  if (m(ms, "deposit")?.status !== "paid") return no("The 70% deposit has not been verified as paid.");
  if (p.status !== "in_progress") return no("Project must be in progress.");
  if (m(ms, "development")?.status !== "pending") return no("The 20% milestone has already been approved.");
  return { ok: true };
}

/** Final review reached -> 10% invoice may be issued. Requires the 20% to be verified paid. */
export function canIssueFinal(p: ProjectLite, ms: MilestoneLite[]): Check {
  if (m(ms, "development")?.status !== "paid") return no("The 20% milestone payment has not been verified as paid.");
  if (p.status !== "in_progress") return no("Project must be in progress.");
  if (m(ms, "final")?.status !== "pending") return no("The final invoice has already been issued.");
  return { ok: true };
}

/** Delivery needs EVERY milestone paid and verified totals equal to the project cost. */
export function canAuthorizeDelivery(p: ProjectLite, ms: MilestoneLite[], verifiedPaidTotal: number): Check {
  if (ms.length !== 3 || ms.some((x) => x.status !== "paid")) return no("Not all three payments are verified as paid.");
  if (verifiedPaidTotal !== p.totalAmount) return no("Verified payments do not add up to the full project cost.");
  if (p.status !== "ready_for_delivery") return no("Project is not ready for delivery.");
  return { ok: true };
}

export function deliverablesUnlocked(p: ProjectLite, ms: MilestoneLite[], verifiedPaidTotal: number) {
  return p.status === "delivered" && ms.length === 3 && ms.every((x) => x.status === "paid") && verifiedPaidTotal === p.totalAmount;
}
