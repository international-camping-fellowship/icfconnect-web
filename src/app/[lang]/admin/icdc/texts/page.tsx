import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { locales, localeNames, type Locale } from "@/i18n/config";
import { adminDb } from "@/lib/supabase/admin";
import { settings } from "@/lib/members/mail-texts";
import { ICDC_FIELDS, ICDC_TEMPLATES } from "@/lib/icdc/mail";
import { liaisonSignaturePath } from "@/lib/icdc/certificate";
import { getDictionary, getLocale, type Dictionary } from "../../../dictionaries";
import { btn, field, icdcOnly, label } from "../guard";
import { saveIcdcTexts } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).icdc.texts.title, robots: { index: false, follow: false } };
}

// Textos de los correos del ICDC (uno por idioma oficial) y ajustes de la sección. Solo icdc@.
export default async function IcdcTextsPage({ searchParams }: PageProps<"/[lang]/admin/icdc/texts">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.icdc.texts;
  return (
    <>
      <PageHero crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin/icdc`, label: dict.icdc.panel.title }]} title={t.title} summary={t.lead} />
      <Suspense fallback={<div className="mx-auto w-full max-w-4xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} searchParams={searchParams as Promise<{ saved?: string }>} />
      </Suspense>
    </>
  );
}

async function Content({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<{ saved?: string }> }) {
  const access = await icdcOnly(locale, dict, { staffOnly: true });
  if ("blocked" in access) return access.blocked;
  const t = dict.icdc.texts;
  const [params, conf, { data }, sig] = await Promise.all([
    searchParams, settings() as Promise<Record<string, string>>,
    adminDb().from("email_templates").select("key, subject, body").like("key", "icdc%"), liaisonSignaturePath(),
  ]);
  const tpl = new Map((data ?? []).map((r) => [r.key, r]));
  const ownMail = Boolean(process.env.ICDC_SMTP_USER && process.env.ICDC_SMTP_PASSWORD);
  const editor = (key: string, fields: string[]) => (
    <div className="space-y-2">
      <label className="block"><span className="text-xs text-ink/70">{t.subject}</span>
        <input name={`subject_${key}`} defaultValue={tpl.get(key)?.subject ?? ""} className={field} /></label>
      <label className="block"><span className="text-xs text-ink/70">{t.body}</span>
        <textarea name={`body_${key}`} rows={9} defaultValue={tpl.get(key)?.body ?? ""} className={`${field} font-mono text-sm`} /></label>
      <p className="text-xs text-ink/60">{t.fields} {fields.map((f) => `{{${f}}}`).join(" ")}</p>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <Link href={`/${locale}/admin/icdc`} className="text-sm text-forest-600 underline underline-offset-4">← {dict.icdc.event.back}</Link>
      {params.saved && <p role="status" className="mt-4 rounded-xl bg-mint-200 px-4 py-3 text-sm text-forest-900">{t.saved}</p>}
      <p className="mt-4 rounded-xl bg-sand-100 px-4 py-3 text-sm text-ink/80">{ownMail ? t.mailFrom : t.mailFromPending}</p>
      <form action={saveIcdcTexts} className="mt-6 space-y-6">
        <input type="hidden" name="lang" value={locale} />
        <section className="rounded-2xl border border-forest-800/10 bg-white p-6">
          <h2 className="font-serif text-2xl text-forest-800">{t.settings}</h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <label className="block"><span className={label}>{t.notify}</span><input name="icdc_notify" defaultValue={conf.icdc_notify ?? ""} className={field} /></label>
            <label className="block"><span className={label}>{t.liaisonName}</span><input name="icdc_liaison_name" defaultValue={conf.icdc_liaison_name ?? ""} className={field} /></label>
            <label className="block md:col-span-2"><span className={label}>{t.signature}</span>
              <textarea name="icdc_signature" rows={4} defaultValue={conf.icdc_signature ?? ""} className={field} /></label>
            <label className="block md:col-span-2"><span className={label}>{t.liaisonSignature}</span>
              <input name="liaison_signature" type="file" accept="image/png,image/jpeg"
                className="mt-1 block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-leaf-200 file:px-4 file:py-2 file:font-semibold file:text-forest-900" />
              <span className="mt-1 block text-xs text-ink/60">{sig ? t.liaisonHas : t.liaisonMissing}</span></label>
          </div>
        </section>
        {ICDC_TEMPLATES.map((key) => (
          <details key={key} className="rounded-2xl border border-forest-800/10 bg-white p-6">
            <summary className="cursor-pointer font-serif text-xl text-forest-800">{t.names[key]}</summary>
            <div className="mt-4 space-y-6">
              {locales.map((l) => (
                <fieldset key={l}><legend className="mb-2 text-sm font-semibold text-forest-700">{localeNames[l]}</legend>
                  {editor(`${key}.${l}`, ICDC_FIELDS[key])}</fieldset>
              ))}
            </div>
          </details>
        ))}
        <details className="rounded-2xl border border-forest-800/10 bg-white p-6">
          <summary className="cursor-pointer font-serif text-xl text-forest-800">{t.notice}</summary>
          <div className="mt-4">{editor("icdc_notice", ICDC_FIELDS.icdc_notice)}</div>
        </details>
        <button className={btn}>{t.save}</button>
      </form>
    </div>
  );
}
