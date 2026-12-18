import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { findSection } from "@/content/site-map";
import PageHero from "@/components/PageHero";
import PageBadges from "@/components/PageBadges";
import { PinIcon } from "@/components/Icons";
import { getDictionary, getLocale } from "../dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: findSection("find-a-camp")!.title[await getLocale()] };
}

// DISEÑO DE MUESTRA. El directorio real se llenará solo desde la base de membresías (campamentos miembros).
// Los países de abajo son solo para ilustrar el buscador; las tarjetas son ejemplos, no campamentos reales.
const exampleCountries = ["MX", "CN", "RU", "ES", "CA", "US", "BG", "AU", "TR", "MN"];
const exampleCards = [
  { country: "MX", image: "/images/canoa.webp" },
  { country: "CA", image: "/images/hero-lago.webp" },
  { country: "ES", image: "/images/campistas.webp" },
];

export default async function FindACampPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const section = findSection("find-a-camp")!;
  const t = dict.findCamp;
  const countryName = new Intl.DisplayNames([locale], { type: "region" });

  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/find-a-camp`, label: section.title[locale] }]}
        title={section.title[locale]}
        summary={section.summary[locale]}
        badges={<PageBadges page={section} dict={dict} dark />}
      />
      <div className="mx-auto w-full max-w-7xl px-6 py-12">
        <div className="grid gap-4 rounded-2xl border border-forest-800/10 bg-white p-5 md:grid-cols-[2fr_1fr]">
          <label className="block">
            <span className="text-sm font-medium text-forest-800">{t.searchLabel}</span>
            <input disabled className="mt-1 w-full rounded-xl border border-forest-800/20 bg-sand-50 px-4 py-3 disabled:cursor-not-allowed" placeholder="…" />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-forest-800">{t.countryLabel}</span>
            <select disabled className="mt-1 w-full rounded-xl border border-forest-800/20 bg-sand-50 px-4 py-3 disabled:cursor-not-allowed">
              <option>{t.allCountries}</option>
            </select>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {exampleCountries.map((code) => (
            <span key={code} className="rounded-full border border-forest-800/15 bg-white px-3 py-1 text-sm text-forest-800">
              {countryName.of(code)}
            </span>
          ))}
        </div>

        <p className="mt-8 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">{t.exampleNote}</p>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {exampleCards.map(({ country, image }) => (
            <div key={country} className="overflow-hidden rounded-2xl bg-white ring-1 ring-forest-800/10">
              <div className="relative aspect-[16/10]">
                <Image src={image} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
              <div className="p-5">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-forest-600">
                  <PinIcon className="h-3.5 w-3.5" /> {countryName.of(country)}
                </p>
                <p className="mt-2 font-serif text-xl text-forest-800">{t.exampleCamp}</p>
                <p className="mt-3 text-sm font-semibold text-forest-600">{t.visit} →</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-sand-100 p-6">
          <div>
            <p className="font-serif text-xl text-forest-800">{t.listTitle}</p>
            <p className="mt-1 text-sm text-ink/70">{t.listBody}</p>
          </div>
          <Link href={`/${locale}/membership/join`} className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700">{t.listCta}</Link>
        </div>
      </div>
    </>
  );
}
