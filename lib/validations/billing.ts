import { z } from "zod";
import { toMinor } from "@/lib/payments/money";

export const quotationSchema = z.object({
  clientEmail: z.email("Enter the client's account email").transform((v) => v.toLowerCase()),
  title: z.string().trim().min(3, "Enter a title").max(160),
  serviceCategory: z.string().trim().max(120).optional().default(""),
  scope: z.string().trim().min(20, "Describe the scope (at least 20 characters)").max(8000),
  terms: z.string().trim().min(20, "Enter the terms (at least 20 characters)").max(8000),
  amount: z.string().trim().transform((v, ctx) => {
    const m = toMinor(v);
    if (m === null) ctx.addIssue({ code: "custom", message: "Enter a valid amount, e.g. 1000000 or 1000000.50" });
    return m ?? 0;
  }),
  currency: z.enum(["NGN", "USD"]).default("NGN"),
  validDays: z.coerce.number().int().min(1).max(180).default(30),
  quoteRequestId: z.string().uuid().optional().or(z.literal("")),
});
export type QuotationInput = z.infer<typeof quotationSchema>;
