import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { Viewer } from "@/lib/members/viewer";
import { adminDb } from "@/lib/supabase/admin";
import { COURSE_NAME, commLanguages, dateRange, topLevels, type IcdcKind, type RegStatus } from "@/lib/icdc/data";
import { setIcdcPublic } from "./actions";

// "Mi información" → ICDC: mis inscripciones, certificados, nivel de trainer y si aparezco en el buscador.
export default async function MyIcdc({ viewer, locale, dict }: { viewer: Viewer; locale: Locale; dict: Dictionary }) {
  const { data } = await adminDb().from("icdc_registrations")
    .select("id, status, certificate_no, icdc_events(kind, title, start_date, end_date, languages)")
    .eq("person_id", viewer.person.id).order("created_at", { ascending: false });
  type Row = { id: string; status: RegStatus; certificate_no: string | null;
    icdc_events: { kind: IcdcKind; title: string; start_date: string | null; end_date: string | null; languages: string[] } };
  const rows = (data ?? []) as unknown as Row[];
  const level = (await topLevels([viewer.person.id])).get(viewer.person.id);
  const { data: me } = await adminDb().from("people").select("icdc_public").eq("id", viewer.person.id).single();
  const t = dict.icdc.account;
  return (
    <section className="rounded-2xl border border-forest-800/10 bg-white p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-forest-600">ICDC</p>
      <h2 className="mt-1 font-serif text-2xl text-forest-800">{t.title}</h2>
      {level && <p className="mt-2"><span className="rounded-full bg-leaf-400 px-3 py-1 text-sm font-semibold text-forest-900">{level.name}</span></p>}
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink/70">{t.none} <Link href={`/${locale}/programs/icdc-registration`} className="text-forest-600 underline underline-offset-4">{t.register}</Link></p>
      ) : (
        <ul className="mt-4 divide-y divide-forest-800/10">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <span>
                <span className="font-semibold text-forest-800">{r.icdc_events.title}</span>
                <span className="block text-ink/60">{COURSE_NAME[r.icdc_events.kind][locale]} · {dateRange(r.icdc_events.start_date, r.icdc_events.end_date, locale)}</span>
              </span>
              <span className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-sand-100 px-3 py-1 text-xs font-semibold text-forest-900">{dict.icdc.panel.reg[r.status]}</span>
                {r.certificate_no && commLanguages(r.icdc_events.languages).map((l) => (
                  <a key={l} href={`/${locale}/admin/icdc/certificate?reg=${r.id}&lang=${l}`} className="text-forest-600 underline underline-offset-4">
                    {t.certificate}{commLanguages(r.icdc_events.languages).length > 1 ? ` (${l.toUpperCase()})` : ""}
                  </a>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
      {rows.some((r) => r.status === "completed") && (
        <form action={setIcdcPublic} className="mt-5 flex flex-wrap items-center gap-3 border-t border-forest-800/10 pt-5">
          <label className="flex items-center gap-3 text-sm text-forest-800">
            <input type="checkbox" name="icdc_public" defaultChecked={me?.icdc_public ?? true} className="h-5 w-5 accent-forest-600" />
            {t.public}
          </label>
          <button className="rounded-full border border-forest-800/20 px-4 py-1.5 text-sm font-semibold text-forest-800">{dict.account.save}</button>
        </form>
      )}
    </section>
  );
}
