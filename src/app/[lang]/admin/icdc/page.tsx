import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { dateRange, listEvents, placeOf } from "@/lib/icdc/data";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { btn, btnLight, icdcOnly } from "./guard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).icdc.panel.title, robots: { index: false, follow: false } };
}

// Panel del ICDC: lista de talleres. Ver docs/miembros.md, "ICDC".
export default async function IcdcPanelPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.icdc.panel;
  return (
    <>
      <PageHero crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin/icdc`, label: t.title }]} title={t.title} summary={t.lead} />
      <Suspense fallback={<div className="mx-auto w-full max-w-6xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

async function Content({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const access = await icdcOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  const t = dict.icdc.panel;
  const events = await listEvents(access.staff ? undefined : access.viewer.icdcEvents);
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="mb-8 flex flex-wrap justify-end gap-3">
        <a href={`/${locale}/admin/icdc/export`} className={btnLight}>{t.exportAll}</a>
        {access.staff && (
          <>
            <Link href={`/${locale}/admin/icdc/alumni`} className={btnLight}>{t.alumni}</Link>
            <Link href={`/${locale}/admin/icdc/levels`} className={btnLight}>{t.levels}</Link>
            <Link href={`/${locale}/admin/icdc/texts`} className={btnLight}>{t.texts}</Link>
            <Link href={`/${locale}/admin/icdc/event`} className={btn}>+ {t.newEvent}</Link>
          </>
        )}
      </div>
      {events.length === 0 ? (
        <p className="rounded-2xl bg-sand-100 p-8 text-center text-ink/70">{t.none}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/${locale}/admin/icdc/event?id=${e.id}`} className="block h-full rounded-2xl border border-forest-800/10 bg-white p-6 hover:border-forest-600 hover:shadow-sm">
                <span className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide">
                  <span className="rounded-full bg-mint-200 px-2 py-0.5 text-forest-900">{t.kinds[e.kind]}</span>
                  <span className={`rounded-full px-2 py-0.5 ${e.status === "open" ? "bg-leaf-400 text-forest-900" : "bg-sand-100 text-ink/70"}`}>{t.status[e.status]}</span>
                </span>
                <span className="mt-3 block font-serif text-2xl text-forest-800">{e.title}</span>
                <span className="mt-1 block text-sm text-ink/70">{[dateRange(e.start_date, e.end_date, locale), placeOf(e, locale)].filter(Boolean).join(" · ")}</span>
                <span className="mt-3 block text-sm text-forest-700">
                  {t.counts.replace("{pending}", String(e.counts.pending ?? 0)).replace("{confirmed}", String(e.counts.confirmed ?? 0)).replace("{completed}", String(e.counts.completed ?? 0))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
