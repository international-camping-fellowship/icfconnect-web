import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import PreviewSwitch from "@/components/preview/PreviewSwitch";
import ForestBackdrop from "@/components/preview/ForestBackdrop";
import PhotoColumns from "@/components/preview/PhotoColumns";
import PhotoFilmstrip from "@/components/preview/PhotoFilmstrip";
import PhotoSlideshow from "@/components/preview/PhotoSlideshow";
import { previewPhotos } from "@/components/preview/sections";
import { getDictionary, getLocale } from "../../dictionaries";

// Tres maneras de mostrar "La vida de campamento en el mundo" (vista previa). Ver docs/diseno.md.
export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.design.namePhotos, robots: { index: false, follow: false } };
}

export default async function PreviewPhotos() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <>
      <ForestBackdrop />
      <PreviewSwitch locale={locale} dict={dict} current="photos" />
      <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
        <Body locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

async function Body({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  await connection();
  const photos = await previewPhotos(locale);
  const g = dict.gallery;
  const d = dict.design;
  const block = (n: number, title: string, children: React.ReactNode) => (
    <section className="mx-auto w-full max-w-7xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-forest-600">{n} · {title}</p>
      <h2 className="mt-2 font-serif text-4xl text-forest-800 md:text-5xl">{g.homeTitle}</h2>
      <p className="mt-3 max-w-2xl text-ink/70">{g.homeLead}</p>
      <div className="mt-10">{children}</div>
    </section>
  );
  if (!photos.length) return <p className="mx-auto max-w-7xl px-6 py-16 text-ink/70">{g.empty}</p>;
  return (
    <div className="pb-32">
      {block(1, d.columns, <PhotoColumns photos={photos} alt={g.photo} />)}
      {block(2, d.filmstrip, <PhotoFilmstrip photos={photos} alt={g.photo} prev={g.prev} next={g.next} />)}
      {block(3, d.slideshow, <PhotoSlideshow photos={photos} alt={g.photo} prev={g.prev} next={g.next} />)}
    </div>
  );
}
