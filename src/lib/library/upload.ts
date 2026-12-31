import "server-only";
import { randomUUID } from "node:crypto";
import { adminDb } from "@/lib/supabase/admin";
import { apiVersion, dataset, projectId } from "@/sanity/env";
import { siteUrl } from "@/lib/icdc/data";
import type { LibraryAccess } from "./access";

// "Comparte tu conocimiento" (Biblioteca): un miembro manda un documento, un video corto o un enlace de YouTube/Vimeo.
//  1. El servidor revisa quién es y le da una dirección firmada para subir el archivo DIRECTO al bucket privado
//     "library" de Supabase (no pasa por Vercel, que solo acepta envíos chicos).
//  2. Con el archivo arriba, el servidor crea el material en Sanity como "Por revisar" (sin correos: Sanity es público)
//     y avisa por correo a quien revisa la Biblioteca (ajuste notify_library), con el nombre y correo de quien lo manda.
//  3. El equipo lo revisa en /studio, pone temas y "Quién lo puede ver" (lo define con el autor) y pulsa "Aprobar y publicar".

export const LIBRARY_BUCKET = "library";
export const MAX_LIBRARY_BYTES = 50 * 1024 * 1024; // máximo por archivo del plan gratis de Supabase
export const LIBRARY_TYPES: Record<string, { ext: string; kind: "document" | "video" }> = {
  "application/pdf": { ext: "pdf", kind: "document" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { ext: "docx", kind: "document" },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { ext: "pptx", kind: "document" },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { ext: "xlsx", kind: "document" },
  "video/mp4": { ext: "mp4", kind: "video" },
  "video/quicktime": { ext: "mov", kind: "video" },
  "video/webm": { ext: "webm", kind: "video" },
};

const token = () => process.env.SANITY_WRITE_TOKEN;
export const libraryUploadsEnabled = () => Boolean(token());

/** Nombre de archivo seguro (sin acentos ni símbolos), conservando la extensión correcta. */
function safeName(name: string, ext: string) {
  const base = name.replace(/\.[^.]*$/, "").normalize("NFKD").replace(/[^\w-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return `${base || "file"}.${ext}`;
}

/** Carpeta de cada persona: así el servidor puede comprobar después que el archivo es suyo. */
export const uploadFolder = (personId: string) => `uploads/${personId}`;

/** `folder`: carpeta de la persona (uploads/<id>) o "uploads/guest" para quien manda sin entrar. */
export async function createUploadTarget(folder: string, name: string, type: string) {
  const t = LIBRARY_TYPES[type];
  const path = `${folder}/${randomUUID()}-${safeName(name, t.ext)}`;
  const { data, error } = await adminDb().storage.from(LIBRARY_BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "no signed url");
  return { path, signedUrl: data.signedUrl };
}

/** Tamaño y tipo del archivo ya subido (o null si no está). */
export async function uploadedFile(path: string): Promise<{ size: number; type: string } | null> {
  const dir = path.slice(0, path.lastIndexOf("/"));
  const file = path.slice(path.lastIndexOf("/") + 1);
  const { data, error } = await adminDb().storage.from(LIBRARY_BUCKET).list(dir, { search: file, limit: 5 });
  const found = error ? null : data?.find((f) => f.name === file);
  if (!found) return null;
  const meta = (found.metadata ?? {}) as { size?: number; mimetype?: string };
  return { size: meta.size ?? 0, type: meta.mimetype ?? "" };
}

export async function removeUpload(path: string) {
  await adminDb().storage.from(LIBRARY_BUCKET).remove([path]);
}

export type LibraryInput = {
  title: string; description: string | null; language: string; topics: string[]; suggestedAccess: LibraryAccess;
  author: string | null; sentBy: string | null; memberId: string | null;
  storagePath: string | null; fileKind: string | null; url: string | null;
};

const i18n = (type: "String" | "Text", lang: string, value: string) =>
  [{ _key: lang, _type: `internationalizedArray${type}Value`, language: lang, value }];

/** Crea el material "Por revisar" en Sanity y devuelve su id. */
export async function createLibraryItem(p: LibraryInput): Promise<string> {
  const id = `library-${randomUUID()}`;
  const textLang = ["en", "es", "ru", "zh"].includes(p.language) ? p.language : "en";
  const doc = {
    _id: id,
    _type: "libraryResource",
    status: "pending",
    title: i18n("String", textLang, p.title),
    ...(p.description ? { description: i18n("Text", textLang, p.description) } : {}),
    access: p.suggestedAccess,
    suggestedAccess: p.suggestedAccess,
    topics: p.topics,
    language: p.language,
    ...(p.author ? { author: p.author } : {}),
    ...(p.sentBy ? { sentBy: p.sentBy } : {}),
    ...(p.memberId ? { memberId: p.memberId } : {}),
    ...(p.storagePath ? { storagePath: p.storagePath, fileKind: p.fileKind, reviewLink: `${siteUrl()}/api/library/${id}` } : {}),
    ...(p.url ? { url: p.url } : {}),
  };
  const res = await fetch(`https://${projectId}.api.sanity.io/v${apiVersion}/data/mutate/${dataset}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ mutations: [{ create: doc }] }),
  });
  if (!res.ok) throw new Error(`Sanity mutate ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return id;
}
