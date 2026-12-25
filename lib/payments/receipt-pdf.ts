import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatMoneyPlain } from "./money";

export async function buildReceiptPdf(d: {
  number: string;
  issuedAt: Date;
  clientName: string;
  clientEmail: string;
  invoiceNumber: string;
  description: string;
  projectTitle: string;
  projectReference: string;
  amount: number;
  currency: string;
  paymentReference: string;
  channel?: string | null;
}) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const navy = rgb(0.027, 0.078, 0.149);
  page.drawRectangle({ x: 0, y: 762, width: 595, height: 80, color: navy });
  page.drawText("Lumivex Digital Solutions Ltd", { x: 40, y: 805, size: 18, font: bold, color: rgb(1, 1, 1) });
  page.drawText("Nsukka, Enugu State, Nigeria", { x: 40, y: 785, size: 10, font, color: rgb(0.6, 0.75, 0.98) });
  page.drawText("PAYMENT RECEIPT", { x: 40, y: 720, size: 20, font: bold, color: navy });
  const rows: [string, string][] = [
    ["Receipt number", d.number],
    ["Date issued", d.issuedAt.toISOString().slice(0, 10)],
    ["Received from", `${d.clientName} <${d.clientEmail}>`],
    ["Project", `${d.projectTitle} (${d.projectReference})`],
    ["Invoice", d.invoiceNumber],
    ["For", d.description],
    ["Payment reference", d.paymentReference],
    ["Payment method", d.channel ?? "Paystack"],
  ];
  let y = 680;
  for (const [k, v] of rows) {
    page.drawText(k, { x: 40, y, size: 10, font, color: rgb(0.3, 0.35, 0.44) });
    page.drawText(v.slice(0, 80), { x: 190, y, size: 10, font: bold, color: navy });
    y -= 24;
  }
  page.drawLine({ start: { x: 40, y: y + 8 }, end: { x: 555, y: y + 8 }, thickness: 1, color: rgb(0.88, 0.91, 0.95) });
  page.drawText("Amount paid", { x: 40, y: y - 20, size: 12, font });
  page.drawText(formatMoneyPlain(d.amount, d.currency), { x: 190, y: y - 22, size: 16, font: bold, color: navy });
  page.drawText("Payment verified directly with Paystack. This receipt is issued only for verified transactions.", { x: 40, y: 60, size: 8, font, color: rgb(0.4, 0.45, 0.53) });
  return pdf.save();
}
