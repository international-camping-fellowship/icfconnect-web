// Idiomas del sitio. El inglés es el idioma por defecto.
// Para agregar un idioma: añádelo aquí y crea su archivo en src/app/[lang]/dictionaries/.
export const locales = ["en", "es", "ru", "zh"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

// Nombre de cada idioma escrito en su propio idioma (para el selector).
export const localeNames: Record<Locale, string> = {
  en: "English",
  es: "Español",
  ru: "Русский",
  zh: "中文",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
