"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { countNew, fetchLatest, lastSeen, type Latest } from "./seen";

type Texts = { toastFirst: string; toastNew: string; toastOne: string; toastCta: string; dismiss: string; new: string };

// Tarjeta que aparece abajo, una vez por sesión, cuando hay material nuevo en la Biblioteca desde la última visita
// (o siempre en la primera visita, para invitar a conocerla). No sale dentro de la Biblioteca.
export default function LibraryToast({ locale, t }: { locale: string; t: Texts }) {
  const [state, setState] = useState<{ n: number | "first"; items: Latest[] } | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (window.location.pathname.includes("/library")) return;
    try {
      if (window.sessionStorage.getItem("icf-library-toast")) return;
    } catch {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    fetchLatest(locale).then((items) => {
      const n = countNew(items, lastSeen());
      if (!n) return;
      const fresh = n === "first" ? items.slice(0, 2) : items.slice(0, Math.min(n, 2));
      setState({ n, items: fresh });
      timer = setTimeout(() => setOpen(true), 2500);
    });
    return () => clearTimeout(timer);
  }, [locale]);

  const close = () => {
    setOpen(false);
    try {
      window.sessionStorage.setItem("icf-library-toast", "1");
    } catch {
      /* sin almacenamiento */
    }
  };
  if (!state || !open) return null;
  const title = state.n === "first" ? t.toastFirst : state.n === 1 ? t.toastOne : t.toastNew.replace("{n}", String(state.n));
  return (
    <aside role="status" className="fixed bottom-4 left-4 right-4 z-50 overflow-hidden rounded-3xl bg-forest-800 p-5 text-white shadow-2xl shadow-forest-950/40 sm:right-auto sm:w-96 motion-safe:animate-[toast-in_0.5s_ease-out]">
      <button type="button" onClick={close} aria-label={t.dismiss} className="absolute right-3 top-3 rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white">
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <p className="flex items-center gap-2 pr-6 text-sm font-semibold text-sun-300">
        <span className="relative flex h-2.5 w-2.5"><span className="absolute inset-0 animate-ping rounded-full bg-sun-300" /><span className="relative h-2.5 w-2.5 rounded-full bg-sun-300" /></span>
        {title}
      </p>
      <ul className="mt-3 space-y-1.5">
        {state.items.map((i) => (
          <li key={i.id} className="line-clamp-1 font-serif text-lg leading-snug">{i.title}</li>
        ))}
      </ul>
      <Link href={`/${locale}/library`} onClick={close} className="mt-4 inline-block rounded-full bg-leaf-400 px-5 py-2 text-sm font-semibold text-forest-900 hover:bg-leaf-200">
        {t.toastCta} →
      </Link>
    </aside>
  );
}
