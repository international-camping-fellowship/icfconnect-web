import type { Dictionary } from "@/app/[lang]/dictionaries";

// Aviso mientras el equipo editorial escribe el contenido de una página en el panel (Sanity).
// Ya no enlaza al sitio viejo: el sitio nuevo no depende de él (decidido por Pablo, 22/12/2026).
export default function OldContentNotice({ dict }: { dict: Dictionary }) {
  return (
    <aside className="rounded-2xl border border-forest-800/15 bg-white p-6">
      <p className="font-semibold text-forest-800">{dict.page.inProgressTitle}</p>
      <p className="mt-1 text-sm text-ink/70">{dict.page.inProgressBody}</p>
    </aside>
  );
}
