import Image from "next/image";
import { PortableText, type PortableTextBlock, type PortableTextComponents } from "next-sanity";
import { imageUrl } from "@/sanity/client";
import { locales, type Locale } from "@/i18n/config";

// Enlaces internos escritos en el panel como "/news/algo" o "/membership/join": se abren en el idioma de la página.
const isLocalized = (href: string) => locales.some((l) => href === `/${l}` || href.startsWith(`/${l}/`));
export const localHref = (href: string | undefined, locale: Locale) =>
  href && href.startsWith("/") && !href.startsWith("//") && !isLocalized(href) ? `/${locale}${href === "/" ? "" : href}` : href;

// Cómo se ve el contenido escrito en el panel (noticias y páginas).
const components = (locale: Locale): PortableTextComponents => ({
  types: {
    imageGrid: ({ value }) => (
      <div className="my-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(value.images as { _key: string; alt?: string; asset: unknown }[]).map((img) => (
          <a key={img._key} href={imageUrl(img as never).width(2000).url()} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl bg-sand-100">
            <Image src={imageUrl(img as never).width(600).height(450).url()} alt={img.alt ?? ""} width={600} height={450} className="aspect-[4/3] h-auto w-full object-cover transition hover:scale-105" />
          </a>
        ))}
      </div>
    ),
    image: ({ value }) =>
      value?.asset ? (
        <Image src={imageUrl(value).width(1400).url()} alt={value.alt ?? ""} width={1400} height={788} className="my-8 h-auto w-full rounded-2xl" />
      ) : null,
  },
  block: {
    h2: ({ children }) => <h2 className="mt-10 font-serif text-3xl text-forest-800">{children}</h2>,
    h3: ({ children }) => <h3 className="mt-8 font-serif text-2xl text-forest-800">{children}</h3>,
    blockquote: ({ children }) => <blockquote className="my-6 border-l-4 border-leaf-400 pl-5 font-serif text-xl italic text-forest-800">{children}</blockquote>,
    normal: ({ children }) => <p className="mt-5 whitespace-pre-line leading-relaxed">{children}</p>,
  },
  marks: {
    link: ({ value, children }) => (
      <a href={localHref(value?.href, locale)} className="font-medium text-forest-600 underline hover:text-forest-800" rel="noopener">{children}</a>
    ),
  },
  list: {
    bullet: ({ children }) => <ul className="mt-5 list-disc space-y-1 pl-6">{children}</ul>,
    number: ({ children }) => <ol className="mt-5 list-decimal space-y-1 pl-6">{children}</ol>,
  },
});

// Tres o más fotos seguidas se muestran como cuadrícula (en lugar de una debajo de otra).
function groupImages(value: PortableTextBlock[]): PortableTextBlock[] {
  const out: PortableTextBlock[] = [];
  let run: PortableTextBlock[] = [];
  const close = () => {
    if (run.length >= 3) out.push({ _type: "imageGrid", _key: `grid-${run[0]._key}`, images: run } as unknown as PortableTextBlock);
    else out.push(...run);
    run = [];
  };
  for (const b of value) {
    if (b._type === "image") run.push(b);
    else { close(); out.push(b); }
  }
  close();
  return out;
}

export default function RichText({ value, locale }: { value: PortableTextBlock[]; locale: Locale }) {
  return <PortableText value={groupImages(value)} components={components(locale)} />;
}
