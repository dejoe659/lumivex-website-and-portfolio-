import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { PageTitle, Panel } from "@/components/account/portal-ui";
import { verifyAndApply } from "@/lib/payments/apply";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payment status", robots: { index: false, follow: false } };

/**
 * Paystack sends the customer back here. The URL is treated purely as a lookup key:
 * the outcome shown comes ONLY from our own server-to-server verification with Paystack.
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const sp = await searchParams;
  const reference = (sp.reference ?? sp.trxref ?? "").slice(0, 64);
  const me = (await getSessionUser())!; // the portal layout guarantees a session

  const [p] = reference ? await db.select({ reference: payments.reference }).from(payments).where(and(eq(payments.reference, reference), eq(payments.clientId, me.id))).limit(1) : [];
  let title = "We could not find that payment";
  let body = "If you were charged, please contact us with your payment reference and we will check it.";
  if (p) {
    const r = await verifyAndApply(p.reference, "callback");
    if (r.status === "success") { title = "Payment verified"; body = "Thank you. We confirmed your payment directly with Paystack. Your receipt is available under Payments."; }
    else if (r.status === "pending") { title = "Payment pending"; body = "We are still waiting for Paystack to confirm this payment. Refresh in a minute. You will also get an email once it is verified."; }
    else if (r.status === "abandoned") { title = "Payment cancelled"; body = "The payment was not completed and you have not been charged. You can try again from the Payments page."; }
    else if (r.status === "failed") { title = "Payment failed"; body = "The payment did not go through. You can try again from the Payments page."; }
    else { title = "Payment needs review"; body = "We could not confirm this payment automatically, so it has NOT been marked as paid. Our team has been notified. If money left your account, contact us with your reference."; }
  }
  return (
    <>
      <PageTitle title={title} />
      <Panel>
        <p className="text-sm text-ink-soft">{body}</p>
        {reference && <p className="mt-3 break-all font-mono text-xs text-ink-soft">Reference: {reference}</p>}
        <Link href="/account/payments" className="mt-5 inline-block text-sm font-semibold text-electric-700 hover:underline">Back to projects &amp; payments</Link>
      </Panel>
    </>
  );
}
