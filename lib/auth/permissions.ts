export type StaffRole = "super_admin" | "admin" | "editor";
export type Role = StaffRole | "client";

export const STAFF_ROLES: { value: StaffRole; label: string }[] = [
  { value: "super_admin", label: "Super Admin" },
  { value: "admin", label: "Administrator" },
  { value: "editor", label: "Editor" },
];

/** Staff roles plus the public "client" account type (no admin access). */
export const ROLES: { value: Role; label: string }[] = [...STAFF_ROLES, { value: "client", label: "Client account" }];

export function isStaff(role: string | null | undefined): role is StaffRole {
  return role === "super_admin" || role === "admin" || role === "editor";
}

export type Resource =
  | "projects"
  | "services"
  | "blog"
  | "inquiries"
  | "quotes"
  | "testimonials"
  | "team"
  | "media"
  | "faqs"
  | "settings"
  | "seo"
  | "pages"
  | "newsletter"
  | "users"
  | "activity"
  | "analytics"
  | "billing";

/**
 * Role → resources it may manage.
 * - super_admin: everything (including users and activity logs)
 * - admin: all website content, inquiries, settings (no user management)
 * - editor: projects, blog posts and the media library only
 */
const MATRIX: Record<Role, Resource[] | "all"> = {
  super_admin: "all",
  admin: [
    "projects",
    "services",
    "blog",
    "inquiries",
    "quotes",
    "testimonials",
    "team",
    "media",
    "faqs",
    "settings",
    "seo",
    "pages",
    "newsletter",
    "activity",
    "analytics",
    "billing",
  ],
  editor: ["projects", "blog", "media"],
  client: [], // public accounts never manage anything
};

export function can(role: string | null | undefined, resource: Resource): boolean {
  if (!role || !(role in MATRIX)) return false;
  const allowed = MATRIX[role as Role];
  return allowed === "all" || allowed.includes(resource);
}

export function roleLabel(role: string) {
  return ROLES.find((r) => r.value === role)?.label ?? role;
}
