import "server-only";
import { Resend } from "resend";

export type EmailResult = "sent" | "not_configured" | "failed";

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(opts: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<EmailResult> {
  if (!emailConfigured()) return "not_configured";
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM!,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      replyTo: opts.replyTo,
    });
    if (error) {
      console.error("[email] Resend error:", error.name, error.message);
      return "failed";
    }
    return "sent";
  } catch (err) {
    console.error("[email] send failed:", err instanceof Error ? err.message : err);
    return "failed";
  }
}
