"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { GalleryPhoto } from "@/sanity/gallery";

// Una foto grande a la vez, con acercamiento lento, texto y miniaturas para elegir.
export default function PhotoSlideshow({ photos, alt, prev, next }: { photos: GalleryPhoto[]; alt: string; prev: string; next: string }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const n = photos.length;
  useEffect(() => {
    if (hold || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setI((x) => (x + 1) % n), 6000);
    return () => window.clearTimeout(id);
  }, [i, hold, n]);
  const p = photos[i];
  if (!p) return null;
  return (
    <div onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-forest-950 md:aspect-[21/9]">
        {photos.map((ph, j) => (
          <div key={ph.id} className={`absolute inset-0 transition-opacity duration-1000 ${j === i ? "opacity-100" : "opacity-0"}`} aria-hidden={j !== i}>
            {(j === i || j === (i + 1) % n) && (
              <Image key={j === i ? `${ph.id}-on` : ph.id} src={ph.large} alt={ph.label || alt} fill sizes="100vw" className={`object-cover ${j === i ? "kenburns" : ""}`} />
            )}
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-forest-950/85 to-transparent p-6 pt-24 text-white md:p-10">
          <div aria-live="polite">
            {p.label && <p className="font-serif text-2xl md:text-3xl">{p.label}</p>}
            {p.countryName && p.countryName !== p.label && <p className="mt-1 text-white/75">{p.countryName}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => setI((i - 1 + n) % n)} aria-label={prev} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur hover:bg-white/30">←</button>
            <button type="button" onClick={() => setI((i + 1) % n)} aria-label={next} className="flex h-11 w-11 items-center justify-center rounded-full bg-leaf-400 text-forest-900 hover:bg-sun-300">→</button>
          </div>
        </div>
      </div>
      <ul className="mt-4 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
        {photos.map((ph, j) => (
          <li key={ph.id} className="shrink-0">
            <button type="button" onClick={() => setI(j)} aria-label={ph.label || alt} aria-current={j === i || undefined}
              className={`relative block h-16 w-24 overflow-hidden rounded-xl transition ${j === i ? "ring-4 ring-leaf-400" : "opacity-60 hover:opacity-100"}`}>
              <Image src={ph.thumb} alt="" fill sizes="96px" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
