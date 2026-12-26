import { renewalStart } from "@/lib/members/periods";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { countryName } from "@/lib/countries";
import { memberDetail } from "@/lib/members/admin-queries";
import { canEditMembers } from "@/lib/members/viewer";
import { countryOptions } from "@/lib/countries";
import { AddContactForm, AddPeriodForm, AdminMemberForm, ContactEditor, DeleteMember, ResendPackage } from "../AdminForms";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { staffOnly } from "../guard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.title, robots: { index: false, follow: false } };
}

// Ficha de una membresía en el panel: datos, contactos, periodos y pagos, correos enviados y bitácora.
export default async function AdminMemberPage({ searchParams }: PageProps<"/[lang]/admin/member">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-7xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
      <Detail locale={locale} dict={dict} id={searchParams.then((p) => String(p.id ?? ""))} />
    </Suspense>
  );
}

const fmt = (d: string | null | undefined, locale: Locale, time = false) =>
  d ? new Intl.DateTimeFormat(locale, time ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d)) : "—";

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-forest-800/10 bg-white p-6">
      <h2 className="font-serif text-xl text-forest-800">{title}</h2>
      <div className="mt-4 text-sm">{children}</div>
    </section>
  );
}

async function Detail({ locale, dict, id }: { locale: Locale; dict: Dictionary; id: Promise<string> }) {
  const access = await staffOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  const data = await memberDetail(await id);
  if (!data) notFound();
  const { member: m, periods, emails, audit, documents } = data;
  const editable = canEditMembers(access.viewer);
  const countries = editable ? countryOptions(locale) : [];
  // Un periodo nuevo empieza el día en que vence el actual (como en la hoja); si ya venció, hoy.
  const today = new Date().toISOString().slice(0, 10);
  const nextStart = renewalStart(m.active ? m.expiry_date : null, today); // quien renueva antes no pierde meses
  const t = dict.admin;
  const a = dict.account;
  const rows: [string, React.ReactNode][] = [
    [t.kind, a.kinds[m.kind]],
    [a.country, countryName(m.country, locale)],
    [a.city, m.city ?? "—"],
    [a.website, m.website ? <a href={m.website} className="text-forest-600 underline" rel="noreferrer" target="_blank">{m.website}</a> : "—"],
    [a.phone, m.phone ?? "—"],
    [a.foundingYear, m.founding_year ?? "—"],
    [dict.tags.segmentsTitle, m.segments.map((x) => dict.tags.segments[x as keyof Dictionary["tags"]["segments"]] ?? x).join(", ") || "—"],
    [dict.tags.interestsTitle, m.interests.map((x) => dict.tags.interests[x as keyof Dictionary["tags"]["interests"]] ?? x).join(", ") || "—"],
    [t.inDirectory, m.in_directory ? "✓" : "—"],
    [t.doNotEmail, m.do_not_email ? "✓" : "—"],
    [a.description, m.description ?? "—"],
    [t.legacyRows, m.legacy?.rows?.join(", ") ?? "—"],
  ];

  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: t.title }, { href: `/${locale}/admin/member?id=${m.id}`, label: m.name }]}
        title={m.name}
        summary={`${a.kinds[m.kind]} · ${m.prospect ? t.prospectLong : m.active ? `${a.activeUntil} ${fmt(m.expiry_date, locale)}` : `${a.expiredOn} ${fmt(m.expiry_date, locale)}`}`}
      />
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-6 py-12 lg:grid-cols-2">
        <Box title={t.details}>
          {editable ? (
            <AdminMemberForm id={m.id} kind={m.kind} doNotEmail={m.do_not_email} countries={countries} dict={dict} m={m} />
          ) : (
          <dl className="grid grid-cols-[160px_1fr] gap-x-4 gap-y-2">
            {rows.map(([k, v]) => (<Fragment key={k}><dt className="text-ink/60">{k}</dt><dd className="whitespace-pre-line text-ink">{v}</dd></Fragment>))}
          </dl>
          )}
          {editable && m.legacy?.rows?.length ? <p className="mt-4 text-xs text-ink/60">{t.legacyRows}: {m.legacy.rows.join(", ")}</p> : null}
        </Box>
        <Box title={a.contacts}>
          {editable ? (
            <div className="space-y-3">
              {m.member_contacts.map(({ is_primary, people: p }) => (
                <ContactEditor key={p.id} memberId={m.id} c={{ ...p, is_primary }} canRemove={m.member_contacts.length > 1} countries={countries} dict={dict} />
              ))}
              <p className="text-xs text-ink/60">{t.extraContactsHint}</p>
              <AddContactForm memberId={m.id} full={m.member_contacts.length >= 4} dict={dict} />
            </div>
          ) : (
          <ul className="space-y-3">
            {m.member_contacts.map(({ is_primary, people: p }) => (
              <li key={p.id} className="rounded-xl bg-sand-50 p-3">
                <p className="font-medium text-forest-800">{p.full_name ?? "—"} {is_primary && <span className="ml-2 rounded-full bg-mint-200 px-2 py-0.5 text-xs">{a.primary}</span>}</p>
                <p>{p.email}{p.do_not_email && <span className="ml-2 text-xs text-red-700">{t.doNotEmail}</span>}</p>
                <p className="text-ink/60">{[p.phone, countryName(p.country, locale), p.language.toUpperCase()].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ul>
          )}
        </Box>
        <Box title={t.periods}>
          <table className="w-full text-left">
            <thead className="text-forest-800"><tr><th className="py-1">{t.start}</th><th>{t.expiry}</th><th>{t.kind}</th><th>{t.payment}</th><th>{t.package.documents}</th></tr></thead>
            <tbody>
              {periods.map((p) => (
                <tr key={p.id} className="border-t border-forest-800/10">
                  <td className="py-2">{fmt(p.start_date, locale)}</td>
                  <td>{fmt(p.expiry_date, locale)}{p.duration_years ? ` (${p.duration_years})` : ""}</td>
                  <td>{a.kinds[p.kind]}</td>
                  <td>{p.payments ? [
                    p.payments.provider === "legacy" ? null : t.methods[p.payments.provider as keyof Dictionary["admin"]["methods"]] ?? p.payments.provider,
                    p.payments.collected_by, p.payments.note,
                    p.payments.amount != null ? `${p.payments.amount} ${p.payments.currency}` : null,
                    p.payments.donation_amount ? `+${p.payments.donation_amount} Butterfly Fund` : null,
                    p.payments.bowker_amount ? `+${p.payments.bowker_amount} Bowker Fund` : null,
                  ].filter(Boolean).join(" · ") : "—"}</td>
                  <td>
                    {documents.filter((d) => d.period_id === p.id).map((d) => (
                      <a key={d.id} href={`/${locale}/admin/document?id=${d.id}`} className="mr-3 whitespace-nowrap text-forest-600 underline">
                        {d.kind === "invoice" ? `${t.package.invoice} ${d.year}-${String(d.number).padStart(4, "0")}` : t.package.certificate}
                      </a>
                    ))}
                    {editable && p.source !== "import" && <ResendPackage memberId={m.id} periodId={p.id} dict={dict} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {editable && (
            <details className="mt-6 border-t border-forest-800/10 pt-4">
              <summary className="cursor-pointer font-semibold text-forest-600 underline underline-offset-2">{t.addPeriod}</summary>
              <div className="mt-4"><AddPeriodForm memberId={m.id} kind={m.kind} defaultStart={nextStart} dict={dict} /></div>
            </details>
          )}
        </Box>
        <Box title={t.emailsSent}>
          {emails.length === 0 ? <p className="text-ink/60">—</p> : (
            <ul className="space-y-1">
              {emails.map((e, i) => (
                <li key={i}><span className="font-medium">{e.kind}</span> · {fmt(e.sent_at, locale, true)} · {e.to_email}</li>
              ))}
            </ul>
          )}
        </Box>
        <div className="lg:col-span-2">
          <Box title={t.audit}>
            {audit.length === 0 ? <p className="text-ink/60">—</p> : (
              <ul className="space-y-2">
                {audit.map((e, i) => (
                  <li key={i}>
                    <span className="font-medium">{e.action}</span> · {fmt(e.at, locale, true)} · {e.actor_label}
                    {e.details != null && <pre className="mt-1 overflow-x-auto rounded bg-sand-50 p-2 text-xs">{JSON.stringify(e.details, null, 1)}</pre>}
                  </li>
                ))}
              </ul>
            )}
          </Box>
        </div>
        {editable && <div className="lg:col-span-2"><DeleteMember memberId={m.id} name={m.name} locale={locale} dict={dict} /></div>}
        <p className="lg:col-span-2"><Link href={`/${locale}/admin`} className="text-forest-600 underline">← {t.title}</Link></p>
      </div>
    </>
  );
}
