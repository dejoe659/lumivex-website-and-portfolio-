import { requireAdminPage } from "@/lib/auth/session";
import { LeadDetail } from "@/components/admin/lead-views";

export const metadata = { title: "quotes" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("quotes");
  return <LeadDetail kind="quotes" id={(await params).id} />;
}
