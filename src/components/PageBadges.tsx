import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { SitePage } from "@/content/site-map";
import { FormIcon, LockIcon } from "./Icons";

// Etiquetas pequeñas de una página: restringida, formulario, actualización automática.
export default function PageBadges({ page, dict, dark = false }: { page: SitePage; dict: Dictionary; dark?: boolean }) {
  const base = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium";
  return (
    <div className="flex flex-wrap gap-2">
      {page.access && (
        <span className={`${base} ${dark ? "bg-sun-300 text-forest-900" : "bg-sun-300/60 text-forest-900"}`}>
          <LockIcon /> {dict.access[page.access]}
        </span>
      )}
      {page.form && (
        <span className={`${base} ${dark ? "bg-white/10 text-white" : "bg-mint-200 text-forest-800"}`}>
          <FormIcon /> {dict.access.form}
        </span>
      )}
      {page.auto && (
        <span className={`${base} ${dark ? "bg-leaf-400/15 text-leaf-200" : "bg-leaf-200/60 text-forest-800"}`}>
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-leaf-500" /> {dict.page.autoBadge}
        </span>
      )}
    </div>
  );
}
