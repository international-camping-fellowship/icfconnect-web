import "server-only";
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { Locale } from "@/i18n/config";
import { FILES, storageFile } from "@/lib/members/kit";
import { adminDb } from "@/lib/supabase/admin";
import { BUCKET } from "@/lib/members/kit";
import type { IcdcKind } from "./data";

// Certificado del ICDC y de Train the Trainers, en el idioma del curso (uno por idioma si el curso es en varios).
// Firman el ICDC Liaison (firma en el panel del ICDC) y el Lead Trainer del taller. Lleva número verificable.

export const LIAISON_SIGNATURE = "icdc/liaison-signature";

const GREEN = rgb(0, 0.2824, 0.2275);
const GREY = rgb(0.35, 0.35, 0.35);
const HAS_CJK = /[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/;

const T: Record<Locale, { title: string; certifies: string; completed: string; level: string; no: string; verify: string }> = {
  en: { title: "Certificate of Completion", certifies: "This certifies that", completed: "has successfully completed the", level: "and is recognized as {level}", no: "Certificate No. {no}", verify: "Verify at {url}" },
  es: { title: "Certificado de Acreditación", certifies: "Se certifica que", completed: "completó satisfactoriamente el", level: "con el nivel de {level}", no: "Certificado n.º {no}", verify: "Verifícalo en {url}" },
  ru: { title: "Сертификат об окончании", certifies: "Настоящим удостоверяется, что", completed: "успешно прошёл(-ла) полный курс", level: "с присвоением уровня {level}", no: "Сертификат № {no}", verify: "Проверить: {url}" },
  zh: { title: "结业证书", certifies: "兹证明", completed: "已圆满完成", level: "并获认定为 {level}", no: "证书编号 {no}", verify: "验证网址 {url}" },
};

export type IcdcCertificateData = {
  lang: Locale; kind: IcdcKind; courseName: string; name: string; place: string; dates: string;
  certificateNo: string; verifyUrl: string; level?: string | null;
  liaisonName: string; leadTrainerName: string | null; leadTrainerSignaturePath: string | null;
};

async function optionalFile(path: string | null) {
  if (!path) return null;
  const { data } = await adminDb().storage.from(BUCKET).download(path);
  return data ? { bytes: Buffer.from(await data.arrayBuffer()), png: path.endsWith(".png") } : null;
}

/** Firma del Liaison: la última que se subió (png o jpg). */
export async function liaisonSignaturePath() {
  const { data } = await adminDb().storage.from(BUCKET).list("icdc", { search: "liaison-signature" });
  const f = (data ?? []).sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""))[0];
  return f ? `icdc/${f.name}` : null;
}

export async function icdcCertificatePdf(d: IcdcCertificateData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [regular, bold] = await Promise.all([
    storageFile(FILES.fontRegular).then((b) => pdf.embedFont(b, { subset: true })),
    storageFile(FILES.fontBold).then((b) => pdf.embedFont(b, { subset: true })),
  ]);
  let cjk: PDFFont | null = null;
  const font = async (s: string, b = false) => (HAS_CJK.test(s) ? (cjk ??= await pdf.embedFont(await storageFile(FILES.fontChinese), { subset: true })) : b ? bold : regular);
  pdf.setTitle(`ICF ${d.courseName} – ${d.name}`);
  pdf.setAuthor("International Camping Fellowship");
  pdf.setProducer("icfconnect.net");

  const page: PDFPage = pdf.addPage([756, 522]);
  const H = 522;
  const img = async (bytes: Buffer, png: boolean) => (png ? pdf.embedPng(bytes) : pdf.embedJpg(bytes));
  const [bg, logo, seal] = await Promise.all([
    storageFile(FILES.certificateBackground).then((b) => pdf.embedJpg(b)),
    storageFile(FILES.logo).then((b) => pdf.embedPng(b)),
    storageFile(FILES.seal).then((b) => pdf.embedPng(b)),
  ]);
  page.drawImage(bg, { x: 0.4, y: H - 528.3, width: 758.3, height: 578.2 });
  page.drawImage(logo, { x: 80, y: H - 32 - 87, width: 135, height: 87 });
  page.drawImage(seal, { x: 330, y: H - 484, width: 84, height: 91.7 });

  const text = async (s: string, top: number, size: number, o: { bold?: boolean; color?: typeof GREEN; center?: number; max?: number } = {}) => {
    const f = await font(s, o.bold);
    let sz = size;
    const max = o.max ?? 560;
    while (sz > 7 && f.widthOfTextAtSize(s, sz) > max) sz -= 0.5;
    const w = f.widthOfTextAtSize(s, sz);
    page.drawText(s, { x: (o.center ?? 384.5) - w / 2, y: H - top, size: sz, font: f, color: o.color ?? GREEN });
  };

  const t = T[d.lang];
  await text(t.title, 170, 22, { bold: true });
  await text(t.certifies, 200, 11, { bold: true });
  await text(d.name, 234, 20, { max: 460 });
  await text(t.completed, 262, 11, { bold: true });
  await text(d.courseName, 292, 18, { bold: true, max: 520 });
  let y = 314;
  if (d.level) { await text(t.level.replace("{level}", d.level), y, 12, { bold: true }); y += 20; }
  await text([d.place, d.dates].filter(Boolean).join(" · "), y, 10, { max: 520 });

  // Firmas: ICDC Liaison (izquierda) y Lead Trainer (derecha).
  const sign = async (center: number, image: PDFImage | null, name: string, role: string) => {
    if (image) {
      const w = Math.min(130, 45 * (image.width / image.height));
      page.drawImage(image, { x: center - w / 2, y: H - 430, width: w, height: w * (image.height / image.width) });
    }
    page.drawLine({ start: { x: center - 85, y: H - 436 }, end: { x: center + 85, y: H - 436 }, thickness: 0.6, color: GREY });
    await text(name, 450, 10, { bold: true, center, max: 190 });
    await text(role, 463, 8.5, { center, color: GREY, max: 190 });
  };
  const [liaison, lead] = await Promise.all([optionalFile(await liaisonSignaturePath()), optionalFile(d.leadTrainerSignaturePath)]);
  await sign(200, liaison ? await img(liaison.bytes, liaison.png) : null, d.liaisonName, "ICDC Liaison");
  await sign(556, lead ? await img(lead.bytes, lead.png) : null, d.leadTrainerName ?? "", "Lead Trainer");

  await text(t.no.replace("{no}", d.certificateNo), 492, 8.5, { bold: true });
  await text(t.verify.replace("{url}", d.verifyUrl.replace(/^https:\/\//, "")), 504, 7, { color: GREY, max: 600 });
  return pdf.save();
}
