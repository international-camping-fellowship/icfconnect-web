import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Lang, Segment } from "@/sanity/translate/segments";

// Traducción con Claude (de pago, por uso). Solo se usa si hay ANTHROPIC_API_KEY y no hay DEEPL_API_KEY.

const LANGUAGE_NAMES: Record<Lang, string> = {
  en: "English",
  es: "Spanish (neutral Latin American, informal \"tú\")",
  ru: "Russian",
  zh: "Simplified Chinese",
};

const Output = z.object({
  translations: z.array(z.object({ id: z.string(), text: z.string() })),
});

const SYSTEM = `You translate content for the website of the International Camping Fellowship (ICF), a worldwide community of camp professionals founded in 1987.

You receive a JSON list of text fragments. Translate every fragment and return each one with the same id.
- Fragments marked "xml": true are paragraphs whose formatted pieces are wrapped in <x i="n"> tags, with &amp; &lt; &gt; escaped. Keep every tag with its i number around the translated words it marks (order may change to fit the grammar), keep the escaping, and add no other tags.
- Keep names of people, camps, places and organizations as they are. Keep "International Camping Fellowship", "ICF", "ICDC", "ICC" and other acronyms untranslated.
- Use the words camp professionals use: "camp" is a summer or day camp (Spanish "campamento", Russian "лагерь", Chinese "营地").
- Keep a warm, clear, professional tone. Do not add, drop or explain anything. Keep URLs, numbers, dates and emoji.`;

export async function translateWithClaude(source: Lang, target: Lang, segments: Segment[]) {
  const client = new Anthropic();
  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(Output) },
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `Translate from ${LANGUAGE_NAMES[source]} to ${LANGUAGE_NAMES[target]}.\n\n${JSON.stringify(segments)}`,
    }],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") throw new Error(`refusal (${target})`);
  if (message.stop_reason === "max_tokens") throw new Error(`too long (${target})`);
  const parsed = message.parsed_output;
  if (!parsed) throw new Error(`invalid response (${target})`);
  const known = new Set(segments.map((s) => s.id));
  return Object.fromEntries(parsed.translations.filter((t) => known.has(t.id)).map((t) => [t.id, t.text]));
}
