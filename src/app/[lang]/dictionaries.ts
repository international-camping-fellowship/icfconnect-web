import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import type en from "./dictionaries/en.json";

// El inglés es la referencia: los demás idiomas deben tener las mismas claves.
export type Dictionary = typeof en;

// Textos fijos de la interfaz (menús, botones, avisos) en cada idioma.
// El contenido editorial (páginas, noticias) vendrá del CMS, no de aquí.
const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  es: () => import("./dictionaries/es.json").then((m) => m.default),
  ru: () => import("./dictionaries/ru.json").then((m) => m.default),
  zh: () => import("./dictionaries/zh.json").then((m) => m.default),
};

export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!value || !isLocale(value)) notFound();
  return value;
}

export async function getDictionary(): Promise<Dictionary> {
  return dictionaries[await getLocale()]();
}

/** Para acciones del servidor, donde el idioma llega en el formulario y no en la dirección. */
export function dictionaryFor(locale: Locale): Promise<Dictionary> {
  return dictionaries[locale]();
}
