import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import AccessNotice from "@/components/AccessNotice";
import type { Locale } from "@/i18n/config";
import { canOpenIcdcPanel, getViewer, isStaff } from "@/lib/members/viewer";
import MyIcdc from "@/components/icdc/MyIcdc";
import { countryOptions } from "@/lib/countries";
import { getDictionary, getLocale, type Dictionary } from "../dictionaries";
import { signOutAction } from "../sign-in/actions";
import { ExtraContacts, MemberForm, PersonForm } from "./AccountForms";
import { MAX_EXTRA_CONTACTS } from "@/lib/members/delete";
import { logoUrl } from "@/lib/members/logos";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.title };
}

// "Mi información": tras entrar con correo + código, cada persona edita sus datos y los de sus membresías
// (se publica al instante; ver docs/arquitectura.md). Los datos vienen de Supabase (src/lib/members/viewer.ts).
export default async function AccountPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const a = dict.account;
  return (
    <>
      <PageHero crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/account`, label: a.title }]} title={a.title} summary={a.lead} />
      <Suspense fallback={<div className="mx-auto w-full max-w-7xl px-6 py-14 text-ink/60" aria-busy="true">{a.loading}</div>}>
        <AccountContent locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

const date = (d: string | null, locale: Locale) =>
  d ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(d)) : "—";

async function AccountContent({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const viewer = await getViewer();
  const a = dict.account;
  if (!viewer) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-14">
        <AccessNotice access="members" locale={locale} dict={dict} />
      </div>
    );
  }
  const countries = countryOptions(locale);
  const groups = [
    ...viewer.groups.memberKinds.map((k) => a.kinds[k]),
    ...(viewer.groups.icdcAlumni ? [dict.access["icdc-alumni"]] : []),
    ...(viewer.groups.associationRep ? [dict.access["association-reps"]] : []),
  ];

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-14 lg:grid-cols-[1fr_340px]">
      <div className="space-y-10">
        <PersonForm person={viewer.person} countries={countries} dict={dict} />
        <p>
          <Link href={`/${locale}/membership/join#apply`} className="text-sm font-semibold text-forest-600 underline underline-offset-4">{dict.join.accountNew}</Link>
        </p>

        {viewer.memberships.map((m) => (
          <section key={m.id} className="rounded-2xl border border-forest-800/10 bg-white p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-forest-600">{a.kinds[m.kind]}</p>
                <h2 className="mt-1 font-serif text-2xl text-forest-800">{m.name}</h2>
              </div>
              <span className={`rounded-full px-3 py-1 text-sm font-semibold ${m.active ? "bg-leaf-200 text-forest-900" : "bg-sun-300 text-forest-900"}`}>
                {m.active ? `${a.activeUntil} ${date(m.expiry_date, locale)}` : `${a.expiredOn} ${date(m.expiry_date, locale)}`}
              </span>
            </div>
            {!m.active && <p className="mt-4 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">{a.renewSoon}</p>}
            <p className="mt-4">
              <Link href={`/${locale}/membership/join?renew=${m.id}#apply`} className="inline-block rounded-full bg-leaf-400 px-5 py-2.5 text-sm font-semibold text-forest-900 hover:bg-leaf-200">{dict.join.renew} {m.name}</Link>
            </p>
            {m.kind !== "individual" && (
              <p className="mt-3 text-sm">
                {m.active && m.in_directory ? (
                  <Link href={`/${locale}/member-list/${m.id}`} className="font-semibold text-forest-600 underline underline-offset-4">{a.viewProfile} →</Link>
                ) : <span className="text-ink/60">{m.active ? a.profileHidden : a.profileExpired}</span>}
              </p>
            )}
            <MemberForm m={m} countries={countries} dict={dict} logoSrc={logoUrl(m.logo_path)} />
            <ExtraContacts m={m} max={MAX_EXTRA_CONTACTS} dict={dict} />
            <p className="mt-3 text-xs text-ink/60">{a.contactsNote}</p>
          </section>
        ))}

        <MyIcdc viewer={viewer} locale={locale} dict={dict} />

        {viewer.contactOf.length > 0 && (
          <div className="rounded-2xl border border-forest-800/10 bg-white p-6 text-sm text-ink/80">
            <p className="font-semibold text-forest-800">{a.extraOf}</p>
            <ul className="mt-2 list-disc pl-5">{viewer.contactOf.map((c) => <li key={c.id}>{c.name}</li>)}</ul>
            <p className="mt-3 text-xs text-ink/60">{a.extraOfNote}</p>
          </div>
        )}

        {viewer.memberships.length > 0 && (
          <div>
            <p className="rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">{a.instant}</p>
            <p className="mt-3 text-xs leading-relaxed text-ink/60">{a.disclaimer}</p>
          </div>
        )}
      </div>

      <aside className="space-y-6">
        <div className="rounded-2xl border border-forest-800/10 bg-white p-6 text-sm">
          <p className="text-ink/70">{dict.signIn.signedInAs}</p>
          <p className="mt-1 break-all font-semibold text-forest-800">{viewer.email}</p>
          <p className="mt-4 text-ink/70">{a.yourAccess}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {groups.length ? groups.map((g) => (
              <li key={g} className="rounded-full bg-leaf-200 px-3 py-1 text-xs font-semibold text-forest-900">{g}</li>
            )) : <li className="text-ink/70">{a.noActive}</li>}
          </ul>
          {viewer.person.affiliate_since && <p className="mt-3 text-ink/70">{a.affiliateSince} {date(viewer.person.affiliate_since, locale)}</p>}
          <form action={signOutAction} className="mt-6">
            <input type="hidden" name="locale" value={locale} />
            <button className="text-forest-600 underline underline-offset-4">{dict.signIn.signOut}</button>
          </form>
        </div>
        {isStaff(viewer) && (
          <Link href={`/${locale}/admin`} className="block rounded-2xl bg-forest-800 p-6 text-white hover:bg-forest-700">
            <span className="font-semibold">{dict.admin.title}</span>
            <span className="mt-1 block text-sm text-white/70">{dict.admin.lead}</span>
          </Link>
        )}
        {canOpenIcdcPanel(viewer) && (
          <Link href={`/${locale}/admin/icdc`} className="block rounded-2xl bg-forest-700 p-6 text-white hover:bg-forest-600">
            <span className="font-semibold">{dict.icdc.panel.title}</span>
            <span className="mt-1 block text-sm text-white/70">{dict.icdc.panel.lead}</span>
          </Link>
        )}
      </aside>
    </div>
  );
}
