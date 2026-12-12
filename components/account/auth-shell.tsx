import type { ReactNode } from "react";
import { Container, Section } from "@/components/ui/section";

export function AuthShell({ title, intro, children, wide }: { title: string; intro?: string; children: ReactNode; wide?: boolean }) {
  return (
    <Section tone="soft" className="min-h-[70dvh]">
      <Container className={wide ? "max-w-2xl" : "max-w-md"}>
        <h1 className="font-heading text-3xl font-semibold text-ink">{title}</h1>
        {intro && <p className="mt-2 text-ink-soft">{intro}</p>}
        <div className="mt-8 rounded-2xl border border-line bg-white p-7 shadow-card">{children}</div>
      </Container>
    </Section>
  );
}
