import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { LockIcon } from "@/components/Icons";
import { findSection } from "@/content/site-map";
import { getLatestPosts } from "@/sanity/news";
import PreviewSwitch from "@/components/preview/PreviewSwitch";
import ForestBackdrop from "@/components/preview/ForestBackdrop";
import HeroSlides from "@/components/preview/HeroSlides";
import PhotoColumns from "@/components/preview/PhotoColumns";
import Reveal from "@/components/preview/Reveal";
import CountUp from "@/components/preview/CountUp";
import { liveStats } from "@/components/preview/data";
import { programCards } from "@/components/preview/shared";
import { MembersBand, MembershipCards, NewsRow, SectionHead, WorldMarquee, previewPhotos, statList } from "@/components/preview/sections";
import { getDictionary, getLocale } from "../../dictionaries";

// Propuesta de diseño 1 · Bosque (vista previa; no está en el menú). Ver docs/diseno.md.
export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.design.name1, robots: { index: false, follow: false } };
}

export default async function Preview1() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <>
      <ForestBackdrop />
      <PreviewSwitch locale={locale} dict={dict} current="1" />
      <Suspense fallback={<div className="min-h-[80vh] bg-forest-950" aria-busy="true" />}>
        <Body locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

async function Body({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  await connection();
  const [latest, photos, stats] = await Promise.all([getLatestPosts(3), previewPhotos(locale), liveStats(locale)]);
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
            {statList(d, stats).map((s) => (
              <div key={s.label} className="bg-forest-950/40 px-6 py-5">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-serif text-4xl text-white md:text-5xl"><CountUp value={s.n} locale={locale} suffix={s.suffix} /></dd>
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

      <WorldMarquee title={d.worldTitle} countries={stats.world} />

      {/* Visión (sobre el fondo cálido del bosque) */}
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
          <SectionHead dark title={h.programsTitle} lead={h.programsLead} link={{ href: `/${locale}/programs`, label: h.seeAll }} />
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

      {/* Fotos: columnas que se mueven */}
      {photos.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-24">
          <SectionHead title={dict.gallery.homeTitle} lead={dict.gallery.homeLead} link={{ href: `/${locale}/news/gallery`, label: dict.gallery.homeCta }} />
          <Reveal className="mt-10"><PhotoColumns photos={photos} alt={dict.gallery.photo} /></Reveal>
          <Link href={`/${locale}/news/share-photos`} className="mt-6 inline-block font-semibold text-forest-600 hover:text-forest-800">{dict.gallery.shareCta} →</Link>
        </section>
      )}

      {/* Nuestros miembros */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <MembersBand locale={locale} dict={dict} members={stats.members} countries={stats.memberCountries} />
      </section>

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

      <section className="mx-auto max-w-7xl px-6 pb-24"><MembershipCards locale={locale} dict={dict} /></section>
      <section className="mx-auto max-w-7xl px-6 pb-24"><NewsRow locale={locale} dict={dict} posts={latest} /></section>

      {/* Biblioteca y espacios privados: tarjetas claras sobre el bosque */}
      <section className="mx-auto grid max-w-7xl gap-6 px-6 pb-40 lg:grid-cols-2">
        <Reveal className="rounded-3xl bg-white/80 p-10 ring-1 ring-forest-800/10 backdrop-blur">
          <h2 className="font-serif text-3xl text-forest-800">{h.libraryTitle}</h2>
          <p className="mt-3 text-ink/70">{h.libraryBody}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/library/open`} className="rounded-full bg-forest-800 px-5 py-2.5 font-semibold text-white hover:bg-forest-700">{h.libraryOpen}</Link>
            <Link href={`/${locale}/library/members`} className="inline-flex items-center gap-2 rounded-full border border-forest-800/20 px-5 py-2.5 font-semibold text-forest-800 hover:bg-forest-800/5"><LockIcon /> {h.libraryMembers}</Link>
          </div>
        </Reveal>
        <Reveal delay={120} className="rounded-3xl bg-white/80 p-10 ring-1 ring-forest-800/10 backdrop-blur">
          <h2 className="font-serif text-3xl text-forest-800">{h.spacesTitle}</h2>
          <p className="mt-3 text-ink/70">{h.spacesBody}</p>
          <Link href={`/${locale}/sign-in`} className="mt-8 inline-flex items-center gap-2 rounded-full bg-leaf-400 px-5 py-2.5 font-semibold text-forest-900 hover:bg-sun-300"><LockIcon /> {dict.nav.signIn}</Link>
        </Reveal>
      </section>
    </>
  );
}
