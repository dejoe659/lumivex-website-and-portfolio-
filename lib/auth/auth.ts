import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { recordFailedLogin } from "@/lib/security-alerts";
import { hashValue } from "@/lib/security";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { sendEmail } from "@/lib/email/send";
import { passwordResetEmail, verifyEmailEmail } from "@/lib/email/templates";

function createAuth() {
  const siteUrl = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const isProd = process.env.NODE_ENV === "production";
  const extraOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return betterAuth({
    baseURL: siteUrl,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [siteUrl, ...extraOrigins],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        rateLimit: schema.rateLimit,
        twoFactor: schema.twoFactor,
      },
    }),
    emailAndPassword: {
      enabled: true,
      // The built-in public sign-up endpoint stays OFF. Client accounts are created by our own
      // `registerClient` action (always role "client"); staff accounts by a Super Admin or the bootstrap script.
      disableSignUp: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        const m = passwordResetEmail({ name: user.name, url });
        await sendEmail({ to: user.email, subject: m.subject, html: m.html, text: m.text });
      },
    },
    emailVerification: {
      sendOnSignUp: false, // our own registerClient sends it
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24, // link valid for 24 hours, single use
      sendVerificationEmail: async ({ user, url }) => {
        const m = verifyEmailEmail({ name: user.name, url });
        await sendEmail({ to: user.email, subject: m.subject, html: m.html, text: m.text });
      },
    },
    user: {
      additionalFields: {
        // `input: false` → clients can never set these fields.
        role: { type: "string", required: false, defaultValue: "client", input: false },
        active: { type: "boolean", required: false, defaultValue: true, input: false },
      },
    },
    session: {
      expiresIn: 60 * 60 * 8, // 8 hours
      updateAge: 60 * 60, // refresh at most hourly
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        // Brute-force protection: 5 sign-in attempts per 5 minutes per IP.
        "/sign-in/email": { window: 300, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/reset-password": { window: 300, max: 5 },
        "/change-password": { window: 300, max: 5 },
        "/two-factor/verify-totp": { window: 300, max: 5 },
        "/two-factor/verify-backup-code": { window: 300, max: 5 },
      },
    },
    advanced: {
      useSecureCookies: isProd,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: isProd },
    },
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/email" || !isAPIError(ctx.context.returned)) return;
        const body = ctx.body as { email?: unknown } | undefined;
        if (typeof body?.email !== "string") return;
        const fwd = ctx.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
        await recordFailedLogin(body.email, hashValue(fwd));
      }),
    },
    databaseHooks: {
      session: {
        create: {
          // Block deactivated accounts from obtaining a session.
          before: async (session) => {
            const [u] = await db
              .select({ active: schema.user.active })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId))
              .limit(1);
            if (!u || !u.active) return false;
            return { data: session };
          },
          after: async (session) => {
            try {
              const [u] = await db
                .select({ name: schema.user.name, role: schema.user.role })
                .from(schema.user)
                .where(eq(schema.user.id, session.userId))
                .limit(1);
              if (!u || u.role === "client") return; // only staff sign-ins go in the admin activity log
              await db.insert(schema.activityLogs).values({
                actorId: session.userId,
                actorName: u?.name ?? "Unknown",
                action: "login",
                entity: "session",
                summary: "Signed in to the admin dashboard",
              });
            } catch {
              /* logging must never break login */
            }
          },
        },
      },
    },
    plugins: [twoFactor({ issuer: "Lumivex" }), nextCookies()], // must be last
  });
}

type AuthInstance = ReturnType<typeof createAuth>;
const g = globalThis as unknown as { __auth?: AuthInstance };

/** Lazily constructed so `next build` works without runtime secrets. */
export function getAuth(): AuthInstance {
  if (!g.__auth) g.__auth = createAuth();
  return g.__auth;
}
