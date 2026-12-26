import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import { supabaseUrl } from "@/lib/supabase/config";
import { BUCKET } from "./kit";

// Logos de los Business Affiliates. Mientras la solicitud espera el pago, el logo queda en el almacenamiento privado;
// al confirmarse pasa al bucket público "logos" y sale en la página de Business Affiliates.

const PUBLIC_BUCKET = "logos";
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, { ext: string; magic: (b: Buffer) => boolean }> = {
  "image/png": { ext: "png", magic: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/webp": { ext: "webp", magic: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
};

/** Revisa el archivo subido: PNG, JPG o WebP de hasta 2 MB (se mira el contenido, no solo el nombre). */
export async function readLogo(v: FormDataEntryValue | null): Promise<{ buf: Buffer; type: string; ext: string } | "none" | "invalid"> {
  if (!v || typeof v === "string" || v.size === 0) return "none";
  const t = TYPES[v.type];
  if (!t || v.size > MAX_LOGO_BYTES) return "invalid";
  const buf = Buffer.from(await v.arrayBuffer());
  return t.magic(buf) ? { buf, type: v.type, ext: t.ext } : "invalid";
}

export async function saveApplicationLogo(applicationId: string, logo: { buf: Buffer; type: string; ext: string }) {
  const path = `applications/${applicationId}.${logo.ext}`;
  const { error } = await adminDb().storage.from(BUCKET).upload(path, logo.buf, { contentType: logo.type, upsert: true });
  if (error) throw new Error(error.message);
  return path;
}

/** Pone un logo como el de la membresía (bucket público) y borra el anterior. */
export async function setMemberLogo(memberId: string, logo: { buf: Buffer; type: string; ext: string }) {
  const db = adminDb();
  const path = `members/${memberId}-${Date.now()}.${logo.ext}`; // nombre nuevo: así no se queda el viejo en caché
  const { error } = await db.storage.from(PUBLIC_BUCKET).upload(path, logo.buf, { contentType: logo.type });
  if (error) throw new Error(error.message);
  const { data: before } = await db.from("members").select("logo_path").eq("id", memberId).single();
  await db.from("members").update({ logo_path: path }).eq("id", memberId);
  if (before?.logo_path) await db.storage.from(PUBLIC_BUCKET).remove([before.logo_path]);
  return path;
}

/** Pasa el logo de una solicitud (privado) a la membresía (público). */
export async function publishApplicationLogo(memberId: string, privatePath: string) {
  const db = adminDb();
  const { data, error } = await db.storage.from(BUCKET).download(privatePath);
  if (error || !data) throw new Error(error?.message ?? "logo vacío");
  const ext = privatePath.split(".").pop()!;
  const type = Object.entries(TYPES).find(([, t]) => t.ext === ext)?.[0] ?? "image/png";
  await setMemberLogo(memberId, { buf: Buffer.from(await data.arrayBuffer()), type, ext });
  await db.storage.from(BUCKET).remove([privatePath]);
}

export const logoUrl = (path: string | null | undefined) =>
  path ? `${supabaseUrl()}/storage/v1/object/public/${PUBLIC_BUCKET}/${path}` : null;
