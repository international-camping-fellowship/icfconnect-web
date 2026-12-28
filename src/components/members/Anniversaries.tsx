import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { countryName } from "@/lib/countries";
import { milestones } from "@/lib/members/admin-queries";

// Aniversarios de fundación del año, en vivo (vigentes o no, como se decidió en docs/miembros.md).
// Solo nombre, país, tipo y años: nada de contactos.
export default async function Anniversaries({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  await connection();
  const t = dict.anniversaries;
  const year = new Date().getUTCFullYear();
  const rows = await milestones(year);
  const groups = [...new Set(rows.map((r) => r.years))];
  if (!rows.length) return <p className="text-ink/60">{t.none}</p>;
  return (
    <div className="space-y-6">
      <p className="font-serif text-2xl text-forest-800">{t.intro.replace("{year}", String(year))}</p>
      {groups.map((years) => (
        <section key={years} className="overflow-hidden rounded-2xl border border-forest-800/10 bg-white">
          <h2 className="bg-forest-800 px-6 py-3 font-serif text-2xl text-leaf-200">{t.years.replace("{n}", String(years))}</h2>
          <ul className="grid gap-x-6 gap-y-3 p-6 sm:grid-cols-2">
            {rows.filter((r) => r.years === years).map((r) => (
              <li key={r.id}>
                <p className="font-semibold text-forest-800">{r.name}</p>
                <p className="text-sm text-ink/70">
                  {countryName(r.country, locale)} · {dict.account.kinds[r.kind]} · {t.founded.replace("{y}", String(r.founding_year))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
