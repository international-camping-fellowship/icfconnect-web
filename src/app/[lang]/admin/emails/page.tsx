import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { canEditMembers } from "@/lib/members/viewer";
import { FIELDS, SETTING_KEYS, TEMPLATE_KEYS, settings, templates } from "@/lib/members/mail-texts";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { staffOnly } from "../guard";
import { SettingForm, TemplateForm } from "./EmailForms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.texts.title, robots: { index: false, follow: false } };
}

// Textos de los correos que manda el sitio y a quién van los avisos. Los editan los roles admin y membership.
export default async function EmailTextsPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.admin.texts;
  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: dict.admin.title }, { href: `/${locale}/admin/emails`, label: t.title }]}
        title={t.title}
        summary={t.lead}
      />
      <Suspense fallback={<div className="mx-auto w-full max-w-5xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

async function Content({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const access = await staffOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  if (!canEditMembers(access.viewer)) {
    return <p className="mx-auto w-full max-w-3xl px-6 py-14 text-center text-forest-800">{dict.admin.noPermission}</p>;
  }
  const t = dict.admin.texts;
  const [all, conf] = await Promise.all([templates(), settings()]);
  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 px-6 py-14">
      <div className="rounded-2xl bg-mint-200/50 p-6 text-sm text-forest-900">
        <p className="font-semibold">{t.howTo}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {t.rules.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </div>
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-forest-800">{t.messages}</h2>
        {TEMPLATE_KEYS.map((key) => all[key] && (
          <details key={key} className="rounded-2xl border border-forest-800/10 bg-white p-6">
            <summary className="cursor-pointer font-semibold text-forest-800">
              {t.names[key]}
              <span className="ml-2 font-normal text-ink/60">{t.when[key]}</span>
            </summary>
            <TemplateForm k={key} subject={all[key].subject} body={all[key].body} fields={FIELDS[key]} dict={dict} />
          </details>
        ))}
      </section>
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-forest-800">{t.settingsTitle}</h2>
        {SETTING_KEYS.map((key) => (
          <div key={key} className="rounded-2xl border border-forest-800/10 bg-white p-6">
            <SettingForm k={key} value={conf[key] ?? ""} dict={dict} />
          </div>
        ))}
      </section>
    </div>
  );
}
