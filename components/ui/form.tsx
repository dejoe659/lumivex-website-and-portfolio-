"use client";

import { useFormStatus } from "react-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputCls =
  "block w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-[0.95rem] text-ink placeholder:text-mist shadow-sm transition focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/20 disabled:bg-offwhite aria-[invalid=true]:border-red-500";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required && (
          <span aria-hidden className="ml-0.5 text-red-600">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${htmlFor}-hint`} className="mt-1.5 text-xs text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput({ error, className, ...props }: ComponentProps<"input"> & { error?: string }) {
  return (
    <input
      {...props}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${props.id}-error` : props.id ? `${props.id}-hint` : undefined}
      className={cn(inputCls, className)}
    />
  );
}

/** Password field with a Show / Hide toggle so people can check what they typed. */
export function PasswordInput({ error, className, ...props }: Omit<ComponentProps<"input">, "type"> & { error?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        {...props}
        type={shown ? "text" : "password"}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${props.id}-error` : props.id ? `${props.id}-hint` : undefined}
        className={cn(inputCls, "pr-11", className)}
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-soft hover:text-ink"
      >
        {shown ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  );
}

export function TextArea({ error, className, ...props }: ComponentProps<"textarea"> & { error?: string }) {
  return (
    <textarea
      {...props}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${props.id}-error` : undefined}
      className={cn(inputCls, "min-h-32 resize-y leading-relaxed", className)}
    />
  );
}

export function SelectInput({
  options,
  placeholder,
  error,
  className,
  ...props
}: ComponentProps<"select"> & { options: Array<string | { value: string; label: string }>; placeholder?: string; error?: string }) {
  return (
    <select {...props} aria-invalid={error ? true : undefined} className={cn(inputCls, "appearance-auto", className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => {
        const v = typeof o === "string" ? { value: o, label: o } : o;
        return (
          <option key={v.value} value={v.value}>
            {v.label}
          </option>
        );
      })}
    </select>
  );
}

export function SubmitButton({
  children,
  pendingText = "Saving…",
  className,
  variant = "primary",
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  variant?: "primary" | "danger";
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-[0.95rem] font-semibold text-white transition disabled:opacity-60",
        variant === "danger" ? "bg-red-600 hover:bg-red-700" : "bg-electric-600 hover:bg-electric-700",
        className,
      )}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {pending ? pendingText : children}
    </button>
  );
}

/** Hidden spam traps shared by every public form. */
export function SpamTraps({ startedAt }: { startedAt: number }) {
  return (
    <>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Leave this field empty</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="startedAt" value={startedAt} />
    </>
  );
}
