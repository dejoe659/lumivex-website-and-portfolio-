import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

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
      },
    }),
    emailAndPassword: {
      enabled: true,
      // No public registration. Accounts are created by the bootstrap script or by a Super Admin.
      disableSignUp: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        // `input: false` → clients can never set these fields.
        role: { type: "string", required: false, defaultValue: "editor", input: false },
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
        "/forget-password": { window: 300, max: 3 },
      },
    },
    advanced: {
      useSecureCookies: isProd,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: isProd },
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
                .select({ name: schema.user.name })
                .from(schema.user)
                .where(eq(schema.user.id, session.userId))
                .limit(1);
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
    plugins: [nextCookies()], // must be last
  });
}

type AuthInstance = ReturnType<typeof createAuth>;
const g = globalThis as unknown as { __auth?: AuthInstance };

/** Lazily constructed so `next build` works without runtime secrets. */
export function getAuth(): AuthInstance {
  if (!g.__auth) g.__auth = createAuth();
  return g.__auth;
}
