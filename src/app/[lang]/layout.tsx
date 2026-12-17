import type { Metadata } from "next";
import { locales } from "@/i18n/config";
import { isProductionSite } from "@/site";
import { getDictionary, getLocale } from "./dictionaries";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return {
    title: dict.site.name,
    description: dict.site.tagline,
    // Fuera de producción, pedir a los buscadores que no indexen ni sigan enlaces.
    robots: isProductionSite ? undefined : { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <html lang={await getLocale()} className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
