"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { submitContact, submitQuote } from "@/actions/public";
import { initialActionState, type ActionState } from "@/lib/action-state";
import { BUDGET_OPTIONS, SERVICE_OPTIONS, TIMELINE_OPTIONS } from "@/lib/site-defaults";
import { Field, SelectInput, SpamTraps, SubmitButton, TextArea, TextInput } from "@/components/ui/form";

function Success({ state, kind }: { state: ActionState; kind: "inquiry" | "quote" }) {
  return (
    <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden />
      <h3 className="mt-4 text-2xl font-semibold text-ink">{kind === "quote" ? "Quote request received" : "Message received"}</h3>
      <p className="mx-auto mt-2 max-w-md text-ink-soft">{state.message}</p>
      {state.reference && (
        <p className="mt-5 inline-block rounded-lg bg-white px-4 py-2 font-mono text-sm font-semibold text-ink ring-1 ring-emerald-200">
          Reference: {state.reference}
        </p>
      )}
    </div>
  );
}

function FormAlert({ state }: { state: ActionState }) {
  if (state.ok || !state.message) return null;
  return (
    <div role="alert" className="flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{state.message}</span>
    </div>
  );
}

export function ContactForm({ defaultService }: { defaultService?: string }) {
  const [state, action] = useActionState(submitContact, initialActionState);
  const [startedAt] = useState(() => Date.now());
  const v = state.values ?? {};
  const e = (k: string) => state.fieldErrors?.[k]?.[0];

  if (state.ok) return <Success state={state} kind="inquiry" />;
  return (
    <form action={action} noValidate className="relative space-y-5">
      <FormAlert state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" htmlFor="c-name" required error={e("fullName")}>
          <TextInput id="c-name" name="fullName" autoComplete="name" required defaultValue={v.fullName} error={e("fullName")} />
        </Field>
        <Field label="Email address" htmlFor="c-email" required error={e("email")}>
          <TextInput id="c-email" name="email" type="email" autoComplete="email" required defaultValue={v.email} error={e("email")} />
        </Field>
        <Field label="Phone number" htmlFor="c-phone" error={e("phone")}>
          <TextInput id="c-phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} error={e("phone")} placeholder="+234…" />
        </Field>
        <Field label="Company or organisation" htmlFor="c-org" error={e("organisation")}>
          <TextInput id="c-org" name="organisation" autoComplete="organization" defaultValue={v.organisation} error={e("organisation")} />
        </Field>
        <Field label="Service required" htmlFor="c-service" error={e("service")}>
          <SelectInput id="c-service" name="service" options={SERVICE_OPTIONS} placeholder="Select a service" defaultValue={v.service ?? defaultService ?? ""} />
        </Field>
        <Field label="Project budget" htmlFor="c-budget" error={e("budget")}>
          <SelectInput id="c-budget" name="budget" options={BUDGET_OPTIONS} placeholder="Select a range" defaultValue={v.budget ?? ""} />
        </Field>
        <Field label="Project timeline" htmlFor="c-timeline" className="sm:col-span-2" error={e("timeline")}>
          <SelectInput id="c-timeline" name="timeline" options={TIMELINE_OPTIONS} placeholder="When do you need it?" defaultValue={v.timeline ?? ""} />
        </Field>
        <Field label="Project description" htmlFor="c-message" required className="sm:col-span-2" error={e("message")} hint="Tell us about your goals, users and any existing systems.">
          <TextArea id="c-message" name="message" rows={6} required defaultValue={v.message} error={e("message")} />
        </Field>
      </div>
      <SpamTraps startedAt={startedAt} />
      <SubmitButton pendingText="Sending…" className="w-full sm:w-auto">
        Send message
      </SubmitButton>
      <p className="text-xs text-ink-soft">By submitting you agree that we may contact you about your inquiry. See our <a className="underline" href="/privacy-policy">Privacy Policy</a>.</p>
    </form>
  );
}

export function QuoteForm({ defaultService }: { defaultService?: string }) {
  const [state, action] = useActionState(submitQuote, initialActionState);
  const [startedAt] = useState(() => Date.now());
  const v = state.values ?? {};
  const e = (k: string) => state.fieldErrors?.[k]?.[0];

  if (state.ok) return <Success state={state} kind="quote" />;
  return (
    <form action={action} noValidate className="relative space-y-5">
      <FormAlert state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Service category" htmlFor="q-service" required className="sm:col-span-2" error={e("serviceCategory")}>
          <SelectInput id="q-service" name="serviceCategory" options={SERVICE_OPTIONS} placeholder="Select a category" required defaultValue={v.serviceCategory ?? defaultService ?? ""} error={e("serviceCategory")} />
        </Field>
        <Field label="Project description" htmlFor="q-desc" required className="sm:col-span-2" error={e("description")} hint="What do you want to build, who will use it and what problem should it solve?">
          <TextArea id="q-desc" name="description" rows={6} required defaultValue={v.description} error={e("description")} />
        </Field>
        <Field label="Estimated budget" htmlFor="q-budget" error={e("budget")}>
          <SelectInput id="q-budget" name="budget" options={BUDGET_OPTIONS} placeholder="Select a range" defaultValue={v.budget ?? ""} />
        </Field>
        <Field label="Expected delivery timeline" htmlFor="q-timeline" error={e("timeline")}>
          <SelectInput id="q-timeline" name="timeline" options={TIMELINE_OPTIONS} placeholder="Select a timeline" defaultValue={v.timeline ?? ""} />
        </Field>
        <Field label="Full name" htmlFor="q-name" required error={e("fullName")}>
          <TextInput id="q-name" name="fullName" autoComplete="name" required defaultValue={v.fullName} error={e("fullName")} />
        </Field>
        <Field label="Email address" htmlFor="q-email" required error={e("email")}>
          <TextInput id="q-email" name="email" type="email" autoComplete="email" required defaultValue={v.email} error={e("email")} />
        </Field>
        <Field label="Phone number" htmlFor="q-phone" error={e("phone")}>
          <TextInput id="q-phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} error={e("phone")} placeholder="+234…" />
        </Field>
        <Field label="Company or organisation" htmlFor="q-org" error={e("organisation")}>
          <TextInput id="q-org" name="organisation" autoComplete="organization" defaultValue={v.organisation} error={e("organisation")} />
        </Field>
      </div>
      <SpamTraps startedAt={startedAt} />
      <SubmitButton pendingText="Submitting…" className="w-full sm:w-auto">
        Request quote
      </SubmitButton>
      <p className="text-xs text-ink-soft">We don&apos;t publish fixed prices because every project differs. We&apos;ll review your details and reply with a tailored quotation.</p>
    </form>
  );
}
