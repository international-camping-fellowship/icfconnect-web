import { cacheLife, cacheTag } from "next/cache";
import { client } from "./client";
import { localize, type I18nValue } from "./localize";
import type { Locale } from "@/i18n/config";
import type { LibraryAccess } from "@/lib/library/access";

// Material de la Biblioteca (documento "libraryResource" del panel). Solo lo aprobado sale en el sitio.
type Raw = {
  _id: string;
  status: string | null;
  title: I18nValue<string>;
  description: I18nValue<string>;
  access: LibraryAccess | null;
  membershipTypes: string[] | null;
  topics: string[] | null;
  language: string | null;
  author: string | null;
  date: string;
  url: string | null;
  storagePath: string | null;
  fileKind: string | null;
  file: { url: string; mimeType: string | null; size: number | null; originalFilename: string | null } | null;
};

export type LibraryKind = "video" | "document" | "link";

export type LibraryItem = {
  id: string;
  title: string;
  description: string;
  access: LibraryAccess;
  membershipTypes: string[];
  topics: string[];
  language: string | null;
  author: string | null;
  date: string;
  kind: LibraryKind;
  /** Para videos de YouTube o Vimeo: la dirección para verlos dentro de la página. */
  embed: string | null;
  /** Enlace externo (páginas web). */
  url: string | null;
  /** Hay un archivo (en Sanity o en el almacenamiento privado): se abre con /api/library/<id>. */
  hasFile: boolean;
  fileName: string | null;
};

const fields = `_id, status, title, description, access, membershipTypes, topics, language, author, url, storagePath, fileKind,
  "date": coalesce(publishedAt, _createdAt),
  "file": file.asset-> { url, mimeType, size, originalFilename }`;

/** Dirección para ver un video de YouTube o Vimeo dentro de la página (sin cookies de YouTube). */
export function embedUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host === "youtube.com") id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1] ?? null;
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    const vimeo = host === "vimeo.com" ? u.pathname.match(/^\/(\d+)/)?.[1] : host === "player.vimeo.com" ? u.pathname.match(/^\/video\/(\d+)/)?.[1] : null;
    if (vimeo) return `https://player.vimeo.com/video/${vimeo}`;
  } catch {
    return null;
  }
  return null;
}

function shape(r: Raw, locale: Locale): LibraryItem {
  const embed = embedUrl(r.url);
  const video = Boolean(embed) || Boolean(r.fileKind?.startsWith("video")) || Boolean(r.file?.mimeType?.startsWith("video"));
  const hasFile = Boolean(r.storagePath || r.file?.url);
  return {
    id: r._id,
    title: localize(r.title, locale).value ?? "",
    description: localize(r.description, locale).value ?? "",
    access: r.access ?? "public",
    membershipTypes: r.membershipTypes ?? [],
    topics: r.topics ?? [],
    language: r.language,
    author: r.author,
    date: r.date,
    kind: video ? "video" : hasFile ? "document" : "link",
    embed,
    url: embed ? null : r.url,
    hasFile,
    fileName: r.file?.originalFilename ?? (r.storagePath ? r.storagePath.split("/").pop() ?? null : null),
  };
}

async function getRaw(): Promise<Raw[]> {
  "use cache";
  // Como las noticias: lo que se aprueba en el panel aparece en 1–2 minutos.
  cacheLife({ stale: 60, revalidate: 60, expire: 86400 });
  cacheTag("library");
  try {
    return await client.fetch<Raw[]>(`*[_type == "libraryResource" && coalesce(status, "approved") == "approved"] | order(coalesce(publishedAt, _createdAt) desc) { ${fields} }`);
  } catch (e) {
    console.error("Sanity: no se pudo leer la Biblioteca", e);
    return [];
  }
}

export async function getLibrary(locale: Locale): Promise<LibraryItem[]> {
  return (await getRaw()).map((r) => shape(r, locale));
}

/** Un material, también si está por revisar (para el enlace de revisión del personal). Sin caché. */
export async function getLibraryFile(id: string): Promise<(Raw & { status: string | null }) | null> {
  if (!/^[\w.-]{1,80}$/.test(id) || id.startsWith("drafts.")) return null;
  return client.withConfig({ useCdn: false }).fetch<Raw | null>(`*[_type == "libraryResource" && _id == $id][0] { ${fields} }`, { id });
}
