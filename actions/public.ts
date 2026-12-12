"use server";

import { and, eq, gte, sql } from "drizzle-orm";
import { randomBytes, createHash } from "node:crypto";
import { db, hasDatabase, schema } from "@/db";
import type { ActionState } from "@/lib/action-state";
import { contactSchema, newsletterSchema, quoteSchema } from "@/lib/validations/public";
import { getClientIp, hashValue, makeReference } from "@/lib/security";
import { sendEmail, type EmailResult } from "@/lib/email/send";
import {
  inquiryConfirmation,
  inquiryNotification,
  newsletterWelcome,
  quoteConfirmation,
  quoteNotification,
} from "@/lib/email/templates";
import { getSettings } from "@/lib/data/settings";
import { getSessionUser } from "@/lib/auth/session";
import { z } from "zod";

const GENERIC_ERROR = "Something went wrong on our side. Please try again, or contact us on WhatsApp or by email.";
const MIN_FILL_MS = 2500;
const MAX_PER_HOUR = 5;

function toObject(fd: FormData) {
  return Object.fromEntries(Array.from(fd.entries()).filter(([, v]) => typeof v === "string")) as Record<string, string>;
}

function fieldErrors(err: z.ZodError) {
  return z.flattenError(err).fieldErrors as Record<string, string[]>;
}

/** Returns a message when the submission looks automated; null when it looks fine. */
function spamCheck(data: { website?: string; startedAt?: number }) {
  if (data.website) return "silent"; // honeypot filled → pretend success, store nothing
  if (data.startedAt && Date.now() - data.startedAt < MIN_FILL_MS) return "That was quick! Please review your details and submit again.";
  return null;
}

async function notificationRecipient() {
  return process.env.CONTACT_EMAIL || (await getSettings()).contact.email;
}

function emailStatusLabel(results: EmailResult[]): EmailResult {
  if (results.every((r) => r === "not_configured")) return "not_configured";
  if (results.some((r) => r === "failed")) return "failed";
  return "sent";
}

/* ───────── Contact form ───────── */

export async function submitContact(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = contactSchema.safeParse(toObject(formData));
  if (!parsed.success) {
    return { ok: false, values: toObject(formData), message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;
  const spam = spamCheck(data);
  if (spam === "silent") return { ok: true, message: "Thank you! Your message has been sent.", reference: "LVX-INQ-RECEIVED", email: "not_configured" };
  if (spam) return { ok: false, values: toObject(formData), message: spam };
  if (!hasDatabase()) return { ok: false, values: toObject(formData), message: "The contact form is temporarily unavailable. Please email or WhatsApp us directly." };

  try {
    const ipHash = hashValue(await getClientIp());
    const since = new Date(Date.now() - 60 * 60 * 1000);
    const [{ recent }] = await db
      .select({ recent: sql<number>`count(*)::int` })
      .from(schema.inquiries)
      .where(and(eq(schema.inquiries.ipHash, ipHash), gte(schema.inquiries.createdAt, since)));
    if (recent >= MAX_PER_HOUR) {
      return { ok: false, values: toObject(formData), message: "You have sent several messages recently. Please wait a while before sending another, or reach us on WhatsApp." };
    }

    // Duplicate protection: identical message from the same email within 24h returns the original reference.
    const contentHash = createHash("sha256").update(`${data.email.toLowerCase()}|${data.message.toLowerCase().replace(/\s+/g, " ")}`).digest("hex");
    const [dupe] = await db
      .select({ reference: schema.inquiries.reference })
      .from(schema.inquiries)
      .where(and(eq(schema.inquiries.contentHash, contentHash), gte(schema.inquiries.createdAt, new Date(Date.now() - 24 * 3600 * 1000))))
      .limit(1);
    if (dupe) {
      return { ok: true, message: "We already have this message. We'll be in touch soon.", reference: dupe.reference, email: "sent" };
    }

    let reference = makeReference("INQ");
    let id: string | undefined;
    for (let attempt = 0; attempt < 3 && !id; attempt++) {
      try {
        const [row] = await db
          .insert(schema.inquiries)
          .values({
            reference,
            fullName: data.fullName,
            email: data.email.toLowerCase(),
            phone: data.phone,
            organisation: data.organisation,
            service: data.service,
            budget: data.budget,
            timeline: data.timeline,
            message: data.message,
            ipHash,
            contentHash,
            userId: (await getSessionUser())?.id,
          })
          .returning({ id: schema.inquiries.id });
        id = row.id;
      } catch (err) {
        if (attempt === 2) throw err;
        reference = makeReference("INQ"); // reference collision: retry
      }
    }

    // The inquiry is saved. Email problems must never lose it or fail the request.
    const to = await notificationRecipient();
    const n = inquiryNotification({ ...data, reference });
    const c = inquiryConfirmation({ reference, fullName: data.fullName, message: data.message });
    const [r1, r2] = await Promise.all([
      sendEmail({ to, subject: n.subject, html: n.html, text: n.text, replyTo: data.email }),
      sendEmail({ to: data.email, subject: c.subject, html: c.html, text: c.text }),
    ]);
    const status = emailStatusLabel([r1, r2]);
    await db.update(schema.inquiries).set({ emailStatus: status }).where(eq(schema.inquiries.id, id!));

    return {
      ok: true,
      reference,
      email: r2,
      message:
        r2 === "sent"
          ? "Thank you! Your message has been received and a confirmation email is on its way."
          : "Thank you! Your message has been received. We could not send an automatic confirmation email, so please keep your reference number.",
    };
  } catch (err) {
    console.error("[contact] failed", err instanceof Error ? err.message : err);
    return { ok: false, values: toObject(formData), message: GENERIC_ERROR };
  }
}

/* ───────── Quote request ───────── */

export async function submitQuote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = quoteSchema.safeParse(toObject(formData));
  if (!parsed.success) {
    return { ok: false, values: toObject(formData), message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  const data = parsed.data;
  const spam = spamCheck(data);
  if (spam === "silent") return { ok: true, message: "Thank you! Your quote request has been received.", reference: "LVX-QTE-RECEIVED", email: "not_configured" };
  if (spam) return { ok: false, values: toObject(formData), message: spam };
  if (!hasDatabase()) return { ok: false, values: toObject(formData), message: "Quote requests are temporarily unavailable. Please email or WhatsApp us directly." };

  try {
    const ipHash = hashValue(await getClientIp());
    const [{ recent }] = await db
      .select({ recent: sql<number>`count(*)::int` })
      .from(schema.quoteRequests)
      .where(and(eq(schema.quoteRequests.ipHash, ipHash), gte(schema.quoteRequests.createdAt, new Date(Date.now() - 3600 * 1000))));
    if (recent >= MAX_PER_HOUR) return { ok: false, values: toObject(formData), message: "You have sent several requests recently. Please wait a while before sending another." };

    const contentHash = createHash("sha256").update(`${data.email.toLowerCase()}|${data.description.toLowerCase().replace(/\s+/g, " ")}`).digest("hex");
    const [dupe] = await db
      .select({ reference: schema.quoteRequests.reference })
      .from(schema.quoteRequests)
      .where(and(eq(schema.quoteRequests.contentHash, contentHash), gte(schema.quoteRequests.createdAt, new Date(Date.now() - 24 * 3600 * 1000))))
      .limit(1);
    if (dupe) return { ok: true, message: "We already have this request. We'll be in touch soon.", reference: dupe.reference, email: "sent" };

    let reference = makeReference("QTE");
    let id: string | undefined;
    for (let attempt = 0; attempt < 3 && !id; attempt++) {
      try {
        const [row] = await db
          .insert(schema.quoteRequests)
          .values({
            reference,
            fullName: data.fullName,
            email: data.email.toLowerCase(),
            phone: data.phone,
            organisation: data.organisation,
            serviceCategory: data.serviceCategory,
            description: data.description,
            budget: data.budget,
            timeline: data.timeline,
            ipHash,
            contentHash,
            userId: (await getSessionUser())?.id,
          })
          .returning({ id: schema.quoteRequests.id });
        id = row.id;
      } catch (err) {
        if (attempt === 2) throw err;
        reference = makeReference("QTE");
      }
    }

    const to = await notificationRecipient();
    const n = quoteNotification({ ...data, reference });
    const c = quoteConfirmation({ reference, fullName: data.fullName, serviceCategory: data.serviceCategory });
    const [r1, r2] = await Promise.all([
      sendEmail({ to, subject: n.subject, html: n.html, text: n.text, replyTo: data.email }),
      sendEmail({ to: data.email, subject: c.subject, html: c.html, text: c.text }),
    ]);
    await db.update(schema.quoteRequests).set({ emailStatus: emailStatusLabel([r1, r2]) }).where(eq(schema.quoteRequests.id, id!));

    return {
      ok: true,
      reference,
      email: r2,
      message:
        r2 === "sent"
          ? "Thank you! Your quote request has been received and a confirmation email is on its way."
          : "Thank you! Your quote request has been received. We could not send an automatic confirmation email, so please keep your reference number.",
    };
  } catch (err) {
    console.error("[quote] failed", err instanceof Error ? err.message : err);
    return { ok: false, values: toObject(formData), message: GENERIC_ERROR };
  }
}

/* ───────── Newsletter ───────── */

export async function subscribeNewsletter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = newsletterSchema.safeParse(toObject(formData));
  if (!parsed.success) {
    const fe = fieldErrors(parsed.error);
    return { ok: false, values: toObject(formData), message: fe.consent?.[0], fieldErrors: fe };
  }
  const spam = spamCheck(parsed.data);
  if (spam === "silent") return { ok: true, message: "Thank you for subscribing!" };
  if (spam) return { ok: false, values: toObject(formData), message: spam };
  if (!hasDatabase()) return { ok: false, values: toObject(formData), message: "Subscriptions are temporarily unavailable." };

  try {
    const email = parsed.data.email.toLowerCase();
    const ipHash = hashValue(await getClientIp());
    const [{ recent }] = await db
      .select({ recent: sql<number>`count(*)::int` })
      .from(schema.newsletterSubscribers)
      .where(and(eq(schema.newsletterSubscribers.ipHash, ipHash), gte(schema.newsletterSubscribers.createdAt, new Date(Date.now() - 3600 * 1000))));
    if (recent >= MAX_PER_HOUR) return { ok: false, values: toObject(formData), message: "Too many sign-ups from your connection. Please try again later." };

    const [existing] = await db.select().from(schema.newsletterSubscribers).where(eq(schema.newsletterSubscribers.email, email)).limit(1);
    if (existing?.status === "active") return { ok: true, message: "You're already subscribed. Thank you!" };

    const token = randomBytes(24).toString("base64url");
    let unsubscribeToken = token;
    if (existing) {
      // Re-subscription: fresh explicit consent.
      unsubscribeToken = existing.unsubscribeToken;
      await db
        .update(schema.newsletterSubscribers)
        .set({ status: "active", consentAt: new Date(), unsubscribedAt: null })
        .where(eq(schema.newsletterSubscribers.id, existing.id));
    } else {
      await db.insert(schema.newsletterSubscribers).values({ email, unsubscribeToken: token, ipHash });
    }

    const mail = newsletterWelcome({ unsubscribeToken });
    const result = await sendEmail({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
    return {
      ok: true,
      email: result,
      message: result === "sent" ? "Thank you for subscribing! A confirmation email is on its way." : "Thank you for subscribing!",
    };
  } catch (err) {
    console.error("[newsletter] failed", err instanceof Error ? err.message : err);
    return { ok: false, values: toObject(formData), message: GENERIC_ERROR };
  }
}

export async function unsubscribeNewsletter(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!token || !hasDatabase()) return;
  await db
    .update(schema.newsletterSubscribers)
    .set({ status: "unsubscribed", unsubscribedAt: new Date() })
    .where(eq(schema.newsletterSubscribers.unsubscribeToken, token));
}

