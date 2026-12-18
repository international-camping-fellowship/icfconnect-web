import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { apiVersion, projectId } from "@/sanity/env";
import { LANGUAGES, type Lang } from "@/sanity/translate/segments";

// Traducción automática para el botón "Traducir" del panel (/studio).
// - Solo responde a personas con sesión en el panel de la ICF (se comprueba su sesión con Sanity).
// - Usa la llave ANTHROPIC_API_KEY guardada como secreto en Vercel (nunca en el repositorio).
// - No guarda nada: devuelve las traducciones y el panel las pone como borrador para revisar.

export const maxDuration = 300; // segundos; las noticias largas pueden tardar 1–2 minutos

const LANGUAGE_NAMES: Record<Lang, string> = {
  en: "English",
  es: "Spanish (neutral Latin American)",
  ru: "Russian",
  zh: "Simplified Chinese",
};

const MAX_CHARACTERS = 60_000;

const Body = z.object({
  source: z.enum(LANGUAGES),
  targets: z.array(z.enum(LANGUAGES)).min(1).max(3),
  segments: z.array(z.object({ id: z.string().max(200), text: z.string() })).min(1).max(2000),
});

const Output = z.object({
  translations: z.array(z.object({ id: z.string(), text: z.string() })),
});

const SYSTEM = `You translate content for the website of the International Camping Fellowship (ICF), a worldwide community of camp professionals founded in 1987.

You receive a JSON list of text fragments. Translate every fragment and return each one with the same id.
- Some fragments are pieces of one paragraph (split where bold, italics or links start or end). Translate them so the joined paragraph reads naturally, keep their order, and keep leading and trailing spaces.
- Keep names of people, camps, places and organizations as they are. Keep "International Camping Fellowship", "ICF", "ICDC", "ICC" and other acronyms untranslated.
- Use the words camp professionals use: "camp" is a summer or day camp (Spanish "campamento", Russian "лагерь", Chinese "营地").
- Keep a warm, clear, professional tone. Do not add, drop or explain anything. Keep URLs, numbers, dates and emoji.`;

async function isStudioUser(authorization: string | null): Promise<boolean> {
  if (!authorization?.startsWith("Bearer ")) return false;
  const res = await fetch(`https://${projectId}.api.sanity.io/v${apiVersion}/users/me`, {
    headers: { Authorization: authorization },
    cache: "no-store",
  });
  if (!res.ok) return false;
  const me = (await res.json()) as { id?: string; role?: string; roles?: unknown[] };
  // Sin sesión Sanity responde {}. Con sesión, la persona debe tener un rol en este proyecto.
  return Boolean(me.id && (me.role || (Array.isArray(me.roles) && me.roles.length > 0)));
}

async function translateTo(client: Anthropic, source: Lang, target: Lang, segments: { id: string; text: string }[]) {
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

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "missing-key" }, { status: 503 });
  }
  if (!(await isStudioUser(request.headers.get("authorization")))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "bad-request" }, { status: 400 });
  const { source, targets, segments } = body.data;
  if (segments.reduce((n, s) => n + s.text.length, 0) > MAX_CHARACTERS) {
    return Response.json({ error: "too-long" }, { status: 413 });
  }

  const client = new Anthropic();
  try {
    const results = await Promise.all(
      targets.filter((t) => t !== source).map(async (t) => [t, await translateTo(client, source, t, segments)] as const),
    );
    return Response.json({ translations: Object.fromEntries(results) });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Traducir: la llave de Anthropic no es válida");
      return Response.json({ error: "invalid-key" }, { status: 503 });
    } else if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "busy" }, { status: 429 });
    } else if (error instanceof Anthropic.APIError) {
      console.error("Traducir: error de la API", error.status, error.message);
      return Response.json({ error: "api-error" }, { status: 502 });
    }
    console.error("Traducir:", error);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
