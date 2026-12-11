"use client";

import { createContext, useContext, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { ActionState } from "@/lib/action-state";
import { inputCls } from "@/components/ui/form";
import { toast } from "./toast";
import { cn } from "@/lib/utils";

const ErrorsCtx = createContext<Record<string, string[] | undefined>>({});

export function AdminForm({
  action,
  children,
  submitLabel = "Save changes",
  className,
  cancelHref,
  resetOnSuccess,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel?: string;
  className?: string;
  cancelHref?: string;
  resetOnSuccess?: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ ok: false });
  const [pending, start] = useTransition();

  // Calling the action ourselves (instead of <form action>) keeps what the admin typed when validation fails.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    start(async () => {
      try {
        const res = await action(state, fd);
        setState(res);
        if (res.ok) {
          toast(res.message ?? "Saved.");
          if (resetOnSuccess) form.reset();
          if (res.redirectTo) router.push(res.redirectTo);
          else router.refresh();
        } else {
          toast(res.message ?? "Could not save.", "error");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch {
        const r = { ok: false, message: "Network error. Please try again." };
        setState(r);
        toast(r.message, "error");
      }
    });
  }

  return (
    <ErrorsCtx.Provider value={state.fieldErrors ?? {}}>
      <form onSubmit={onSubmit} noValidate className={cn("space-y-6", className)}>
        {!state.ok && state.message && (
          <div role="alert" className="flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div>
              {state.message}
              {state.fieldErrors && (
                <ul className="mt-1 list-disc pl-5">
                  {Object.entries(state.fieldErrors).map(([k, v]) => (
                    <li key={k}>{v?.[0]}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
        {children}
        <div className="sticky bottom-0 -mx-1 flex items-center gap-3 border-t border-line bg-white/90 px-1 py-4 backdrop-blur">
          <button type="submit" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-lg bg-electric-600 px-6 font-semibold text-white hover:bg-electric-700 disabled:opacity-60">
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {pending ? "Saving…" : submitLabel}
          </button>
          {cancelHref && (
            <a href={cancelHref} className="inline-flex h-11 items-center rounded-lg border border-line px-5 font-semibold text-ink hover:border-electric">
              Cancel
            </a>
          )}
        </div>
      </form>
    </ErrorsCtx.Provider>
  );
}

export function AField({ name, label, hint, required, children, className }: { name: string; label: string; hint?: string; required?: boolean; children: (p: { id: string; invalid: boolean }) => ReactNode; className?: string }) {
  const errors = useContext(ErrorsCtx);
  const err = errors[name]?.[0];
  const id = `f-${name.replace(/\./g, "-")}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required && <span aria-hidden className="ml-0.5 text-red-600">*</span>}
      </label>
      {children({ id, invalid: Boolean(err) })}
      {hint && !err && <p className="mt-1.5 text-xs text-ink-soft">{hint}</p>}
      {err && <p role="alert" className="mt-1.5 text-sm text-red-700">{err}</p>}
    </div>
  );
}

export function AInput({ name, label, hint, required, defaultValue, type = "text", className, ...rest }: { name: string; label: string; hint?: string; required?: boolean; defaultValue?: string | number | null; type?: string; className?: string; placeholder?: string; maxLength?: number; min?: number; max?: number }) {
  return (
    <AField name={name} label={label} hint={hint} required={required} className={className}>
      {({ id, invalid }) => <input id={id} name={name} type={type} defaultValue={defaultValue ?? ""} aria-invalid={invalid || undefined} className={inputCls} {...rest} />}
    </AField>
  );
}

export function ATextarea({ name, label, hint, required, defaultValue, rows = 4, className, mono, placeholder }: { name: string; label: string; hint?: string; required?: boolean; defaultValue?: string | null; rows?: number; className?: string; mono?: boolean; placeholder?: string }) {
  return (
    <AField name={name} label={label} hint={hint} required={required} className={className}>
      {({ id, invalid }) => <textarea id={id} name={name} rows={rows} defaultValue={defaultValue ?? ""} placeholder={placeholder} aria-invalid={invalid || undefined} className={cn(inputCls, "resize-y leading-relaxed", mono && "font-mono text-[0.85rem]")} />}
    </AField>
  );
}

export function ASelect({ name, label, hint, required, defaultValue, options, placeholder, className }: { name: string; label: string; hint?: string; required?: boolean; defaultValue?: string | null; options: Array<string | { value: string; label: string }>; placeholder?: string; className?: string }) {
  return (
    <AField name={name} label={label} hint={hint} required={required} className={className}>
      {({ id, invalid }) => (
        <select id={id} name={name} defaultValue={defaultValue ?? ""} aria-invalid={invalid || undefined} className={cn(inputCls, "appearance-auto")}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const v = typeof o === "string" ? { value: o, label: o } : o;
            return <option key={v.value} value={v.value}>{v.label}</option>;
          })}
        </select>
      )}
    </AField>
  );
}

export function ACheck({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  const errors = useContext(ErrorsCtx);
  const err = errors[name]?.[0];
  return (
    <div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 rounded border-line accent-electric" />
        <span>
          <span className="font-medium text-ink">{label}</span>
          {hint && <span className="block text-xs text-ink-soft">{hint}</span>}
        </span>
      </label>
      {err && <p role="alert" className="mt-1 text-sm text-red-700">{err}</p>}
    </div>
  );
}

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-2xl border border-line bg-white p-6">
      <legend className="px-2 font-heading text-base font-semibold text-ink">{title}</legend>
      {description && <p className="-mt-1 mb-5 text-sm text-ink-soft">{description}</p>}
      <div className="grid gap-5 sm:grid-cols-2 [&>*:only-child]:sm:col-span-2">{children}</div>
    </fieldset>
  );
}
