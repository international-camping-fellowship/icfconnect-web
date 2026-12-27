import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { adminDb } from "@/lib/supabase/admin";
import { countryName } from "@/lib/countries";
import { levels, topLevels, type IcdcKind } from "@/lib/icdc/data";
import { getDictionary, getLocale, type Dictionary } from "../../../dictionaries";
import { btn, field, icdcOnly } from "../guard";
import { grantLevel } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).icdc.alumni.title, robots: { index: false, follow: false } };
}

// Alumni del ICDC (incluye a quien no aparece en el buscador público) y niveles asignados a mano. Solo icdc@.
export default async function AlumniPage({ searchParams }: PageProps<"/[lang]/admin/icdc/alumni">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.icdc.alumni;
  return (
    <>
      <PageHero crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin/icdc`, label: dict.icdc.panel.title }]} title={t.title} summary={t.lead} />
      <Suspense fallback={<div className="mx-auto w-full max-w-5xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} searchParams={searchParams as Promise<{ q?: string }>} />
      </Suspense>
    </>
  );
}

async function Content({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<{ q?: string }> }) {
  const access = await icdcOnly(locale, dict, { staffOnly: true });
  if ("blocked" in access) return access.blocked;
  const t = dict.icdc.alumni;
  const q = ((await searchParams).q ?? "").trim();
  const db = adminDb();
  let query = db.from("icdc_registrations")
    .select("person_id, certificate_no, people!inner(full_name, email, country, icdc_public), icdc_events(kind, title, start_date)")
    .eq("status", "completed").order("created_at", { ascending: false }).limit(400);
  if (q) {
    const like = `%${q.replace(/[%_\\,()]/g, " ")}%`;
    query = query.or(`full_name.ilike.${like},email.ilike.${like}`, { referencedTable: "people" });
  }
  const { data } = await query;
  type Row = { person_id: string; certificate_no: string | null; people: { full_name: string | null; email: string; country: string | null; icdc_public: boolean };
    icdc_events: { kind: IcdcKind; title: string; start_date: string | null } };
  const byPerson = new Map<string, { p: Row["people"]; courses: Row[] }>();
  for (const r of (data ?? []) as unknown as Row[]) {
    const cur = byPerson.get(r.person_id) ?? { p: r.people, courses: [] };
    cur.courses.push(r);
    byPerson.set(r.person_id, cur);
  }
  const [lv, levelList] = await Promise.all([topLevels([...byPerson.keys()]), levels()]);
  const rows = [...byPerson.entries()].sort((a, b) => (a[1].p.full_name ?? "").localeCompare(b[1].p.full_name ?? ""));
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <Link href={`/${locale}/admin/icdc`} className="text-sm text-forest-600 underline underline-offset-4">← {dict.icdc.event.back}</Link>
      <form className="mt-6 flex flex-wrap gap-3">
        <input name="q" defaultValue={q} placeholder={t.search} aria-label={t.search} className={`${field} mt-0 max-w-md`} />
        <button className={btn}>{dict.admin.search}</button>
      </form>
      <p className="mt-3 text-sm text-ink/60">{t.count.replace("{n}", String(rows.length))}</p>
      {rows.length === 0 ? <p className="mt-6 rounded-2xl bg-sand-100 p-6 text-ink/70">{t.none}</p> : (
        <ul className="mt-6 space-y-3">
          {rows.map(([id, { p, courses }]) => (
            <li key={id} className="rounded-2xl border border-forest-800/10 bg-white p-5">
              <p className="font-semibold text-forest-800">{p.full_name ?? p.email}
                {lv.get(id) && <span className="ml-2 rounded-full bg-leaf-400 px-2 py-0.5 text-xs text-forest-900">{lv.get(id)!.name}</span>}
                {!p.icdc_public && <span className="ml-2 rounded-full bg-sand-100 px-2 py-0.5 text-xs text-ink/70">{t.hidden}</span>}</p>
              <p className="text-sm text-ink/70">{p.email}{p.country ? ` · ${countryName(p.country, locale)}` : ""}</p>
              <p className="mt-1 text-sm text-ink/80">{courses.map((c) => `${c.icdc_events.title}${c.certificate_no ? ` (${c.certificate_no})` : ""}`).join(" · ")}</p>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-forest-600">{t.grant}</summary>
                <form action={grantLevel} className="mt-2 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="person" value={id} />
                  <select name="level" required className="rounded-xl border border-forest-800/20 px-3 py-1.5">
                    {levelList.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                  <input name="note" placeholder={t.note} className="rounded-xl border border-forest-800/20 px-3 py-1.5" />
                  <button className="rounded-full bg-forest-800 px-4 py-1.5 font-semibold text-white">{t.grantButton}</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
