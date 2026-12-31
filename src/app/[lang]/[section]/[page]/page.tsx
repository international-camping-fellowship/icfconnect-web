import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { siteMap, findPage, navLabel, subPages } from "@/content/site-map";
import PageBadges from "@/components/PageBadges";
import ContentPageView from "@/components/ContentPageView";
import { Suspense } from "react";
import CmsContent from "@/components/CmsContent";
import JoinSection from "@/components/join/JoinSection";
import BusinessAffiliates from "@/components/members/BusinessAffiliates";
import Anniversaries from "@/components/members/Anniversaries";
import IcdcSection from "@/components/icdc/IcdcSection";
import AlumniSearch from "@/components/icdc/AlumniSearch";
import LibraryList from "@/components/library/LibraryList";
import LibraryShare from "@/components/library/LibraryShare";
import { getDictionary, getLocale } from "../../dictionaries";

// Todas las combinaciones sección/página del mapa del sitio (generadas "de abajo hacia arriba").
// Las páginas de "news" tienen su propia ruta (app/[lang]/news/[page]) porque también muestran noticias de Sanity.
export function generateStaticParams() {
  return siteMap
    .filter((s) => s.slug !== "news")
    .flatMap((s) => s.children.map((p) => ({ section: s.slug, page: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[section]/[page]">): Promise<Metadata> {
  const { section, page } = await params;
  const found = findPage(section, page);
  return found ? { title: found.page.title[await getLocale()] } : {};
}

export default async function ContentPage({ params, searchParams }: PageProps<"/[lang]/[section]/[page]">) {
  const { section: sectionSlug, page: pageSlug } = await params;
  const found = findPage(sectionSlug, pageSlug);
  if (!found) notFound();
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  // "How to join": arriba el formulario único de alta y renovación; abajo el contenido del panel (beneficios y cuotas).
  // Biblioteca: abierta (solo lo de todo público), para miembros (lo exclusivo, con candado si no lo puede ver)
  // y "Comparte tu conocimiento" (formulario). El texto del panel va abajo.
  if (sectionSlug === "library" && ["open", "members", "share"].includes(pageSlug)) {
    const loading = <div className="text-ink/60" aria-busy="true">{dict.account.loading}</div>;
    return (
      <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict} ownAccess>
        <Suspense fallback={loading}>
          {pageSlug === "share"
            ? <LibraryShare locale={locale} dict={dict} />
            : <LibraryList locale={locale} dict={dict} show={pageSlug === "open" ? "public" : "restricted"} />}
        </Suspense>
        <CmsContent path={`library/${pageSlug}`} locale={locale} dict={dict} optional />
      </ContentPageView>
    );
  }
  if (sectionSlug === "membership" && pageSlug === "join") {
    return (
      <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict}>
        <Suspense fallback={<div className="text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
          <JoinSection locale={locale} dict={dict} searchParams={searchParams} />
        </Suspense>
        <CmsContent path="membership/join" locale={locale} dict={dict} />
      </ContentPageView>
    );
  }
  // Aniversarios del año, en vivo.
  if (sectionSlug === "membership" && pageSlug === "anniversaries") {
    return (
      <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict}>
        <Suspense fallback={<div className="text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
          <Anniversaries locale={locale} dict={dict} />
        </Suspense>
        <CmsContent path="membership/anniversaries" locale={locale} dict={dict} />
      </ContentPageView>
    );
  }
  // Business Affiliates: arriba los vigentes, en vivo; abajo el texto del panel.
  if (sectionSlug === "membership" && pageSlug === "business-affiliates") {
    return (
      <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict}>
        <Suspense fallback={<div className="text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
          <BusinessAffiliates locale={locale} dict={dict} />
        </Suspense>
        <CmsContent path="membership/business-affiliates" locale={locale} dict={dict} />
      </ContentPageView>
    );
  }
  // ICDC: inscripción a los talleres abiertos, y buscador de alumni (verifica certificados).
  if (sectionSlug === "programs" && (pageSlug === "icdc-registration" || pageSlug === "icdc-alumni-search")) {
    const Live = pageSlug === "icdc-registration" ? IcdcSection : AlumniSearch;
    return (
      <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict}>
        <Suspense fallback={<div className="text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
          <Live locale={locale} dict={dict} searchParams={searchParams} />
        </Suspense>
        <CmsContent path={`programs/${pageSlug}`} locale={locale} dict={dict} />
      </ContentPageView>
    );
  }
  // Página con subpáginas (p. ej. ICDC → Inscripción, Comunidad de alumni, Buscar egresados): accesos arriba del texto.
  const subs = subPages(found.section, pageSlug);
  if (subs.length) {
    return (
      <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict}>
        <nav aria-label={found.page.title[locale]} className="grid gap-4 sm:grid-cols-3">
          {subs.map((p) => (
            <Link key={p.slug} href={`/${locale}/${sectionSlug}/${p.slug}`}
              className="group flex flex-col rounded-2xl border border-forest-800/10 bg-white p-5 transition hover:-translate-y-0.5 hover:border-forest-600/40 hover:shadow-lg">
              <span className="font-serif text-lg text-forest-800 group-hover:underline">{navLabel(p, locale)}</span>
              <span className="mt-1 flex-1 text-sm text-ink/70">{p.summary[locale]}</span>
              {(p.access || p.form || p.auto) && <span className="mt-3"><PageBadges page={p} dict={dict} /></span>}
            </Link>
          ))}
        </nav>
        <CmsContent path={`${sectionSlug}/${pageSlug}`} locale={locale} dict={dict} />
      </ContentPageView>
    );
  }
  return <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict} />;
}
