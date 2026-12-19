"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { GalleryPhoto } from "@/sanity/gallery";

type Texts = {
  all: string; allCountries: string; tags: Record<string, string>; count: string; noMatch: string;
  close: string; prev: string; next: string; open: string; photo: string; credit: string;
};

// Galería con filtros (etiqueta y país) y vista ampliada (flechas del teclado y Esc).
export default function GalleryGrid({ photos, t }: { photos: GalleryPhoto[]; t: Texts }) {
  const [tag, setTag] = useState<string | null>(null);
  const [country, setCountry] = useState<string>("");
  const [open, setOpen] = useState<number | null>(null);

  const tags = useMemo(() => Object.keys(t.tags).filter((k) => photos.some((p) => p.tags.includes(k))), [photos, t.tags]);
  const countries = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of photos) if (p.country && p.countryName) m.set(p.country, p.countryName);
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [photos]);
  const shown = useMemo(
    () => photos.filter((p) => (!tag || p.tags.includes(tag)) && (!country || p.country === country)),
    [photos, tag, country],
  );

  const move = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + shown.length) % shown.length)), [shown.length]);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, move]);

  const chip = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-medium transition ${active ? "bg-forest-800 text-white" : "bg-sand-100 text-forest-800 hover:bg-mint-200"}`;
  const current = open !== null ? shown[open] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={chip(tag === null)} onClick={() => setTag(null)} aria-pressed={tag === null}>{t.all}</button>
        {tags.map((k) => (
          <button key={k} type="button" className={chip(tag === k)} onClick={() => setTag(k)} aria-pressed={tag === k}>{t.tags[k]}</button>
        ))}
        {countries.length > 1 && (
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            aria-label={t.allCountries}
            className="ml-auto rounded-full border border-forest-800/20 bg-white px-4 py-1.5 text-sm text-forest-800"
          >
            <option value="">{t.allCountries}</option>
            {countries.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        )}
      </div>
      <p className="mt-4 text-sm text-ink/60">{t.count.replace("{n}", String(shown.length))}</p>

      {shown.length === 0 ? (
        <p className="mt-6 text-ink/70">{t.noMatch}</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {shown.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpen(i)}
                className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-sand-100"
                aria-label={`${t.open}: ${p.label || t.photo}`}
              >
                <Image
                  src={p.thumb}
                  alt={p.label || t.photo}
                  fill
                  sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw"
                  placeholder={p.blur ? "blur" : "empty"}
                  blurDataURL={p.blur}
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                {p.label && (
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest-950/80 to-transparent px-3 pb-2 pt-8 text-left text-xs font-medium text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                    {p.label}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.label || t.photo}
          className="fixed inset-0 z-50 flex flex-col bg-forest-950/95"
          onClick={() => setOpen(null)}
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <p className="text-sm">
              {current.label}
              {current.credit && <span className="ml-2 text-white/60">{t.credit} {current.credit}</span>}
            </p>
            <button type="button" onClick={() => setOpen(null)} className="rounded-full px-3 py-1 text-2xl leading-none hover:bg-white/10" aria-label={t.close} autoFocus>
              ×
            </button>
          </div>
          <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
            <Image src={current.large} alt={current.label || t.photo} fill sizes="100vw" unoptimized className="object-contain" />
            {shown.length > 1 && (
              <>
                <button type="button" onClick={() => move(-1)} aria-label={t.prev} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20">‹</button>
                <button type="button" onClick={() => move(1)} aria-label={t.next} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20">›</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
