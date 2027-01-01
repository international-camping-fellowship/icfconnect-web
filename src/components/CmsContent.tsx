import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import OldContentNotice from "@/components/OldContentNotice";
import RichText from "@/components/RichText";
import { getCmsPage } from "@/sanity/pages";
import { localize } from "@/sanity/localize";

// Contenido de una página escrito en el panel (Páginas → "Dónde va" = path).
// Si todavía no existe, muestra el aviso "se está renovando".
/** `optional`: si el panel todavía no tiene texto para esta página, no se muestra nada (en vez del aviso de migración). */
export default async function CmsContent({ path, locale, dict, optional }: { path: string; locale: Locale; dict: Dictionary; optional?: boolean }) {
  const page = await getCmsPage(path);
  const content = localize(page?.body, locale);
  if (!content.value?.length) return optional ? null : <div className="max-w-3xl"><OldContentNotice dict={dict} /></div>;
  return (
    <div className="max-w-3xl">
      {content.fallback && (
        <p className="mb-6 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">
          {locale === "en" ? dict.page.notTranslated : dict.page.notTranslatedTo}
        </p>
      )}
      <div lang={content.lang} className="text-lg text-ink/85 [overflow-wrap:anywhere] [&>*:first-child]:mt-0">
        <RichText value={content.value} locale={locale} />
      </div>
    </div>
  );
}
