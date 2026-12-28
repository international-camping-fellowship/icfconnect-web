import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import NewsCard from "@/components/NewsCard";
import PhotoMosaic from "@/components/PhotoMosaic";
import { LockIcon, PinIcon } from "@/components/Icons";
import { findSection } from "@/content/site-map";
import { getGalleryPhotos } from "@/sanity/gallery";
import { getLatestPosts } from "@/sanity/news";
import PreviewSwitch from "@/components/preview/PreviewSwitch";
import HeroSlides from "@/components/preview/HeroSlides";
import Reveal from "@/components/preview/Reveal";
import CountUp from "@/components/preview/CountUp";
import { liveStats } from "@/components/preview/data";
import { memberships, programCards } from "@/components/preview/shared";
import { getDictionary, getLocale } from "../../dictionaries";

// Propuesta de diseño A · Inmersiva (vista previa; no está en el menú). Ver docs/diseno.md.
export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: `${dict.design.label} ${dict.design.nameA}`, robots: { index: false, follow: false } };
}

export default async function PreviewA() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <>
      <PreviewSwitch locale={locale} dict={dict} current="a" />
      <Suspense fallback={<div className="min-h-[80vh] bg-forest-950" aria-busy="true" />}>
        <Body locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

async function Body({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  await connection();
  const [latest, photos, stats] = await Promise.all([
    getLatestPosts(3), getGalleryPhotos(locale, { featuredOnly: true }), liveStats(locale),
  ]);
  const h = dict.home;
  const d = dict.design;
  const programs = findSection("programs")!;

  return (
    <>
      {/* Portada a pantalla completa con fotos que cambian */}
      <section className="relative isolate flex min-h-[calc(100svh-9rem)] flex-col justify-end overflow-hidden bg-forest-950 text-white">
        <HeroSlides images={["/images/hero-lago.webp", "/images/canoa.webp", "/images/campistas.webp", "/images/congreso.webp"]} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950 via-forest-950/45 to-forest-950/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/75 via-forest-950/20 to-transparent" />
        <div className="mx-auto w-full max-w-7xl px-6 pb-8 pt-16 md:pt-20">
          <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.2em] text-leaf-400">
            <span className="h-px w-10 bg-leaf-400" /> {h.eyebrow}
          </p>
          <h1 className="mt-5 max-w-4xl text-balance font-serif text-5xl leading-[1.04] md:text-6xl xl:text-7xl">{h.title}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85 md:text-xl">{h.lead}</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href={`/${locale}/membership/join`} className="group inline-flex items-center gap-2 rounded-full bg-leaf-400 px-7 py-3.5 font-semibold text-forest-900 transition hover:bg-sun-300">
              {h.ctaJoin} <span className="transition group-hover:translate-x-1">→</span>
            </Link>
            <Link href={`/${locale}/programs`} className="rounded-full border border-white/40 px-7 py-3.5 font-semibold text-white backdrop-blur-sm transition hover:bg-white/10">
              {h.ctaPrograms}
            </Link>
          </div>

          <dl className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/15 bg-white/15 backdrop-blur-md sm:grid-cols-3">
            {[
              { n: stats.years, label: d.statYears },
              { n: stats.countries.length, label: d.statCountries },
              { n: stats.members, label: d.statMembers },
            ].map((s) => (
              <div key={s.label} className="bg-forest-950/40 px-6 py-5">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-serif text-4xl text-white md:text-5xl"><CountUp value={s.n} locale={locale} /></dd>
                <dd className="mt-1 text-sm text-white/70">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="pointer-events-none absolute bottom-8 right-8 hidden flex-col items-center gap-3 text-xs uppercase tracking-[0.25em] text-white/60 lg:flex">
          <span className="[writing-mode:vertical-rl]">{d.scroll}</span>
          <span className="relative h-14 w-px overflow-hidden bg-white/20"><span className="scrollcue absolute inset-x-0 top-0 h-1/2 bg-leaf-400" /></span>
        </div>
      </section>

      {/* Visión */}
      <section className="mx-auto max-w-5xl px-6 py-24 text-center md:py-32">
        <Reveal>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-forest-600">{h.visionLabel}</p>
          <p className="mt-6 text-balance font-serif text-4xl leading-tight text-forest-800 md:text-6xl">“{h.vision}”</p>
          <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-ink/75">{h.visionBody}</p>
        </Reveal>
      </section>

      {/* Programas: paneles que se abren al pasar el cursor */}
      <section className="bg-forest-950 py-20 text-white md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-4xl md:text-5xl">{h.programsTitle}</h2>
              <p className="mt-3 max-w-2xl text-white/70">{h.programsLead}</p>
            </div>
            <Link href={`/${locale}/programs`} className="font-semibold text-leaf-400 hover:text-sun-300">{h.seeAll} →</Link>
          </Reveal>
          <div className="mt-12 grid gap-4 lg:flex lg:h-[520px]">
            {programCards.map(({ slug, image }, i) => {
              const page = programs.children.find((p) => p.slug === slug)!;
              return (
                <Reveal key={slug} delay={i * 120} className="lg:flex lg:flex-1 lg:transition-[flex-grow] lg:duration-700 lg:hover:flex-[2.2]">
                  <Link href={`/${locale}/programs/${slug}`} className="group relative isolate flex aspect-[4/3] w-full flex-col justify-end overflow-hidden rounded-3xl p-6 lg:aspect-auto">
                    <Image src={image} alt="" fill sizes="(min-width: 1024px) 40vw, 100vw" className="-z-10 object-cover transition duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/95 via-forest-950/30 to-transparent" />
                    <span className="mb-auto self-end rounded-full bg-white/15 px-3 py-1 font-serif text-sm backdrop-blur">0{i + 1}</span>
                    <h3 className="font-serif text-2xl md:text-3xl">{page.title[locale]}</h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-white/80 lg:max-h-0 lg:opacity-0 lg:transition-all lg:duration-500 lg:group-hover:max-h-40 lg:group-hover:opacity-100">
                      {page.summary[locale]}
                    </p>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Países de los miembros (franja que se desliza) */}
      {stats.countries.length > 0 && (
        <section className="overflow-hidden border-y border-forest-800/10 bg-leaf-400 py-5 text-forest-900" aria-label={d.membersIn}>
          <div className="flex w-max marquee">
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 || undefined}>
                <li className="px-6 font-serif text-xl font-semibold">{d.membersIn}</li>
                {stats.countries.map((c) => (
                  <li key={c} className="flex items-center gap-6 px-3 text-lg">
                    <span className="h-1.5 w-1.5 rounded-full bg-forest-800" />{c}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </section>
      )}

      {/* Fotos de la comunidad */}
      {photos.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-24">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-4xl text-forest-800 md:text-5xl">{dict.gallery.homeTitle}</h2>
              <p className="mt-3 max-w-2xl text-ink/70">{dict.gallery.homeLead}</p>
            </div>
            <Link href={`/${locale}/news/gallery`} className="font-semibold text-forest-600 hover:text-forest-800">{dict.gallery.homeCta} →</Link>
          </Reveal>
          <Reveal className="mt-10"><PhotoMosaic photos={photos} alt={dict.gallery.photo} /></Reveal>
        </section>
      )}

      {/* Próximo congreso */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 pb-24 lg:grid-cols-2">
        <Reveal className="relative aspect-[4/3] overflow-hidden rounded-[2rem]">
          <Image src="/images/congreso.webp" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </Reveal>
        <Reveal delay={150}>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-forest-600">{h.highlightLabel}</p>
          <p className="mt-2 font-serif text-[5.5rem] leading-none text-transparent [-webkit-text-stroke:2px_var(--color-forest-600)] md:text-[8rem]">2029</p>
          <p className="mt-4 font-serif text-3xl text-forest-800">{h.highlightTitle}</p>
          <p className="mt-3 max-w-xl text-lg text-ink/75">{h.highlightBody}</p>
          <Link href={`/${locale}/programs/congress`} className="mt-8 inline-block rounded-full bg-forest-800 px-7 py-3.5 font-semibold text-white hover:bg-forest-700">{h.learnMore}</Link>
        </Reveal>
      </section>

      {/* Membresía */}
      <section className="bg-sand-100 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Reveal>
            <h2 className="font-serif text-4xl text-forest-800 md:text-5xl">{h.membershipTitle}</h2>
            <p className="mt-3 max-w-2xl text-ink/70">{h.membershipLead}</p>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {memberships.map(({ key, price, period }, i) => (
              <Reveal key={key} delay={i * 90}>
                <div className="group flex h-full flex-col rounded-3xl bg-white p-6 shadow-sm ring-1 ring-forest-800/5 transition duration-300 hover:-translate-y-2 hover:shadow-xl">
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
        </div>
      </section>

      {/* Noticias */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-4xl text-forest-800 md:text-5xl">{h.newsTitle}</h2>
          <Link href={`/${locale}/news/latest`} className="font-semibold text-forest-600 hover:text-forest-800">{h.newsAll} →</Link>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {latest.map((p, i) => <Reveal key={p._id} delay={i * 120} className="flex"><NewsCard post={p} locale={locale} /></Reveal>)}
        </div>
      </section>

      {/* Cierre: Lista de miembros y espacios privados */}
      <section className="relative isolate overflow-hidden bg-forest-900 text-white">
        <div className="absolute -left-24 top-1/2 -z-10 h-96 w-96 -translate-y-1/2 rounded-full bg-leaf-400/25 blur-3xl" />
        <div className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-sun-300/15 blur-3xl" />
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-24 lg:grid-cols-2">
          <Reveal>
            <h2 className="font-serif text-4xl md:text-5xl">{h.findTitle}</h2>
            <p className="mt-3 text-lg text-white/80">{h.findBody}</p>
            <Link href={`/${locale}/member-list`} className="mt-8 inline-flex items-center gap-2 rounded-full bg-leaf-400 px-7 py-3.5 font-semibold text-forest-900 hover:bg-sun-300">
              <PinIcon /> {h.findCta}
            </Link>
          </Reveal>
          <Reveal delay={150} className="rounded-3xl border border-white/15 bg-white/5 p-8 backdrop-blur">
            <h2 className="font-serif text-3xl">{h.spacesTitle}</h2>
            <p className="mt-3 text-white/80">{h.spacesBody}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${locale}/library/open`} className="rounded-full bg-white px-5 py-2.5 font-semibold text-forest-800 hover:bg-leaf-200">{h.libraryOpen}</Link>
              <Link href={`/${locale}/sign-in`} className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 font-semibold hover:bg-white/10">
                <LockIcon /> {dict.nav.signIn}
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
