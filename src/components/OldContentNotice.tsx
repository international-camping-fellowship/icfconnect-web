import type { Dictionary } from "@/app/[lang]/dictionaries";
import { OLD_SITE } from "@/content/site-map";

// Aviso temporal: mientras se migra el contenido, enlaza a las páginas del sitio actual.
export default function OldContentNotice({ dict, oldUrls }: { dict: Dictionary; oldUrls: string[] }) {
  if (oldUrls.length === 0) return null;
  return (
    <aside className="rounded-2xl border border-forest-800/15 bg-white p-6">
      <p className="font-semibold text-forest-800">{dict.page.inProgressTitle}</p>
      <p className="mt-1 text-sm text-ink/70">{dict.page.inProgressBody}</p>
      <ul className="mt-4 space-y-1.5 text-sm">
        {oldUrls.map((url) => (
          <li key={url}>
            <a href={`${OLD_SITE}${url}`} className="break-all text-forest-600 underline underline-offset-4 hover:text-forest-800" rel="noopener">
              icfconnect.net{url}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
