import { MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/utils";

export function WhatsAppFloat({ number }: { number: string }) {
  if (!number) return null;
  const href = whatsappUrl(number, "Hello Lumivex, I would like to discuss a project.");
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Lumivex on WhatsApp (opens in a new tab)"
      className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#128C4A] text-white shadow-lg shadow-black/25 transition hover:scale-105 hover:bg-[#0f7a40] focus-visible:outline-offset-4"
    >
      <MessageCircle className="h-6 w-6" aria-hidden />
    </a>
  );
}
