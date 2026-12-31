import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { navLabel, subPages, topPages, type SiteSection, type SitePage } from "@/content/site-map";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import PageHero, { sectionImage } from "@/components/PageHero";
import CmsContent from "@/components/CmsContent";
import PageBadges from "@/components/PageBadges";
import AccessNotice from "@/components/AccessNotice";
import { LockIcon } from "@/components/Icons";

// Página de contenido del mapa del sitio: encabezado, contenido y menú lateral de la sección.
// El contenido viene del panel (Páginas); si recibe `children` (p. ej. la lista de noticias), los muestra en su lugar.
export default function ContentPageView({
  section, page, locale, dict, children, ownAccess,
}: {
  section: SiteSection; page: SitePage; locale: Locale; dict: Dictionary; children?: React.ReactNode;
  /** La página revisa ella misma quién entra (p. ej. "Sube tus fotos"): no se muestra el aviso de acceso. */
  ownAccess?: boolean;
}) {
  return (
    <>
      <PageHero
        crumbs={[
          { href: `/${locale}`, label: dict.nav.home },
          { href: `/${locale}/${section.slug}`, label: section.title[locale] },
          ...section.children.filter((p) => p.slug === page.parent)
            .map((p) => ({ href: `/${locale}/${section.slug}/${p.slug}`, label: navLabel(p, locale) })),
          { href: `/${locale}/${section.slug}/${page.slug}`, label: page.title[locale] },
        ]}
        title={page.title[locale]}
        summary={page.summary[locale]}
        badges={(page.access || page.form || page.auto) ? <PageBadges page={page} dict={dict} dark /> : undefined}
        image={sectionImage(section.slug)}
      />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-14 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-6">
          {page.access && !ownAccess && <AccessNotice access={page.access} locale={locale} dict={dict} next={`/${locale}/${section.slug}/${page.slug}`} />}
          {/* El texto del panel va en una tarjeta clara para que el fondo de bosque no estorbe la lectura */}
          {children ?? (
            <article className="rounded-[2rem] bg-white/90 p-6 shadow-sm ring-1 ring-forest-800/5 backdrop-blur md:p-10">
              <CmsContent path={`${section.slug}/${page.slug}`} locale={locale} dict={dict} />
            </article>
          )}
        </div>
        <aside className="self-start rounded-[2rem] bg-white/80 p-6 ring-1 ring-forest-800/10 backdrop-blur lg:sticky lg:top-32">
          <p className="text-sm font-semibold uppercase tracking-wider text-forest-600">{dict.page.inThisSection}</p>
          <ul className="mt-3 space-y-1 border-l border-forest-800/15">
            {topPages(section).flatMap((top) => [top, ...subPages(section, top.slug)]).map((p) => (
              <li key={p.slug} className={p.parent ? "ml-4" : undefined}>
                <Link
                  href={`/${locale}/${section.slug}/${p.slug}`}
                  aria-current={p.slug === page.slug ? "page" : undefined}
                  className={
                    "-ml-px block border-l-2 py-1.5 pl-4 text-sm " +
                    (p.slug === page.slug ? "border-leaf-500 font-semibold text-forest-800" : "border-transparent text-ink/70 hover:text-forest-800")
                  }
                >
                  <span className="inline-flex items-center gap-1.5">
                    {p.parent ? navLabel(p, locale) : p.title[locale]}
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
