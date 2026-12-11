import { cn } from "@/lib/utils";

/** Original Lumivex mark: a peak with a point of light at its summit. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} role="img" aria-label="Lumivex logo" fill="none">
      <defs>
        <linearGradient id="lvx-g" x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1677FF" />
          <stop offset="1" stopColor="#60A5FA" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="#102C50" />
      <path d="M6.5 24.5 16 9l9.5 15.5" stroke="url(#lvx-g)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.5 24.5 16 17l4.5 7.5" stroke="#60A5FA" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="6.3" r="1.9" fill="#fff" />
    </svg>
  );
}

export function Logo({ name = "Lumivex", logoUrl, dark = true }: { name?: string; logoUrl?: string; dark?: boolean }) {
  const short = name.replace(/\s+(Digital Solutions\s*)?(Ltd\.?|Limited)?$/i, "").trim() || "Lumivex";
  return (
    <span className="inline-flex items-center gap-2.5">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={`${name} logo`} className="h-8 w-8 rounded-lg object-contain" />
      ) : (
        <LogoMark />
      )}
      <span className="leading-none">
        <span className={cn("block font-heading text-lg font-semibold tracking-tight", dark ? "text-white" : "text-ink")}>
          {short}
        </span>
        <span className={cn("mt-0.5 block text-[0.6rem] font-medium uppercase tracking-[0.2em]", dark ? "text-sky" : "text-electric-600")}>
          Digital Solutions
        </span>
      </span>
    </span>
  );
}
