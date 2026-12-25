/**
 * Money helpers. All amounts are integers in the currency's minor unit (kobo / cents).
 * No floating point is used for stored values.
 */
export type Currency = "NGN" | "USD";

export const STAGES = ["deposit", "development", "final"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_PERCENT: Record<Stage, number> = { deposit: 70, development: 20, final: 10 };
export const STAGE_LABEL: Record<Stage, string> = {
  deposit: "70% deposit (project commencement)",
  development: "20% near-completion milestone",
  final: "10% final handover",
};

export function allowedCurrencies(): Currency[] {
  return process.env.PAYSTACK_ALLOW_USD === "true" ? ["NGN", "USD"] : ["NGN"];
}

export function isAllowedCurrency(c: string): c is Currency {
  return (allowedCurrencies() as string[]).includes(c);
}

/** Converts a major-unit decimal string ("700000.50") to minor units without float math. */
export function toMinor(input: string): number | null {
  const m = /^\s*(\d{1,12})(?:\.(\d{1,2}))?\s*$/.exec(input.replace(/,/g, ""));
  if (!m) return null;
  const minor = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || "0");
  return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
}

/**
 * Splits a total into 70 / 20 / 10. The deposit and development stages are floored and the
 * final stage takes the remainder so the three always add up to exactly the total.
 */
export function splitTotal(total: number): Record<Stage, number> {
  if (!Number.isSafeInteger(total) || total < 100) throw new Error("Invalid total amount");
  const deposit = Math.floor((total * 70) / 100);
  const development = Math.floor((total * 20) / 100);
  const final = total - deposit - development;
  return { deposit, development, final };
}

const SYMBOL: Record<string, string> = { NGN: "₦", USD: "$" };

export function formatMoney(minor: number, currency: string) {
  const major = (minor / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${SYMBOL[currency] ?? currency + " "}${major}`;
}

/** ASCII-safe format for PDFs using standard fonts (no ₦ glyph). */
export function formatMoneyPlain(minor: number, currency: string) {
  const major = (minor / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${currency} ${major}`;
}
