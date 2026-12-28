"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Programas contados como historia: la foto se queda fija a la izquierda y cambia según el texto que se lee.
export type Step = { href: string; image: string; title: string; summary: string };

export default function StickySteps({ steps, more }: { steps: Step[]; more: string }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
    }, { rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <div className="sticky top-36 aspect-[4/5] overflow-hidden rounded-[2rem]">
          {steps.map((s, i) => (
            <Image key={s.href} src={s.image} alt="" fill sizes="50vw" className={`object-cover transition duration-1000 ${i === active ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950/40 to-transparent" />
          <p className="absolute bottom-6 left-6 font-serif text-6xl text-white/90">0{active + 1}</p>
        </div>
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={s.href} data-i={i} ref={(el) => { refs.current[i] = el; }} className="flex min-h-[55vh] flex-col justify-center py-10 lg:min-h-[70vh]">
            <div className="relative mb-6 aspect-[4/3] overflow-hidden rounded-3xl lg:hidden">
              <Image src={s.image} alt="" fill sizes="100vw" className="object-cover" />
            </div>
            <p className={`font-serif text-xl transition-colors ${i === active ? "text-forest-600" : "text-ink/30"}`}>0{i + 1}</p>
            <h3 className={`mt-2 font-serif text-4xl leading-tight transition-colors md:text-5xl ${i === active ? "text-forest-800" : "text-forest-800/40"}`}>{s.title}</h3>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink/75">{s.summary}</p>
            <Link href={s.href} className="group mt-6 inline-flex items-center gap-2 font-semibold text-forest-600 hover:text-forest-800">
              {more} <span className="transition group-hover:translate-x-1">→</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
