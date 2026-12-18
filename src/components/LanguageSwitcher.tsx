"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, localeNames, type Locale } from "@/i18n/config";

// Cambia de idioma conservando la página en la que está la persona:
// /es/membership/join  ->  /ru/membership/join
export default function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  const pathname = usePathname();
  const rest = pathname.split("/").slice(2).join("/");

  return (
    <nav aria-label={label} className="flex items-center gap-1 text-sm">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}${rest ? `/${rest}` : ""}`}
          hrefLang={locale}
          lang={locale}
          aria-current={locale === current ? "page" : undefined}
          className={
            "rounded-full px-2.5 py-1 transition-colors " +
            (locale === current
              ? "bg-forest-800 text-white"
              : "text-forest-800 hover:bg-forest-800/10")
          }
        >
          {localeNames[locale]}
        </Link>
      ))}
    </nav>
  );
}
