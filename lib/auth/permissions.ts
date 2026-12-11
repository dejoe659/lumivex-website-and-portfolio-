export type Role = "super_admin" | "admin" | "editor";

export const ROLES: { value: Role; label: string }[] = [
  { value: "super_admin", label: "Super Admin" },
  { value: "admin", label: "Administrator" },
  { value: "editor", label: "Editor" },
];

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
  | "analytics";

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
  ],
  editor: ["projects", "blog", "media"],
};

export function can(role: string | null | undefined, resource: Resource): boolean {
  if (!role || !(role in MATRIX)) return false;
  const allowed = MATRIX[role as Role];
  return allowed === "all" || allowed.includes(resource);
}

export function roleLabel(role: string) {
  return ROLES.find((r) => r.value === role)?.label ?? role;
}
