import "server-only";
import { adminDb } from "@/lib/supabase/admin";

// Archivos del almacenamiento privado de Supabase (bucket "private"). Se suben con scripts/subir-archivos.ts.
// No están en el repositorio porque es público: firmas, sello y la guía de marca aún sin aprobar.
export const BUCKET = "private";

export const FILES = {
  certificateBackground: "templates/certificate-background.jpg",
  membershipSignature: "templates/membership-signature.png",
  treasurerSignature: "templates/treasurer-signature.png",
  seal: "templates/seal.png",
  logo: "kit/logos/ICF-logo-colour-full-TM.png",
  fontRegular: "fonts/NotoSans-Regular.ttf",
  fontBold: "fonts/NotoSans-Bold.ttf",
  fontChinese: "fonts/NotoSansSC-Regular.otf",
} as const;

const GUIDE = (lang: string) => `kit/guide/ICF-brand-guidelines-2026-${lang.toUpperCase()}.pdf`;
const LOGOS = [
  "ICF-logo-colour-full-TM", "ICF-logo-colour-TM", "ICF-logo-black-full-TM", "ICF-logo-black-TM",
  "ICF-logo-white-full-TM", "ICF-logo-white-TM",
];

// Los archivos fijos se guardan en memoria mientras el servidor esté vivo.
const cache = new Map<string, Promise<Buffer>>();

export function storageFile(path: string): Promise<Buffer> {
  let p = cache.get(path);
  if (!p) {
    p = adminDb().storage.from(BUCKET).download(path).then(async ({ data, error }) => {
      if (error || !data) throw new Error(`No se pudo leer ${path} del almacenamiento: ${error?.message ?? "vacío"}`);
      return Buffer.from(await data.arrayBuffer());
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return p;
}

export type Attachment = { filename: string; content: Buffer; contentType: string; cid?: string };

/** Logos con ™ (PNG y SVG) y la guía de marca: en inglés y, si es otro, en el idioma del contacto. */
export async function kitAttachments(language: string): Promise<Attachment[]> {
  const langs = ["en", ...(["es", "ru", "zh"].includes(language) ? [language] : [])];
  const guides = langs.map(async (l) => ({
    filename: `ICF-brand-guidelines-2026-${l.toUpperCase()}.pdf`, content: await storageFile(GUIDE(l)), contentType: "application/pdf",
  }));
  const logos = LOGOS.flatMap((name) => [
    { filename: `${name}.png`, path: `kit/logos/${name}.png`, contentType: "image/png" },
    { filename: `${name}.svg`, path: `kit/logos/${name}.svg`, contentType: "image/svg+xml" },
  ]).map(async (f) => ({ filename: f.filename, content: await storageFile(f.path), contentType: f.contentType }));
  return Promise.all([...guides, ...logos]);
}

/** Guarda un documento generado (certificado, factura) y devuelve su ruta. */
export async function saveDocument(path: string, pdf: Uint8Array) {
  const { error } = await adminDb().storage.from(BUCKET).upload(path, pdf, { contentType: "application/pdf", upsert: true });
  if (error) throw new Error(`No se pudo guardar ${path}: ${error.message}`);
  return path;
}
