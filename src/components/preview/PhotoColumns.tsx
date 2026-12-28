import Image from "next/image";
import type { GalleryPhoto } from "@/sanity/gallery";

// Fotos en columnas que suben y bajan despacio, cada una a su ritmo (se detienen al pasar el cursor).
export default function PhotoColumns({ photos, alt }: { photos: GalleryPhoto[]; alt: string }) {
  const cols = 4;
  const lists = Array.from({ length: cols }, (_, c) => photos.filter((_, i) => i % cols === c));
  return (
    <div className="relative h-[560px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)] md:h-[680px]">
      <div className="grid h-full grid-cols-2 gap-4 md:grid-cols-4">
        {lists.map((list, c) => (
          <div key={c} className={`group ${c >= 2 ? "hidden md:block" : ""}`}>
            <ul className="photo-column flex flex-col gap-4 group-hover:[animation-play-state:paused]"
              style={{ animationDuration: `${55 + c * 12}s`, animationDirection: c % 2 ? "reverse" : "normal" }}>
              {[...list, ...list].map((p, i) => (
                <li key={`${p.id}-${i}`} className="relative overflow-hidden rounded-2xl bg-sand-100" style={{ aspectRatio: `${p.width} / ${p.height}` }} aria-hidden={i >= list.length || undefined}>
                  <Image src={p.medium} alt={p.label || alt} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" placeholder={p.blur ? "blur" : "empty"} blurDataURL={p.blur} />
                  {p.countryName && <span className="absolute bottom-2 left-2 rounded-full bg-forest-950/60 px-2.5 py-0.5 text-xs text-white backdrop-blur">{p.countryName}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
