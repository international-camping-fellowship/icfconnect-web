import { defaultLocale, type Locale } from "@/i18n/config";

// Los campos traducibles llegan como [{ language: "en", value: ... }, { language: "es", value: ... }].
export type I18nValue<T> = { language: string; value: T }[] | null | undefined;

/** Devuelve el texto en el idioma pedido; si falta, en inglés (y avisa con `fallback: true`). */
export function localize<T>(field: I18nValue<T>, locale: Locale): { value: T | undefined; lang: Locale; fallback: boolean } {
  const pick = (l: string) => field?.find((v) => v.language === l && v.value != null)?.value;
  const own = pick(locale);
  if (own !== undefined) return { value: own, lang: locale, fallback: false };
  const en = pick(defaultLocale);
  if (en !== undefined) return { value: en, lang: defaultLocale, fallback: locale !== defaultLocale };
  // Último recurso: el primer idioma que tenga texto.
  const any = field?.find((v) => v.value != null);
  return { value: any?.value, lang: (any?.language as Locale) ?? defaultLocale, fallback: !!any };
}
