import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { countryName } from "@/lib/countries";
import { fieldClass, labelClass } from "@/components/members/MemberFields";
import { compare, retention, snapshotDates, type Compare } from "@/lib/members/admin-queries";
import type { MemberKind } from "@/lib/members/viewer";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { staffOnly } from "../guard";
import PrintButton from "./PrintButton";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.board.title, robots: { index: false, follow: false } };
}

// Reporte de membresía para el Board: la membresía ahora (o en una foto trimestral) contra otra foto guardada.
// Las fotos se toman solas cada trimestre (migración 0005); todo se calcula en vivo, no hay que exportar nada.
export default async function BoardPage({ searchParams }: PageProps<"/[lang]/admin/board">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.admin.board;
  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: dict.admin.title }, { href: `/${locale}/admin/board`, label: t.title }]}
        title={t.title}
        summary={t.lead}
      />
      <Suspense fallback={<div className="mx-auto w-full max-w-7xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} searchParams={searchParams as Promise<{ cur?: string; prev?: string }>} />
      </Suspense>
    </>
  );
}

const TYPES: MemberKind[] = ["camp", "association", "business", "individual"];
const NOW_COLOR = "#189d75"; // forest-600: validado (contraste y daltonismo) para las barras de "ahora"
const PREV_COLOR = "#c9cfcb"; // gris de contexto para la foto anterior; cada barra lleva su número

const fmtDate = (d: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d));

function Delta({ cur, prev, locale, dict }: { cur: number; prev: number; locale: Locale; dict: Dictionary }) {
  const d = cur - prev;
  if (d === 0) return <span className="text-sm text-ink/60">= {dict.admin.board.same}</span>;
  const pct = prev ? ` (${d > 0 ? "+" : ""}${Math.round((d / prev) * 100)}%)` : "";
  return (
    <span className={`text-sm font-semibold ${d > 0 ? "text-forest-600" : "text-red-800"}`}>
      {d > 0 ? "▲ +" : "▼ "}{d.toLocaleString(locale)}{pct}
    </span>
  );
}

async function Content({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<{ cur?: string; prev?: string }> }) {
  const access = await staffOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  const t = dict.admin.board;
  const kinds = dict.account.kinds;
  const params = await searchParams;
  const dates = await snapshotDates();
  if (!dates.length) return <p className="mx-auto max-w-3xl px-6 py-14 text-center text-ink/60">{t.noSnapshots}</p>;
  const valid = (d?: string) => (d && dates.some((x) => x.date === d) ? d : undefined);
  const cur = valid(params.cur) ?? null;
  const prev = valid(params.prev) ?? dates.find((d) => !cur || d.date < cur)?.date ?? dates[0].date;
  const [c, ret]: [Compare, Awaited<ReturnType<typeof retention>>] = await Promise.all([compare(cur, prev), retention()]);

  const members = (side: "cur" | "prev") => TYPES.reduce((s, k) => s + c.by_kind[k][side], 0);
  const label = (d: string | null) => (d ? `${t.quarterOf.replace("{q}", String(Math.ceil(Number(d.slice(5, 7)) / 3))).replace("{year}", d.slice(0, 4))} · ${fmtDate(d, locale)}` : `${t.now} · ${fmtDate(c.cur, locale)}`);
  const max = Math.max(1, ...TYPES.flatMap((k) => [c.by_kind[k].cur, c.by_kind[k].prev]));
  const history = [...c.history.filter((h) => h.date <= c.cur), ...(cur ? [] : [{ date: c.cur, approximate: false, members: members("cur"), affiliates: c.by_kind.affiliate.cur, live: true }])];
  const histMax = Math.max(1, ...history.map((h) => h.members));
  const tiles = [
    { label: t.activeMembers, cur: members("cur"), prev: members("prev") },
    { label: kinds.affiliate, cur: c.by_kind.affiliate.cur, prev: c.by_kind.affiliate.prev },
    { label: t.countries, cur: c.country_count.cur, prev: c.country_count.prev },
  ];
  const card = "rounded-2xl border border-forest-800/10 bg-white p-6";
  const memberLink = (id: string, name: string) => <Link href={`/${locale}/admin/member?id=${id}`} className="text-forest-700 underline underline-offset-2">{name}</Link>;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-6 py-12 print:py-0">
      <form method="get" className="flex flex-wrap items-end gap-4 rounded-2xl border border-forest-800/10 bg-sand-50 p-4 print:hidden">
        <label><span className={labelClass}>{t.compare}</span>
          <select name="cur" defaultValue={cur ?? ""} className={`${fieldClass} min-w-56`}>
            <option value="">{t.now}</option>
            {dates.map((d) => <option key={d.date} value={d.date}>{label(d.date)}{d.approximate ? " *" : ""}</option>)}
          </select></label>
        <label><span className={labelClass}>{t.against}</span>
          <select name="prev" defaultValue={prev} className={`${fieldClass} min-w-56`}>
            {dates.map((d) => <option key={d.date} value={d.date}>{label(d.date)}{d.approximate ? " *" : ""}</option>)}
          </select></label>
        <button className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700">{t.show}</button>
        <PrintButton label={t.print} />
      </form>

      <p className="text-lg text-forest-800">
        <strong>{label(cur)}</strong> {t.vs} <strong>{label(c.prev)}</strong>
      </p>
      {(c.approximate.cur || c.approximate.prev) && <p className="rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">* {t.approximate}</p>}

      {/* Cifras principales */}
      <div className="grid gap-4 sm:grid-cols-3">
        {tiles.map((x) => (
          <div key={x.label} className={card}>
            <p className="text-xs font-semibold uppercase tracking-wide text-forest-600">{x.label}</p>
            <p className="mt-1 font-serif text-4xl text-forest-800">{x.cur.toLocaleString(locale)}</p>
            <p className="mt-1"><Delta cur={x.cur} prev={x.prev} locale={locale} dict={dict} /> <span className="text-xs text-ink/60">{t.before}: {x.prev.toLocaleString(locale)}</span></p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: t.joined, n: c.joined.length, hint: t.joinedHint.replace("{n}", String(c.joined.filter((j) => j.returning).length)) },
          { label: t.left, n: c.left.length, hint: t.leftHint },
          { label: t.renewed, n: c.renewed, hint: t.renewedHint },
          { label: t.due90, n: c.due.length, hint: t.due30.replace("{n}", String(c.due.filter((d) => d.expiry <= new Date(Date.parse(c.cur) + 30 * 86_400_000).toISOString().slice(0, 10)).length)) },
          { label: t.newAffiliates, n: c.affiliates_new, hint: t.newAffiliatesHint },
        ].map((x) => (
          <div key={x.label} className={card}>
            <p className="text-xs font-semibold uppercase tracking-wide text-forest-600">{x.label}</p>
            <p className="mt-1 font-serif text-3xl text-forest-800">{x.n.toLocaleString(locale)}</p>
            <p className="mt-1 text-xs text-ink/60">{x.hint}</p>
          </div>
        ))}
      </div>

      {/* Por tipo de membresía: barras pareadas, ahora contra antes, cada una con su número */}
      <section className={card}>
        <h2 className="font-serif text-2xl text-forest-800">{t.byType}</h2>
        <div className="mt-3 flex gap-5 text-xs text-ink/70" aria-hidden>
          <span className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: NOW_COLOR }} />{label(cur)}</span>
          <span className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: PREV_COLOR }} />{label(c.prev)}</span>
        </div>
        <table className="mt-4 w-full text-sm">
          <caption className="sr-only">{t.byType}</caption>
          <tbody>
            {TYPES.map((k) => (
              <tr key={k} className="border-t border-forest-800/10">
                <th scope="row" className="w-40 py-3 pr-4 text-left font-medium text-forest-800">{kinds[k]}</th>
                <td className="py-3">
                  {(["cur", "prev"] as const).map((side) => (
                    <div key={side} className="my-0.5 flex items-center gap-2" title={`${kinds[k]} · ${label(side === "cur" ? cur : c.prev)}: ${c.by_kind[k][side]}`}>
                      <span className="block h-4 rounded-r" style={{ width: `${(c.by_kind[k][side] / max) * 85}%`, minWidth: 2, background: side === "cur" ? NOW_COLOR : PREV_COLOR }} />
                      <span className={side === "cur" ? "font-semibold text-ink" : "text-ink/60"}>{c.by_kind[k][side].toLocaleString(locale)}</span>
                    </div>
                  ))}
                </td>
                <td className="w-32 py-3 text-right"><Delta cur={c.by_kind[k].cur} prev={c.by_kind[k].prev} locale={locale} dict={dict} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Principales países de cada tipo */}
      <section>
        <h2 className="font-serif text-2xl text-forest-800">{t.topCountries}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...TYPES, "affiliate" as const].map((k) => {
            const rows = c.countries[k] ?? [];
            const top = Math.max(1, ...rows.map((r) => r.cur));
            return (
              <div key={k} className={card}>
                <h3 className="font-semibold text-forest-800">{kinds[k]}</h3>
                {rows.length === 0 ? <p className="mt-2 text-sm text-ink/60">—</p> : (
                  <table className="mt-3 w-full text-sm">
                    <thead className="sr-only"><tr><th>{dict.account.country}</th><th>{t.now}</th><th>{t.change}</th></tr></thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.country ?? "-"} title={`${countryName(r.country, locale)}: ${r.cur} (${t.before}: ${r.prev})`}>
                          <td className="w-2/5 py-1 pr-2">{countryName(r.country, locale) || "—"}</td>
                          <td className="py-1">
                            <span className="flex items-center gap-2">
                              <span className="block h-3 rounded-r" style={{ width: `${(r.cur / top) * 70}%`, minWidth: 2, background: NOW_COLOR }} />
                              <span className="font-medium">{r.cur.toLocaleString(locale)}</span>
                            </span>
                          </td>
                          <td className="w-16 py-1 text-right text-xs">
                            {r.cur === r.prev ? <span className="text-ink/50">=</span>
                              : <span className={r.cur > r.prev ? "text-forest-600" : "text-red-800"}>{r.cur > r.prev ? "▲ +" : "▼ "}{r.cur - r.prev}</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Evolución: membresías vigentes en cada foto guardada */}
      <section className={card}>
        <h2 className="font-serif text-2xl text-forest-800">{t.history}</h2>
        <p className="mt-1 text-sm text-ink/60">{t.historyHint}</p>
        <div className="mt-6 flex h-56 items-end gap-3 overflow-x-auto border-b border-forest-800/20 pb-0">
          {history.map((h) => (
            <div key={h.date} className="flex min-w-14 flex-1 flex-col items-center justify-end" title={`${label(h.date)}: ${h.members} · ${kinds.affiliate}: ${h.affiliates}`}>
              <span className="text-xs font-semibold text-ink">{h.members}</span>
              <span className="mt-1 block w-full max-w-12 rounded-t" style={{
                height: `${(h.members / histMax) * 170}px`, minHeight: 2,
                background: h.approximate ? `repeating-linear-gradient(45deg, ${NOW_COLOR} 0 4px, #ffffff 4px 7px)` : NOW_COLOR,
              }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-3 overflow-x-auto">
          {history.map((h) => (
            <span key={h.date} className="min-w-14 flex-1 text-center text-xs text-ink/70">
              {"live" in h ? t.now : `${t.quarterShort.replace("{q}", String(Math.ceil(Number(h.date.slice(5, 7)) / 3)))} ${h.date.slice(2, 4)}`}
            </span>
          ))}
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-ink/60">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: `repeating-linear-gradient(45deg, ${NOW_COLOR} 0 3px, #ffffff 3px 5px)` }} /> {t.historyApprox}
        </p>
      </section>

      {/* Retención anual: de las vigentes al 31 de diciembre, cuántas seguían vigentes un año después */}
      <section className={card}>
        <h2 className="font-serif text-2xl text-forest-800">{t.retention}</h2>
        <p className="mt-1 text-sm text-ink/60">{t.retentionHint}</p>
        {ret.length === 0 ? <p className="mt-3 text-sm text-ink/60">{t.retentionNone}</p> : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="text-forest-800"><tr><th className="py-1">{t.retentionYear}</th><th>{dict.admin.kind}</th><th>{t.retentionBase}</th><th>{t.retentionKept}</th><th>{t.retentionPct}</th></tr></thead>
            <tbody>
              {[...ret].sort((a, b) => b.year - a.year || TYPES.indexOf(a.kind) - TYPES.indexOf(b.kind)).map((r) => (
                <tr key={`${r.year}-${r.kind}`} className="border-t border-forest-800/10">
                  <td className="py-2">{r.year}</td><td>{kinds[r.kind]}</td><td>{r.base}</td><td>{r.kept}</td>
                  <td className="font-semibold text-forest-800">{r.base ? Math.round((r.kept / r.base) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Dinero registrado entre las dos fechas */}
      <section className={card}>
        <h2 className="font-serif text-2xl text-forest-800">{t.money}</h2>
        {c.money.length === 0 ? <p className="mt-2 text-sm text-ink/60">{t.noMoney}</p> : (
          <table className="mt-3 w-full text-left text-sm">
            <thead className="text-forest-800"><tr><th className="py-1">{t.currency}</th><th>{t.fees}</th><th>Butterfly Fund</th><th>Bowker Fund</th><th>{t.payments}</th></tr></thead>
            <tbody>
              {c.money.map((m) => (
                <tr key={m.currency} className="border-t border-forest-800/10">
                  <td className="py-2">{m.currency}</td><td>{Number(m.fees).toLocaleString(locale)}</td>
                  <td>{Number(m.butterfly).toLocaleString(locale)}</td><td>{Number(m.bowker).toLocaleString(locale)}</td><td>{m.payments}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-2 text-xs text-ink/60">{t.moneyNote}</p>
      </section>

      {/* Listas con nombre: quiénes no renovaron, quiénes entraron y quiénes están por renovar */}
      <div className="grid gap-4 lg:grid-cols-3">
        {[
          { title: t.left, rows: c.left.map((r) => ({ ...r, extra: fmtDate(r.expiry, locale) })) },
          { title: t.joined, rows: c.joined.map((r) => ({ ...r, extra: r.returning ? t.returning : t.isNew })) },
          { title: t.due90, rows: c.due.map((r) => ({ ...r, extra: fmtDate(r.expiry, locale) })) },
        ].map((list) => (
          <section key={list.title} className={card}>
            <h2 className="font-serif text-xl text-forest-800">{list.title} · {list.rows.length}</h2>
            {list.rows.length === 0 ? <p className="mt-2 text-sm text-ink/60">—</p> : (
              <ul className="mt-3 max-h-96 space-y-2 overflow-y-auto text-sm print:max-h-none">
                {list.rows.map((r) => (
                  <li key={r.id}>
                    {memberLink(r.id, r.name)}
                    <span className="block text-xs text-ink/60">{[kinds[r.kind], countryName(r.country, locale), r.extra].filter(Boolean).join(" · ")}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      <p className="text-xs text-ink/60">{t.footnote}</p>
    </div>
  );
}
