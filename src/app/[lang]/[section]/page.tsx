import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { siteMap, findSection, topPages } from "@/content/site-map";
import PageHero, { sectionImage } from "@/components/PageHero";
import { Suspense } from "react";
import LibraryList from "@/components/library/LibraryList";
import ShareBanner from "@/components/library/ShareBanner";
import CmsContent from "@/components/CmsContent";
import PageBadges from "@/components/PageBadges";
import { BRAND_GUIDE } from "@/content/brand";
import { getDictionary, getLocale } from "../dictionaries";
import { getGalleryPhotos } from "@/sanity/gallery";

export function generateStaticParams() {
  return siteMap.map((s) => ({ section: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[section]">): Promise<Metadata> {
  const section = findSection((await params).section);
  return section ? { title: section.title[await getLocale()] } : {};
}

export default async function SectionPage({ params }: PageProps<"/[lang]/[section]">) {
  const section = findSection((await params).section);
  if (!section) notFound();
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  // Encabezado: la foto de la sección y 3 fotos de la galería marcadas "usar en las fotos que rotan" (distintas
  // en cada sección). Si se marcan más en el panel, aparecen solas.
  const featured = await getGalleryPhotos(locale, { featuredOnly: true });
  const offset = siteMap.findIndex((s) => s.slug === section.slug) * 3;
  const slides = [sectionImage(section.slug),
    ...Array.from({ length: Math.min(3, featured.length) }, (_, k) => featured[(offset + k) % featured.length].large)];

  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/${section.slug}`, label: section.title[locale] }]}
        title={section.title[locale]}
        summary={section.summary[locale]}
        image={sectionImage(section.slug)}
        slides={slides}
      />
      <div className="mx-auto w-full max-w-7xl px-6 py-14">
        {section.slug === "membership" && (
          <div className="mb-10 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-forest-800 p-8 text-white">
            <div>
              <p className="font-serif text-2xl">{dict.join.ctaTitle}</p>
              <p className="mt-1 text-white/80">{dict.join.ctaBody}</p>
              <a href={BRAND_GUIDE[locale]} target="_blank" rel="noopener" className="mt-3 inline-block text-sm text-leaf-200 underline underline-offset-4">{dict.join.guide}</a>
            </div>
            <Link href={`/${locale}/membership/join#apply`} className="rounded-full bg-leaf-400 px-6 py-3 font-semibold text-forest-900 hover:bg-leaf-200">{dict.join.ctaButton}</Link>
          </div>
        )}
        {section.slug === "library" ? (
          // Biblioteca: una sola lista con pestañas por público y el botón grande para compartir.
          <div className="space-y-10">
            <ShareBanner locale={locale} dict={dict} />
            <Suspense fallback={<div className="text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
              <LibraryList locale={locale} dict={dict} />
            </Suspense>
            <ShareBanner locale={locale} dict={dict} compact />
          </div>
        ) : section.children.length > 0 ? (
          <>
            <h2 className="sr-only">{dict.page.inThisSection}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {topPages(section).map((page) => (
                <Link
                  key={page.slug}
                  href={`/${locale}/${section.slug}/${page.slug}`}
                  className="group flex flex-col rounded-2xl border border-forest-800/10 bg-white p-6 transition hover:-translate-y-0.5 hover:border-forest-600/40 hover:shadow-lg"
                >
                  <h3 className="font-serif text-xl text-forest-800 group-hover:underline">{page.title[locale]}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">{page.summary[locale]}</p>
                  {(page.access || page.form || page.auto) && (
                    <div className="mt-4"><PageBadges page={page} dict={dict} /></div>
                  )}
                </Link>
              ))}
            </div>
          </>
        ) : (
          <CmsContent path={section.slug} locale={locale} dict={dict} />
        )}
      </div>
    </>
  );
}
