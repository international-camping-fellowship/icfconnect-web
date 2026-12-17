import Link from "next/link";
import { locales, localeNames } from "@/i18n/config";
import { getDictionary, getLocale } from "./dictionaries";

export default async function LanguageSwitcher() {
  const [current, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <nav aria-label={dict.nav.language} className="flex gap-3 text-sm">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}`}
          hrefLang={locale}
          aria-current={locale === current ? "page" : undefined}
          className={
            locale === current
              ? "font-semibold underline underline-offset-4"
              : "opacity-70 hover:opacity-100"
          }
        >
          {localeNames[locale]}
        </Link>
      ))}
    </nav>
  );
}
