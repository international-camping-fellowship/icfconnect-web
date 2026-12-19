import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import OldContentNotice from "@/components/OldContentNotice";
import RichText from "@/components/RichText";
import { getCmsPage } from "@/sanity/pages";
import { localize } from "@/sanity/localize";

// Contenido de una página escrito en el panel (Páginas → "Dónde va" = path).
// Si todavía no existe, muestra el aviso "se está renovando" con enlaces al sitio viejo.
export default async function CmsContent({ path, oldUrls, locale, dict }: { path: string; oldUrls: string[]; locale: Locale; dict: Dictionary }) {
  const page = await getCmsPage(path);
  const content = localize(page?.body, locale);
  if (!content.value?.length) return <div className="max-w-3xl"><OldContentNotice dict={dict} oldUrls={oldUrls} /></div>;
  return (
    <div className="max-w-3xl">
      {content.fallback && (
        <p className="mb-6 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">
          {locale === "en" ? dict.page.notTranslated : dict.page.notTranslatedTo}
        </p>
      )}
      <div lang={content.lang} className="text-lg text-ink/85 [&>*:first-child]:mt-0">
        <RichText value={content.value} />
      </div>
    </div>
  );
}
