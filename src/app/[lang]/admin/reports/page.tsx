import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { fieldClass, labelClass } from "@/components/members/MemberFields";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { staffOnly } from "../guard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.reports.title, robots: { index: false, follow: false } };
}

// Reportes por fechas: pagos de membresía y donaciones, en Excel.
export default async function ReportsPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.admin.reports;
  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: dict.admin.title }, { href: `/${locale}/admin/reports`, label: t.title }]}
        title={t.title}
        summary={t.lead}
      />
      <Suspense fallback={<div className="mx-auto w-full max-w-3xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

async function Content({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const access = await staffOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  await io();
  const t = dict.admin.reports;
  const today = new Date().toISOString().slice(0, 10);
  const button = "rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700";
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-14">
      <form action={`/${locale}/admin/reports/download`} method="get" className="space-y-6 rounded-2xl border border-forest-800/10 bg-white p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block"><span className={labelClass}>{t.from}</span>
            <input type="date" name="from" required defaultValue={`${today.slice(0, 4)}-01-01`} className={fieldClass} /></label>
          <label className="block"><span className={labelClass}>{t.to}</span>
            <input type="date" name="to" required defaultValue={today} className={fieldClass} /></label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button name="type" value="payments" className={button}>{t.payments}</button>
          <button name="type" value="donations" className={button}>{t.donations}</button>
        </div>
        <p className="text-xs text-ink/60">{t.note}</p>
      </form>
    </div>
  );
}
