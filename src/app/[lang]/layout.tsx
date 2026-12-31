import type { Metadata } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import { locales } from "@/i18n/config";
import { isProductionSite } from "@/site";
import Header from "@/components/Header";
import LibraryToast from "@/components/library/LibraryToast";
import Footer from "@/components/Footer";
import PreviewBanner from "@/components/PreviewBanner";
import { getDictionary, getLocale } from "./dictionaries";
import "../globals.css";

// Tipografías: serif para títulos (como el logo) y sans para el texto.
// Ambas incluyen alfabeto cirílico (ruso). El chino usa las fuentes del sistema.
const display = Source_Serif_4({ subsets: ["latin", "cyrillic"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-body", display: "swap" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return {
    title: { default: `ICF – ${dict.site.name}`, template: `%s · ICF` },
    description: dict.home.lead,
    // Fuera de producción, pedir a los buscadores que no indexen ni sigan enlaces.
    robots: isProductionSite ? undefined : { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <html lang={locale} className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <PreviewBanner text={dict.preview.banner} />
        <Header locale={locale} dict={dict} />
        <main id="main" className="flex flex-1 flex-col">{children}</main>
        <Footer locale={locale} dict={dict} />
        <LibraryToast locale={locale} t={dict.library} />
      </body>
    </html>
  );
}
