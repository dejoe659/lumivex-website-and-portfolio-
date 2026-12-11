import { test } from "node:test";
import assert from "node:assert/strict";
import { can } from "../lib/auth/permissions";
import { toCsv } from "../lib/csv";
import { slugify } from "../lib/utils";
import { settingsSchema, userCreateSchema } from "../lib/validations/admin";
import { DEFAULT_SETTINGS } from "../lib/site-defaults";

test("RBAC matrix", () => {
  assert.equal(can("super_admin", "users"), true);
  assert.equal(can("admin", "users"), false);
  assert.equal(can("admin", "settings"), true);
  assert.equal(can("editor", "projects"), true);
  assert.equal(can("editor", "inquiries"), false);
  assert.equal(can(null, "projects"), false);
  assert.equal(can("bogus", "projects"), false);
});

test("CSV neutralises spreadsheet formulas and quotes values", () => {
  const out = toCsv(["a", "b"], [["=HYPERLINK(\"x\")", 'say "hi", ok']]);
  assert.ok(!/^=/m.test(out.split("\n")[1]), "formula must not start a cell");
  assert.ok(out.includes('"say ""hi"", ok"'));
});

test("slugify", () => assert.equal(slugify("EduTest CBT!"), "edutest-cbt"));

test("user creation requires a 12+ character password", () => {
  const base = { name: "Ada Obi", email: "ada@example.com", role: "editor" as const };
  assert.equal(userCreateSchema.safeParse({ ...base, password: "short" }).success, false);
  assert.equal(userCreateSchema.safeParse({ ...base, password: "a-long-enough-pass" }).success, true);
});

test("default settings satisfy the settings schema", () => {
  const flat = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.join("\n") : v]));
  const input = Object.fromEntries(["company", "contact", "social", "footer", "home", "about"].map((g) => [g, flat((DEFAULT_SETTINGS as never as Record<string, Record<string, unknown>>)[g])]));
  const r = settingsSchema.safeParse(input);
  assert.equal(r.success, true, r.success ? "" : JSON.stringify(r.error.issues));
});
