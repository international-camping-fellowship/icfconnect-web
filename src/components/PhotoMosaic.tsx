"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { GalleryPhoto } from "@/sanity/gallery";

const TILES = 6;
const EVERY_MS = 4000;

// Fotos que rotan: muestra 6 fotos de la galería y cambia una cada pocos segundos.
// Al cargar se ve siempre el mismo orden (para que el servidor y el navegador coincidan); luego se mezcla.
// Si la persona pidió menos movimiento en su sistema, no cambian solas.
export default function PhotoMosaic({ photos, alt }: { photos: GalleryPhoto[]; alt: string }) {
  const [order, setOrder] = useState(() => photos.map((_, i) => i));
  const [fading, setFading] = useState<number | null>(null);

  useEffect(() => {
    if (photos.length <= TILES) return;
    const shuffled = photos.map((_, i) => i).sort(() => Math.random() - 0.5);
    const start = window.setTimeout(() => setOrder(shuffled), 0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => window.clearTimeout(start);
    let next = TILES;
    const id = window.setInterval(() => {
      const tile = Math.floor(Math.random() * TILES);
      setFading(tile);
      window.setTimeout(() => {
        setOrder((o) => {
          const copy = [...o];
          const incoming = TILES + (next++ % (copy.length - TILES));
          [copy[tile], copy[incoming]] = [copy[incoming], copy[tile]];
          return copy;
        });
        setFading(null);
      }, 500);
    }, EVERY_MS);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(id);
    };
  }, [photos]);

  const visible = order.slice(0, TILES).map((i) => photos[i]).filter(Boolean);
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {visible.map((p, tile) => (
        <li key={tile} className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand-100 ${tile === 0 ? "md:col-span-2 md:row-span-2 md:aspect-auto" : ""}`}>
          <Image
            src={tile === 0 ? p.medium : p.thumb}
            alt={p.label || alt}
            fill
            sizes={tile === 0 ? "(min-width: 768px) 66vw, 50vw" : "(min-width: 768px) 33vw, 50vw"}
            placeholder={p.blur ? "blur" : "empty"}
            blurDataURL={p.blur}
            className={`object-cover transition-opacity duration-500 ${fading === tile ? "opacity-0" : "opacity-100"}`}
          />
          {p.label && (
            <span className="absolute bottom-2 left-2 rounded-full bg-forest-950/60 px-3 py-1 text-xs font-medium text-white">{p.label}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
