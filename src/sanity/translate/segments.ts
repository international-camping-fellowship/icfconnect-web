// Lógica del botón "Traducir" del panel (sin dependencias de React ni de Sanity, para poder probarla sola).
//
// Un campo traducible guarda una lista [{ _key, _type: "internationalizedArray...Value", language, value }].
// Tomamos el texto del idioma de origen, lo partimos en fragmentos (cadenas y trozos de texto con formato),
// los mandamos a traducir y armamos los idiomas que falten con la misma estructura.

export const LANGUAGES = ["en", "es", "ru", "zh"] as const;
export type Lang = (typeof LANGUAGES)[number];

type I18nItem = { _key: string; _type: string; language: string; value?: unknown };
type Span = { _type: string; text?: string; [k: string]: unknown };
type Block = { _type: string; _key?: string; children?: Span[]; [k: string]: unknown };

export type Segment = { id: string; text: string };
export type FieldPlan = { field: string; itemType: string; source: unknown; targets: Lang[] };
export type Plan = { source: Lang; fields: FieldPlan[]; segments: Segment[]; targets: Lang[] };

const isI18nArray = (v: unknown): v is I18nItem[] =>
  Array.isArray(v) && v.length > 0 &&
  v.every((i) => i && typeof i === "object" && typeof (i as I18nItem).language === "string" &&
    String((i as I18nItem)._type).startsWith("internationalizedArray"));

const hasContent = (value: unknown): boolean => {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((b: Block) => b.children?.some((s) => (s.text ?? "").trim()) || b._type !== "block");
  return false;
};

const langOf = (items: I18nItem[], lang: string) => items.find((i) => i.language === lang && hasContent(i.value));

/** Elige el idioma de origen: inglés si tiene texto; si no, el idioma con más campos llenos. */
function pickSource(fields: I18nItem[][]): Lang | null {
  let best: Lang | null = null, bestCount = 0;
  for (const lang of LANGUAGES) {
    const count = fields.filter((items) => langOf(items, lang)).length;
    if (lang === "en" && count > 0) return "en";
    if (count > bestCount) { best = lang; bestCount = count; }
  }
  return best;
}

/** Arma el plan: qué campos traducir, a qué idiomas y qué fragmentos de texto. Solo llena idiomas vacíos. */
export function buildPlan(doc: Record<string, unknown>): Plan | null {
  const entries = Object.entries(doc).filter(([k, v]) => !k.startsWith("_") && isI18nArray(v)) as [string, I18nItem[]][];
  const source = pickSource(entries.map(([, v]) => v));
  if (!source) return null;

  const fields: FieldPlan[] = [];
  const segments: Segment[] = [];
  for (const [field, items] of entries) {
    const src = langOf(items, source);
    if (!src) continue;
    const targets = LANGUAGES.filter((l) => l !== source && !langOf(items, l));
    if (targets.length === 0) continue;
    fields.push({ field, itemType: src._type, source: src.value, targets });
    if (typeof src.value === "string") {
      segments.push({ id: field, text: src.value });
    } else if (Array.isArray(src.value)) {
      (src.value as Block[]).forEach((block, bi) =>
        block.children?.forEach((span, si) => {
          if (span._type === "span" && (span.text ?? "").trim()) segments.push({ id: `${field}|${bi}|${si}`, text: span.text! });
        }));
    }
  }
  if (fields.length === 0) return null;
  const targets = LANGUAGES.filter((l) => fields.some((f) => f.targets.includes(l)));
  return { source, fields, segments, targets };
}

const randomKey = () => Math.random().toString(36).slice(2, 14);

/**
 * Con las traducciones recibidas ({ es: { id: texto }, ru: {...} }) arma el nuevo valor de cada campo:
 * conserva lo que ya existía y agrega los idiomas que faltaban, en el orden en, es, ru, zh.
 */
export function applyTranslations(
  doc: Record<string, unknown>,
  plan: Plan,
  translations: Partial<Record<Lang, Record<string, string>>>,
): Record<string, I18nItem[]> {
  const result: Record<string, I18nItem[]> = {};
  for (const f of plan.fields) {
    const existing = ((doc[f.field] as I18nItem[]) ?? []).filter((i) => !f.targets.includes(i.language as Lang) || hasContent(i.value));
    const added: I18nItem[] = [];
    for (const lang of f.targets) {
      const t = translations[lang];
      if (!t) continue;
      let value: unknown;
      if (typeof f.source === "string") {
        if (!t[f.field]) continue;
        value = t[f.field];
      } else {
        value = (f.source as Block[]).map((block, bi) => ({
          ...block,
          children: block.children?.map((span, si) => {
            const tr = t[`${f.field}|${bi}|${si}`];
            return tr !== undefined && span._type === "span" ? { ...span, text: tr } : span;
          }),
        }));
      }
      added.push({ _key: randomKey(), _type: f.itemType, language: lang, value });
    }
    if (added.length === 0) continue;
    result[f.field] = [...existing, ...added].sort(
      (a, b) => LANGUAGES.indexOf(a.language as Lang) - LANGUAGES.indexOf(b.language as Lang),
    );
  }
  return result;
}
