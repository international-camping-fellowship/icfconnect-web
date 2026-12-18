// Lógica del botón "Traducir" del panel (sin dependencias de React ni de Sanity, para poder probarla sola).
//
// Un campo traducible guarda una lista [{ _key, _type: "internationalizedArray...Value", language, value }].
// Tomamos el texto del idioma de origen, lo partimos en fragmentos (cada texto simple, y cada párrafo con
// formato como XML: <x i="0">Hola </x><x i="1">mundo</x>, una etiqueta por trozo con negrita, enlace, etc.),
// los mandamos a traducir y armamos los idiomas que falten con la misma estructura.

export const LANGUAGES = ["en", "es", "ru", "zh"] as const;
export type Lang = (typeof LANGUAGES)[number];

type I18nItem = { _key: string; _type: string; language: string; value?: unknown };
type Span = { _type: string; text?: string; [k: string]: unknown };
type Block = { _type: string; _key?: string; children?: Span[]; [k: string]: unknown };

/** `xml: true` = párrafo con formato; el texto lleva etiquetas <x i="n"> que hay que conservar. */
export type Segment = { id: string; text: string; xml?: boolean };

const escapeXml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unescapeXml = (t: string) =>
  t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Párrafo → XML con una etiqueta <x i="n"> por trozo de texto. */
function blockToXml(block: Block): string | null {
  const parts = (block.children ?? []).map((span, si) =>
    span._type === "span" && span.text ? `<x i="${si}">${escapeXml(span.text)}</x>` : "");
  const xml = parts.join("");
  return xml.replace(/<[^>]+>/g, "").trim() ? xml : null;
}

/** XML traducido → texto de cada trozo. Si se perdió alguna etiqueta, todo el texto va al primer trozo. */
function xmlToSpanTexts(xml: string, block: Block): Map<number, string> {
  const result = new Map<number, string>();
  const expected = (block.children ?? []).flatMap((s, si) => (s._type === "span" && s.text ? [si] : []));
  for (const m of xml.matchAll(/<x i="(\d+)">([\s\S]*?)<\/x>/g)) result.set(Number(m[1]), unescapeXml(m[2]));
  if (!expected.every((i) => result.has(i))) {
    result.clear();
    expected.forEach((i, n) => result.set(i, n === 0 ? unescapeXml(xml.replace(/<[^>]+>/g, "")) : ""));
  }
  return result;
}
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
      (src.value as Block[]).forEach((block, bi) => {
        const xml = block._type === "block" ? blockToXml(block) : null;
        if (xml) segments.push({ id: `${field}|${bi}`, text: xml, xml: true });
      });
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
        value = (f.source as Block[]).map((block, bi) => {
          const tr = t[`${f.field}|${bi}`];
          if (tr === undefined) return block;
          const texts = xmlToSpanTexts(tr, block);
          return {
            ...block,
            children: block.children?.map((span, si) => (texts.has(si) ? { ...span, text: texts.get(si) } : span)),
          };
        });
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
