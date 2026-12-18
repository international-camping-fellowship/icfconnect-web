import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { siteMap, findPage } from "@/content/site-map";
import PageHero from "@/components/PageHero";
import OldContentNotice from "@/components/OldContentNotice";
import PageBadges from "@/components/PageBadges";
import AccessNotice from "@/components/AccessNotice";
import { LockIcon } from "@/components/Icons";
import { getDictionary, getLocale } from "../../dictionaries";

// Todas las combinaciones sección/página del mapa del sitio (generadas "de abajo hacia arriba").
export function generateStaticParams() {
  return siteMap.flatMap((s) => s.children.map((p) => ({ section: s.slug, page: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[section]/[page]">): Promise<Metadata> {
  const { section, page } = await params;
  const found = findPage(section, page);
  return found ? { title: found.page.title[await getLocale()] } : {};
}

export default async function ContentPage({ params }: PageProps<"/[lang]/[section]/[page]">) {
  const { section: sectionSlug, page: pageSlug } = await params;
  const found = findPage(sectionSlug, pageSlug);
  if (!found) notFound();
  const { section, page } = found;
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);

  return (
    <>
      <PageHero
        crumbs={[
          { href: `/${locale}`, label: dict.nav.home },
          { href: `/${locale}/${section.slug}`, label: section.title[locale] },
          { href: `/${locale}/${section.slug}/${page.slug}`, label: page.title[locale] },
        ]}
        title={page.title[locale]}
        summary={page.summary[locale]}
        badges={(page.access || page.form || page.auto) ? <PageBadges page={page} dict={dict} dark /> : undefined}
      />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-14 lg:grid-cols-[1fr_280px]">
        <div className="max-w-3xl space-y-6">
          {page.access && <AccessNotice access={page.access} locale={locale} dict={dict} />}
          <OldContentNotice dict={dict} oldUrls={page.oldUrls} />
        </div>
        <aside>
          <p className="text-sm font-semibold uppercase tracking-wider text-forest-600">{dict.page.inThisSection}</p>
          <ul className="mt-3 space-y-1 border-l border-forest-800/15">
            {section.children.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/${locale}/${section.slug}/${p.slug}`}
                  aria-current={p.slug === page.slug ? "page" : undefined}
                  className={
                    "-ml-px block border-l-2 py-1.5 pl-4 text-sm " +
                    (p.slug === page.slug ? "border-leaf-500 font-semibold text-forest-800" : "border-transparent text-ink/70 hover:text-forest-800")
                  }
                >
                  <span className="inline-flex items-center gap-1.5">
                    {p.title[locale]}
                    {p.access && <LockIcon className="h-3 w-3 text-forest-600" />}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
