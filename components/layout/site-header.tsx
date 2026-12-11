import { getSettings } from "@/lib/data/settings";
import { HeaderClient } from "./header-client";

export async function SiteHeader() {
  const s = await getSettings();
  return <HeaderClient name={s.company.name} logoUrl={s.company.logoUrl || undefined} />;
}
