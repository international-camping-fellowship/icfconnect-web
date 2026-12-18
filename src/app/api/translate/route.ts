import Anthropic from "@anthropic-ai/sdk";
import * as deepl from "deepl-node";
import { z } from "zod";
import { apiVersion, projectId } from "@/sanity/env";
import { LANGUAGES, type Lang, type Segment } from "@/sanity/translate/segments";
import { translateWithClaude } from "./claude";
import { translateWithDeepL } from "./deepl";

// Traducción automática para el botón "Traducir" del panel (/studio).
// - Solo responde a personas con sesión en el panel de la ICF (se comprueba su sesión con Sanity).
// - Usa DeepL (plan gratuito) si existe DEEPL_API_KEY; si no, Claude si existe ANTHROPIC_API_KEY.
//   Las llaves son secretas y viven solo en Vercel, nunca en el repositorio.
// - No guarda nada: devuelve las traducciones y el panel las pone como borrador para revisar.

export const maxDuration = 300; // segundos

const MAX_CHARACTERS = 60_000;

const Body = z.object({
  source: z.enum(LANGUAGES),
  targets: z.array(z.enum(LANGUAGES)).min(1).max(3),
  segments: z.array(z.object({ id: z.string().max(200), text: z.string(), xml: z.boolean().optional() })).min(1).max(2000),
});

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

export async function POST(request: Request) {
  const deeplKey = process.env.DEEPL_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!deeplKey && !anthropicKey) return Response.json({ error: "missing-key" }, { status: 503 });
  if (!(await isStudioUser(request.headers.get("authorization")))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "bad-request" }, { status: 400 });
  const { source, targets, segments } = body.data;
  if (segments.reduce((n, s) => n + s.text.length, 0) > MAX_CHARACTERS) {
    return Response.json({ error: "too-long" }, { status: 413 });
  }

  const translate = (target: Lang, segs: Segment[]) =>
    deeplKey ? translateWithDeepL(deeplKey, source, target, segs) : translateWithClaude(source, target, segs);

  try {
    const results = await Promise.all(
      targets.filter((t) => t !== source).map(async (t) => [t, await translate(t, segments)] as const),
    );
    return Response.json({ translations: Object.fromEntries(results) });
  } catch (error) {
    if (error instanceof deepl.QuotaExceededError) {
      return Response.json({ error: "quota" }, { status: 429 });
    } else if (error instanceof deepl.AuthorizationError || error instanceof Anthropic.AuthenticationError) {
      console.error("Traducir: la llave guardada en Vercel no es válida");
      return Response.json({ error: "invalid-key" }, { status: 503 });
    } else if (error instanceof deepl.TooManyRequestsError || error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "busy" }, { status: 429 });
    }
    console.error("Traducir:", error);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
