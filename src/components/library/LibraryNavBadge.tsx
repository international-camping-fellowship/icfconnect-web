"use client";

import { useEffect, useState } from "react";
import { SEEN_EVENT, countNew, fetchLatest, lastSeen } from "./seen";

// Globo junto a "Biblioteca" en el menú: "Nuevo" en la primera visita, o cuántos materiales hay desde la última.
export default function LibraryNavBadge({ locale, label }: { locale: string; label: string }) {
  const [n, setN] = useState<number | "first">(0);
  useEffect(() => {
    let alive = true;
    const update = () => fetchLatest(locale).then((items) => alive && setN(countNew(items, lastSeen())));
    update();
    window.addEventListener(SEEN_EVENT, update);
    return () => {
      alive = false;
      window.removeEventListener(SEEN_EVENT, update);
    };
  }, [locale]);
  if (!n) return null;
  return (
    <span className="relative ml-1 inline-flex items-center rounded-full bg-sun-300 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-forest-900">
      <span aria-hidden className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-ping rounded-full bg-sun-300" />
      {n === "first" ? label : `+${n}`}
    </span>
  );
}
