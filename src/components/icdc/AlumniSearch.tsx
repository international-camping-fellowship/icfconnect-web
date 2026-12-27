import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { countryName } from "@/lib/countries";
import { COURSE_NAME, searchAlumni } from "@/lib/icdc/data";

// Buscador público de alumni del ICDC: por nombre (quien aceptó aparecer) o por número de certificado (siempre).
export default async function AlumniSearch({ locale, dict, searchParams }: {
  locale: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const t = dict.icdc.search;
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 80).trim();
  const results = q.length >= 3 ? await searchAlumni(q) : [];
  const byNumber = /^(ICDC|TTT)-\d{4}-\d{3,}$/i.test(q);
  return (
    <section aria-label={t.title} className="rounded-2xl border border-forest-800/10 bg-white p-6">
      <h2 className="font-serif text-2xl text-forest-800">{t.title}</h2>
      <p className="mt-1 text-sm text-ink/70">{t.lead}</p>
      <form className="mt-4 flex flex-wrap gap-3" role="search">
        <input name="q" defaultValue={q} placeholder={t.placeholder} aria-label={t.placeholder} minLength={3}
          className="w-full max-w-md flex-1 rounded-xl border border-forest-800/20 bg-white px-4 py-2.5" />
        <button className="rounded-full bg-forest-800 px-6 py-2.5 font-semibold text-white hover:bg-forest-700">{t.button}</button>
      </form>
      {q && q.length < 3 && <p className="mt-4 text-sm text-ink/70">{t.min}</p>}
      {q.length >= 3 && results.length === 0 && <p className="mt-6 rounded-xl bg-sand-100 p-4 text-sm text-ink/80">{t.none}</p>}
      {results.length > 0 && (
        <ul className="mt-6 divide-y divide-forest-800/10">
          {results.map((r) => (
            <li key={r.person_id} className="py-4">
              {byNumber && <p className="mb-1 inline-block rounded-full bg-leaf-400 px-3 py-0.5 text-xs font-semibold text-forest-900">✓ {t.valid}</p>}
              <p className="font-semibold text-forest-800">{r.name}{r.level && <span className="ml-2 rounded-full bg-mint-200 px-2 py-0.5 text-xs text-forest-900">{r.level}</span>}</p>
              {r.country && <p className="text-sm text-ink/60">{countryName(r.country, locale)}</p>}
              <ul className="mt-1 text-sm text-ink/80">
                {r.courses.map((c, i) => (
                  <li key={i}>{COURSE_NAME[c.kind][locale]} – {c.title}{c.year ? ` (${c.year})` : ""}{c.certificate_no ? ` · ${c.certificate_no}` : ""}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
