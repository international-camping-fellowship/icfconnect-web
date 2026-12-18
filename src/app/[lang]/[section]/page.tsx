import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { siteMap, findSection } from "@/content/site-map";
import PageHero from "@/components/PageHero";
import OldContentNotice from "@/components/OldContentNotice";
import { getDictionary, getLocale } from "../dictionaries";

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

  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/${section.slug}`, label: section.title[locale] }]}
        title={section.title[locale]}
        summary={section.summary[locale]}
      />
      <div className="mx-auto w-full max-w-7xl px-6 py-14">
        {section.children.length > 0 ? (
          <>
            <h2 className="sr-only">{dict.page.inThisSection}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {section.children.map((page) => (
                <Link
                  key={page.slug}
                  href={`/${locale}/${section.slug}/${page.slug}`}
                  className="group flex flex-col rounded-2xl border border-forest-800/10 bg-white p-6 transition hover:-translate-y-0.5 hover:border-forest-600/40 hover:shadow-lg"
                >
                  <h3 className="font-serif text-xl text-forest-800 group-hover:underline">{page.title[locale]}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/70">{page.summary[locale]}</p>
                  {page.auto && (
                    <p className="mt-4 flex items-center gap-2 text-xs text-forest-600">
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-leaf-500" />
                      {dict.page.autoBadge}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </>
        ) : (
          <div className="max-w-3xl">
            <OldContentNotice dict={dict} oldUrls={section.oldUrls} />
          </div>
        )}
      </div>
    </>
  );
}
