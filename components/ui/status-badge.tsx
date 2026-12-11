import { cn, PROJECT_STATUS_LABELS } from "@/lib/utils";

const styles: Record<string, string> = {
  live: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  completed: "bg-blue-50 text-blue-800 ring-blue-200",
  in_development: "bg-amber-50 text-amber-900 ring-amber-200",
  prototype: "bg-violet-50 text-violet-800 ring-violet-200",
};
const dots: Record<string, string> = {
  live: "bg-emerald-500",
  completed: "bg-blue-500",
  in_development: "bg-amber-500",
  prototype: "bg-violet-500",
};

export function StatusBadge({ status, className }: { status: keyof typeof PROJECT_STATUS_LABELS; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        styles[status],
        className,
      )}
    >
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", dots[status])} />
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}
