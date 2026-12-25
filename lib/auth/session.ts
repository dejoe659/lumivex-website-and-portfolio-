import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { can, isStaff, type Resource, type Role } from "./permissions";
import { hasDatabase } from "@/db";

/** When ADMIN_REQUIRE_MFA=true, staff without two-factor cannot use the admin area (except the security page). */
export function mfaRequired() {
  return process.env.ADMIN_REQUIRE_MFA === "true";
}

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  twoFactorEnabled: boolean;
};

export type SessionUser = { id: string; name: string; email: string; role: Role; twoFactorEnabled: boolean };

/** Any signed-in account (staff or client). Role always comes from the database, never the client. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!hasDatabase() || !process.env.BETTER_AUTH_SECRET) return null;
  try {
    const session = await getAuth().api.getSession({ headers: await headers() });
    const u = session?.user as
      | { id: string; name: string; email: string; role?: string; active?: boolean; twoFactorEnabled?: boolean | null }
      | undefined;
    if (!u || u.active === false) return null;
    return { id: u.id, name: u.name, email: u.email, role: (u.role as Role) ?? "client", twoFactorEnabled: Boolean(u.twoFactorEnabled) };
  } catch {
    return null;
  }
});

/** Staff only. Client accounts are signed in but never count as administrators. */
export const getAdminUser = cache(async (): Promise<AdminUser | null> => {
  const u = await getSessionUser();
  if (!u || !isStaff(u.role)) return null;
  return u as AdminUser;
});

/** For pages / layouts: redirects to the login page when unauthenticated. */
export async function requireAdminPage(resource?: Resource): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  if (mfaRequired() && !user.twoFactorEnabled) redirect("/admin/security?required=1");
  if (resource && !can(user.role, resource)) redirect("/admin?denied=1");
  return user;
}

export class AuthorizationError extends Error {
  constructor(message = "You do not have permission to do that.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/** For server actions / route handlers: throws instead of redirecting. */
export async function requirePermission(resource: Resource): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) throw new AuthorizationError("Your session has expired. Please sign in again.");
  if (!can(user.role, resource)) throw new AuthorizationError();
  if (mfaRequired() && !user.twoFactorEnabled) throw new AuthorizationError("Two-factor authentication is required for administrators. Enable it under Security.");
  return user;
}
