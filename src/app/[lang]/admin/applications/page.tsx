import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { adminDb } from "@/lib/supabase/admin";
import { countryName } from "@/lib/countries";
import { canEditMembers } from "@/lib/members/viewer";
import { possibleDuplicates } from "@/lib/members/duplicates";
import { totalOf, type Application } from "@/lib/members/applications";
import { money } from "@/lib/members/welcome";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { staffOnly } from "../guard";
import { ConfirmApplicationForm } from "../AdminForms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.applications.title, robots: { index: false, follow: false } };
}

// Solicitudes del formulario /membership/join que esperan el pago, y las últimas ya resueltas.
export default async function ApplicationsPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.admin.applications;
  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: dict.admin.title }, { href: `/${locale}/admin/applications`, label: t.title }]}
        title={t.title}
        summary={t.lead}
      />
      <Suspense fallback={<div className="mx-auto w-full max-w-5xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

const fmt = (d: string, locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));

async function Content({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const access = await staffOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  await io();
  const t = dict.admin.applications;
  const kinds: Record<string, string> = { ...dict.account.kinds, affiliate: dict.join.affiliate };
  const db = adminDb();
  const [{ data: pending }, { data: recent }] = await Promise.all([
    db.from("membership_applications").select("*").eq("status", "pending").order("created_at", { ascending: false }),
    db.from("membership_applications").select("*").neq("status", "pending").order("completed_at", { ascending: false }).limit(20),
  ]);
  const apps = (pending ?? []) as Application[];
  const renewIds = [...apps, ...((recent ?? []) as Application[])].map((a) => a.renew_member_id).filter(Boolean) as string[];
  const { data: renewed } = renewIds.length ? await db.from("member_status").select("id, name, expiry_date, active").in("id", renewIds) : { data: [] };
  const byId = new Map((renewed ?? []).map((m) => [m.id, m]));
  const dupes = await Promise.all(apps.map((a) => a.renew_member_id || a.kind === "affiliate" ? [] :
    possibleDuplicates(String(a.member.name ?? ""), (a.member.country as string) ?? null, (a.member.website as string) ?? null, a.email)));
  const canEdit = canEditMembers(access.viewer);
  const name = (a: Application) => (a.renew_member_id ? byId.get(a.renew_member_id)?.name : null) ?? String(a.member.name ?? a.contact.full_name ?? a.email);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-6 py-14">
      <h2 className="font-serif text-2xl text-forest-800">{t.pending} ({apps.length})</h2>
      {apps.length === 0 && <p className="text-ink/60">{t.none}</p>}
      {apps.map((a, i) => (
        <section key={a.id} className="rounded-2xl border border-forest-800/10 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-forest-600">
                {a.renew_member_id ? t.renewal : t.new} · {kinds[a.kind]} · {a.duration_years} {t.yearsShort}
              </p>
              <h3 className="mt-1 font-serif text-xl text-forest-800">
                {a.renew_member_id ? <Link href={`/${locale}/admin/member?id=${a.renew_member_id}`} className="underline">{name(a)}</Link> : name(a)}
              </h3>
              {a.payer_only && <p className="mt-1 rounded-lg bg-mint-200/60 px-3 py-1 text-xs text-forest-900">{t.payerOnly}</p>}
              {a.extra_contacts?.length > 0 && <p className="mt-1 text-xs text-ink/60">{dict.account.extraContacts}: {a.extra_contacts.join(", ")}</p>}
              {a.logo_path && <p className="mt-1 text-xs text-ink/60">{t.hasLogo}</p>}
              <p className="mt-1 text-sm text-ink/70">
                {a.contact.full_name} · {a.email}{a.contact.phone ? ` · ${a.contact.phone}` : ""} · {countryName((a.member.country as string) ?? a.contact.country, locale) || "—"}
              </p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold text-forest-800">{money(totalOf(a), a.currency)}</p>
              <p className="text-ink/60">{fmt(a.created_at, locale)}</p>
            </div>
          </div>
          {dupes[i].length > 0 && (
            <div className="mt-4 rounded-xl bg-sun-300/30 p-4 text-sm text-forest-900">
              <p className="font-semibold">{t.maybeDuplicate}</p>
              <ul className="mt-1 list-disc pl-5">
                {dupes[i].map((d) => <li key={d.id}><Link href={`/${locale}/admin/member?id=${d.id}`} className="underline">{d.name}</Link> ({kinds[d.kind] ?? d.kind}, {d.expiry_date ?? "—"})</li>)}
              </ul>
            </div>
          )}
          {canEdit && (
            <div className="mt-5 border-t border-forest-800/10 pt-5">
              <ConfirmApplicationForm id={a.id} amount={Number(a.amount)} donation={Number(a.donation_amount)} bowker={Number(a.bowker_amount)} locale={locale} dict={dict} />
            </div>
          )}
        </section>
      ))}

      <h2 className="pt-6 font-serif text-2xl text-forest-800">{t.recent}</h2>
      <div className="overflow-x-auto rounded-2xl border border-forest-800/10 bg-white">
        <table className="w-full text-left text-sm">
          <tbody>
            {((recent ?? []) as Application[]).map((a) => (
              <tr key={a.id} className="border-t border-forest-800/10 first:border-0">
                <td className="p-3">{a.completed_at ? fmt(a.completed_at, locale) : ""}</td>
                <td className="p-3">{a.member_id ? <Link href={`/${locale}/admin/member?id=${a.member_id}`} className="underline">{name(a)}</Link> : name(a)}</td>
                <td className="p-3">{kinds[a.kind]}</td>
                <td className="p-3">{a.status === "completed" ? t.statusCompleted : t.statusCancelled}</td>
                <td className="p-3 text-ink/60">{a.completed_by}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
