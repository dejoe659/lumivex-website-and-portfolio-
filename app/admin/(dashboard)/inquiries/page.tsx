import { requireAdminPage } from "@/lib/auth/session";
import { LeadList } from "@/components/admin/lead-views";

export const metadata = { title: "inquiries" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("inquiries");
  return <LeadList kind="inquiries" sp={await searchParams} />;
}
