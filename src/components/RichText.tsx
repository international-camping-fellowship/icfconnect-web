import Image from "next/image";
import { PortableText, type PortableTextBlock, type PortableTextComponents } from "next-sanity";
import { imageUrl } from "@/sanity/client";

// Cómo se ve el contenido escrito en el panel (noticias y páginas).
const components: PortableTextComponents = {
  types: {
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
      <a href={value?.href} className="font-medium text-forest-600 underline hover:text-forest-800" rel="noopener">{children}</a>
    ),
  },
  list: {
    bullet: ({ children }) => <ul className="mt-5 list-disc space-y-1 pl-6">{children}</ul>,
    number: ({ children }) => <ol className="mt-5 list-decimal space-y-1 pl-6">{children}</ol>,
  },
};

export default function RichText({ value }: { value: PortableTextBlock[] }) {
  return <PortableText value={value} components={components} />;
}
