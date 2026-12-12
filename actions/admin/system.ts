"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { randomBytes } from "node:crypto";
import { db, schema } from "@/db";
import type { ActionState } from "@/lib/action-state";
import { guarded, refreshPublic } from "@/lib/admin-action";
import { logActivity } from "@/lib/activity";
import { runBatch } from "@/lib/db-helpers";
import { legalPageSchema, pageSeoSchema, seoSettingsSchema, settingsSchema, userCreateSchema } from "@/lib/validations/admin";

const S = schema;

/** Converts flat "a.b.c" form keys into a nested object. */
function nest(fd: FormData) {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v !== "string") continue;
    const [group, ...rest] = k.split(".");
    if (!rest.length) continue;
    (out[group] ??= {})[rest.join(".")] = v;
  }
  return out;
}

const upsert = (key: string, value: unknown) =>
  db.insert(S.websiteSettings).values({ key, value: value as never }).onConflictDoUpdate({ target: S.websiteSettings.key, set: { value: value as never, updatedAt: new Date() } });

export async function saveSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("settings", async (user) => {
    const d = settingsSchema.parse(nest(fd));
    await runBatch(Object.entries(d).map(([key, value]) => upsert(key, value)));
    await logActivity(user, "update", "settings", "Updated website settings");
    refreshPublic();
    return { ok: true, message: "Settings saved." };
  });
}

export async function saveSeoSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("seo", async (user) => {
    const nested = nest(fd);
    const d = seoSettingsSchema.parse(nested.seo ?? {});
    const stmts: unknown[] = [upsert("seo", d)];
    // Per-page overrides: fields named page.<key>.<field>
    const pages: Record<string, Record<string, string>> = {};
    for (const [k, v] of fd.entries()) {
      const m = /^page\.([a-z-]+)\.(seoTitle|seoDescription|ogImageUrl|canonicalUrl)$/.exec(k);
      if (m && typeof v === "string") (pages[m[1]] ??= {})[m[2]] = v;
    }
    for (const [slug, fields] of Object.entries(pages)) {
      const p = pageSeoSchema.parse(fields);
      stmts.push(
        db.insert(S.sitePages).values({ slug, title: slug, ...p }).onConflictDoUpdate({
          target: S.sitePages.slug,
          set: { seoTitle: p.seoTitle, seoDescription: p.seoDescription, ogImageUrl: p.ogImageUrl, canonicalUrl: p.canonicalUrl, updatedAt: new Date() },
        }),
      );
    }
    await runBatch(stmts);
    await logActivity(user, "update", "seo", "Updated SEO settings");
    refreshPublic();
    return { ok: true, message: "SEO settings saved." };
  });
}

export async function saveLegalPage(slug: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("pages", async (user) => {
    if (!["privacy-policy", "terms", "cookie-policy"].includes(slug)) return { ok: false, message: "Unknown page." };
    const d = legalPageSchema.parse(Object.fromEntries(fd));
    await db
      .insert(S.sitePages)
      .values({ slug, ...d })
      .onConflictDoUpdate({ target: S.sitePages.slug, set: { title: d.title, content: d.content, reviewed: d.reviewed, updatedAt: new Date() } });
    await logActivity(user, "update", "page", `Updated page “${d.title}”${d.reviewed ? " (marked reviewed)" : ""}`);
    refreshPublic();
    return { ok: true, message: "Page saved." };
  });
}

/* ───────── Users & roles (Super Admin only) ───────── */

export async function createUser(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users", async (actor) => {
    const d = userCreateSchema.parse(Object.fromEntries(fd));
    const id = randomBytes(16).toString("hex");
    const hash = await hashPassword(d.password);
    await runBatch([
      db.insert(S.user).values({ id, name: d.name, email: d.email.toLowerCase(), emailVerified: true, role: d.role }),
      db.insert(S.account).values({ id: randomBytes(16).toString("hex"), accountId: id, providerId: "credential", userId: id, password: hash }),
      db.insert(S.profiles).values({ userId: id, displayName: d.name }),
    ]);
    await logActivity(actor, "create", "user", `Created ${d.role} account for ${d.email}`, id);
    return { ok: true, message: "Account created. Share the temporary password securely and ask them to change it.", redirectTo: "/admin/users" };
  });
}

async function superAdminCount(excludeId?: string) {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(S.user)
    .where(and(eq(S.user.role, "super_admin"), eq(S.user.active, true), excludeId ? ne(S.user.id, excludeId) : undefined));
  return n;
}

export async function setUserRole(id: string, role: "super_admin" | "admin" | "editor" | "client"): Promise<ActionState> {
  return guarded("users", async (actor) => {
    if (!["super_admin", "admin", "editor", "client"].includes(role)) return { ok: false, message: "Invalid role." };
    if (role !== "super_admin" && (await superAdminCount(id)) === 0) return { ok: false, message: "There must always be at least one active Super Admin." };
    await db.update(S.user).set({ role }).where(eq(S.user.id, id));
    await logActivity(actor, "update", "user", `Changed a user's role to ${role}`, id);
    return { ok: true, message: "Role updated." };
  });
}

export async function setUserActive(id: string, active: boolean): Promise<ActionState> {
  return guarded("users", async (actor) => {
    if (id === actor.id) return { ok: false, message: "You cannot deactivate your own account." };
    if (!active && (await superAdminCount(id)) === 0) return { ok: false, message: "There must always be at least one active Super Admin." };
    await runBatch([
      db.update(S.user).set({ active }).where(eq(S.user.id, id)),
      ...(active ? [] : [db.delete(S.session).where(eq(S.session.userId, id))]), // sign them out everywhere
    ]);
    await logActivity(actor, "update", "user", `${active ? "Reactivated" : "Deactivated"} an account`, id);
    return { ok: true, message: active ? "Account reactivated." : "Account deactivated and signed out." };
  });
}

export async function resetUserPassword(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users", async (actor) => {
    const password = String(fd.get("password") ?? "");
    if (password.length < 12 || password.length > 128) return { ok: false, message: "Password must be 12–128 characters.", fieldErrors: { password: ["Use at least 12 characters."] } };
    const hash = await hashPassword(password);
    await runBatch([
      db.update(S.account).set({ password: hash }).where(and(eq(S.account.userId, id), eq(S.account.providerId, "credential"))),
      db.delete(S.session).where(eq(S.session.userId, id)),
    ]);
    await logActivity(actor, "update", "user", "Reset a user's password", id); // the password itself is never logged
    return { ok: true, message: "Password reset and the user has been signed out." };
  });
}

export async function deleteUser(id: string): Promise<ActionState> {
  return guarded("users", async (actor) => {
    if (id === actor.id) return { ok: false, message: "You cannot delete your own account." };
    if ((await superAdminCount(id)) === 0) return { ok: false, message: "There must always be at least one active Super Admin." };
    await db.delete(S.user).where(eq(S.user.id, id));
    await logActivity(actor, "delete", "user", "Deleted a user account", id);
    return { ok: true, message: "Account deleted." };
  });
}
