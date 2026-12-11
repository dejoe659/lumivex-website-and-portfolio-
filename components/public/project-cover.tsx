import Image from "next/image";
import { cn } from "@/lib/utils";

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Cover image for a project/post. When no image has been uploaded we render an original
 * generated graphic (monogram over a peak pattern) instead of a fake screenshot or stock placeholder.
 */
export function ProjectCover({
  src,
  title,
  slug,
  priority,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  className,
}: {
  src?: string | null;
  title: string;
  slug: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  if (src) {
    return (
      <div className={cn("relative aspect-[16/10] overflow-hidden bg-offwhite", className)}>
        <Image src={src} alt={`${title} cover image`} fill sizes={sizes} priority={priority} className="object-cover transition duration-500 group-hover:scale-[1.03]" />
      </div>
    );
  }
  const h = hash(slug);
  const a = 20 + (h % 40);
  const b = 55 + ((h >> 3) % 30);
  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div className={cn("relative aspect-[16/10] overflow-hidden bg-midnight", className)} role="img" aria-label={`${title} (no screenshot published yet)`}>
      <svg viewBox="0 0 320 200" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <linearGradient id={`pc-${slug}`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#102C50" />
            <stop offset="1" stopColor="#071426" />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill={`url(#pc-${slug})`} />
        <path d={`M-10 200 L${a + 40} ${70 + (h % 30)} L${a + 120} 200 Z`} fill="#1677FF" fillOpacity=".35" />
        <path d={`M${b} 200 L${b + 90} ${40 + ((h >> 2) % 40)} L${b + 220} 200 Z`} fill="#60A5FA" fillOpacity=".22" />
        <circle cx={b + 90} cy={40 + ((h >> 2) % 40)} r="3" fill="#fff" />
        <g stroke="#60A5FA" strokeOpacity=".12">
          {Array.from({ length: 8 }).map((_, i) => (
            <line key={i} x1={i * 46} y1="0" x2={i * 46} y2="200" />
          ))}
        </g>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading text-5xl font-semibold tracking-tight text-white/90">
        {initials}
      </span>
    </div>
  );
}
