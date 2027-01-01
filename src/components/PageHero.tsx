import Image from "next/image";
import Link from "next/link";
import HeroSlides from "@/components/motion/HeroSlides";

// Foto de encabezado según la sección (diseño "Bosque"). Las páginas sin foto (panel, Mi información) llevan el
// encabezado verde con el bosque en beige.
const SECTION_IMAGES: Record<string, string> = {
  about: "/images/hero-lago.webp",
  programs: "/images/campistas.webp",
  membership: "/images/canoa.webp",
  "member-list": "/images/canoa.webp",
  library: "/images/icdc.webp",
  news: "/images/congreso.webp",
  contact: "/images/hero-lago.webp",
};
export const sectionImage = (slug: string) => SECTION_IMAGES[slug] ?? "/images/hero-lago.webp";

export default function PageHero({
  crumbs, title, summary, badges, image, slides,
}: { crumbs: { href: string; label: string }[]; title: string; summary: string; badges?: React.ReactNode; image?: string;
  /** Varias fotos que se van turnando (encabezados de sección: su foto + fotos de la galería marcadas para rotar). */
  slides?: string[] }) {
  return (
    <section className={`relative isolate overflow-hidden text-white ${image ? "bg-forest-950" : "forest-bg-dark bg-forest-800"}`}>
      {image && (
        <>
          {slides && slides.length > 1
            ? <div className="absolute inset-0 -z-10 opacity-70"><HeroSlides images={slides} every={8000} /></div>
            : <Image src={image} alt="" fill preload sizes="100vw" className="kenburns -z-10 object-cover opacity-70" />}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/90 via-forest-950/55 to-forest-950/10" />
        </>
      )}
      <div className={`mx-auto max-w-7xl px-6 ${image ? "py-20 md:py-28" : "py-14 md:py-20"}`}>
        <nav aria-label="breadcrumb" className="text-sm text-white/70">
          {crumbs.map((c, i) => (
            <span key={c.href}>
              {i > 0 && <span className="mx-2">/</span>}
              <Link href={c.href} className="hover:text-white">{c.label}</Link>
            </span>
          ))}
        </nav>
        <h1 className={`mt-4 max-w-4xl font-serif leading-tight ${image ? "text-5xl md:text-6xl" : "text-4xl md:text-5xl"}`}>{title}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-white/85">{summary}</p>
        {badges && <div className="mt-6">{badges}</div>}
      </div>
    </section>
  );
}
