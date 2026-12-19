import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { canEditMembers } from "@/lib/members/viewer";
import { countryOptions } from "@/lib/countries";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { staffOnly } from "../guard";
import { NewMemberForm } from "../AdminForms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.newMember, robots: { index: false, follow: false } };
}

// Alta de una membresía desde el panel (p. ej. pagos que junta otra persona y manda en lista). Ver docs/miembros.md.
export default async function NewMemberPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.admin;
  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: t.title }, { href: `/${locale}/admin/new`, label: t.newMember }]}
        title={t.newMember}
        summary={t.newMemberLead}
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
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <NewMemberForm countries={countryOptions(locale)} dict={dict} locale={locale} today={today} />
    </div>
  );
}
