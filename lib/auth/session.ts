import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { can, isStaff, type Resource, type Role } from "./permissions";
import { hasDatabase } from "@/db";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type SessionUser = { id: string; name: string; email: string; role: Role };

/** Any signed-in account (staff or client). Role always comes from the database, never the client. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!hasDatabase() || !process.env.BETTER_AUTH_SECRET) return null;
  try {
    const session = await getAuth().api.getSession({ headers: await headers() });
    const u = session?.user as
      | { id: string; name: string; email: string; role?: string; active?: boolean }
      | undefined;
    if (!u || u.active === false) return null;
    return { id: u.id, name: u.name, email: u.email, role: (u.role as Role) ?? "client" };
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
  return user;
}
