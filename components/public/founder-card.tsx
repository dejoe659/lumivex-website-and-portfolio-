import Image from "next/image";
import { Github, Linkedin } from "@/components/ui/brand-icons";
import type { Founder } from "@/lib/data/founder";

export function FounderPhoto({ founder, size = "md" }: { founder: Pick<Founder, "name" | "photoUrl">; size?: "md" | "lg" }) {
  const initials = founder.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  const dims = size === "lg" ? "aspect-[4/5] w-full max-w-sm" : "aspect-[4/5] w-full max-w-[18rem]";
  return founder.photoUrl ? (
    <div className={`relative ${dims} overflow-hidden rounded-2xl border border-line shadow-card`}>
      <Image src={founder.photoUrl} alt={`Portrait of ${founder.name}`} fill sizes="(min-width: 1024px) 24rem, 80vw" className="object-cover" />
    </div>
  ) : (
    <div
      role="img"
      aria-label={`${founder.name} (photograph to be added)`}
      className={`relative ${dims} flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-navy to-midnight shadow-card`}
    >
      <div aria-hidden className="bg-grid absolute inset-0 opacity-70" />
      <span className="relative font-heading text-7xl font-semibold text-white/90">{initials}</span>
    </div>
  );
}

export function SocialLinks({ founder, dark }: { founder: Pick<Founder, "linkedinUrl" | "githubUrl" | "name">; dark?: boolean }) {
  const cls = dark
    ? "border-white/15 text-slate-300 hover:border-sky hover:text-sky"
    : "border-line text-ink-soft hover:border-electric hover:text-electric-600";
  return (
    <ul className="flex gap-2">
      {founder.linkedinUrl && (
        <li>
          <a href={founder.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`${founder.name} on LinkedIn (opens in a new tab)`} className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition ${cls}`}>
            <Linkedin className="h-[18px] w-[18px]" aria-hidden />
          </a>
        </li>
      )}
      {founder.githubUrl && (
        <li>
          <a href={founder.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={`${founder.name} on GitHub (opens in a new tab)`} className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition ${cls}`}>
            <Github className="h-[18px] w-[18px]" aria-hidden />
          </a>
        </li>
      )}
    </ul>
  );
}
