import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { countryName } from "@/lib/countries";
import { KINDS, PAGE_SIZE, memberCountries, searchMembers, summary, type SearchParams } from "@/lib/members/admin-queries";
import { canEditMembers } from "@/lib/members/viewer";
import { getDictionary, getLocale, type Dictionary } from "../dictionaries";
import { staffOnly } from "./guard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.title, robots: { index: false, follow: false } };
}

// Panel de consulta de membresías (fase 1: solo lectura). Ver docs/miembros.md.
export default async function AdminPage({ searchParams }: PageProps<"/[lang]/admin">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.admin;
  return (
    <>
      <PageHero crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: t.title }]} title={t.title} summary={t.lead} />
      <Suspense fallback={<div className="mx-auto w-full max-w-7xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Panel locale={locale} dict={dict} searchParams={searchParams as Promise<SearchParams>} />
      </Suspense>
    </>
  );
}

const fmt = (d: string | null, locale: Locale) =>
  d ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d)) : "—";

async function Panel({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<SearchParams> }) {
  const access = await staffOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  const t = dict.admin;
  const kinds = dict.account.kinds;
  const params = await searchParams;
  const [s, found, countryCodes] = await Promise.all([summary(), searchMembers(params), memberCountries()]);
  const countries = countryCodes.map((c) => ({ code: c, name: countryName(c, locale) })).sort((a, b) => a.name.localeCompare(b.name, locale));
  const pages = Math.ceil(found.total / PAGE_SIZE);
  const link = (page: number) =>
    `/${locale}/admin?${new URLSearchParams({ ...params, deleted: "", page: String(page) } as Record<string, string>)}`;
  const field = "rounded-xl border border-forest-800/20 bg-white px-4 py-2";

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-12">
      {params.deleted && (
        <p role="status" className="mb-6 rounded-xl bg-mint-200 px-4 py-3 text-sm text-forest-900">{t.remove.done.replace("{name}", params.deleted)}</p>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-end gap-3">
        <Link href={`/${locale}/admin/applications`} className="rounded-full bg-leaf-400 px-5 py-3 font-semibold text-forest-900 hover:bg-leaf-200">{t.applications.title}</Link>
        <Link href={`/${locale}/admin/board`} className="rounded-full border border-forest-800/20 px-5 py-3 font-semibold text-forest-800 hover:bg-sand-50">{t.board.title}</Link>
        <Link href={`/${locale}/admin/milestones`} className="rounded-full border border-forest-800/20 px-5 py-3 font-semibold text-forest-800 hover:bg-sand-50">{t.milestones.title}</Link>
        <Link href={`/${locale}/admin/automation`} className="rounded-full border border-forest-800/20 px-5 py-3 font-semibold text-forest-800 hover:bg-sand-50">{t.automation.title}</Link>
        <Link href={`/${locale}/admin/reports`} className="rounded-full border border-forest-800/20 px-5 py-3 font-semibold text-forest-800 hover:bg-sand-50">{t.reports.title}</Link>
        {canEditMembers(access.viewer) && (
          <>
            <Link href={`/${locale}/admin/emails`} className="rounded-full border border-forest-800/20 px-5 py-3 font-semibold text-forest-800 hover:bg-sand-50">{t.texts.title}</Link>
            <Link href={`/${locale}/admin/new`} className="rounded-full bg-leaf-400 px-6 py-3 font-semibold text-forest-900 hover:bg-leaf-500">+ {t.newMember}</Link>
          </>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: t.active, n: s.active, href: { status: "active" } },
          ...KINDS.map((k) => ({ label: kinds[k], n: s.activeByKind[k], href: { status: "active", kind: k } })),
          { label: t.expiring30, n: s.expiring, href: { status: "expiring" } },
        ].map(({ label, n, href }) => (
          <Link key={label} href={`/${locale}/admin?${new URLSearchParams(href)}`}
            className="rounded-2xl border border-forest-800/10 bg-white p-4 hover:border-forest-600 hover:shadow-sm">
            <span className="block text-xs font-semibold uppercase tracking-wide text-forest-600">{label}</span>
            <span className="mt-1 block font-serif text-3xl text-forest-800">{n.toLocaleString(locale)}</span>
          </Link>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink/60">
        {t.totals.replace("{members}", s.total.toLocaleString(locale)).replace("{people}", s.people.toLocaleString(locale)).replace("{affiliates}", s.affiliates.toLocaleString(locale))}
      </p>

      <form className="mt-8 flex flex-wrap items-end gap-3 rounded-2xl border border-forest-800/10 bg-sand-50 p-4">
        <label className="flex-1">
          <span className="text-sm font-medium text-forest-800">{t.search}</span>
          <input name="q" defaultValue={params.q ?? ""} placeholder={t.searchHint} className={`${field} mt-1 w-full`} />
        </label>
        <label>
          <span className="text-sm font-medium text-forest-800">{t.kind}</span>
          <select name="kind" defaultValue={params.kind ?? ""} className={`${field} mt-1 block`}>
            <option value="">{t.all}</option>
            {KINDS.map((k) => <option key={k} value={k}>{kinds[k]}</option>)}
          </select>
        </label>
        <label>
          <span className="text-sm font-medium text-forest-800">{t.status}</span>
          <select name="status" defaultValue={params.status ?? ""} className={`${field} mt-1 block`}>
            <option value="">{t.all}</option>
            <option value="active">{t.activeOnly}</option>
            <option value="expired">{t.expiredOnly}</option>
            <option value="expiring">{t.expiring30}</option>
            <option value="expiring90">{t.expiring90}</option>
            <option value="prospect">{t.prospects}</option>
          </select>
        </label>
        <label>
          <span className="text-sm font-medium text-forest-800">{dict.account.country}</span>
          <select name="country" defaultValue={params.country ?? ""} className={`${field} mt-1 block max-w-56`}>
            <option value="">{t.all}</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
        <button className="rounded-full bg-forest-800 px-6 py-2.5 font-semibold text-white hover:bg-forest-700">{t.searchButton}</button>
      </form>

      {found.people.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-xl text-forest-800">{t.people}</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-forest-800/10 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-sand-50 text-forest-800">
                <tr><th className="p-3">{t.email}</th><th className="p-3">{t.name}</th><th className="p-3">{dict.account.country}</th><th className="p-3">{t.affiliate}</th><th className="p-3">{t.memberships}</th></tr>
              </thead>
              <tbody>
                {found.people.map((p) => (
                  <tr key={p.id} className="border-t border-forest-800/10">
                    <td className="p-3">{p.email}{p.do_not_email && <span className="ml-2 text-xs text-red-700">{t.doNotEmail}</span>}</td>
                    <td className="p-3">{p.full_name ?? "—"}</td>
                    <td className="p-3">{countryName(p.country, locale)}</td>
                    <td className="p-3">{p.affiliate_since ? fmt(p.affiliate_since, locale) : "—"}</td>
                    <td className="p-3">
                      {p.member_contacts.map((c) => (
                        <Link key={c.member_id} href={`/${locale}/admin/member?id=${c.member_id}`} className="mr-3 text-forest-600 underline underline-offset-2">{c.members.name}</Link>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-xl text-forest-800">{t.memberships} · {found.total.toLocaleString(locale)}</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-forest-800/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-sand-50 text-forest-800">
              <tr><th className="p-3">{t.name}</th><th className="p-3">{t.kind}</th><th className="p-3">{dict.account.country}</th><th className="p-3">{t.expiry}</th><th className="p-3">{t.primaryContact}</th></tr>
            </thead>
            <tbody>
              {found.members.map((m) => {
                const primary = m.member_contacts.find((c) => c.is_primary) ?? m.member_contacts[0];
                return (
                  <tr key={m.id} className="border-t border-forest-800/10">
                    <td className="p-3"><Link href={`/${locale}/admin/member?id=${m.id}`} className="font-medium text-forest-700 underline underline-offset-2">{m.name}</Link></td>
                    <td className="p-3">{kinds[m.kind]}</td>
                    <td className="p-3">{countryName(m.country, locale)}</td>
                    <td className="p-3">
                      {m.prospect ? <span className="rounded-full bg-sand-100 px-2 py-0.5 text-xs text-ink/70">{t.prospect}</span>
                        : <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.active ? "bg-leaf-200" : "bg-sun-300"} text-forest-900`}>{fmt(m.expiry_date, locale)}</span>}
                    </td>
                    <td className="p-3">{primary ? `${primary.people.full_name ?? ""} ${primary.people.email}` : "—"}</td>
                  </tr>
                );
              })}
              {found.members.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-ink/60">{t.noResults}</td></tr>}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <nav className="mt-4 flex items-center gap-4 text-sm">
            {found.page > 0 && <Link href={link(found.page - 1)} className="text-forest-600 underline">← {t.previous}</Link>}
            <span className="text-ink/60">{found.page + 1} / {pages}</span>
            {found.page + 1 < pages && <Link href={link(found.page + 1)} className="text-forest-600 underline">{t.next} →</Link>}
          </nav>
        )}
      </section>
    </div>
  );
}
