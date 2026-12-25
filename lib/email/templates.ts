import "server-only";
import { escapeHtml as e } from "@/lib/security";
import { absoluteUrl } from "@/lib/utils";

type Row = [label: string, value: string | undefined | null];

function layout(opts: { preheader: string; heading: string; intro: string; rows?: Row[]; body?: string; cta?: { label: string; href: string }; footer?: string }) {
  const rows = (opts.rows ?? [])
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #e1e8f2;width:36%;font-size:13px;color:#4a5a70;vertical-align:top">${e(k)}</td><td style="padding:10px 0;border-bottom:1px solid #e1e8f2;font-size:14px;color:#0b1b30;white-space:pre-wrap">${e(String(v))}</td></tr>`,
    )
    .join("");
  return `<!doctype html><html lang="en"><body style="margin:0;background:#f4f7fc;font-family:Inter,Segoe UI,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${e(opts.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fc;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e1e8f2">
<tr><td style="background:#071426;padding:24px 32px"><span style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.02em">Lumivex</span> <span style="font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#60a5fa;margin-left:6px">Digital Solutions</span></td></tr>
<tr><td style="height:3px;background:linear-gradient(90deg,#1677ff,#60a5fa)"></td></tr>
<tr><td style="padding:32px">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0b1b30">${e(opts.heading)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:#4a5a70">${e(opts.intro)}</p>
${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px">${rows}</table>` : ""}
${opts.body ? `<p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:#4a5a70">${opts.body}</p>` : ""}
${opts.cta ? `<a href="${e(opts.cta.href)}" style="display:inline-block;background:#0f5fd9;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:8px">${e(opts.cta.label)}</a>` : ""}
</td></tr>
<tr><td style="padding:20px 32px;background:#f4f7fc;font-size:12px;line-height:1.6;color:#4a5a70">${opts.footer ?? "Lumivex Digital Solutions Ltd · Nsukka, Enugu State, Nigeria<br>Innovation at the Peak of Light."}</td></tr>
</table></td></tr></table></body></html>`;
}

function textOf(parts: Array<string | undefined>) {
  return parts.filter(Boolean).join("\n");
}

export function inquiryNotification(d: {
  reference: string;
  fullName: string;
  email: string;
  phone?: string;
  organisation?: string;
  service?: string;
  budget?: string;
  timeline?: string;
  message: string;
}) {
  const rows: Row[] = [
    ["Reference", d.reference],
    ["Name", d.fullName],
    ["Email", d.email],
    ["Phone", d.phone],
    ["Organisation", d.organisation],
    ["Service", d.service],
    ["Budget", d.budget],
    ["Timeline", d.timeline],
    ["Message", d.message],
  ];
  return {
    subject: `New inquiry ${d.reference} from ${d.fullName}`,
    html: layout({
      preheader: `New website inquiry from ${d.fullName}`,
      heading: "New website inquiry",
      intro: "Someone has contacted Lumivex through the website contact form.",
      rows,
      cta: { label: "Open in dashboard", href: absoluteUrl("/admin/inquiries") },
    }),
    text: textOf(rows.map(([k, v]) => (v ? `${k}: ${v}` : undefined))),
  };
}

export function inquiryConfirmation(d: { reference: string; fullName: string; message: string }) {
  return {
    subject: `We received your inquiry (${d.reference})`,
    html: layout({
      preheader: "Thank you for contacting Lumivex Digital Solutions.",
      heading: `Thank you, ${d.fullName.split(" ")[0]}`,
      intro: "We have received your message and will get back to you as soon as possible, usually within one to two working days.",
      rows: [
        ["Your reference", d.reference],
        ["Your message", d.message],
      ],
      body: "If your request is urgent you can also reach us on WhatsApp or by replying to this email.",
    }),
    text: `Thank you, ${d.fullName}.\n\nWe received your inquiry (reference ${d.reference}) and will respond shortly.\n\nYour message:\n${d.message}`,
  };
}

export function quoteNotification(d: {
  reference: string;
  fullName: string;
  email: string;
  phone?: string;
  organisation?: string;
  serviceCategory: string;
  description: string;
  budget?: string;
  timeline?: string;
}) {
  const rows: Row[] = [
    ["Reference", d.reference],
    ["Name", d.fullName],
    ["Email", d.email],
    ["Phone", d.phone],
    ["Organisation", d.organisation],
    ["Service", d.serviceCategory],
    ["Budget", d.budget],
    ["Timeline", d.timeline],
    ["Project description", d.description],
  ];
  return {
    subject: `New quote request ${d.reference} · ${d.serviceCategory}`,
    html: layout({
      preheader: `Quote request from ${d.fullName}`,
      heading: "New quote request",
      intro: "A visitor has requested a project quotation.",
      rows,
      cta: { label: "Open in dashboard", href: absoluteUrl("/admin/quotes") },
    }),
    text: textOf(rows.map(([k, v]) => (v ? `${k}: ${v}` : undefined))),
  };
}

export function quoteConfirmation(d: { reference: string; fullName: string; serviceCategory: string }) {
  return {
    subject: `Your quote request (${d.reference})`,
    html: layout({
      preheader: "We have received your quote request.",
      heading: `Thank you, ${d.fullName.split(" ")[0]}`,
      intro: "We have received your quote request and will review the details. We'll contact you to discuss scope and provide a tailored quotation.",
      rows: [
        ["Your reference", d.reference],
        ["Service", d.serviceCategory],
      ],
    }),
    text: `Thank you, ${d.fullName}.\n\nWe received your quote request (reference ${d.reference}) for ${d.serviceCategory} and will be in touch.`,
  };
}

export function newsletterWelcome(d: { unsubscribeToken: string }) {
  const unsub = absoluteUrl(`/unsubscribe?token=${encodeURIComponent(d.unsubscribeToken)}`);
  return {
    subject: "You're subscribed to Lumivex updates",
    html: layout({
      preheader: "Thanks for subscribing.",
      heading: "You're subscribed",
      intro: "Thank you for subscribing to updates from Lumivex Digital Solutions. We will only send occasional, relevant emails.",
      footer: `You are receiving this because you subscribed on our website. <a href="${e(unsub)}" style="color:#0f5fd9">Unsubscribe</a> at any time.`,
    }),
    text: `You're subscribed to Lumivex updates.\n\nUnsubscribe any time: ${unsub}`,
  };
}

export function passwordResetEmail(d: { name: string; url: string }) {
  return {
    subject: "Reset your Lumivex password",
    html: layout({
      preheader: "Use this link to choose a new password.",
      heading: "Reset your password",
      intro: `Hello ${d.name}, we received a request to reset the password for your Lumivex account. The link works for one hour.`,
      cta: { label: "Choose a new password", href: d.url },
      body: "If you did not ask for this, you can ignore this email and your password will stay the same.",
    }),
    text: textOf([`Hello ${d.name},`, "Use this link to reset your Lumivex password (valid for one hour):", d.url, "If you did not request this, ignore this email."]),
  };
}

export function invoiceIssuedEmail(d: { name: string; invoiceNumber: string; projectTitle: string; description: string; amount: string; url: string }) {
  return {
    subject: `Invoice ${d.invoiceNumber} from Lumivex`,
    html: layout({
      preheader: `Invoice ${d.invoiceNumber} is ready to pay.`,
      heading: "Your invoice is ready",
      intro: `Hello ${d.name}, an invoice has been issued for your project. Payment is made securely through Paystack from your account.`,
      rows: [["Invoice", d.invoiceNumber], ["Project", d.projectTitle], ["For", d.description], ["Amount due", d.amount]],
      cta: { label: "View and pay invoice", href: d.url },
    }),
    text: textOf([`Hello ${d.name},`, `Invoice ${d.invoiceNumber} (${d.description}) for ${d.projectTitle}: ${d.amount}.`, `Pay securely: ${d.url}`]),
  };
}

export function paymentConfirmedEmail(d: { name: string; invoiceNumber: string; receiptNumber: string; projectTitle: string; amount: string; reference: string; url: string; commenced: boolean }) {
  return {
    subject: `Payment confirmed – ${d.invoiceNumber}`,
    html: layout({
      preheader: "We have verified your payment with Paystack.",
      heading: "Payment verified",
      intro: `Hello ${d.name}, we have verified your payment directly with Paystack. Thank you.`,
      rows: [["Invoice", d.invoiceNumber], ["Receipt", d.receiptNumber], ["Project", d.projectTitle], ["Amount", d.amount], ["Payment reference", d.reference]],
      body: d.commenced ? "Your deposit is confirmed, so your project is now ready to commence. We will be in touch with next steps." : undefined,
      cta: { label: "View receipt", href: d.url },
    }),
    text: textOf([`Hello ${d.name},`, `Your payment of ${d.amount} for ${d.invoiceNumber} was verified. Receipt ${d.receiptNumber}.`, d.url]),
  };
}

export function adminPaymentAlertEmail(d: { kind: "success" | "failed" | "verification_failed"; reference: string; invoiceNumber: string; client: string; amount: string; detail?: string; url: string }) {
  const title = d.kind === "success" ? "Payment verified" : d.kind === "failed" ? "Payment failed" : "Payment verification FAILED";
  return {
    subject: `[Lumivex] ${title} – ${d.invoiceNumber}`,
    html: layout({
      preheader: title,
      heading: title,
      intro: d.kind === "verification_failed" ? "A transaction did not pass verification and was NOT marked as paid. Please review it." : "A client payment event was recorded.",
      rows: [["Client", d.client], ["Invoice", d.invoiceNumber], ["Amount", d.amount], ["Reference", d.reference], ["Detail", d.detail]],
      cta: { label: "Open transaction", href: d.url },
    }),
    text: textOf([title, `${d.client} · ${d.invoiceNumber} · ${d.amount}`, `Ref ${d.reference}`, d.detail, d.url]),
  };
}

export function verifyEmailEmail(d: { name: string; url: string }) {
  return {
    subject: "Verify your Lumivex email address",
    html: layout({
      preheader: "Confirm your email to enable quotes and payments.",
      heading: "Verify your email address",
      intro: `Hello ${d.name}, please confirm this email address to activate payments and project features on your Lumivex account. The link is valid for 24 hours.`,
      cta: { label: "Verify email", href: d.url },
      body: "This confirms you control this email address. It is not an identity (KYC) check. If you did not create an account, ignore this email.",
    }),
    text: textOf([`Hello ${d.name},`, "Verify your email for your Lumivex account (valid 24 hours):", d.url]),
  };
}

export function quotationSentEmail(d: { name: string; reference: string; title: string; amount: string; url: string }) {
  return {
    subject: `Your Lumivex quotation ${d.reference}`,
    html: layout({
      preheader: "Your official quotation is ready to review.",
      heading: "Your quotation is ready",
      intro: `Hello ${d.name}, we have prepared an official quotation for you. Please review the scope and terms, then accept it from your account.`,
      rows: [["Reference", d.reference], ["Project", d.title], ["Total", d.amount]],
      body: "Payment is in three stages: 70% deposit before development begins, 20% when the near-completion milestone is approved, and 10% before final handover.",
      cta: { label: "Review quotation", href: d.url },
    }),
    text: textOf([`Hello ${d.name},`, `Quotation ${d.reference} – ${d.title}: ${d.amount}.`, d.url]),
  };
}

export function milestonePaymentRequestEmail(d: { name: string; projectTitle: string; stageLabel: string; invoiceNumber: string; amount: string; url: string; final: boolean }) {
  return {
    subject: `${d.final ? "Final payment" : "Milestone payment"} requested – ${d.projectTitle}`,
    html: layout({
      preheader: d.stageLabel,
      heading: d.final ? "Your project is ready for final review" : "Your project has reached near completion",
      intro: `Hello ${d.name}, ${d.final ? "the final stage of your project has been reached." : "an administrator has approved the near-completion milestone."} An invoice is ready. You choose when to pay. Nothing is charged automatically.`,
      rows: [["Project", d.projectTitle], ["Invoice", d.invoiceNumber], ["For", d.stageLabel], ["Amount due", d.amount]],
      cta: { label: "View and pay invoice", href: d.url },
    }),
    text: textOf([`Hello ${d.name},`, `${d.stageLabel} for ${d.projectTitle}: ${d.amount} (${d.invoiceNumber}).`, d.url]),
  };
}

export function projectEventEmail(d: { name: string; projectTitle: string; heading: string; message: string; url: string }) {
  return {
    subject: `${d.heading} – ${d.projectTitle}`,
    html: layout({ preheader: d.heading, heading: d.heading, intro: `Hello ${d.name}, ${d.message}`, rows: [["Project", d.projectTitle]], cta: { label: "Open your project", href: d.url } }),
    text: textOf([`Hello ${d.name},`, d.message, d.url]),
  };
}
