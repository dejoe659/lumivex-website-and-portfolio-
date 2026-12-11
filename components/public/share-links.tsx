import { MessageCircle } from "lucide-react";
import { Facebook, Linkedin, Twitter } from "@/components/ui/brand-icons";

export function ShareLinks({ url, title }: { url: string; title: string }) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const items = [
    { href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, label: "LinkedIn", Icon: Linkedin },
    { href: `https://twitter.com/intent/tweet?url=${u}&text=${t}`, label: "X (Twitter)", Icon: Twitter },
    { href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, label: "Facebook", Icon: Facebook },
    { href: `https://wa.me/?text=${t}%20${u}`, label: "WhatsApp", Icon: MessageCircle },
  ];
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-ink-soft">Share</span>
      <ul className="flex gap-2">
        {items.map(({ href, label, Icon }) => (
          <li key={label}>
            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${label} (opens in a new tab)`} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink-soft transition hover:border-electric hover:text-electric-600">
              <Icon className="h-4 w-4" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
