import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { siteMap, findPage } from "@/content/site-map";
import ContentPageView from "@/components/ContentPageView";
import { Suspense } from "react";
import CmsContent from "@/components/CmsContent";
import JoinSection from "@/components/join/JoinSection";
import BusinessAffiliates from "@/components/members/BusinessAffiliates";
import IcdcSection from "@/components/icdc/IcdcSection";
import AlumniSearch from "@/components/icdc/AlumniSearch";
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
  return <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict} />;
}
