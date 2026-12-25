import { requireAdminPage } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { QuotationForm } from "@/components/admin/billing-forms";

export const metadata = { title: "New quotation" };

export default async function Page({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  await requireAdminPage("billing");
  const sp = await searchParams;
  return (<><PageHeader title="New quotation" /><QuotationForm clientEmail={sp.email} /></>);
}
