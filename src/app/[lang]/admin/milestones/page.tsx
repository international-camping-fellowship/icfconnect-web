import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { countryName } from "@/lib/countries";
import { milestones } from "@/lib/members/admin-queries";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { staffOnly } from "../guard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.milestones.title, robots: { index: false, follow: false } };
}

// Aniversarios de fundación (milestones) de un año, en vivo: las mismas reglas que el Apps Script de enero.
export default async function MilestonesPage({ searchParams }: PageProps<"/[lang]/admin/milestones">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.admin.milestones;
  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: dict.admin.title }, { href: `/${locale}/admin/milestones`, label: t.title }]}
        title={t.title}
        summary={t.lead}
      />
      <Suspense fallback={<div className="mx-auto w-full max-w-5xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} searchParams={searchParams as Promise<{ year?: string }>} />
      </Suspense>
    </>
  );
}

async function Content({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<{ year?: string }> }) {
  const access = await staffOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  await io();
  const t = dict.admin.milestones;
  const kinds = dict.account.kinds;
  const thisYear = new Date().getUTCFullYear();
  const asked = Number((await searchParams).year);
  const year = Number.isInteger(asked) && asked > 1900 && asked < 2200 ? asked : thisYear;
  const rows = await milestones(year);
  const groups = [...new Set(rows.map((r) => r.years))];
  const nav = "rounded-full border border-forest-800/20 px-4 py-2 text-sm font-semibold text-forest-800 hover:bg-sand-50";
  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-6 py-12">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/${locale}/admin/milestones?year=${year - 1}`} className={nav}>← {year - 1}</Link>
        <span className="font-serif text-3xl text-forest-800">{year}</span>
        <Link href={`/${locale}/admin/milestones?year=${year + 1}`} className={nav}>{year + 1} →</Link>
        <span className="ml-auto text-sm text-ink/60">
          {t.count.replace("{n}", String(rows.length)).replace("{active}", String(rows.filter((r) => r.active).length))}
        </span>
      </div>
      <p className="text-sm text-ink/60">{t.rules}</p>
      {rows.length === 0 && <p className="text-ink/60">{t.none}</p>}
      {groups.map((years) => (
        <section key={years} className="rounded-2xl border border-forest-800/10 bg-white p-6">
          <h2 className="font-serif text-2xl text-forest-800">{t.years.replace("{n}", String(years))}</h2>
          <table className="mt-3 w-full text-left text-sm">
            <thead className="text-forest-800"><tr><th className="py-1">{dict.admin.name}</th><th>{dict.admin.kind}</th><th>{dict.account.country}</th><th>{t.founded}</th><th>{dict.admin.status}</th></tr></thead>
            <tbody>
              {rows.filter((r) => r.years === years).map((r) => (
                <tr key={r.id} className="border-t border-forest-800/10">
                  <td className="py-2"><Link href={`/${locale}/admin/member?id=${r.id}`} className="font-medium text-forest-700 underline underline-offset-2">{r.name}</Link></td>
                  <td>{kinds[r.kind]}</td>
                  <td>{countryName(r.country, locale)}</td>
                  <td>{r.founding_year}</td>
                  <td><span className={`rounded-full px-2 py-0.5 text-xs font-semibold text-forest-900 ${r.active ? "bg-leaf-200" : "bg-sun-300"}`}>{r.active ? t.active : t.inactive}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
