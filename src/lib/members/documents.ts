import "server-only";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { FILES, storageFile } from "./kit";

// Certificado y factura en PDF, con el mismo diseño que las plantillas de Google Docs del Apps Script
// ("a certificate template" y "Template Membership Invoice"). Medidas tomadas de esas plantillas, en puntos.

const GREEN = rgb(0, 0.2824, 0.2275);
const BLUE = rgb(0.0196, 0.3882, 0.7569);
const BLUE_DARK = rgb(0.1843, 0.3294, 0.5882);
const INK = rgb(0, 0, 0);
const LINE = rgb(0.35, 0.35, 0.35);

const HAS_CJK = /[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/;

type Fonts = { regular: PDFFont; bold: PDFFont; cjk: () => Promise<PDFFont> };

async function setup() {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [regular, bold] = await Promise.all([
    storageFile(FILES.fontRegular).then((b) => pdf.embedFont(b, { subset: true })),
    storageFile(FILES.fontBold).then((b) => pdf.embedFont(b, { subset: true })),
  ]);
  let cjk: Promise<PDFFont> | null = null;
  const fonts: Fonts = {
    regular, bold,
    cjk: () => (cjk ??= storageFile(FILES.fontChinese).then((b) => pdf.embedFont(b, { subset: true }))),
  };
  pdf.setProducer("icfconnect.net");
  pdf.setAuthor("International Camping Fellowship");
  return { pdf, fonts };
}

/** La fuente que sirve para ese texto: Noto Sans (latino y cirílico) o Noto Sans SC si trae chino. */
async function fontFor(text: string, fonts: Fonts, bold: boolean) {
  return HAS_CJK.test(text) ? fonts.cjk() : bold ? fonts.bold : fonts.regular;
}

type TextOpts = { size: number; bold?: boolean; color?: RGB; maxWidth?: number };

/** Escribe texto; `top` es la distancia desde arriba de la hoja hasta la línea base. Devuelve el ancho. */
async function text(page: PDFPage, fonts: Fonts, s: string, x: number | { center: number } | { right: number }, top: number, o: TextOpts) {
  const font = await fontFor(s, fonts, Boolean(o.bold));
  let size = o.size;
  while (o.maxWidth && size > 7 && font.widthOfTextAtSize(s, size) > o.maxWidth) size -= 0.5;
  const w = font.widthOfTextAtSize(s, size);
  const left = typeof x === "number" ? x : "center" in x ? x.center - w / 2 : x.right - w;
  page.drawText(s, { x: left, y: page.getHeight() - top, size, font, color: o.color ?? INK });
  return w;
}

async function image(pdf: PDFDocument, path: string) {
  const bytes = await storageFile(path);
  return path.endsWith(".png") ? pdf.embedPng(bytes) : pdf.embedJpg(bytes);
}

export type CertificateData = {
  memberName: string;
  country: string;
  membershipType: string; // "Camp Membership", "Individual Membership"…
  startDate: string; // dd/mm/yyyy
  expiryDate: string;
};

export async function certificatePdf(d: CertificateData): Promise<Uint8Array> {
  const { pdf, fonts } = await setup();
  pdf.setTitle(`ICF Certificate of Membership – ${d.memberName}`);
  const page = pdf.addPage([756, 522]);
  const H = 522;
  const [bg, logo, seal, signature] = await Promise.all([
    image(pdf, FILES.certificateBackground), image(pdf, FILES.logo), image(pdf, FILES.seal), image(pdf, FILES.membershipSignature),
  ]);
  page.drawImage(bg, { x: 0.4, y: H - 528.3, width: 758.3, height: 578.2 });
  page.drawImage(logo, { x: 80, y: H - 32 - 87, width: 135, height: 87 });
  page.drawImage(seal, { x: 104, y: H - 482.2, width: 92, height: 100.4 });
  page.drawImage(signature, { x: 386, y: H - 478, width: 150, height: 150 * (signature.height / signature.width) });

  const c = { center: 384.5 };
  await text(page, fonts, "Certificate of Membership", c, 182, { size: 22, bold: true, color: GREEN });
  await text(page, fonts, "This will certify that:", c, 218, { size: 11, bold: true, color: GREEN });
  await text(page, fonts, d.memberName, c, 257, { size: 18, color: GREEN, maxWidth: 440 });
  await text(page, fonts, "FROM:", c, 274, { size: 9, bold: true, color: GREEN });
  await text(page, fonts, d.country, c, 292, { size: 14, color: GREEN, maxWidth: 440 });
  await text(page, fonts, `Has an active ${d.membershipType} with the`, c, 326, { size: 11, bold: true, color: GREEN });
  await text(page, fonts, "International Camping Fellowship", c, 373, { size: 24, bold: true, color: GREEN });
  await text(page, fonts, `${d.startDate} – ${d.expiryDate}`, c, 416, { size: 11, bold: true, color: GREEN });
  return pdf.save();
}

/** Certificado de aniversario (milestone), con el mismo fondo, logo, sello y firma que el de membresía. */
export async function milestonePdf(d: { memberName: string; country: string; years: number; foundingYear: number; year: number }): Promise<Uint8Array> {
  const { pdf, fonts } = await setup();
  pdf.setTitle(`ICF Anniversary Certificate – ${d.memberName}`);
  const page = pdf.addPage([756, 522]);
  const H = 522;
  const [bg, logo, seal, signature] = await Promise.all([
    image(pdf, FILES.certificateBackground), image(pdf, FILES.logo), image(pdf, FILES.seal), image(pdf, FILES.membershipSignature),
  ]);
  page.drawImage(bg, { x: 0.4, y: H - 528.3, width: 758.3, height: 578.2 });
  page.drawImage(logo, { x: 80, y: H - 32 - 87, width: 135, height: 87 });
  page.drawImage(seal, { x: 104, y: H - 482.2, width: 92, height: 100.4 });
  page.drawImage(signature, { x: 386, y: H - 478, width: 150, height: 150 * (signature.height / signature.width) });

  const c = { center: 384.5 };
  await text(page, fonts, "Certificate of Anniversary", c, 182, { size: 22, bold: true, color: GREEN });
  await text(page, fonts, "The International Camping Fellowship congratulates", c, 218, { size: 11, bold: true, color: GREEN });
  await text(page, fonts, d.memberName, c, 257, { size: 18, color: GREEN, maxWidth: 440 });
  await text(page, fonts, d.country, c, 285, { size: 13, color: GREEN, maxWidth: 440 });
  await text(page, fonts, "on celebrating", c, 322, { size: 11, bold: true, color: GREEN });
  await text(page, fonts, `${d.years} Years`, c, 368, { size: 30, bold: true, color: GREEN });
  await text(page, fonts, `${d.foundingYear} – ${d.year}`, c, 404, { size: 11, bold: true, color: GREEN });
  return pdf.save();
}

export type InvoiceLine = { label: string; amount: string };
export type InvoiceData = {
  number: string; // "2026-0007"
  date: string; // dd/mm/yyyy
  from: string[]; // ICF: nombre, dirección, número fiscal (ajuste invoice_from)
  organization: string;
  country: string;
  contactName: string;
  email: string;
  lines: InvoiceLine[];
  total: string;
  paidWith: string; // "Bank transfer", "Collected by …"
  signer: string[]; // ajuste invoice_signer
};

export async function invoicePdf(d: InvoiceData): Promise<Uint8Array> {
  const { pdf, fonts } = await setup();
  pdf.setTitle(`ICF Invoice ${d.number} – ${d.organization}`);
  const page = pdf.addPage([612, 792]);
  const H = 792;
  const [logo, signature] = await Promise.all([image(pdf, FILES.logo), image(pdf, FILES.treasurerSignature)]);
  page.drawImage(logo, { x: 249, y: H - 22.8 - 73.6, width: 114, height: 73.6 });

  await text(page, fonts, "INVOICE", { center: 306 }, 172, { size: 20, color: BLUE });
  await text(page, fonts, `Date: ${d.date}`, 54, 206, { size: 10 });
  await text(page, fonts, `Invoice No. ${d.number}`, { right: 550 }, 206, { size: 10 });

  // Cuadro de dos columnas: quién recibe el pago (ICF) y de quién.
  const right: [string, string][] = [
    ["Company", d.organization], ["Country", d.country], ["Contact Person", d.contactName], ["Email", d.email],
  ];
  const rows = Math.max(d.from.length, right.length);
  const top = 222.5, head = 250.5, bottom = head + rows * 17 + 6;
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    page.drawLine({ start: { x: x1, y: H - y1 }, end: { x: x2, y: H - y2 }, thickness: 0.75, color: LINE });
  line(54, top, 550, top); line(54, head, 550, head); line(54, bottom, 550, bottom);
  line(54.5, top, 54.5, bottom); line(259.5, top, 259.5, bottom); line(549.5, top, 549.5, bottom);
  await text(page, fonts, "Payment Received By:", 59, 244, { size: 12, color: BLUE_DARK });
  await text(page, fonts, "From:", 265, 244, { size: 12, color: BLUE_DARK });
  for (const [i, s] of d.from.entries()) await text(page, fonts, s, 59, head + 14 + i * 17, { size: 9.5, maxWidth: 195 });
  for (const [i, [label, value]] of right.entries()) {
    const w = await text(page, fonts, `${label}: `, 265, head + 14 + i * 17, { size: 9.5 });
    await text(page, fonts, value, 265 + w, head + 14 + i * 17, { size: 9.5, maxWidth: 280 - w });
  }

  let y = bottom + 40;
  await text(page, fonts, "Description:", 54, y, { size: 12, color: BLUE_DARK });
  y += 30;
  for (const [i, l] of d.lines.entries()) {
    await text(page, fonts, `${i + 1}.  ${l.label}`, 70, y, { size: 10, maxWidth: 380 });
    await text(page, fonts, l.amount, { right: 550 }, y, { size: 10 });
    y += 18;
  }
  line(360, y - 8, 550, y - 8);
  y += 10;
  await text(page, fonts, "TOTAL PAID:", { right: 470 }, y, { size: 10, bold: true });
  await text(page, fonts, d.total, { right: 550 }, y, { size: 10, bold: true });
  y += 18;
  await text(page, fonts, `Payment: ${d.paidWith}`, { right: 550 }, y, { size: 8.5, color: LINE, maxWidth: 400 });

  y = Math.max(y + 60, 554 + 14);
  await text(page, fonts, "With thanks,", 54, y, { size: 11 });
  const sw = 110, sh = sw * (signature.height / signature.width);
  page.drawImage(signature, { x: 58, y: H - (y + 18 + sh), width: sw, height: sh });
  y += 18 + sh + 30;
  for (const [i, s] of d.signer.entries()) await text(page, fonts, s, 54, y + i * 18, { size: 11 });
  return pdf.save();
}
