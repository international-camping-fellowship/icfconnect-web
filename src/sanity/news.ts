import { cacheLife, cacheTag } from "next/cache";
import type { PortableTextBlock } from "next-sanity";
import type { SanityImageSource } from "@sanity/image-url";
import { client } from "./client";
import type { I18nValue } from "./localize";

export type Post = {
  _id: string;
  slug: string;
  publishedAt: string | null;
  categories: string[] | null;
  mainImage: SanityImageSource | null;
  title: I18nValue<string>;
  excerpt: I18nValue<string>;
};
export type FullPost = Post & { body: I18nValue<PortableTextBlock[]> };

const fields = `_id, "slug": slug.current, publishedAt, categories, mainImage, title, excerpt`;
const visible = `_type == "post" && defined(slug.current) && (!defined(publishedAt) || publishedAt <= now())`;

// Las noticias se guardan en caché y se vuelven a pedir a Sanity cada minuto:
// lo que se publica en el Studio aparece en el sitio en 1–2 minutos.
function newsCache() {
  cacheLife({ stale: 60, revalidate: 60, expire: 86400 });
  cacheTag("news");
}

export async function getLatestPosts(limit = 30): Promise<Post[]> {
  "use cache";
  newsCache();
  try {
    return await client.fetch<Post[]>(`*[${visible}] | order(publishedAt desc) [0...$limit] { ${fields} }`, { limit });
  } catch (e) {
    console.error("Sanity: no se pudieron leer las noticias", e);
    return [];
  }
}

export async function getPost(slug: string): Promise<FullPost | null> {
  "use cache";
  newsCache();
  try {
    return await client.fetch<FullPost | null>(`*[${visible} && slug.current == $slug][0] { ${fields}, body }`, { slug });
  } catch (e) {
    console.error("Sanity: no se pudo leer la noticia", slug, e);
    return null;
  }
}
