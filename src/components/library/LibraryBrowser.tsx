"use client";

import Link from "next/link";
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
};

type T = Dictionary["library"];

// Lista de la Biblioteca con filtros (texto, tema, tipo, idioma, público), marca "Nuevo" desde la última visita
// y videos que se ven dentro de la tarjeta.
export default function LibraryBrowser({
  items, t, locale, signedIn, showWho,
}: { items: BrowserItem[]; t: T; locale: string; signedIn: boolean; showWho: boolean }) {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [kind, setKind] = useState("");
  const [language, setLanguage] = useState("");
  const [who, setWho] = useState("");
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

  const select = "rounded-full border border-forest-800/15 bg-white px-4 py-2 text-sm text-forest-900";
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 rounded-[2rem] bg-white/90 p-4 ring-1 ring-forest-800/5 backdrop-blur">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search}
          className="min-w-0 flex-1 basis-56 rounded-full border border-forest-800/15 bg-white px-4 py-2 text-sm" />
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
        {showWho && (
          <select value={who} onChange={(e) => setWho(e.target.value)} aria-label={t.whoFilter} className={select}>
            <option value="">{t.whoFilter}: {t.all}</option>
            {(["public", "affiliates", "members"] as const).map((k) => <option key={k} value={k}>{t.access[k]}</option>)}
          </select>
        )}
      </div>

      {topicsInUse.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.topic}>
          {["", ...topicsInUse].map((k) => (
            <button key={k || "all"} type="button" onClick={() => setTopic(k)} aria-pressed={topic === k}
              className={`rounded-full px-3.5 py-1.5 text-sm transition ${topic === k ? "bg-forest-800 text-white" : "bg-white/90 text-forest-800 ring-1 ring-forest-800/15 hover:bg-white"}`}>
              {k ? t.topics[k as keyof T["topics"]] : t.all}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 && <p className="rounded-[2rem] bg-white/90 p-8 text-center text-ink/70">{t.noResults}</p>}

      <ul className="grid gap-5 md:grid-cols-2">
        {shown.map((i) => {
          const fresh = isNew.has(i.id);
          const isPlaying = playing === i.id;
          return (
            <li key={i.id} className={`flex flex-col overflow-hidden rounded-[2rem] bg-white/95 shadow-sm ring-1 backdrop-blur transition ${fresh ? "ring-2 ring-sun-300" : "ring-forest-800/10"} ${isPlaying ? "md:col-span-2" : ""}`}>
              {isPlaying && !i.locked && (
                <div className="aspect-video w-full bg-forest-950">
                  {i.embed ? (
                    <iframe src={`${i.embed}?autoplay=1`} title={i.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full" />
                  ) : (
                    <video src={`/api/library/${i.id}`} controls autoPlay className="h-full w-full" />
                  )}
                </div>
              )}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                  {fresh && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-sun-300 px-2.5 py-1 text-forest-900">
                      <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-forest-900" />{t.new}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-200 px-2.5 py-1 text-forest-800">
                    <KindIcon kind={i.kind} />{t.kinds[i.kind]}
                  </span>
                  {i.access !== "public" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest-800 px-2.5 py-1 text-white">
                      <Lock />{t.access[i.access]}
                    </span>
                  )}
                  <span className="font-normal normal-case tracking-normal text-ink/50">{fmt.format(new Date(i.date))}</span>
                </div>
                <h3 className="mt-3 font-serif text-xl leading-snug text-forest-800">{i.title}</h3>
                {i.author && <p className="mt-1 text-sm text-ink/60">{t.by} {i.author}</p>}
                {i.description && <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-ink/75">{i.description}</p>}
                {i.topics.length > 0 && (
                  <p className="mt-3 flex flex-wrap gap-1.5">
                    {i.topics.map((k) => (
                      <span key={k} className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs text-forest-800">{t.topics[k as keyof T["topics"]] ?? k}</span>
                    ))}
                  </p>
                )}
                <div className="mt-auto pt-5">
                  {i.locked ? (
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-forest-800">
                      <span className="inline-flex items-center gap-1.5 font-semibold"><Lock />{t.locked.replace("{who}", t.access[i.access].toLowerCase())}</span>
                      {signedIn
                        ? <span className="text-ink/60">{t.lockedSigned}</span>
                        : <Link href={`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/library`)}`} className="font-semibold text-forest-600 underline underline-offset-4 hover:text-forest-800">{t.lockedCta} →</Link>}
                    </p>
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

const Lock = () => (
  <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
);
const Play = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
);
function KindIcon({ kind }: { kind: BrowserItem["kind"] }) {
  if (kind === "video") return <Play />;
  if (kind === "document") return <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></svg>;
  return <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>;
}
