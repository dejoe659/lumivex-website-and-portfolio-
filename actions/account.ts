"use server";

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { db, hasDatabase, schema } from "@/db";
import type { ActionState } from "@/lib/action-state";
import { registerSchema } from "@/lib/validations/public";
import { escapeHtml, getClientIp, hashValue } from "@/lib/security";
import { sendEmail } from "@/lib/email/send";
import { runBatch } from "@/lib/db-helpers";
import { getAuth } from "@/lib/auth/auth";

const MIN_FILL_MS = 2500;
const MAX_PER_HOUR = 5;

/** Simple fixed-window limiter stored in Better Auth's rate_limit table (no new table needed). */
async function tooManyRegistrations(ipHash: string) {
  const key = `register:${ipHash}`;
  const now = Date.now();
  const [row] = await db.select().from(schema.rateLimit).where(eq(schema.rateLimit.key, key)).limit(1);
  if (!row) {
    await db.insert(schema.rateLimit).values({ id: randomBytes(12).toString("hex"), key, count: 1, lastRequest: now }).onConflictDoNothing();
    return false;
  }
  if (now - row.lastRequest > 60 * 60 * 1000) {
    await db.update(schema.rateLimit).set({ count: 1, lastRequest: now }).where(eq(schema.rateLimit.key, key));
    return false;
  }
  if (row.count >= MAX_PER_HOUR) return true;
  await db.update(schema.rateLimit).set({ count: row.count + 1 }).where(eq(schema.rateLimit.key, key));
  return false;
}

/**
 * Public sign-up for CLIENT accounts only. The role is fixed here on the server, so no request can ever
 * create an administrator. The browser signs in afterwards through Better Auth (which is rate limited).
 */
export async function registerClient(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const raw = Object.fromEntries(Array.from(fd.entries()).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const keep = { name: raw.name ?? "", email: raw.email ?? "" }; // never echo passwords
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, values: keep, message: "Please correct the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  }
  const d = parsed.data;
  if (d.website) return { ok: true, message: "Account created." }; // honeypot: pretend success, create nothing
  if (d.startedAt && Date.now() - d.startedAt < MIN_FILL_MS) return { ok: false, values: keep, message: "That was quick! Please review your details and submit again." };
  if (!hasDatabase() || !process.env.BETTER_AUTH_SECRET) return { ok: false, values: keep, message: "Accounts are temporarily unavailable. Please try again later." };

  try {
    if (await tooManyRegistrations(hashValue(await getClientIp()))) {
      return { ok: false, values: keep, message: "Too many sign-up attempts. Please try again later." };
    }
    const email = d.email.toLowerCase();
    const [exists] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email)).limit(1);
    if (exists) return { ok: false, values: keep, message: "An account with this email already exists. Try signing in instead.", fieldErrors: { email: ["This email is already registered."] } };

    const id = randomBytes(16).toString("hex");
    const hash = await hashPassword(d.password);
    await runBatch([
      db.insert(schema.user).values({ id, name: d.name, email, emailVerified: false, role: "client", active: true }),
      db.insert(schema.account).values({ id: randomBytes(16).toString("hex"), accountId: id, providerId: "credential", userId: id, password: hash }),
      db.insert(schema.profiles).values({ userId: id, displayName: d.name }),
    ]);
    if (process.env.CONTACT_EMAIL) {
      await sendEmail({ to: process.env.CONTACT_EMAIL, subject: "[Lumivex] New client account", html: `<p>New client registered: <b>${escapeHtml(d.name)}</b> (${escapeHtml(email)}).</p>`, text: `New client registered: ${d.name} (${email})` });
    }
    // Best effort: the account exists even if the email cannot be delivered; they can resend from /account.
    try {
      await getAuth().api.sendVerificationEmail({ body: { email, callbackURL: "/account?verified=1" } });
    } catch (err) {
      console.error("[register] verification email failed:", err instanceof Error ? err.message : err);
    }
    return { ok: true, message: "Account created." };
  } catch (err) {
    console.error("[register] failed:", err instanceof Error ? err.message : err);
    return { ok: false, values: keep, message: "We could not create your account. Please try again." };
  }
}
