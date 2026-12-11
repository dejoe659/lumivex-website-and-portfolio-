"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Copy, Loader2 } from "lucide-react";
import type { ActionState } from "@/lib/action-state";
import { toast } from "./toast";
import { cn } from "@/lib/utils";

/** Runs a server action from a button, with optional confirmation dialog, toast and refresh. */
export function RowAction({
  action,
  children,
  confirm,
  confirmLabel = "Confirm",
  variant = "default",
  className,
  redirectTo,
  title,
}: {
  action: () => Promise<ActionState>;
  children: ReactNode;
  confirm?: string;
  confirmLabel?: string;
  variant?: "default" | "danger" | "primary";
  className?: string;
  redirectTo?: string;
  title?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  function run() {
    dialog.current?.close();
    start(async () => {
      try {
        const res = await action();
        if (res.ok) {
          if (res.message) toast(res.message);
          if (redirectTo) router.push(redirectTo);
          else router.refresh();
        } else toast(res.message ?? "That did not work.", "error");
      } catch {
        toast("Network error. Please try again.", "error");
      }
    });
  }

  const styles = {
    default: "border-line text-ink hover:border-electric hover:text-electric-600",
    danger: "border-red-200 text-red-700 hover:bg-red-50",
    primary: "border-electric-600 bg-electric-600 text-white hover:bg-electric-700",
  }[variant];

  return (
    <>
      <button type="button" title={title} disabled={pending} onClick={() => (confirm ? dialog.current?.showModal() : run())} className={cn("inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-xs font-semibold transition disabled:opacity-60", styles, className)}>
        {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        {children}
      </button>
      {confirm && (
        <dialog ref={dialog} className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line p-0 shadow-2xl backdrop:bg-midnight/60" aria-labelledby="confirm-title">
          <div className="p-6">
            <h2 id="confirm-title" className="font-heading text-lg font-semibold text-ink">Are you sure?</h2>
            <p className="mt-2 text-sm text-ink-soft">{confirm}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => dialog.current?.close()} className="h-10 rounded-lg border border-line px-4 text-sm font-semibold text-ink hover:border-electric">Cancel</button>
              <button type="button" onClick={run} className={cn("h-10 rounded-lg px-4 text-sm font-semibold text-white", variant === "danger" ? "bg-red-600 hover:bg-red-700" : "bg-electric-600 hover:bg-electric-700")}>{confirmLabel}</button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}

export function MoveButtons({ moveUp, moveDown }: { moveUp: () => Promise<ActionState>; moveDown: () => Promise<ActionState> }) {
  return (
    <span className="inline-flex gap-1">
      <RowAction action={moveUp} title="Move up" className="!px-1.5"><ArrowUp className="h-3.5 w-3.5" aria-hidden /><span className="sr-only">Move up</span></RowAction>
      <RowAction action={moveDown} title="Move down" className="!px-1.5"><ArrowDown className="h-3.5 w-3.5" aria-hidden /><span className="sr-only">Move down</span></RowAction>
    </span>
  );
}

export function CopyButton({ text, label = "Copy URL" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          toast("Could not copy. Select the URL manually.", "error");
        }
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs font-semibold text-ink hover:border-electric hover:text-electric-600"
    >
      {done ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}

/** Marks an inquiry as read once the admin has opened it. */
export function MarkReadOnMount({ action }: { action: () => Promise<ActionState> }) {
  const router = useRouter();
  useEffect(() => {
    let cancelled = false;
    action().then(() => !cancelled && router.refresh());
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
