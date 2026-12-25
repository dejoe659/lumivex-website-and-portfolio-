import { sql } from "drizzle-orm";
import { bigint, boolean, check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { quoteRequests } from "./leads";

/**
 * Client payment portal. All money is stored as an integer number of the currency's minor unit
 * (kobo for NGN, cents for USD). Floating point is never used for amounts.
 */

export const quotationStatus = pgEnum("quotation_status", ["draft", "sent", "accepted", "declined", "expired", "withdrawn"]);

export const clientProjectStatus = pgEnum("client_project_status", [
  "awaiting_deposit",
  "ready_to_commence",
  "in_progress",
  "near_completion_review",
  "awaiting_second_payment",
  "final_review",
  "awaiting_final_payment",
  "ready_for_delivery",
  "delivered",
  "cancelled",
]);

export const milestoneStage = pgEnum("milestone_stage", ["deposit", "development", "final"]);
// pending: not yet reachable · due: an invoice may now be issued · invoiced · paid (only ever set by verified payment)
export const milestoneStatus = pgEnum("milestone_status", ["pending", "due", "invoiced", "paid"]);
export const invoiceStatus = pgEnum("invoice_status", ["issued", "paid", "void"]);
export const paymentStatus = pgEnum("payment_status", ["initialized", "success", "failed", "abandoned", "verification_failed"]);

const stamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
};
const money = (name: string) => bigint(name, { mode: "number" });

export const quotations = pgTable(
  "quotations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    quoteRequestId: uuid("quote_request_id").references(() => quoteRequests.id, { onDelete: "set null" }),
    clientId: text("client_id").notNull().references(() => user.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    serviceCategory: text("service_category"),
    scope: text("scope").notNull(),
    terms: text("terms").notNull(),
    totalAmount: money("total_amount").notNull(),
    currency: text("currency").notNull().default("NGN"),
    status: quotationStatus("status").notNull().default("draft"),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    // Hash of exactly what the client agreed to (scope + terms + amount + currency).
    acceptedTermsHash: text("accepted_terms_hash"),
    acceptedIpHash: text("accepted_ip_hash"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    ...stamps,
  },
  (t) => [
    index("quotations_client_idx").on(t.clientId, t.createdAt),
    index("quotations_status_idx").on(t.status),
    check("quotations_amount_positive", sql`${t.totalAmount} > 0`),
    check("quotations_currency", sql`${t.currency} in ('NGN','USD')`),
  ],
);

export const clientProjects = pgTable(
  "client_projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    clientId: text("client_id").notNull().references(() => user.id, { onDelete: "restrict" }),
    quotationId: uuid("quotation_id").notNull().unique().references(() => quotations.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    status: clientProjectStatus("status").notNull().default("awaiting_deposit"),
    totalAmount: money("total_amount").notNull(),
    currency: text("currency").notNull(),
    commencedAt: timestamp("commenced_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...stamps,
  },
  (t) => [index("client_projects_client_idx").on(t.clientId), check("client_projects_amount_positive", sql`${t.totalAmount} > 0`)],
);

export const paymentMilestones = pgTable(
  "payment_milestones",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => clientProjects.id, { onDelete: "restrict" }),
    stage: milestoneStage("stage").notNull(),
    percent: integer("percent").notNull(),
    amount: money("amount").notNull(),
    status: milestoneStatus("status").notNull().default("pending"),
    // Admin approval required before the 20% (development) and 10% (final) invoices can be issued.
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedBy: text("approved_by").references(() => user.id, { onDelete: "set null" }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    ...stamps,
  },
  (t) => [
    uniqueIndex("payment_milestones_project_stage_uq").on(t.projectId, t.stage),
    check("payment_milestones_amount_positive", sql`${t.amount} > 0`),
    check("payment_milestones_percent", sql`${t.percent} between 1 and 100`),
  ],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: text("number").notNull().unique(),
    projectId: uuid("project_id").notNull().references(() => clientProjects.id, { onDelete: "restrict" }),
    // One invoice per milestone, enforced by the database.
    milestoneId: uuid("milestone_id").notNull().unique().references(() => paymentMilestones.id, { onDelete: "restrict" }),
    clientId: text("client_id").notNull().references(() => user.id, { onDelete: "restrict" }),
    description: text("description").notNull(),
    amount: money("amount").notNull(),
    currency: text("currency").notNull(),
    status: invoiceStatus("status").notNull().default("issued"),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    ...stamps,
  },
  (t) => [index("invoices_client_idx").on(t.clientId, t.issuedAt), check("invoices_amount_positive", sql`${t.amount} > 0`)],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Generated on the server and sent to Paystack as the transaction reference.
    reference: text("reference").notNull().unique(),
    invoiceId: uuid("invoice_id").notNull().references(() => invoices.id, { onDelete: "restrict" }),
    milestoneId: uuid("milestone_id").notNull().references(() => paymentMilestones.id, { onDelete: "restrict" }),
    projectId: uuid("project_id").notNull().references(() => clientProjects.id, { onDelete: "restrict" }),
    clientId: text("client_id").notNull().references(() => user.id, { onDelete: "restrict" }),
    amount: money("amount").notNull(), // what we asked Paystack to charge
    currency: text("currency").notNull(),
    status: paymentStatus("status").notNull().default("initialized"),
    authorizationUrl: text("authorization_url"),
    // Filled only from Paystack's own verification response.
    gatewayTransactionId: text("gateway_transaction_id"),
    gatewayStatus: text("gateway_status"),
    channel: text("channel"),
    verifiedAmount: money("verified_amount"),
    verifiedCurrency: text("verified_currency"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    failureReason: text("failure_reason"),
    verificationAttempts: integer("verification_attempts").notNull().default(0),
    ...stamps,
  },
  (t) => [
    index("payments_invoice_idx").on(t.invoiceId),
    index("payments_client_idx").on(t.clientId, t.createdAt),
    // At most ONE successful payment per invoice, enforced by the database (blocks double-crediting).
    uniqueIndex("payments_one_success_per_invoice").on(t.invoiceId).where(sql`${t.status} = 'success'`),
    check("payments_amount_positive", sql`${t.amount} > 0`),
  ],
);

export const paystackEvents = pgTable(
  "paystack_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // event + gateway id/reference. A repeated delivery of the same event hits this unique key.
    eventKey: text("event_key").notNull().unique(),
    event: text("event").notNull(),
    reference: text("reference"),
    signatureValid: boolean("signature_valid").notNull(),
    payload: jsonb("payload"),
    outcome: text("outcome"), // processed | duplicate | ignored | verification_failed | error
    detail: text("detail"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [index("paystack_events_reference_idx").on(t.reference), index("paystack_events_received_idx").on(t.receivedAt)],
);

export const receipts = pgTable(
  "receipts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: text("number").notNull().unique(),
    // One receipt per verified payment. Receipts exist only for verified transactions.
    paymentId: uuid("payment_id").notNull().unique().references(() => payments.id, { onDelete: "restrict" }),
    invoiceId: uuid("invoice_id").notNull().references(() => invoices.id, { onDelete: "restrict" }),
    clientId: text("client_id").notNull().references(() => user.id, { onDelete: "restrict" }),
    amount: money("amount").notNull(),
    currency: text("currency").notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("receipts_client_idx").on(t.clientId)],
);

/** Append-only financial audit trail. A database trigger rejects UPDATE and DELETE. */
export const financialAudit = pgTable(
  "financial_audit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Optional natural key making a record idempotent (e.g. "payment_verified:<reference>").
    auditKey: text("audit_key").unique(),
    actorId: text("actor_id"),
    actorName: text("actor_name").notNull(),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("financial_audit_entity_idx").on(t.entity, t.entityId), index("financial_audit_created_idx").on(t.createdAt)],
);

/** Developer/admin progress notes shown on the client's project timeline. */
export const progressUpdates = pgTable(
  "progress_updates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => clientProjects.id, { onDelete: "restrict" }),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    body: text("body"),
    percentComplete: integer("percent_complete"),
    evidenceUrl: text("evidence_url"),
    visibleToClient: boolean("visible_to_client").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("progress_updates_project_idx").on(t.projectId, t.createdAt), check("progress_percent_range", sql`${t.percentComplete} is null or ${t.percentComplete} between 0 and 100`)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

/** Delivered files/links. Only released to the client after delivery is authorised and 100% is verified paid. */
export const deliverables = pgTable(
  "deliverables",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => clientProjects.id, { onDelete: "restrict" }),
    label: text("label").notNull(),
    url: text("url").notNull(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("deliverables_project_idx").on(t.projectId)],
);

export const caseKind = pgEnum("payment_case_kind", ["refund", "dispute"]);
export const caseStatus = pgEnum("payment_case_status", ["requested", "approved", "rejected", "processed"]);

/** Refund requests and customer disputes. Approval needs a Super Admin who is not the requester. */
export const paymentCases = pgTable(
  "payment_cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: caseKind("kind").notNull(),
    paymentId: uuid("payment_id").notNull().references(() => payments.id, { onDelete: "restrict" }),
    amount: money("amount"),
    reason: text("reason").notNull(),
    status: caseStatus("status").notNull().default("requested"),
    requestedBy: text("requested_by").references(() => user.id, { onDelete: "set null" }),
    decidedBy: text("decided_by").references(() => user.id, { onDelete: "set null" }),
    decisionNote: text("decision_note"),
    // Paystack's refund id/reference once the refund was executed in the Paystack dashboard.
    gatewayRefundRef: text("gateway_refund_ref"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [index("payment_cases_payment_idx").on(t.paymentId), index("payment_cases_status_idx").on(t.status), check("payment_cases_amount", sql`${t.amount} is null or ${t.amount} > 0`)],
);
