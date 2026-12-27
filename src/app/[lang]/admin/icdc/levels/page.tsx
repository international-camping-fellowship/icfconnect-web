import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { levels } from "@/lib/icdc/data";
import { getDictionary, getLocale, type Dictionary } from "../../../dictionaries";
import { btn, field, icdcOnly } from "../guard";
import { saveLevels } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).icdc.levels.title, robots: { index: false, follow: false } };
}

// Niveles de Train the Trainers: nombres, orden y si se usan. Solo icdc@.
export default async function LevelsPage({ searchParams }: PageProps<"/[lang]/admin/icdc/levels">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.icdc.levels;
  return (
    <>
      <PageHero crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin/icdc`, label: dict.icdc.panel.title }]} title={t.title} summary={t.lead} />
      <Suspense fallback={<div className="mx-auto w-full max-w-3xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} searchParams={searchParams as Promise<{ saved?: string }>} />
      </Suspense>
    </>
  );
}

async function Content({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<{ saved?: string }> }) {
  const access = await icdcOnly(locale, dict, { staffOnly: true });
  if ("blocked" in access) return access.blocked;
  const t = dict.icdc.levels;
  const [list, params] = await Promise.all([levels(true), searchParams]);
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <Link href={`/${locale}/admin/icdc`} className="text-sm text-forest-600 underline underline-offset-4">← {dict.icdc.event.back}</Link>
      {params.saved && <p role="status" className="mt-4 rounded-xl bg-mint-200 px-4 py-3 text-sm text-forest-900">{t.saved}</p>}
      <form action={saveLevels} className="mt-6 rounded-2xl border border-forest-800/10 bg-white p-6">
        <input type="hidden" name="lang" value={locale} />
        <div className="grid grid-cols-[1fr_6rem_5rem] gap-3 text-sm font-medium text-forest-800">
          <span>{t.name}</span><span>{t.rank}</span><span>{t.active}</span>
        </div>
        {list.map((l) => (
          <div key={l.id} className="mt-2 grid grid-cols-[1fr_6rem_5rem] items-center gap-3">
            <input type="hidden" name="id" value={l.id} />
            <input name={`name_${l.id}`} defaultValue={l.name} required aria-label={t.name} className={`${field} mt-0`} />
            <input name={`rank_${l.id}`} type="number" defaultValue={l.rank} aria-label={t.rank} className={`${field} mt-0`} />
            <input name={`active_${l.id}`} type="checkbox" defaultChecked={l.active} aria-label={t.active} className="h-5 w-5 accent-forest-600" />
          </div>
        ))}
        <div className="mt-6 grid grid-cols-[1fr_6rem_5rem] items-center gap-3 border-t border-forest-800/10 pt-4">
          <input name="new_name" placeholder={t.add} aria-label={t.add} className={`${field} mt-0`} />
          <input name="new_rank" type="number" placeholder={String(list.length + 1)} aria-label={t.rank} className={`${field} mt-0`} />
          <span />
        </div>
        <button className={`${btn} mt-6`}>{t.save}</button>
      </form>
    </div>
  );
}
