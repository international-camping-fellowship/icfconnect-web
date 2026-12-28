import { cacheLife, cacheTag } from "next/cache";
import type { SanityImageSource } from "@sanity/image-url";
import { client, imageUrl } from "./client";
import { localize, type I18nValue } from "./localize";
import type { Locale } from "@/i18n/config";

// Fotos aprobadas de la Galería (documento "galleryPhoto" del panel).
type RawPhoto = {
  _id: string;
  image: SanityImageSource & { asset?: { metadata?: { dimensions?: { width: number; height: number }; lqip?: string } } };
  tags: string[] | null;
  country: string | null;
  organization: string | null;
  credit: string | null;
  caption: I18nValue<string>;
  featured: boolean | null;
  memberId: string | null;
};

// Lo que necesitan los componentes (ya con direcciones de imagen y textos en el idioma de la página).
export type GalleryPhoto = {
  id: string;
  thumb: string;
  medium: string;
  large: string;
  width: number;
  height: number;
  blur?: string;
  tags: string[];
  country: string | null;
  countryName: string | null;
  label: string; // descripción, o campamento/evento + país
  credit: string | null;
  featured: boolean;
};

const query = `*[_type == "galleryPhoto" && status == "approved" && defined(image.asset)] | order(_createdAt desc) {
  _id, tags, country, organization, credit, caption, featured, memberId,
  image { ..., asset-> { _id, metadata { dimensions, lqip } } }
}`;

async function getRawPhotos(): Promise<RawPhoto[]> {
  "use cache";
  // Igual que las noticias: lo que se aprueba en el panel aparece en 1–2 minutos.
  cacheLife({ stale: 60, revalidate: 60, expire: 86400 });
  cacheTag("gallery");
  try {
    return await client.fetch<RawPhoto[]>(query);
  } catch (e) {
    console.error("Sanity: no se pudo leer la galería", e);
    return [];
  }
}

export async function getGalleryPhotos(locale: Locale, { featuredOnly = false, memberId }: { featuredOnly?: boolean; memberId?: string } = {}): Promise<GalleryPhoto[]> {
  const raw = await getRawPhotos();
  const regions = new Intl.DisplayNames([locale], { type: "region" });
  return raw
    .filter((p) => (!featuredOnly || p.featured) && (!memberId || p.memberId === memberId))
    .map((p) => {
      const dims = p.image.asset?.metadata?.dimensions ?? { width: 1600, height: 1067 };
      let countryName: string | null = null;
      try {
        countryName = p.country ? regions.of(p.country.toUpperCase()) ?? p.country : null;
      } catch {
        countryName = p.country;
      }
      const caption = localize(p.caption, locale).value;
      const label = caption || [p.organization, countryName].filter(Boolean).join(" · ");
      return {
        id: p._id,
        thumb: imageUrl(p.image).width(700).height(525).fit("crop").url(),
        medium: imageUrl(p.image).width(1400).height(1050).fit("crop").url(),
        large: imageUrl(p.image).width(2000).fit("max").url(),
        width: dims.width,
        height: dims.height,
        blur: p.image.asset?.metadata?.lqip,
        tags: p.tags ?? [],
        country: p.country,
        countryName,
        label,
        credit: p.credit,
        featured: !!p.featured,
      };
    });
}
