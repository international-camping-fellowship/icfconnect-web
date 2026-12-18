import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Post } from "@/sanity/news";
import { imageUrl } from "@/sanity/client";
import { localize } from "@/sanity/localize";

// Tarjeta de noticia (portada y lista de noticias).
export default function NewsCard({ post, locale }: { post: Post; locale: Locale }) {
  const title = localize(post.title, locale);
  const excerpt = localize(post.excerpt, locale);
  const date = post.publishedAt ? new Date(post.publishedAt) : null;
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  return (
    <Link href={`/${locale}/news/${post.slug}`} className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-forest-800/5 transition hover:shadow-lg">
      <div className="relative aspect-[16/9] bg-sand-100">
        {post.mainImage && (
          <Image src={imageUrl(post.mainImage).width(800).height(450).url()} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
        )}
      </div>
      <div className="p-5">
        {date && (
          <time dateTime={date.toISOString()} className="text-xs font-medium uppercase tracking-wider text-forest-600">
            {dateFmt.format(date)}
          </time>
        )}
        <h3 lang={title.lang} className="mt-2 font-serif text-lg leading-snug text-forest-800 group-hover:underline">{title.value}</h3>
        {excerpt.value && <p lang={excerpt.lang} className="mt-2 line-clamp-3 text-sm text-ink/70">{excerpt.value}</p>}
      </div>
    </Link>
  );
}
