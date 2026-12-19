import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PortableText, type PortableTextComponents } from "next-sanity";
import { findPage, findSection } from "@/content/site-map";
import ContentPageView from "@/components/ContentPageView";
import NewsCard from "@/components/NewsCard";
import GalleryGrid from "@/components/GalleryGrid";
import ShowMore from "@/components/ShowMore";
import { getGalleryPhotos } from "@/sanity/gallery";
import { getLatestPosts, getPost } from "@/sanity/news";
import { imageUrl } from "@/sanity/client";
import { localize } from "@/sanity/localize";
import { getDictionary, getLocale } from "../../dictionaries";

// /[lang]/news/<algo> puede ser:
//  - una página del mapa del sitio dentro de "Noticias" (latest, newsletter, gallery…), o
//  - una noticia publicada en Sanity (por su "dirección"/slug).
export async function generateStaticParams() {
  const pages = findSection("news")!.children.map((p) => ({ page: p.slug }));
  const posts = (await getLatestPosts(100)).map((p) => ({ page: p.slug }));
  return [...pages, ...posts];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/news/[page]">): Promise<Metadata> {
  const { page } = await params;
  const locale = await getLocale();
  const found = findPage("news", page);
  if (found) return { title: found.page.title[locale] };
  const post = await getPost(page);
  if (!post) return {};
  return { title: localize(post.title, locale).value, description: localize(post.excerpt, locale).value };
}

const body: PortableTextComponents = {
  types: {
    image: ({ value }) =>
      value?.asset ? (
        <Image src={imageUrl(value).width(1400).url()} alt={value.alt ?? ""} width={1400} height={788} className="my-8 h-auto w-full rounded-2xl" />
      ) : null,
  },
  block: {
    h2: ({ children }) => <h2 className="mt-10 font-serif text-3xl text-forest-800">{children}</h2>,
    h3: ({ children }) => <h3 className="mt-8 font-serif text-2xl text-forest-800">{children}</h3>,
    blockquote: ({ children }) => <blockquote className="my-6 border-l-4 border-leaf-400 pl-5 font-serif text-xl italic text-forest-800">{children}</blockquote>,
    normal: ({ children }) => <p className="mt-5 leading-relaxed">{children}</p>,
  },
  marks: {
    link: ({ value, children }) => (
      <a href={value?.href} className="font-medium text-forest-600 underline hover:text-forest-800" rel="noopener">{children}</a>
    ),
  },
  list: {
    bullet: ({ children }) => <ul className="mt-5 list-disc space-y-1 pl-6">{children}</ul>,
    number: ({ children }) => <ol className="mt-5 list-decimal space-y-1 pl-6">{children}</ol>,
  },
};

export default async function NewsPage({ params }: PageProps<"/[lang]/news/[page]">) {
  const { page: slug } = await params;
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);

  // 1) Página del mapa del sitio
  const found = findPage("news", slug);
  if (found) {
    if (slug === "gallery") {
      const photos = await getGalleryPhotos(locale);
      const g = dict.gallery;
      return (
        <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict}>
          {photos.length === 0 ? <p className="text-ink/70">{g.empty}</p> : <GalleryGrid photos={photos} t={g} />}
          <Link href={`/${locale}/news/share-photos`} className="inline-block font-semibold text-forest-600 hover:text-forest-800">{g.shareCta} →</Link>
        </ContentPageView>
      );
    }
    if (slug !== "latest") return <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict} />;
    const posts = await getLatestPosts(1000);
    return (
      <ContentPageView section={found.section} page={found.page} locale={locale} dict={dict}>
        {posts.length === 0 ? (
          <p className="text-ink/70">{dict.news.empty}</p>
        ) : (
          <ShowMore className="grid gap-6 sm:grid-cols-2" label={dict.news.more}>
            {posts.map((p) => <NewsCard key={p._id} post={p} locale={locale} />)}
          </ShowMore>
        )}
      </ContentPageView>
    );
  }

  // 2) Noticia de Sanity
  const post = await getPost(slug);
  if (!post) notFound();
  const title = localize(post.title, locale);
  const excerpt = localize(post.excerpt, locale);
  const content = localize(post.body, locale);
  const fallback = title.fallback || content.fallback;
  const date = post.publishedAt ? new Date(post.publishedAt) : null;
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const news = findSection("news")!;
  const latest = findPage("news", "latest")!.page;

  return (
    <article>
      <header className="bg-forest-800">
        <div className="mx-auto max-w-4xl px-6 py-14 md:py-20">
          <nav aria-label="breadcrumb" className="text-sm text-white/60">
            <Link href={`/${locale}`} className="hover:text-white">{dict.nav.home}</Link>
            <span className="mx-2">/</span>
            <Link href={`/${locale}/news`} className="hover:text-white">{news.title[locale]}</Link>
            <span className="mx-2">/</span>
            <Link href={`/${locale}/news/latest`} className="hover:text-white">{latest.title[locale]}</Link>
          </nav>
          {date && (
            <time dateTime={date.toISOString()} className="mt-6 block text-sm font-semibold uppercase tracking-wider text-leaf-400">
              {dateFmt.format(date)}
            </time>
          )}
          <h1 lang={title.lang} className="mt-3 font-serif text-4xl leading-tight text-white md:text-5xl">{title.value}</h1>
          {excerpt.value && <p lang={excerpt.lang} className="mt-4 text-lg leading-relaxed text-white/80">{excerpt.value}</p>}
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-6 py-12">
        {fallback && (
          <p className="mb-8 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">
            {locale === "en" ? dict.news.notTranslated : dict.news.notTranslatedTo}
          </p>
        )}
        {post.mainImage && (
          <Image src={imageUrl(post.mainImage).width(1600).url()} alt="" width={1600} height={900} preload className="h-auto w-full rounded-2xl" />
        )}
        {content.value && (
          <div lang={content.lang} className="max-w-3xl text-lg text-ink/85">
            <PortableText value={content.value} components={body} />
          </div>
        )}
        <Link href={`/${locale}/news/latest`} className="mt-12 inline-block font-semibold text-forest-600 hover:text-forest-800">← {dict.news.back}</Link>
      </div>
    </article>
  );
}
