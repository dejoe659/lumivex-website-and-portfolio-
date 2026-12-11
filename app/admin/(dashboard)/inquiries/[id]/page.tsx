import { requireAdminPage } from "@/lib/auth/session";
import { LeadDetail } from "@/components/admin/lead-views";

export const metadata = { title: "inquiries" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("inquiries");
  return <LeadDetail kind="inquiries" id={(await params).id} />;
}
