import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { sendEmail } from "@/lib/email/send";
import { escapeHtml, hashValue } from "@/lib/security";

const WINDOW_MS = 15 * 60 * 1000;
const THRESHOLD = 5;

/**
 * Counts failed sign-ins per account (hashed email) in a 15-minute window and emails the admin
 * ONCE when the threshold is reached. Uses the existing rate_limit table; never throws.
 */
export async function recordFailedLogin(email: string, ipHash: string) {
  try {
    const key = `loginfail:${hashValue(email.toLowerCase())}`;
    const now = Date.now();
    const [row] = await db.select().from(schema.rateLimit).where(eq(schema.rateLimit.key, key)).limit(1);
    let count = 1;
    if (!row) {
      await db.insert(schema.rateLimit).values({ id: randomBytes(12).toString("hex"), key, count: 1, lastRequest: now }).onConflictDoNothing();
    } else if (now - row.lastRequest > WINDOW_MS) {
      await db.update(schema.rateLimit).set({ count: 1, lastRequest: now }).where(eq(schema.rateLimit.key, key));
    } else {
      count = row.count + 1;
      await db.update(schema.rateLimit).set({ count }).where(eq(schema.rateLimit.key, key));
    }
    if (count === THRESHOLD) {
      const to = process.env.CONTACT_EMAIL;
      if (!to) return;
      const masked = email.replace(/^(.{2}).*(@.*)$/, "$1***$2");
      await sendEmail({
        to,
        subject: "[Lumivex] Repeated failed sign-in attempts",
        html: `<p>There were ${THRESHOLD} failed sign-in attempts in 15 minutes for the account <b>${escapeHtml(masked)}</b> (source fingerprint ${escapeHtml(ipHash.slice(0, 8))}).</p><p>If this was not you or your team, consider resetting that account's password and enabling two-factor authentication.</p>`,
        text: `${THRESHOLD} failed sign-in attempts in 15 minutes for ${masked}. If this was not you, reset the password and enable 2FA.`,
      });
    }
  } catch (err) {
    console.error("[security-alert] failed:", err instanceof Error ? err.message : err);
  }
}
