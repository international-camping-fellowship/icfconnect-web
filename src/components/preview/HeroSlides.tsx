"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

// Fotos de portada que se van cambiando con un acercamiento lento (propuesta A).
export default function HeroSlides({ images, every = 7000 }: { images: string[]; every?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (images.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % images.length), every);
    return () => window.clearInterval(id);
  }, [images.length, every]);
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {images.map((src, j) => (
        <div key={src} className={`absolute inset-0 transition-opacity duration-[1600ms] ${j === i ? "opacity-100" : "opacity-0"}`}>
          <Image key={j === i ? `${src}-on` : src} src={src} alt="" fill preload={j === 0} sizes="100vw"
            className={`object-cover ${j === i ? "kenburns" : ""}`} />
        </div>
      ))}
    </div>
  );
}
