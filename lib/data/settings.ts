import "server-only";
import { cache } from "react";
import { db, hasDatabase, schema } from "@/db";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/site-defaults";

type Groups = keyof SiteSettings;
export const SETTING_GROUPS: Groups[] = ["company", "contact", "social", "footer", "seo", "home", "about"];

function merge<T extends Record<string, unknown>>(base: T, override: unknown): T {
  if (!override || typeof override !== "object") return base;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(override as Record<string, unknown>)) {
    if (k in base && v !== undefined && v !== null && typeof v === typeof (base as Record<string, unknown>)[k]) {
      out[k] = v;
    }
  }
  return out as T;
}

/** Defaults overlaid with whatever the administrator has saved. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  if (!hasDatabase()) return DEFAULT_SETTINGS;
  const rows = await db.select().from(schema.websiteSettings);
  const result = { ...DEFAULT_SETTINGS } as SiteSettings;
  for (const row of rows) {
    if ((SETTING_GROUPS as string[]).includes(row.key)) {
      const key = row.key as Groups;
      (result as Record<string, unknown>)[key] = merge(
        DEFAULT_SETTINGS[key] as Record<string, unknown>,
        row.value,
      );
    }
  }
  return result;
});
