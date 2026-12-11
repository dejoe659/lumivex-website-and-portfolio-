import type { Metadata } from "next";
import { PageHero } from "@/components/public/page-hero";
import { Container, Section } from "@/components/ui/section";
import { unsubscribeNewsletter } from "@/actions/public";
import { SubmitButton } from "@/components/ui/form";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string; done?: string }> }) {
  const { token, done } = await searchParams;
  async function action(fd: FormData) {
    "use server";
    await unsubscribeNewsletter(fd);
    const { redirect } = await import("next/navigation");
    redirect("/unsubscribe?done=1");
  }
  return (
    <>
      <PageHero title="Unsubscribe" crumbs={[{ label: "Unsubscribe" }]} />
      <Section>
        <Container className="max-w-xl">
          {done ? (
            <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">You have been unsubscribed and will no longer receive our emails.</p>
          ) : token ? (
            <form action={action} className="space-y-5">
              <p className="text-ink-soft">Click below to confirm that you no longer want to receive emails from Lumivex.</p>
              <input type="hidden" name="token" value={token} />
              <SubmitButton pendingText="Working…">Confirm unsubscribe</SubmitButton>
            </form>
          ) : (
            <p className="text-ink-soft">This unsubscribe link is invalid. Please use the link in the email you received.</p>
          )}
        </Container>
      </Section>
    </>
  );
}
