import { requireAdminPage } from "@/lib/auth/session";
import { LeadList } from "@/components/admin/lead-views";

export const metadata = { title: "quotes" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("quotes");
  return <LeadList kind="quotes" sp={await searchParams} />;
}
