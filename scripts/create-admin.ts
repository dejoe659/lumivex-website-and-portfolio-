/**
 * Creates the FIRST Super Admin. There is no public registration and no default password.
 *
 *   SUPERADMIN_EMAIL=you@example.com SUPERADMIN_NAME="Your Name" npm run admin:create
 *
 * The password is read from a hidden prompt (or SUPERADMIN_PASSWORD for CI). It is hashed with
 * Better Auth's own hasher and never printed or stored in plain text.
 * Refuses to run if that email already exists.
 */
import { config } from "dotenv";
import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import * as schema from "../db/schema";

config({ path: ".env.local" });
config();
const S = schema;

function promptHidden(q: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(q);
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      let buf = "";
      stdin.on("data", (d) => (buf += d));
      stdin.on("end", () => resolve(buf.trim()));
      return;
    }
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (c: string) => {
      for (const ch of c) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") {
          stdin.setRawMode(false); stdin.pause(); stdin.off("data", onData);
          process.stdout.write("\n");
          return resolve(value);
        }
        if (ch === "\u0003") process.exit(1);
        if (ch === "\u007f") value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.SUPERADMIN_NAME?.trim() || "Super Admin";
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Set SUPERADMIN_EMAIL to a valid email address.");

  const db = drizzle(neon(url), { schema });
  const [existing] = await db.select({ id: S.user.id }).from(S.user).where(eq(S.user.email, email)).limit(1);
  if (existing) throw new Error(`An account for ${email} already exists. Nothing was changed.`);

  const password = process.env.SUPERADMIN_PASSWORD || (await promptHidden("Choose a password (12+ characters): "));
  if (password.length < 12 || password.length > 128) throw new Error("Password must be 12–128 characters.");
  if (!process.env.SUPERADMIN_PASSWORD) {
    const again = await promptHidden("Repeat password: ");
    if (again !== password) throw new Error("Passwords did not match.");
  }

  const id = randomBytes(16).toString("hex");
  const hash = await hashPassword(password);
  await db.batch([
    db.insert(S.user).values({ id, name, email, emailVerified: true, role: "super_admin", active: true }),
    db.insert(S.account).values({ id: randomBytes(16).toString("hex"), accountId: id, providerId: "credential", userId: id, password: hash }),
    db.insert(S.profiles).values({ userId: id, displayName: name }),
  ]);
  console.log(`Super Admin created for ${email}. Sign in at /admin/login.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
