import { cacheLife, cacheTag } from "next/cache";
import type { PortableTextBlock } from "next-sanity";
import { client } from "./client";
import type { I18nValue } from "./localize";

export type CmsPage = { _id: string; path: string; body: I18nValue<PortableTextBlock[]> };

/** Contenido de una página del mapa del sitio escrito en el panel (por su "Dónde va", p. ej. "about/history"). */
export async function getCmsPage(path: string): Promise<CmsPage | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 86400 });
  cacheTag("pages");
  try {
    return await client.fetch<CmsPage | null>(`*[_type == "page" && path == $path][0]{ _id, path, body }`, { path });
  } catch (e) {
    console.error("Sanity: no se pudo leer la página", path, e);
    return null;
  }
}
