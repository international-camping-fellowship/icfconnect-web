import * as deepl from "deepl-node";
import type { Lang, Segment } from "@/sanity/translate/segments";

// Traducción con DeepL (plan API Free: 500,000 caracteres al mes sin costo; la librería detecta sola
// si la llave es gratuita, porque termina en ":fx").

const SOURCE: Record<Lang, deepl.SourceLanguageCode> = { en: "en", es: "es", ru: "ru", zh: "zh" };
// Español latinoamericano; si la cuenta no lo ofreciera, se usa el español general.
const TARGET: Record<Lang, deepl.TargetLanguageCode> = { en: "en-US", es: "es-419", ru: "ru", zh: "zh-HANS" };

// Contexto que DeepL usa para elegir palabras; no se traduce ni se cobra.
const CONTEXT =
  "Website of the International Camping Fellowship (ICF), a worldwide community of camp professionals " +
  "(summer camps, day camps and outdoor education). Names of people, camps and organizations and acronyms " +
  "such as ICF, ICDC and ICC stay as they are.";

const BATCH = 50; // textos por llamada

async function run(client: deepl.DeepLClient, texts: string[], source: Lang, target: Lang, xml: boolean) {
  const options: deepl.TranslateTextOptions = {
    context: CONTEXT,
    // El sitio trata de "tú" en español.
    ...(target === "es" ? { formality: "prefer_less" as const } : {}),
    ...(xml ? { tagHandling: "xml" as const, outlineDetection: false, nonSplittingTags: ["x"] } : {}),
  };
  const out: string[] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    const chunk = texts.slice(i, i + BATCH);
    let results: deepl.TextResult[];
    try {
      results = await client.translateText(chunk, SOURCE[source], TARGET[target], options);
    } catch (e) {
      if (target !== "es" || e instanceof deepl.AuthorizationError || e instanceof deepl.QuotaExceededError) throw e;
      results = await client.translateText(chunk, SOURCE[source], "es", options);
    }
    out.push(...results.map((r) => r.text));
  }
  return out;
}

export async function translateWithDeepL(authKey: string, source: Lang, target: Lang, segments: Segment[]) {
  const client = new deepl.DeepLClient(authKey);
  const plain = segments.filter((s) => !s.xml);
  const xml = segments.filter((s) => s.xml);
  const [plainOut, xmlOut] = await Promise.all([
    plain.length ? run(client, plain.map((s) => s.text), source, target, false) : [],
    xml.length ? run(client, xml.map((s) => s.text), source, target, true) : [],
  ]);
  return Object.fromEntries([
    ...plain.map((s, i) => [s.id, plainOut[i]] as const),
    ...xml.map((s, i) => [s.id, xmlOut[i]] as const),
  ]);
}
