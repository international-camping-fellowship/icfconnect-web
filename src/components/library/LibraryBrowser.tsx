"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { FIRST_VISIT_NEW, markSeen, previousVisit } from "./seen";

export type BrowserItem = {
  id: string;
  title: string;
  description: string;
  access: "public" | "affiliates" | "members";
  topics: string[];
  language: string | null;
  author: string | null;
  date: string;
  kind: "video" | "document" | "link";
  /** Sin permiso para verlo: solo título y descripción, con candado. */
  locked: boolean;
  embed: string | null;
  url: string | null;
  hasFile: boolean;
  /** Miniatura (videos de YouTube que sí puede ver). */
  thumb: string | null;
};

type Access = BrowserItem["access"];
// Cada público con su color del tema: abierto = leaf, Affiliates y miembros = sun, solo miembros = forest.
const TONE: Record<Access, { pill: string; cover: string; tab: string; dot: string }> = {
  public: { pill: "bg-leaf-400 text-forest-900", cover: "from-leaf-200 to-mint-200 text-forest-800", tab: "bg-leaf-400 text-forest-900 ring-leaf-400", dot: "bg-leaf-400" },
  affiliates: { pill: "bg-sun-300 text-forest-900", cover: "from-sun-300 to-sand-100 text-forest-900", tab: "bg-sun-300 text-forest-900 ring-sun-300", dot: "bg-sun-300" },
  members: { pill: "bg-forest-800 text-white", cover: "from-forest-700 to-forest-900 text-white", tab: "bg-forest-800 text-white ring-forest-800", dot: "bg-forest-800" },
};
const ACCESSES: Access[] = ["public", "affiliates", "members"];

type T = Dictionary["library"];

// La Biblioteca: buscador grande, pestañas por público (con colores), filtros por tipo, idioma y tema,
// marca "Nuevo" desde la última visita, candado en lo que no puede ver y videos que se ven dentro de la tarjeta.
// ?who=public|affiliates|members abre la pestaña de ese público (las direcciones viejas de la Biblioteca llegan así).
export default function LibraryBrowser({
  items, t, locale, signedIn, staff,
}: { items: BrowserItem[]; t: T; locale: string; signedIn: boolean; staff: boolean }) {
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [kind, setKind] = useState("");
  const [language, setLanguage] = useState("");
  const [who, setWho] = useState(() => {
    const w = params.get("who") ?? "";
    return ACCESSES.includes(w as Access) ? w : "";
  });
  const [playing, setPlaying] = useState<string | null>(null);
  // Visita anterior (en el servidor no se sabe: null). Al entrar se guarda la visita de hoy; lo publicado después de
  // la visita anterior queda marcado como "Nuevo" durante esta sesión.
  const since = useSyncExternalStore(noop, previousVisit, () => null);
  useEffect(() => markSeen(), []);

  const isNew = useMemo(() => {
    const newest = [...items].sort((a, b) => b.date.localeCompare(a.date));
    if (!since) return new Set<string>();
    if (since === "first") return new Set(newest.slice(0, FIRST_VISIT_NEW).map((i) => i.id));
    return new Set(newest.filter((i) => i.date > since).map((i) => i.id));
  }, [items, since]);

  const fmt = useMemo(() => new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" }), [locale]);
  const topicsInUse = useMemo(() => Object.keys(t.topics).filter((k) => items.some((i) => i.topics.includes(k))), [items, t.topics]);
  const languagesInUse = useMemo(() => Object.keys(t.languages).filter((k) => items.some((i) => i.language === k)), [items, t.languages]);
  const kindsInUse = useMemo(() => (["video", "document", "link"] as const).filter((k) => items.some((i) => i.kind === k)), [items]);

  const shown = items.filter((i) => {
    if (topic && !i.topics.includes(topic)) return false;
    if (kind && i.kind !== kind) return false;
    if (language && i.language !== language) return false;
    if (who && i.access !== who) return false;
    if (q) {
      const text = `${i.title} ${i.description} ${i.author ?? ""}`.toLowerCase();
      if (!q.toLowerCase().split(/\s+/).every((w) => text.includes(w))) return false;
    }
    return true;
  });

  if (!items.length) {
    return <p className="rounded-[2rem] bg-white/90 p-8 text-center text-ink/70 ring-1 ring-forest-800/5">{t.empty}</p>;
  }

  const counts = Object.fromEntries(ACCESSES.map((a) => [a, items.filter((i) => i.access === a).length])) as Record<Access, number>;
  const select = "rounded-full border border-forest-800/15 bg-white px-4 py-2.5 text-sm text-forest-900";
  const signIn = `/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/library`)}`;
  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] bg-white/95 p-5 shadow-sm ring-1 ring-forest-800/5 backdrop-blur md:p-6">
        {/* Buscador grande */}
        <label className="relative block">
          <span className="sr-only">{t.search}</span>
          <svg aria-hidden className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-forest-600" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search}
            className="w-full rounded-full border border-forest-800/15 bg-sand-50 py-4 pl-14 pr-5 text-lg text-forest-900 placeholder:text-ink/40 focus:border-forest-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf-400/50" />
        </label>

        {/* Pestañas por público, con color y cuántos hay */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4" role="tablist" aria-label={t.whoFilter}>
          {(["", ...ACCESSES] as const).map((a) => {
            const active = who === a;
            const n = a ? counts[a] : items.length;
            return (
              <button key={a || "all"} type="button" role="tab" aria-selected={active} onClick={() => setWho(a)}
                className={`flex items-start gap-2 rounded-2xl p-3 text-left ring-1 sm:gap-3 sm:p-4 transition ${active ? (a ? `${TONE[a].tab} shadow-md` : "bg-forest-900 text-white ring-forest-900 shadow-md") : "bg-white text-forest-900 ring-forest-800/10 hover:ring-forest-800/30"}`}>
                <span aria-hidden className={`mt-0.5 hidden h-8 w-8 shrink-0 sm:flex items-center justify-center rounded-full ${active ? "bg-white/25" : a ? TONE[a].pill : "bg-sand-100 text-forest-800"}`}>
                  {a === "" ? <Grid /> : a === "public" ? <Globe /> : <Lock size={14} />}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold sm:text-base">{a ? t.access[a] : t.allMaterial}<span className={`text-sm font-normal ${active ? "opacity-80" : "text-ink/50"}`}>{n}</span></span>
                  <span className={`mt-0.5 hidden text-xs leading-snug sm:block ${active ? "opacity-85" : "text-ink/60"}`}>{a ? t.accessHint[a] : t.allHint}</span>
                </span>
              </button>
            );
          })}
        </div>

        {(kindsInUse.length > 1 || languagesInUse.length > 1 || topicsInUse.length > 0) && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-forest-800/10 pt-5">
            {kindsInUse.length > 1 && (
              <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label={t.type} className={select}>
                <option value="">{t.type}: {t.all}</option>
                {kindsInUse.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}
              </select>
            )}
            {languagesInUse.length > 1 && (
              <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label={t.language} className={select}>
                <option value="">{t.language}: {t.all}</option>
                {languagesInUse.map((k) => <option key={k} value={k}>{t.languages[k as keyof T["languages"]]}</option>)}
              </select>
            )}
            {topicsInUse.length > 0 && ["", ...topicsInUse].map((k) => (
              <button key={k || "all"} type="button" onClick={() => setTopic(k)} aria-pressed={topic === k}
                className={`rounded-full px-3.5 py-2 text-sm transition ${topic === k ? "bg-forest-800 text-white" : "bg-sand-100 text-forest-800 hover:bg-forest-800/10"}`}>
                {k ? t.topics[k as keyof T["topics"]] : `${t.topic}: ${t.all}`}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-sm text-ink/70">
        <p>{t.results.replace("{n}", String(shown.length))}</p>
        {staff && <p className="rounded-full bg-mint-200 px-3 py-1 text-forest-900">{t.staffNote}</p>}
      </div>

      {shown.length === 0 && <p className="rounded-[2rem] bg-white/90 p-8 text-center text-ink/70">{t.noResults}</p>}

      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((i) => {
          const fresh = isNew.has(i.id);
          const isPlaying = playing === i.id;
          const tone = TONE[i.access];
          return (
            <li key={i.id} className={`group flex flex-col overflow-hidden rounded-[2rem] bg-white shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-lg ${fresh ? "ring-2 ring-sun-300" : "ring-forest-800/10"} ${isPlaying ? "sm:col-span-2 lg:col-span-3" : ""}`}>
              {/* Portada: video, miniatura o color del público con el ícono del tipo; candado grande si no lo puede ver */}
              {isPlaying && !i.locked ? (
                <div className="aspect-video w-full bg-forest-950">
                  {i.embed ? (
                    <iframe src={`${i.embed}?autoplay=1`} title={i.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full" />
                  ) : (
                    <video src={`/api/library/${i.id}`} controls autoPlay className="h-full w-full" />
                  )}
                </div>
              ) : (
                <div className={`relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-gradient-to-br ${tone.cover}`}>
                  {i.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.thumb} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <span aria-hidden className="opacity-70"><KindIcon kind={i.kind} size={56} /></span>
                  )}
                  {i.locked && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-forest-950/55 text-white backdrop-blur-[2px]">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30"><Lock size={26} /></span>
                      <span className="text-sm font-semibold">{t.locked.replace("{who}", t.access[i.access].toLowerCase())}</span>
                    </div>
                  )}
                  {!i.locked && i.kind === "video" && (
                    <button type="button" onClick={() => setPlaying(i.id)} aria-label={`${t.watch}: ${i.title}`}
                      className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-forest-900 shadow-lg transition group-hover:scale-110"><Play size={26} /></span>
                    </button>
                  )}
                  <span className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-sm ${tone.pill}`}>
                    {i.access === "public" ? <Globe size={12} /> : <Lock size={12} />}{t.access[i.access]}
                  </span>
                  {fresh && (
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-sun-300 px-3 py-1 text-xs font-bold uppercase tracking-wider text-forest-900 shadow-sm">
                      <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-forest-900" />{t.new}
                    </span>
                  )}
                </div>
              )}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink/55">
                  <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-forest-700"><KindIcon kind={i.kind} />{t.kinds[i.kind]}</span>
                  <span aria-hidden>·</span><span>{fmt.format(new Date(i.date))}</span>
                  {i.language && t.languages[i.language as keyof T["languages"]] && (<><span aria-hidden>·</span><span>{t.languages[i.language as keyof T["languages"]]}</span></>)}
                </div>
                <h3 className="mt-2 font-serif text-xl leading-snug text-forest-800">{i.title}</h3>
                {i.author && <p className="mt-1 text-sm text-ink/60">{t.by} {i.author}</p>}
                {i.description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink/75">{i.description}</p>}
                {i.topics.length > 0 && (
                  <p className="mt-3 flex flex-wrap gap-1.5">
                    {i.topics.map((k) => (
                      <button key={k} type="button" onClick={() => setTopic(k)} className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs text-forest-800 hover:bg-forest-800/10">{t.topics[k as keyof T["topics"]] ?? k}</button>
                    ))}
                  </p>
                )}
                <div className="mt-auto pt-5">
                  {i.locked ? (
                    signedIn
                      ? <p className="text-sm text-ink/60">{t.lockedSigned}</p>
                      : <Link href={signIn} className="inline-flex items-center gap-2 rounded-full bg-forest-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-700"><Lock />{t.lockedCta}</Link>
                  ) : i.kind === "video" ? (
                    <button type="button" onClick={() => setPlaying(isPlaying ? null : i.id)}
                      className="inline-flex items-center gap-2 rounded-full bg-forest-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-700">
                      {isPlaying ? t.close : <><Play />{t.watch}</>}
                    </button>
                  ) : i.hasFile ? (
                    <a href={`/api/library/${i.id}`} target="_blank" rel="noopener" className="inline-flex rounded-full bg-forest-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-700">{t.open} →</a>
                  ) : i.url ? (
                    <a href={i.url} target="_blank" rel="noopener" className="inline-flex rounded-full bg-forest-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-700">{t.visit} ↗</a>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const noop = () => () => {};

const Lock = ({ size = 12 }: { size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
);
const Play = ({ size = 14 }: { size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
);
const Globe = ({ size = 14 }: { size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
);
const Grid = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>
);
function KindIcon({ kind, size = 12 }: { kind: BrowserItem["kind"]; size?: number }) {
  if (kind === "video") return <Play size={size} />;
  if (kind === "document") return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></svg>;
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>;
}
