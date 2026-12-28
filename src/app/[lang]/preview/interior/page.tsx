import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { findPage, navLabel } from "@/content/site-map";
import CmsContent from "@/components/CmsContent";
import PreviewSwitch from "@/components/preview/PreviewSwitch";
import ForestBackdrop from "@/components/preview/ForestBackdrop";
import { getDictionary, getLocale } from "../../dictionaries";

// Cómo se vería una página interior ("Quiénes somos") con la plantilla inmersiva (vista previa).
// ?v=2 muestra el encabezado de la opción 2 (Atardecer). Ver docs/diseno.md.
export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.design.nameInterior, robots: { index: false, follow: false } };
}

export default async function PreviewInterior({ searchParams }: PageProps<"/[lang]/preview/interior">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <>
      <ForestBackdrop />
      <PreviewSwitch locale={locale} dict={dict} current="interior" />
      <Suspense fallback={<div className="min-h-[50vh] bg-forest-900" aria-busy="true" />}>
        <Body locale={locale} dict={dict} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Body({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const v = (await searchParams).v === "2" ? "2" : "1";
  const { section, page } = findPage("about", "who-we-are")!;
  const d = dict.design;
  const crumbs = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/${section.slug}`, label: section.title[locale] },
    { href: `/${locale}/${section.slug}/${page.slug}`, label: page.title[locale] },
  ];
  const crumbNav = (cls: string) => (
    <nav aria-label="breadcrumb" className={`text-sm ${cls}`}>
      {crumbs.map((c, i) => (
        <span key={c.href}>{i > 0 && <span className="mx-2">/</span>}<Link href={c.href} className="hover:underline">{c.label}</Link></span>
      ))}
    </nav>
  );

  return (
    <>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-6 pt-4 text-sm text-forest-800">
        <span className="font-semibold">{d.interiorV}:</span>
        {(["1", "2"] as const).map((k) => (
          <Link key={k} href={`/${locale}/preview/interior${k === "2" ? "?v=2" : ""}`} aria-current={v === k ? "page" : undefined}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${v === k ? "bg-forest-800 text-white" : "bg-white text-forest-800 ring-1 ring-forest-800/15"}`}>
            {k === "1" ? d.name1 : d.name2}
          </Link>
        ))}
      </div>

      {v === "1" ? (
        // Opción 1: foto a todo lo ancho, oscura, con el título encima
        <section className="relative isolate mt-4 overflow-hidden bg-forest-950 text-white">
          <Image src="/images/hero-lago.webp" alt="" fill preload sizes="100vw" className="-z-10 object-cover opacity-70 kenburns" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/90 via-forest-950/50 to-transparent" />
          <div className="mx-auto max-w-7xl px-6 py-24 md:py-32">
            {crumbNav("text-white/70")}
            <h1 className="mt-6 max-w-4xl font-serif text-5xl leading-tight md:text-7xl">{page.title[locale]}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85">{page.summary[locale]}</p>
          </div>
        </section>
      ) : (
        // Opción 2: banda cálida con la foto en forma de arco
        <section className="relative isolate mt-4 overflow-hidden bg-gradient-to-br from-forest-800 via-forest-900 to-forest-950 text-white">
          <div className="absolute -right-10 -top-32 -z-10 h-96 w-96 rounded-full bg-sun-300/25 blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-end gap-10 px-6 pt-12 md:grid-cols-[1.4fr_1fr] lg:grid-cols-[1.6fr_1fr]">
            <div className="pb-16">
              {crumbNav("text-white/70")}
              <h1 className="mt-6 font-serif text-5xl leading-tight md:text-6xl">{page.title[locale]}</h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">{page.summary[locale]}</p>
            </div>
            <div className="relative hidden h-[360px] overflow-hidden rounded-t-full md:block lg:h-[400px]">
              <Image src="/images/canoa.webp" alt="" fill preload sizes="40vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-sun-300/20 to-transparent" />
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-16 pb-40 lg:grid-cols-[1fr_300px]">
        <article className="min-w-0 rounded-[2rem] bg-white/85 p-8 shadow-sm ring-1 ring-forest-800/5 backdrop-blur md:p-12">
          <CmsContent path={`${section.slug}/${page.slug}`} locale={locale} dict={dict} />
        </article>
        <aside>
          <div className="sticky top-36 rounded-[2rem] bg-white/70 p-6 ring-1 ring-forest-800/10 backdrop-blur">
            <p className="text-sm font-semibold uppercase tracking-wider text-forest-600">{dict.page.inThisSection}</p>
            <ul className="mt-4 space-y-1">
              {section.children.filter((p) => !p.parent).map((p) => (
                <li key={p.slug}>
                  <Link href={`/${locale}/${section.slug}/${p.slug}`}
                    className={`block rounded-xl px-3 py-2 text-sm transition ${p.slug === page.slug ? "bg-forest-800 font-semibold text-white" : "text-ink/80 hover:bg-mint-200/60"}`}>
                    {navLabel(p, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
