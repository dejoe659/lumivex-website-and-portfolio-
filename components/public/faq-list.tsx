import { ChevronDown } from "lucide-react";

export function FaqList({ items }: { items: { id: string; question: string; answer: string }[] }) {
  return (
    <div className="space-y-3">
      {items.map((f) => (
        <details key={f.id} name="faq" className="faq group rounded-xl border border-line bg-white/60 transition">
          <summary className="flex items-center justify-between gap-4 px-5 py-4 text-left font-heading text-[1.05rem] font-medium text-ink">
            {f.question}
            <ChevronDown className="faq-chevron h-5 w-5 shrink-0 text-electric-600 transition-transform" aria-hidden />
          </summary>
          <div className="px-5 pb-5 pt-0 leading-relaxed text-ink-soft whitespace-pre-line">{f.answer}</div>
        </details>
      ))}
    </div>
  );
}
