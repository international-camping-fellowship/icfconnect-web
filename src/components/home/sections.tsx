import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { Post } from "@/sanity/news";
import NewsCard from "@/components/NewsCard";
import { PinIcon } from "@/components/Icons";
import { getGalleryPhotos } from "@/sanity/gallery";
import Reveal from "@/components/motion/Reveal";
import CountUp from "@/components/motion/CountUp";
import { memberships } from "./shared";

// Secciones de la portada (diseño "Bosque", elegido por Pablo el 28/12/2026). Ver docs/diseno.md.

/** Fotos de la portada: las "que rotan"; si son pocas, todas las aprobadas. */
export async function homePhotos(locale: Locale) {
  const featured = await getGalleryPhotos(locale, { featuredOnly: true });
  return featured.length >= 8 ? featured : getGalleryPhotos(locale);
}

export function SectionHead({ title, lead, link, dark = false }: { title: string; lead?: string; link?: { href: string; label: string }; dark?: boolean }) {
  return (
    <Reveal className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className={`font-serif text-4xl md:text-5xl ${dark ? "text-white" : "text-forest-800"}`}>{title}</h2>
        {lead && <p className={`mt-3 max-w-2xl ${dark ? "text-white/70" : "text-ink/70"}`}>{lead}</p>}
      </div>
      {link && <Link href={link.href} className={`font-semibold ${dark ? "text-leaf-400 hover:text-sun-300" : "text-forest-600 hover:text-forest-800"}`}>{link.label} →</Link>}
    </Reveal>
  );
}

/** Cifras de la industria (años y países con campamentos) y una de la ICF (miembros vigentes). */
export function statList(d: Dictionary["home"], s: { years: number; members: number }) {
  return [
    { n: s.years, suffix: "", label: d.statYears },
    { n: 100, suffix: "+", label: d.statWorld },
    { n: s.members, suffix: "", label: d.statMembers },
  ];
}

/** Franja que se desliza con los países donde hay campamentos de la red de la ICF. */
export function WorldMarquee({ title, countries, className = "bg-leaf-400 text-forest-900" }: { title: string; countries: string[]; className?: string }) {
  if (!countries.length) return null;
  return (
    <section className={`overflow-hidden py-5 ${className}`} aria-label={title}>
      <div className="flex w-max marquee">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 || undefined}>
            <li className="px-6 font-serif text-xl font-semibold">{title}</li>
            {countries.map((c) => (
              <li key={c} className="flex items-center gap-6 px-3 text-lg"><span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />{c}</li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

/** Espacio propio para los miembros de la ICF, con cifras en vivo de la Lista de miembros. */
export function MembersBand({ locale, dict, members, countries }: { locale: Locale; dict: Dictionary; members: number; countries: number }) {
  const h = dict.home;
  return (
    <Reveal className="forest-bg-dark grid items-center gap-8 overflow-hidden rounded-[2rem] bg-forest-800 p-8 text-white md:grid-cols-[auto_1fr_auto] md:p-12">
      <p className="font-serif text-7xl leading-none text-leaf-400 md:text-8xl"><CountUp value={members} locale={locale} /></p>
      <div>
        <h2 className="font-serif text-3xl md:text-4xl">{h.membersTitle}</h2>
        <p className="mt-2 max-w-xl text-white/80">{h.membersBody.replace("{n}", members.toLocaleString(locale)).replace("{c}", String(countries))}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href={`/${locale}/member-list`} className="inline-flex items-center gap-2 rounded-full bg-leaf-400 px-6 py-3 font-semibold text-forest-900 hover:bg-sun-300"><PinIcon /> {h.findCta}</Link>
        <Link href={`/${locale}/membership/join`} className="rounded-full border border-white/30 px-6 py-3 font-semibold hover:bg-white/10">{h.ctaJoin}</Link>
      </div>
    </Reveal>
  );
}

export function MembershipCards({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const h = dict.home;
  return (
    <>
      <SectionHead title={h.membershipTitle} lead={h.membershipLead} />
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {memberships.map(({ key, price, period }, i) => (
          <Reveal key={key} delay={i * 90}>
            <div className="group flex h-full flex-col rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-forest-800/5 backdrop-blur transition duration-300 hover:-translate-y-2 hover:shadow-xl">
              <span className="h-1 w-10 rounded-full bg-leaf-400 transition-all duration-500 group-hover:w-full" />
              <h3 className="mt-5 font-semibold text-forest-800">{h.memberTypes[key].name}</h3>
              <p className="mt-3 font-serif text-4xl text-forest-800">
                {price === null ? h.free : `$${price}`}
                {price !== null && <span className="ml-1 font-sans text-sm text-ink/60">{h[period]}</span>}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink/70">{h.memberTypes[key].desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <Link href={`/${locale}/membership/join`} className="mt-10 inline-block rounded-full bg-forest-800 px-7 py-3.5 font-semibold text-white hover:bg-forest-700">{h.ctaJoin}</Link>
    </>
  );
}

export function NewsRow({ locale, dict, posts }: { locale: Locale; dict: Dictionary; posts: Post[] }) {
  const h = dict.home;
  return (
    <>
      <SectionHead title={h.newsTitle} link={{ href: `/${locale}/news/latest`, label: h.newsAll }} />
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {posts.map((p, i) => <Reveal key={p._id} delay={i * 120} className="flex"><NewsCard post={p} locale={locale} /></Reveal>)}
      </div>
    </>
  );
}
