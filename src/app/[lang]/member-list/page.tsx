import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { findSection } from "@/content/site-map";
import PageHero, { sectionImage } from "@/components/PageHero";
import PageBadges from "@/components/PageBadges";
import type { Locale } from "@/i18n/config";
import { countryName } from "@/lib/countries";
import { DIRECTORY_KINDS, DIRECTORY_PAGE, directoryCountries, searchDirectory } from "@/lib/members/directory";
import { getDictionary, getLocale, type Dictionary } from "../dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: findSection("member-list")!.title[await getLocale()] };
}

type Params = { q?: string; kind?: string; country?: string; expired?: string; page?: string };

// Directorio de miembros, en vivo desde la base de membresías (src/lib/members/directory.ts).
// Por omisión muestra solo las membresías vigentes; con la casilla también las vencidas y cuándo vencieron.
export default async function MemberCampsPage({ searchParams }: PageProps<"/[lang]/member-list">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const section = findSection("member-list")!;
  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/member-list`, label: section.title[locale] }]}
        title={section.title[locale]}
        summary={section.summary[locale]}
        image={sectionImage("member-list")}
        badges={<PageBadges page={section} dict={dict} dark />}
      />
      <Suspense fallback={<div className="mx-auto w-full max-w-7xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Directory locale={locale} dict={dict} searchParams={searchParams as Promise<Params>} />
      </Suspense>
    </>
  );
}

const fmt = (d: string, locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d));

async function Directory({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<Params> }) {
  const t = dict.findCamp;
  const params = await searchParams;
  const expired = params.expired === "1";
  const kind = (DIRECTORY_KINDS as readonly string[]).includes(params.kind ?? "") ? params.kind! : "";
  const [found, codes] = await Promise.all([
    searchDirectory({ q: params.q, kind, country: params.country, expired, page: Number(params.page) || 0 }),
    directoryCountries(expired),
  ]);
  const countries = codes.map((c) => ({ code: c, name: countryName(c, locale) })).sort((a, b) => a.name.localeCompare(b.name, locale));
  const pages = Math.ceil(found.total / DIRECTORY_PAGE);
  const href = (change: Partial<Params>) => {
    const next = { q: params.q ?? "", kind, country: params.country ?? "", expired: expired ? "1" : "", page: "", ...change };
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
    return `/${locale}/member-list${qs.size ? `?${qs}` : ""}`;
  };
  const field = "mt-1 w-full rounded-xl border border-forest-800/20 bg-white px-4 py-3";
  const kindLabel: Record<string, string> = { "": t.allTypes, ...dict.account.kinds };

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-12">
      {/* Tipo: así se busca solo donde toca */}
      <nav className="flex flex-wrap gap-2" aria-label={t.typeLabel}>
        {["", ...DIRECTORY_KINDS].map((k) => (
          <Link key={k} href={href({ kind: k })} aria-current={k === kind ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${k === kind ? "bg-forest-800 text-white" : "border border-forest-800/20 bg-white text-forest-800 hover:bg-sand-50"}`}>
            {kindLabel[k]}
          </Link>
        ))}
      </nav>

      <form method="get" className="mt-5 grid gap-4 rounded-2xl border border-forest-800/10 bg-white p-5 md:grid-cols-[2fr_1fr_auto_auto] md:items-end">
        {kind && <input type="hidden" name="kind" value={kind} />}
        <label className="block">
          <span className="text-sm font-medium text-forest-800">{t.nameLabel}</span>
          <input name="q" defaultValue={params.q ?? ""} placeholder={t.namePlaceholder} className={field} />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-forest-800">{t.countryLabel}</span>
          <select name="country" defaultValue={params.country ?? ""} className={field}>
            <option value="">{t.allCountries}</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-3 text-sm text-forest-800">
          <input type="checkbox" name="expired" value="1" defaultChecked={expired} className="h-5 w-5 accent-forest-600" />
          {t.includeExpired}
        </label>
        <button className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700">{t.search}</button>
      </form>

      <p className="mt-6 text-sm text-ink/70">{t.results.replace("{n}", found.total.toLocaleString(locale))}</p>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-forest-800/10 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-sand-50 text-forest-800">
            <tr><th className="p-3">{t.name}</th><th className="p-3">{t.countryLabel}</th><th className="p-3">{t.status}</th><th className="p-3">{t.ends}</th></tr>
          </thead>
          <tbody>
            {found.rows.map((r) => (
              <tr key={r.id} className="border-t border-forest-800/10">
                <td className="p-3 font-medium text-forest-800">
                  {r.active && r.kind !== "individual"
                    ? <Link href={`/${locale}/member-list/${r.id}`} className="underline decoration-forest-800/30 underline-offset-4 hover:decoration-forest-800">{r.name}</Link>
                    : r.name}
                  {!kind && <span className="ml-2 text-xs font-normal text-ink/50">{kindLabel[r.kind]}</span>}
                </td>
                <td className="p-3">{countryName(r.country, locale) || "—"}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold text-forest-900 ${r.active ? "bg-leaf-200" : "bg-sun-300"}`}>{r.active ? t.current : t.expired}</span>
                </td>
                <td className="p-3">{fmt(r.expiry_date, locale)}</td>
              </tr>
            ))}
            {found.rows.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-ink/60">{t.none}</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="mt-4 flex items-center gap-4 text-sm">
          {found.page > 0 && <Link href={href({ page: String(found.page - 1) })} className="text-forest-600 underline">← {dict.admin.previous}</Link>}
          <span className="text-ink/60">{found.page + 1} / {pages}</span>
          {found.page + 1 < pages && <Link href={href({ page: String(found.page + 1) })} className="text-forest-600 underline">{dict.admin.next} →</Link>}
        </nav>
      )}

      <p className="mt-8 border-l-2 border-forest-800/20 pl-4 text-xs leading-relaxed text-ink/60">{t.privacy} {t.disclaimer}</p>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-sand-100 p-6">
        <div>
          <p className="font-serif text-xl text-forest-800">{t.listTitle}</p>
          <p className="mt-1 text-sm text-ink/70">{t.listBody}</p>
        </div>
        <Link href={`/${locale}/membership/join`} className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700">{t.listCta}</Link>
      </div>
    </div>
  );
}
