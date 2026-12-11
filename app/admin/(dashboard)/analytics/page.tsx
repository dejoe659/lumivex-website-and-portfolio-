import { requireAdminPage } from "@/lib/auth/session";
import { analyticsConfigured, getAnalytics } from "@/lib/analytics";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Analytics" };

function List({ title, rows }: { title: string; rows: { label: string; value: number }[] }) {
  return (
    <Card className="p-5">
      <h2 className="font-heading text-base font-semibold text-ink">{title}</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-ink-soft">No data for this period.</p> : (
        <ul className="mt-3 divide-y divide-line text-sm">
          {rows.map((r) => <li key={r.label} className="flex justify-between gap-4 py-2"><span className="truncate text-ink">{r.label}</span><span className="tabular-nums text-ink-soft">{r.value.toLocaleString("en-GB")}</span></li>)}
        </ul>
      )}
    </Card>
  );
}

export default async function Page() {
  await requireAdminPage("analytics");
  const tracking = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  const reporting = analyticsConfigured();
  const result = reporting ? await getAnalytics() : null;

  return (
    <>
      <PageHeader title="Analytics" description="Google Analytics 4, last 28 days. Figures come directly from Google; none are estimated or invented." />
      {!tracking && (
        <Card className="mb-6 border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <strong>Tracking is not configured.</strong> Set <code>NEXT_PUBLIC_GA_MEASUREMENT_ID</code> (e.g. G-XXXXXXXXXX). Tracking only runs for visitors who accept analytics cookies.
        </Card>
      )}
      {!reporting && (
        <Card className="p-6 text-sm text-ink-soft">
          <h2 className="font-heading text-base font-semibold text-ink">Connect reporting</h2>
          <p className="mt-2">To show visitor numbers here, set these environment variables and redeploy:</p>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            <li><code>GA_PROPERTY_ID</code>: the numeric GA4 property ID (Admin → Property settings).</li>
            <li><code>GA_CLIENT_EMAIL</code>: a Google Cloud service account email.</li>
            <li><code>GA_PRIVATE_KEY</code>: that account&apos;s private key. Add the service account as a Viewer on the GA4 property and enable the Google Analytics Data API.</li>
          </ul>
        </Card>
      )}
      {result && !result.ok && <Card className="border-red-200 bg-red-50 p-5 text-sm text-red-800">{result.error}</Card>}
      {result?.ok && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {([["Visitors", result.data.totals.visitors], ["Page views", result.data.totals.pageViews], ["Sessions", result.data.totals.sessions]] as const).map(([l, v]) => (
              <Card key={l} className="p-5"><p className="text-sm text-ink-soft">{l}</p><p className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">{v.toLocaleString("en-GB")}</p></Card>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <List title="Most visited pages" rows={result.data.pages} />
            <List title="Traffic sources" rows={result.data.sources} />
            <List title="Device categories" rows={result.data.devices} />
            <List title="Countries" rows={result.data.countries} />
          </div>
        </div>
      )}
    </>
  );
}
