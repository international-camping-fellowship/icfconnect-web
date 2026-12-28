import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { LockIcon, PinIcon } from "@/components/Icons";
import { findSection } from "@/content/site-map";
import { getLatestPosts } from "@/sanity/news";
import PreviewSwitch from "@/components/preview/PreviewSwitch";
import ForestBackdrop from "@/components/preview/ForestBackdrop";
import HeroSlides from "@/components/preview/HeroSlides";
import PhotoFilmstrip from "@/components/preview/PhotoFilmstrip";
import StickySteps from "@/components/preview/StickySteps";
import Reveal from "@/components/preview/Reveal";
import CountUp from "@/components/preview/CountUp";
import { liveStats } from "@/components/preview/data";
import { programCards } from "@/components/preview/shared";
import { MembersBand, MembershipCards, NewsRow, SectionHead, WorldMarquee, previewPhotos, statList } from "@/components/preview/sections";
import { getDictionary, getLocale } from "../../dictionaries";

// Propuesta de diseño 2 · Atardecer (vista previa; no está en el menú). Ver docs/diseno.md.
export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.design.name2, robots: { index: false, follow: false } };
}

export default async function Preview2() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <>
      <ForestBackdrop />
      <PreviewSwitch locale={locale} dict={dict} current="2" />
      <Suspense fallback={<div className="min-h-[80vh] bg-forest-900" aria-busy="true" />}>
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
  const steps = programCards.map(({ slug, image }) => {
    const page = programs.children.find((p) => p.slug === slug)!;
    return { href: `/${locale}/programs/${slug}`, image, title: page.title[locale], summary: page.summary[locale] };
  });

  return (
    <>
      {/* Portada: título al centro, luz cálida de atardecer y buscador */}
      <section className="relative isolate flex min-h-[calc(100svh-9rem)] flex-col items-center justify-center overflow-hidden bg-forest-900 px-6 py-20 text-center text-white">
        <HeroSlides images={["/images/canoa.webp", "/images/hero-lago.webp", "/images/campistas.webp"]} every={8000} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-sun-300/35 via-forest-900/45 to-forest-950/95 mix-blend-multiply" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-forest-950/20 to-forest-950/90" />
        <div className="absolute left-1/2 top-[-20%] -z-10 h-[60vh] w-[60vh] -translate-x-1/2 rounded-full bg-sun-300/25 blur-3xl" />
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-sun-300">{h.eyebrow}</p>
        <h1 className="mt-6 max-w-5xl text-balance font-serif text-5xl leading-[1.05] md:text-7xl xl:text-8xl">{h.title}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85 md:text-xl">{h.lead}</p>
        <form action={`/${locale}/member-list`} className="mt-10 w-full max-w-xl text-left">
          <label htmlFor="q" className="sr-only">{d.searchTitle}</label>
          <div className="flex items-center gap-2 rounded-full bg-white/95 p-1.5 pl-5 shadow-2xl ring-1 ring-white/40 focus-within:ring-4 focus-within:ring-leaf-400">
            <PinIcon className="h-4 w-4 shrink-0 text-forest-600" />
            <input id="q" name="q" placeholder={d.searchTitle} className="min-w-0 flex-1 bg-transparent py-2 text-ink outline-none placeholder:text-ink/50" />
            <button className="rounded-full bg-leaf-400 px-5 py-2.5 font-semibold text-forest-900 hover:bg-sun-300">{d.searchButton}</button>
          </div>
        </form>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link href={`/${locale}/membership/join`} className="rounded-full bg-sun-300 px-7 py-3.5 font-semibold text-forest-900 hover:bg-leaf-200">{h.ctaJoin}</Link>
          <Link href={`/${locale}/programs`} className="rounded-full border border-white/40 px-7 py-3.5 font-semibold backdrop-blur-sm hover:bg-white/10">{h.ctaPrograms}</Link>
        </div>
      </section>

      {/* Cifras sobre fondo cálido */}
      <section className="mx-auto -mt-px max-w-7xl px-6">
        <Reveal className="grid gap-8 py-16 text-center sm:grid-cols-3">
          {statList(d, stats).map((s) => (
            <div key={s.label}>
              <p className="font-serif text-6xl text-forest-800 md:text-7xl"><CountUp value={s.n} locale={locale} suffix={s.suffix} /></p>
              <p className="mx-auto mt-2 max-w-[16rem] text-ink/70">{s.label}</p>
            </div>
          ))}
        </Reveal>
      </section>

      <WorldMarquee title={d.worldTitle} countries={stats.world} className="bg-forest-900 text-sun-300" />

      {/* Visión */}
      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-24 md:grid-cols-2 md:items-center md:py-32">
        <Reveal>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-forest-600">{h.visionLabel}</p>
          <p className="mt-4 text-balance font-serif text-4xl leading-tight text-forest-800 md:text-6xl">“{h.vision}”</p>
        </Reveal>
        <Reveal delay={150}><p className="text-xl leading-relaxed text-ink/75">{h.visionBody}</p></Reveal>
      </section>

      {/* Programas contados como historia */}
      <section className="mx-auto max-w-7xl px-6">
        <SectionHead title={h.programsTitle} lead={h.programsLead} link={{ href: `/${locale}/programs`, label: h.seeAll }} />
        <div className="mt-6"><StickySteps steps={steps} more={h.learnMore} /></div>
      </section>

      {/* Próximo congreso: banda de foto a todo lo ancho */}
      <section className="relative isolate my-24 overflow-hidden py-28 text-center text-white md:py-40">
        <Image src="/images/congreso.webp" alt="" fill sizes="100vw" className="-z-10 object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/95 via-forest-900/70 to-sun-300/30" />
        <Reveal className="mx-auto max-w-3xl px-6">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-sun-300">{h.highlightLabel}</p>
          <p className="mt-4 font-serif text-5xl md:text-7xl">{h.highlightTitle}</p>
          <p className="mx-auto mt-5 max-w-xl text-lg text-white/80">{h.highlightBody}</p>
          <Link href={`/${locale}/programs/congress`} className="mt-8 inline-block rounded-full bg-sun-300 px-7 py-3.5 font-semibold text-forest-900 hover:bg-leaf-200">{h.learnMore}</Link>
        </Reveal>
      </section>

      {/* Fotos: tira que avanza sola */}
      {photos.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-6 pb-24">
          <SectionHead title={dict.gallery.homeTitle} lead={dict.gallery.homeLead} link={{ href: `/${locale}/news/gallery`, label: dict.gallery.homeCta }} />
          <Reveal className="mt-10"><PhotoFilmstrip photos={photos} alt={dict.gallery.photo} prev={dict.gallery.prev} next={dict.gallery.next} /></Reveal>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <MembersBand locale={locale} dict={dict} members={stats.members} countries={stats.memberCountries} />
      </section>
      <section className="mx-auto max-w-7xl px-6 pb-24"><MembershipCards locale={locale} dict={dict} /></section>
      <section className="mx-auto max-w-7xl px-6 pb-24"><NewsRow locale={locale} dict={dict} posts={latest} /></section>

      {/* Cierre cálido */}
      <section className="mx-auto max-w-7xl px-6 pb-40">
        <Reveal className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-forest-800 via-forest-900 to-forest-950 p-10 text-white md:p-16">
          <div className="absolute -right-20 -top-24 -z-10 h-96 w-96 rounded-full bg-sun-300/25 blur-3xl" />
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h2 className="font-serif text-4xl">{h.libraryTitle}</h2>
              <p className="mt-3 text-white/80">{h.libraryBody}</p>
              <Link href={`/${locale}/library/open`} className="mt-6 inline-block rounded-full bg-white px-5 py-2.5 font-semibold text-forest-800 hover:bg-leaf-200">{h.libraryOpen}</Link>
            </div>
            <div>
              <h2 className="font-serif text-4xl">{h.spacesTitle}</h2>
              <p className="mt-3 text-white/80">{h.spacesBody}</p>
              <Link href={`/${locale}/sign-in`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-sun-300 px-5 py-2.5 font-semibold text-forest-900 hover:bg-leaf-200"><LockIcon /> {dict.nav.signIn}</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
