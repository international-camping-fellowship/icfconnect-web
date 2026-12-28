import Link from "next/link";
import GalleryGrid from "@/components/GalleryGrid";
import { getGalleryPhotos } from "@/sanity/gallery";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { findSection } from "@/content/site-map";
import PageHero from "@/components/PageHero";
import { countryName } from "@/lib/countries";
import { memberProfile } from "@/lib/members/directory";
import { logoUrl } from "@/lib/members/logos";
import { getDictionary, getLocale } from "../../dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/member-list/[id]">): Promise<Metadata> {
  await connection();
  const m = await memberProfile((await params).id);
  return m ? { title: m.name, description: m.description?.slice(0, 160) } : {};
}

// Ficha pública de un miembro vigente: lo que el propio miembro escribe en "Mi información" (se publica al instante).
export default async function MemberProfilePage({ params }: PageProps<"/[lang]/member-list/[id]">) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-5xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: { params: PageProps<"/[lang]/member-list/[id]">["params"] }) {
  await connection();
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const m = await memberProfile(id);
  if (!m) notFound();
  // Fotos aprobadas que el miembro ligó a su ficha desde "Sube tus fotos".
  const photos = await getGalleryPhotos(locale, { memberId: m.id });
  const t = dict.findCamp;
  const section = findSection("member-list")!;
  const logo = logoUrl(m.logo_path);
  const place = [m.city, countryName(m.country, locale)].filter(Boolean).join(", ");
  const site = m.website ? (/^https?:\/\//i.test(m.website) ? m.website : `https://${m.website}`) : null;
  const chips = (title: string, keys: string[] | null, labels: Record<string, string>) => keys?.length ? (
    <div>
      <h2 className="text-sm font-semibold uppercase tracking-wider text-forest-600">{title}</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {keys.map((k) => labels[k] && <li key={k} className="rounded-full bg-mint-200/60 px-3 py-1 text-sm text-forest-900">{labels[k]}</li>)}
      </ul>
    </div>
  ) : null;

  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/member-list`, label: section.title[locale] }, { href: `/${locale}/member-list/${m.id}`, label: m.name }]}
        title={m.name}
        summary={`${dict.account.kinds[m.kind]}${place ? ` · ${place}` : ""}`}
      />
      <div className="mx-auto grid w-full max-w-5xl gap-10 px-6 py-14 md:grid-cols-[220px_1fr]">
        <aside className="space-y-5">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt={m.name} className="aspect-square w-full rounded-2xl border border-forest-800/10 bg-white object-contain p-4" />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-forest-800 font-serif text-6xl text-leaf-200">
              {m.name.trim().charAt(0).toUpperCase()}
            </div>
          )}
          <dl className="space-y-3 text-sm">
            {place && <div><dt className="text-ink/60">{t.countryLabel}</dt><dd className="font-medium text-forest-800">{place}</dd></div>}
            {m.founding_year && <div><dt className="text-ink/60">{t.founded}</dt><dd className="font-medium text-forest-800">{m.founding_year}</dd></div>}
            <div><dt className="text-ink/60">{t.status}</dt><dd><span className="rounded-full bg-leaf-200 px-2.5 py-0.5 text-xs font-semibold text-forest-900">{t.current}</span></dd></div>
          </dl>
          {site && (
            <a href={site} target="_blank" rel="noopener nofollow ugc" className="block rounded-full bg-forest-800 px-5 py-3 text-center text-sm font-semibold text-white hover:bg-forest-700">
              {t.website} ↗
            </a>
          )}
        </aside>
        <div className="space-y-8">
          {m.description
            ? <div className="space-y-4 text-lg leading-relaxed text-ink/85">{m.description.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
            : <p className="text-ink/60">{t.noDescription}</p>}
          {chips(dict.tags.segmentsTitle, m.segments, dict.tags.segments)}
          {chips(dict.tags.interestsTitle, m.interests, dict.tags.interests)}
          {photos.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-forest-600">{t.photos}</h2>
              <div className="mt-3"><GalleryGrid photos={photos} t={dict.gallery} /></div>
            </div>
          )}
          <p className="border-l-2 border-forest-800/20 pl-4 text-xs leading-relaxed text-ink/60">{t.disclaimer}</p>
          <Link href={`/${locale}/member-list`} className="inline-block text-sm font-semibold text-forest-600 underline underline-offset-4">← {t.back}</Link>
        </div>
      </div>
    </>
  );
}
