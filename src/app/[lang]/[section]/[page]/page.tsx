import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { siteMap, findPage } from "@/content/site-map";
import ContentPageView from "@/components/ContentPageView";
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

export default async function ContentPage({ params }: PageProps<"/[lang]/[section]/[page]">) {
  const { section: sectionSlug, page: pageSlug } = await params;
  const found = findPage(sectionSlug, pageSlug);
  if (!found) notFound();
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict} />;
}
