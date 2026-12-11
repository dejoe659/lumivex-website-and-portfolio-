import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "outline-dark" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-60 select-none whitespace-nowrap";
const variants: Record<Variant, string> = {
  primary:
    "bg-electric-600 text-white shadow-sm hover:bg-electric-700 hover:shadow-lift active:translate-y-px",
  secondary: "bg-white text-ink border border-line hover:border-electric hover:text-electric-600",
  ghost: "text-ink-soft hover:text-ink hover:bg-offwhite",
  "outline-dark":
    "border border-white/25 text-white hover:border-sky hover:text-sky bg-white/5 hover:bg-white/10",
  danger: "bg-red-600 text-white hover:bg-red-700",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-12 px-6 text-base",
};

export function btn(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn(base, variants[variant], sizes[size], extra);
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={btn(variant, size, className)} {...props} />;
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={btn(variant, size, className)} {...props} />;
}
