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
import Reveal from "@/components/preview/Reveal";
import CountUp from "@/components/preview/CountUp";
import { liveStats } from "@/components/preview/data";
import { memberships, programCards } from "@/components/preview/shared";
import { getDictionary, getLocale } from "../../dictionaries";

// Propuesta de diseño B · Editorial (vista previa; no está en el menú). Ver docs/diseno.md.
export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: `${dict.design.label} ${dict.design.nameB}`, robots: { index: false, follow: false } };
}

export default async function PreviewB() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <>
      <PreviewSwitch locale={locale} dict={dict} current="b" />
      <Suspense fallback={<div className="min-h-[80vh] bg-sand-50" aria-busy="true" />}>
        <Body locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

const Arrow = ({ dark = false }: { dark?: boolean }) => (
  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition duration-300 group-hover:-rotate-45 ${dark ? "bg-forest-800 text-white" : "bg-leaf-400 text-forest-900"}`} aria-hidden>→</span>
);

async function Body({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  await connection();
  const [latest, photos, stats] = await Promise.all([
    getLatestPosts(3), getGalleryPhotos(locale, { featuredOnly: true }), liveStats(locale),
  ]);
  const h = dict.home;
  const d = dict.design;
  const programs = findSection("programs")!;
  const prog = programCards.map((c) => ({ ...c, page: programs.children.find((p) => p.slug === c.slug)! }));

  return (
    <>
      {/* Portada: texto a la izquierda, bloques de fotos a la derecha */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute -right-40 -top-40 -z-10 h-[32rem] w-[32rem] rounded-full bg-mint-200/70 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 -z-10 h-72 w-72 rounded-full bg-leaf-200/60 blur-3xl" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 py-16 md:py-24 lg:grid-cols-[1.05fr_1fr] [&>*]:min-w-0">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-forest-800 shadow-sm ring-1 ring-forest-800/10">
              <span className="h-2 w-2 rounded-full bg-leaf-400" /> {d.since}
            </p>
            <h1 className="mt-6 text-balance font-serif text-5xl leading-[1.05] text-forest-800 md:text-6xl xl:text-7xl">{h.title}</h1>
            <svg viewBox="0 0 220 14" className="mt-3 h-3 w-48 text-leaf-400" aria-hidden>
              <path d="M2 9 C 40 2, 70 13, 110 7 S 180 3, 218 8" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75">{h.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${locale}/membership/join`} className="rounded-full bg-forest-800 px-7 py-3.5 font-semibold text-white transition hover:bg-forest-700">{h.ctaJoin}</Link>
              <Link href={`/${locale}/programs`} className="rounded-full bg-white px-7 py-3.5 font-semibold text-forest-800 ring-1 ring-forest-800/15 transition hover:ring-forest-800/40">{h.ctaPrograms}</Link>
            </div>
            <form action={`/${locale}/member-list`} className="mt-10 max-w-xl">
              <label htmlFor="q" className="text-sm font-semibold text-forest-800">{d.searchTitle}</label>
              <div className="mt-2 flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-sm ring-1 ring-forest-800/10 focus-within:ring-2 focus-within:ring-leaf-400">
                <PinIcon className="h-4 w-4 shrink-0 text-forest-600" />
                <input id="q" name="q" placeholder={dict.findCamp.namePlaceholder} className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-ink/40" />
                <button className="rounded-full bg-leaf-400 px-5 py-2.5 font-semibold text-forest-900 hover:bg-sun-300">{d.searchButton}</button>
              </div>
            </form>
          </div>

          <div className="relative grid h-[420px] grid-cols-2 grid-rows-6 gap-4 md:h-[560px]">
            <div className="relative row-span-6 overflow-hidden rounded-[2rem]">
              <Image src="/images/hero-lago.webp" alt="" fill preload sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="relative row-span-3 overflow-hidden rounded-[2rem]">
              <Image src="/images/campistas.webp" alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="relative row-span-3 overflow-hidden rounded-[2rem]">
              <Image src="/images/canoa.webp" alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="floaty absolute bottom-6 left-3 md:-left-6 md:bottom-10 flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-xl ring-1 ring-forest-800/5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-leaf-400 text-forest-900"><PinIcon /></span>
              <span>
                <span className="block font-serif text-2xl leading-none text-forest-800">{d.countriesBadge.replace("{n}", String(stats.countries.length))}</span>
                <span className="text-xs text-ink/60">{d.membersIn}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Cifras en vivo */}
      <section className="mx-auto max-w-7xl px-6">
        <Reveal className="grid gap-6 rounded-[2rem] bg-leaf-400 px-8 py-10 text-forest-900 sm:grid-cols-3">
          {[
            { n: stats.years, label: d.statYears },
            { n: stats.countries.length, label: d.statCountries },
            { n: stats.members, label: d.statMembers },
          ].map((s) => (
            <div key={s.label} className="border-forest-900/15 sm:border-l sm:pl-6 sm:first:border-0 sm:first:pl-0">
              <p className="font-serif text-5xl md:text-6xl"><CountUp value={s.n} locale={locale} /></p>
              <p className="mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* Visión */}
      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-24 md:grid-cols-[auto_1fr] md:items-start">
        <span className="font-serif text-[9rem] leading-[0.7] text-leaf-400" aria-hidden>“</span>
        <Reveal>
          <p className="text-sm font-semibold uppercase tracking-wider text-forest-600">{h.visionLabel}</p>
          <p className="mt-3 text-balance font-serif text-4xl leading-tight text-forest-800 md:text-5xl">{h.vision}</p>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-ink/75">{h.visionBody}</p>
        </Reveal>
      </section>

      {/* Programas en bloques */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-4xl text-forest-800 md:text-5xl">{h.programsTitle}</h2>
            <p className="mt-3 max-w-2xl text-ink/70">{h.programsLead}</p>
          </div>
          <Link href={`/${locale}/programs`} className="font-semibold text-forest-600 hover:text-forest-800">{h.seeAll} →</Link>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[260px_260px]">
          {/* Grande */}
          <Reveal className="md:col-span-2 lg:row-span-2">
            <Link href={`/${locale}/programs/${prog[0].slug}`} className="group relative isolate flex h-full min-h-80 flex-col justify-end overflow-hidden rounded-[2rem] p-8 text-white">
              <Image src={prog[0].image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="-z-10 object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/90 via-forest-950/30 to-transparent" />
              <div className="flex items-end justify-between gap-6">
                <div>
                  <h3 className="font-serif text-3xl md:text-4xl">{prog[0].page.title[locale]}</h3>
                  <p className="mt-2 max-w-md text-white/80">{prog[0].page.summary[locale]}</p>
                </div>
                <Arrow />
              </div>
            </Link>
          </Reveal>
          {/* Ancho, foto + texto */}
          <Reveal delay={100} className="md:col-span-2">
            <Link href={`/${locale}/programs/${prog[1].slug}`} className="group grid h-full min-h-60 grid-cols-[2fr_3fr] overflow-hidden rounded-[2rem] bg-forest-800 text-white">
              <div className="relative"><Image src={prog[1].image} alt="" fill sizes="20vw" className="object-cover transition duration-700 group-hover:scale-105" /></div>
              <div className="flex flex-col justify-between gap-4 p-6">
                <div>
                  <h3 className="font-serif text-2xl">{prog[1].page.title[locale]}</h3>
                  <p className="mt-2 line-clamp-3 text-sm text-white/75">{prog[1].page.summary[locale]}</p>
                </div>
                <Arrow />
              </div>
            </Link>
          </Reveal>
          {/* Dos chicos */}
          {prog.slice(2).map((p, i) => (
            <Reveal key={p.slug} delay={200 + i * 100}>
              <Link href={`/${locale}/programs/${p.slug}`} className="group flex h-full min-h-60 flex-col justify-between gap-4 rounded-[2rem] bg-white p-6 ring-1 ring-forest-800/10 transition hover:shadow-lg">
                <div className="relative h-20 w-20 overflow-hidden rounded-2xl">
                  <Image src={p.image} alt="" fill sizes="80px" className="object-cover" />
                </div>
                <div>
                  <h3 className="font-serif text-2xl text-forest-800">{p.page.title[locale]}</h3>
                  <div className="mt-3 flex items-end justify-between gap-3">
                    <p className="line-clamp-2 text-sm text-ink/70">{p.page.summary[locale]}</p>
                    <Arrow dark />
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Congreso */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <Reveal className="relative isolate grid overflow-hidden rounded-[2rem] bg-forest-900 text-white lg:grid-cols-2">
          <div className="absolute -left-20 -top-20 -z-10 h-72 w-72 rounded-full bg-leaf-400/20 blur-3xl" />
          <div className="p-10 md:p-14">
            <p className="text-sm font-semibold uppercase tracking-wider text-leaf-400">{h.highlightLabel}</p>
            <p className="mt-3 font-serif text-4xl md:text-5xl">{h.highlightTitle}</p>
            <p className="mt-4 max-w-lg text-white/75">{h.highlightBody}</p>
            <Link href={`/${locale}/programs/congress`} className="group mt-8 inline-flex items-center gap-3 font-semibold">
              <Arrow /> {h.learnMore}
            </Link>
          </div>
          <div className="relative min-h-72 lg:[clip-path:polygon(12%_0,100%_0,100%_100%,0_100%)]">
            <Image src="/images/congreso.webp" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </Reveal>
      </section>

      {/* Fotos de la comunidad */}
      {photos.length > 0 && (
        <section className="bg-sand-100 py-24">
          <div className="mx-auto max-w-7xl px-6">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-serif text-4xl text-forest-800 md:text-5xl">{dict.gallery.homeTitle}</h2>
                <p className="mt-3 max-w-2xl text-ink/70">{dict.gallery.homeLead}</p>
              </div>
              <div className="flex flex-wrap gap-4">
                <Link href={`/${locale}/news/share-photos`} className="font-semibold text-forest-600 hover:text-forest-800">{dict.gallery.shareCta} →</Link>
                <Link href={`/${locale}/news/gallery`} className="font-semibold text-forest-600 hover:text-forest-800">{dict.gallery.homeCta} →</Link>
              </div>
            </Reveal>
            <Reveal className="mt-10 [&_*]:rounded-3xl"><PhotoMosaic photos={photos} alt={dict.gallery.photo} /></Reveal>
          </div>
        </section>
      )}

      {/* Membresía: tarjetas que se deslizan en celular */}
      <section className="mx-auto w-full max-w-7xl px-6 py-24">
        <Reveal>
          <h2 className="font-serif text-4xl text-forest-800 md:text-5xl">{h.membershipTitle}</h2>
          <p className="mt-3 max-w-2xl text-ink/70">{h.membershipLead}</p>
        </Reveal>
        <div className="-mx-6 mt-10 flex snap-x gap-4 overflow-x-auto px-6 pb-4 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
          {memberships.map(({ key, price, period }, i) => (
            <Reveal key={key} delay={i * 80} className="w-64 shrink-0 snap-start lg:w-auto">
              <div className="flex h-full flex-col rounded-[1.75rem] bg-white p-6 ring-1 ring-forest-800/10 transition duration-300 hover:bg-forest-800 hover:text-white hover:ring-forest-800 [&:hover_.muted]:text-white/75 [&:hover_.title]:text-white">
                <h3 className="title font-semibold text-forest-800">{h.memberTypes[key].name}</h3>
                <p className="title mt-4 font-serif text-4xl text-forest-800">
                  {price === null ? h.free : `$${price}`}
                  {price !== null && <span className="muted ml-1 font-sans text-sm text-ink/60">{h[period]}</span>}
                </p>
                <p className="muted mt-3 text-sm leading-relaxed text-ink/70">{h.memberTypes[key].desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Link href={`/${locale}/membership/join`} className="mt-8 inline-block rounded-full bg-forest-800 px-7 py-3.5 font-semibold text-white hover:bg-forest-700">{h.ctaJoin}</Link>
      </section>

      {/* Noticias */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-4xl text-forest-800 md:text-5xl">{h.newsTitle}</h2>
          <Link href={`/${locale}/news/latest`} className="font-semibold text-forest-600 hover:text-forest-800">{h.newsAll} →</Link>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {latest.map((p, i) => <Reveal key={p._id} delay={i * 120} className="flex [&>a]:rounded-[1.75rem]"><NewsCard post={p} locale={locale} /></Reveal>)}
        </div>
      </section>

      {/* Biblioteca y espacios privados */}
      <section className="mx-auto grid max-w-7xl gap-4 px-6 pb-24 lg:grid-cols-2">
        <Reveal className="rounded-[2rem] bg-sun-300/60 p-10">
          <h2 className="font-serif text-3xl text-forest-800">{h.libraryTitle}</h2>
          <p className="mt-3 text-forest-900/80">{h.libraryBody}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/library/open`} className="rounded-full bg-forest-800 px-5 py-2.5 font-semibold text-white hover:bg-forest-700">{h.libraryOpen}</Link>
            <Link href={`/${locale}/library/members`} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-semibold text-forest-800 hover:bg-sand-50">
              <LockIcon /> {h.libraryMembers}
            </Link>
          </div>
        </Reveal>
        <Reveal delay={120} className="rounded-[2rem] bg-mint-200 p-10">
          <h2 className="font-serif text-3xl text-forest-800">{h.spacesTitle}</h2>
          <p className="mt-3 text-forest-900/80">{h.spacesBody}</p>
          <Link href={`/${locale}/sign-in`} className="mt-8 inline-flex items-center gap-2 rounded-full bg-forest-800 px-5 py-2.5 font-semibold text-white hover:bg-forest-700">
            <LockIcon /> {dict.nav.signIn}
          </Link>
        </Reveal>
      </section>

      {/* Onda hacia el pie de página */}
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="-mb-px block h-16 w-full text-forest-900" aria-hidden>
        <path d="M0 50 C 240 10, 480 10, 720 40 S 1200 80, 1440 30 L1440 80 L0 80 Z" fill="currentColor" />
      </svg>
    </>
  );
}
