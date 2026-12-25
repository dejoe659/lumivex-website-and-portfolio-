"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/ui/button";
import { acceptQuotation, resendVerificationEmail, startPayment } from "@/actions/payments";

export function ResendVerification() {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={pending} className={btn("secondary", "sm")} onClick={() => start(async () => setMsg((await resendVerificationEmail()).message ?? null))}>
        {pending ? "Sending…" : "Resend verification email"}
      </button>
      {msg && <span role="status" className="text-sm text-ink-soft">{msg}</span>}
    </div>
  );
}

export function PayButton({ invoiceId, label }: { invoiceId: string; label: string }) {
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        className={btn("primary", "md")}
        onClick={() =>
          start(async () => {
            setErr(null);
            // On success the server action redirects to Paystack; it only returns when something failed.
            const res = await startPayment(invoiceId);
            if (res && !res.ok) setErr(res.message ?? "Could not start payment.");
          })
        }
      >
        {pending ? "Redirecting to Paystack…" : label}
      </button>
      {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
    </div>
  );
}

export function AcceptQuotationForm({ quotationId }: { quotationId: string }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const res = await acceptQuotation(quotationId, { ok: false }, fd);
          if (res.ok) router.push(res.redirectTo ?? "/account/payments");
          else setErr(res.message ?? "Could not accept.");
        });
      }}
    >
      <label className="flex items-start gap-3 text-sm text-ink">
        <input type="checkbox" name="agree" className="mt-1 h-4 w-4" />
        <span>I have read and accept this quotation, its scope and the project terms, including the 70% / 20% / 10% payment schedule.</span>
      </label>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button type="submit" disabled={pending} className={btn("primary", "md")}>{pending ? "Accepting…" : "Accept quotation"}</button>
    </form>
  );
}
