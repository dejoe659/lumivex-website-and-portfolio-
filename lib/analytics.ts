import "server-only";
import { createSign } from "node:crypto";

/**
 * Google Analytics 4 reporting via the Data API, authenticated with a service account.
 * Nothing is returned (and nothing is invented) unless the credentials are configured.
 */
export function analyticsConfigured() {
  return Boolean(process.env.GA_PROPERTY_ID && process.env.GA_CLIENT_EMAIL && process.env.GA_PRIVATE_KEY);
}

const b64 = (v: string | Buffer) => Buffer.from(v).toString("base64url");

async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64(JSON.stringify({
    iss: process.env.GA_CLIENT_EMAIL,
    scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const key = (process.env.GA_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
  const sig = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${sig}` }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status}). Check GA_CLIENT_EMAIL and GA_PRIVATE_KEY.`);
  return ((await res.json()) as { access_token: string }).access_token;
}

type Row = { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] };

async function report(token: string, body: Record<string, unknown>) {
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${process.env.GA_PROPERTY_ID}:runReport`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Analytics request failed (${res.status}). Check GA_PROPERTY_ID and that the service account has Viewer access.`);
  return ((await res.json()) as { rows?: Row[] }).rows ?? [];
}

const dims = (rows: Row[]) => rows.map((r) => ({ label: r.dimensionValues?.[0]?.value || "(not set)", value: Number(r.metricValues?.[0]?.value ?? 0) }));

export type AnalyticsData = {
  totals: { visitors: number; pageViews: number; sessions: number };
  pages: { label: string; value: number }[];
  sources: { label: string; value: number }[];
  devices: { label: string; value: number }[];
  countries: { label: string; value: number }[];
};

export async function getAnalytics(): Promise<{ ok: true; data: AnalyticsData } | { ok: false; error: string }> {
  try {
    const token = await accessToken();
    const dateRanges = [{ startDate: "28daysAgo", endDate: "today" }];
    const [totals, pages, sources, devices, countries] = await Promise.all([
      report(token, { dateRanges, metrics: [{ name: "totalUsers" }, { name: "screenPageViews" }, { name: "sessions" }] }),
      report(token, { dateRanges, dimensions: [{ name: "pagePath" }], metrics: [{ name: "screenPageViews" }], orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }], limit: 10 }),
      report(token, { dateRanges, dimensions: [{ name: "sessionDefaultChannelGroup" }], metrics: [{ name: "sessions" }], orderBys: [{ metric: { metricName: "sessions" }, desc: true }], limit: 8 }),
      report(token, { dateRanges, dimensions: [{ name: "deviceCategory" }], metrics: [{ name: "sessions" }], orderBys: [{ metric: { metricName: "sessions" }, desc: true }] }),
      report(token, { dateRanges, dimensions: [{ name: "country" }], metrics: [{ name: "sessions" }], orderBys: [{ metric: { metricName: "sessions" }, desc: true }], limit: 8 }),
    ]);
    const t = totals[0]?.metricValues ?? [];
    return {
      ok: true,
      data: {
        totals: { visitors: Number(t[0]?.value ?? 0), pageViews: Number(t[1]?.value ?? 0), sessions: Number(t[2]?.value ?? 0) },
        pages: dims(pages), sources: dims(sources), devices: dims(devices), countries: dims(countries),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not load analytics." };
  }
}
