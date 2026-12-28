"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { GalleryPhoto } from "@/sanity/gallery";

// Tira de fotos grandes que avanza sola (y con flechas o deslizando con el dedo).
export default function PhotoFilmstrip({ photos, alt, prev, next }: { photos: GalleryPhoto[]; alt: string; prev: string; next: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const paused = useRef(false);
  const step = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector("li");
    const w = card ? card.getBoundingClientRect().width + 16 : el.clientWidth * 0.8;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    if (dir > 0 && atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: dir * w, behavior: "smooth" });
  };
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => { if (!paused.current) step(1); }, 4500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="relative" onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)} onBlur={() => (paused.current = false)}>
      <ul ref={ref} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none]" onTouchStart={() => (paused.current = true)}>
        {photos.map((p) => (
          <li key={p.id} className="relative h-[340px] shrink-0 snap-start overflow-hidden rounded-3xl bg-sand-100 md:h-[460px]"
            style={{ aspectRatio: `${Math.min(1.6, Math.max(0.7, p.width / p.height))}` }}>
            <Image src={p.medium} alt={p.label || alt} fill sizes="(min-width: 768px) 50vw, 90vw" className="object-cover" placeholder={p.blur ? "blur" : "empty"} blurDataURL={p.blur} />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest-950/80 to-transparent p-5 pt-16 text-white">
              {p.label && <p className="font-serif text-lg leading-snug">{p.label}</p>}
              {p.countryName && p.countryName !== p.label && <p className="text-sm text-white/75">{p.countryName}</p>}
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={() => step(-1)} aria-label={prev} className="flex h-12 w-12 items-center justify-center rounded-full border border-forest-800/20 text-forest-800 hover:bg-forest-800 hover:text-white">←</button>
        <button type="button" onClick={() => step(1)} aria-label={next} className="flex h-12 w-12 items-center justify-center rounded-full bg-forest-800 text-white hover:bg-forest-700">→</button>
      </div>
    </div>
  );
}
