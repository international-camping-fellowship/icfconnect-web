import Image from "next/image";
import Link from "next/link";
import { sampleNews } from "@/content/sample-news";
import { findSection } from "@/content/site-map";
import { getDictionary, getLocale } from "./dictionaries";

const programCards = [
  { slug: "congress", image: "/images/congreso.webp" },
  { slug: "icdc", image: "/images/icdc.webp" },
  { slug: "academy", image: "/images/campistas.webp" },
  { slug: "study-tours", image: "/images/canoa.webp" },
] as const;

const memberships = [
  { key: "affiliate", price: null, period: "per3" },
  { key: "individual", price: 150, period: "per3" },
  { key: "camp", price: 300, period: "per3" },
  { key: "association", price: 300, period: "per3" },
  { key: "business", price: 250, period: "per1" },
] as const;

export default async function Home() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const h = dict.home;
  const programs = findSection("programs")!;
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "long" });

  return (
    <>
      {/* Portada */}
      <section className="relative isolate overflow-hidden bg-forest-900">
        <Image src="/images/hero-lago.webp" alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-60" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/90 via-forest-900/60 to-transparent" />
        <div className="mx-auto max-w-7xl px-6 py-24 md:py-36">
          <p className="text-sm font-medium uppercase tracking-wider text-leaf-400">{h.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight text-white md:text-6xl">{h.title}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85">{h.lead}</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href={`/${locale}/membership/join`} className="rounded-full bg-leaf-400 px-6 py-3 font-semibold text-forest-900 hover:bg-leaf-200">
              {h.ctaJoin}
            </Link>
            <Link href={`/${locale}/programs`} className="rounded-full border border-white/40 px-6 py-3 font-semibold text-white hover:bg-white/10">
              {h.ctaPrograms}
            </Link>
          </div>
        </div>
      </section>

      {/* Visión */}
      <section className="mx-auto grid max-w-7xl gap-8 px-6 py-20 md:grid-cols-[1fr_1.2fr] md:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-forest-600">{h.visionLabel}</p>
          <p className="mt-3 font-serif text-3xl leading-snug text-forest-800 md:text-4xl">“{h.vision}”</p>
        </div>
        <p className="text-lg leading-relaxed text-ink/80">{h.visionBody}</p>
      </section>

      {/* Programas */}
      <section className="bg-sand-100 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-3xl text-forest-800 md:text-4xl">{h.programsTitle}</h2>
              <p className="mt-2 max-w-2xl text-ink/70">{h.programsLead}</p>
            </div>
            <Link href={`/${locale}/programs`} className="font-semibold text-forest-600 hover:text-forest-800">{h.seeAll} →</Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {programCards.map(({ slug, image }) => {
              const page = programs.children.find((p) => p.slug === slug)!;
              return (
                <Link key={slug} href={`/${locale}/programs/${slug}`} className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-forest-800/5 transition hover:-translate-y-1 hover:shadow-lg">
                  <div className="relative aspect-[4/3]">
                    <Image src={image} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif text-xl text-forest-800">{page.title[locale]}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink/70">{page.summary[locale]}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Próximo congreso */}
      <section className="bg-forest-800">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-6 py-12">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-leaf-400">{h.highlightLabel}</p>
            <p className="mt-2 font-serif text-3xl text-white">{h.highlightTitle}</p>
            <p className="mt-2 max-w-2xl text-white/75">{h.highlightBody}</p>
          </div>
          <Link href={`/${locale}/programs/congress`} className="rounded-full bg-white px-6 py-3 font-semibold text-forest-800 hover:bg-leaf-200">
            {h.learnMore}
          </Link>
        </div>
      </section>

      {/* Membresía */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <h2 className="font-serif text-3xl text-forest-800 md:text-4xl">{h.membershipTitle}</h2>
        <p className="mt-2 max-w-2xl text-ink/70">{h.membershipLead}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {memberships.map(({ key, price, period }) => (
            <div key={key} className="flex flex-col rounded-2xl border border-forest-800/10 bg-white p-5">
              <h3 className="font-semibold text-forest-800">{h.memberTypes[key].name}</h3>
              <p className="mt-3 font-serif text-3xl text-forest-800">
                {price === null ? h.free : `$${price}`}
                {price !== null && <span className="ml-1 font-sans text-sm text-ink/60">{h[period]}</span>}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink/70">{h.memberTypes[key].desc}</p>
            </div>
          ))}
        </div>
        <Link href={`/${locale}/membership/join`} className="mt-8 inline-block rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700">
          {h.ctaJoin}
        </Link>
      </section>

      {/* Noticias */}
      <section className="bg-sand-100 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-3xl text-forest-800 md:text-4xl">{h.newsTitle}</h2>
              <p className="mt-2 text-sm text-ink/60">{h.newsNote}</p>
            </div>
            <Link href={`/${locale}/news/latest`} className="font-semibold text-forest-600 hover:text-forest-800">{h.newsAll} →</Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {sampleNews.map((n) => (
              <a key={n.url} href={n.url} rel="noopener" className="group overflow-hidden rounded-2xl bg-white ring-1 ring-forest-800/5 transition hover:shadow-lg">
                <div className="relative aspect-[16/9]">
                  <Image src={n.image} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                </div>
                <div className="p-5">
                  <time dateTime={n.date} className="text-xs font-medium uppercase tracking-wider text-forest-600">
                    {dateFmt.format(new Date(n.date + "T12:00:00Z"))}
                  </time>
                  <h3 lang="en" className="mt-2 font-serif text-lg leading-snug text-forest-800 group-hover:underline">{n.title}</h3>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Área de miembros */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-800 to-forest-950 p-10 md:p-14">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-leaf-400/20 blur-3xl" />
          <span className="inline-block rounded-full bg-sun-300 px-3 py-1 text-xs font-semibold text-forest-900">{h.comingSoon}</span>
          <h2 className="mt-4 font-serif text-3xl text-white md:text-4xl">{h.membersTitle}</h2>
          <p className="mt-3 max-w-2xl text-white/80">{h.membersBody}</p>
          <Link href={`/${locale}/members`} className="mt-8 inline-block rounded-full bg-leaf-400 px-6 py-3 font-semibold text-forest-900 hover:bg-leaf-200">
            {dict.nav.members}
          </Link>
        </div>
      </section>
    </>
  );
}
