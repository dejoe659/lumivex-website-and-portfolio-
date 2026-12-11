"use client";

import { useActionState, useState } from "react";
import { subscribeNewsletter } from "@/actions/public";
import { initialActionState } from "@/lib/action-state";
import { ArrowRight, Loader2 } from "lucide-react";


export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, initialActionState);
  const [startedAt] = useState(() => Date.now());

  if (state.ok) {
    return (
      <p role="status" className="rounded-lg border border-sky/30 bg-sky/10 px-4 py-3 text-sm text-sky">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="space-y-3" noValidate>
      <div className="flex gap-2">
        <label htmlFor="nl-email" className="sr-only">
          Email address
        </label>
        <input
          id="nl-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          aria-describedby="nl-help"
          className="h-11 min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-3.5 text-sm text-white placeholder:text-slate-400 focus:border-sky focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg bg-electric-600 px-4 text-sm font-semibold text-white hover:bg-electric-700 disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <>Subscribe <ArrowRight className="h-4 w-4" aria-hidden /></>}
          <span className="sr-only">{pending ? "Subscribing" : ""}</span>
        </button>
      </div>
      {/* honeypot + timing trap (hidden from people) */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <input type="hidden" name="startedAt" value={startedAt} />
      <label className="flex items-start gap-2 text-xs text-slate-400">
        <input type="checkbox" name="consent" required className="mt-0.5 h-3.5 w-3.5 accent-electric" />
        <span id="nl-help">I agree to receive occasional emails from Lumivex and understand I can unsubscribe at any time.</span>
      </label>
      {(state.message || state.fieldErrors?.email) && (
        <p role="alert" className="text-xs text-red-300">
          {state.fieldErrors?.email?.[0] ?? state.message}
        </p>
      )}
    </form>
  );
}
