import Image from "next/image";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { adminDb } from "@/lib/supabase/admin";
import { countryName } from "@/lib/countries";
import { logoUrl } from "@/lib/members/logos";

// Business Affiliates (o asociaciones, con kind="association") vigentes, en vivo desde la base: logo, nombre, país,
// descripción y sitio web. Cada quien los manda en el formulario de alta y los cambia en "Mi información".
// Así estas páginas se actualizan solas al entrar o vencer una membresía. Va dentro de <Suspense>.
export default async function BusinessAffiliates({ locale, dict, kind = "business" }: { locale: Locale; dict: Dictionary; kind?: "business" | "association" }) {
  await connection(); // en vivo: se lee en cada visita, no al publicar
  const db = adminDb();
  const { data: active } = await db.from("member_status").select("id").eq("kind", kind).eq("active", true)
    .eq("in_directory", true).eq("prospect", false);
  const ids = (active ?? []).map((m) => m.id);
  const { data } = ids.length
    ? await db.from("members").select("id, name, country, website, description, logo_path").in("id", ids).order(kind === "association" ? "country" : "name")
    : { data: [] };
  const title = kind === "association" ? dict.join.assocTitle : dict.join.baTitle;
  const none = kind === "association" ? dict.join.assocNone : dict.join.baNone;
  if (!data?.length) return <p className="rounded-2xl bg-sand-100 p-6 text-ink/70">{none}</p>;
  return (
    <section aria-label={title}>
      <h2 className="font-serif text-2xl text-forest-800">{title} <span className="text-base font-normal text-ink/50">({data.length})</span></h2>
      <div className={`mt-5 grid gap-5 sm:grid-cols-2 ${kind === "association" ? "lg:grid-cols-3" : ""}`}>
        {data.map((b) => {
          const logo = logoUrl(b.logo_path);
          return (
            <article key={b.id} className="flex flex-col rounded-2xl border border-forest-800/10 bg-white p-6">
              <div className={`flex items-center ${kind === "association" && !logo ? "hidden" : "h-32"}`}>
                {logo ? <Image src={logo} alt={b.name} width={160} height={160} unoptimized className="h-32 w-auto max-w-[260px] object-contain" />
                  : <span className="font-serif text-xl text-forest-800">{b.name}</span>}
              </div>
              <h3 className="mt-4 font-semibold text-forest-800">{b.name}</h3>
              {b.country && <p className="text-sm text-ink/60">{countryName(b.country, locale)}</p>}
              {b.description && <p lang="en" className="mt-3 flex-1 whitespace-pre-line text-sm leading-relaxed text-ink/80">{b.description}</p>}
              {b.website && (
                <a href={b.website} target="_blank" rel="noopener" className="mt-4 text-sm font-semibold text-forest-600 underline underline-offset-4">
                  {b.website.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
                </a>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
