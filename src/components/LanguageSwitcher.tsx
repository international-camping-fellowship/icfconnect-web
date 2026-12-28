"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { locales, localeNames, type Locale } from "@/i18n/config";

// Cambia de idioma conservando la página en la que está la persona:
// /es/membership/join  ->  /ru/membership/join
// En páginas con dirección variable (p. ej. la ficha de un miembro) la ruta solo se conoce al visitarla: mientras tanto
// se muestran los mismos botones apuntando a la portada de cada idioma (Suspense).
export default function LanguageSwitcher(props: { current: Locale; label: string }) {
  return (
    <Suspense fallback={<Links {...props} rest="" />}>
      <WithPath {...props} />
    </Suspense>
  );
}

function WithPath(props: { current: Locale; label: string }) {
  const rest = usePathname().split("/").slice(2).join("/");
  return <Links {...props} rest={rest} />;
}

function Links({ current, label, rest }: { current: Locale; label: string; rest: string }) {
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
