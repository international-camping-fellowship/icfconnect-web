import { timingSafeEqual } from "node:crypto";
import { adminDb } from "@/lib/supabase/admin";
import { runDaily } from "@/lib/members/automation";

// Tarea diaria (recordatorios y aniversarios). La llama pg_cron desde Supabase con la clave de private_config
// (Authorization: Bearer …). Sin la clave correcta no hace nada. Ver docs/arquitectura.md.
export const maxDuration = 300;

async function authorized(req: Request) {
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!given) return false;
  const { data } = await adminDb().from("private_config").select("value").eq("key", "cron_secret").maybeSingle();
  const secret = data?.value;
  if (!secret || secret.length !== given.length) return false;
  return timingSafeEqual(Buffer.from(secret), Buffer.from(given));
}

export async function POST(req: Request) {
  if (!(await authorized(req))) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    return Response.json(await runDaily("cron", "pg_cron"));
  } catch (e) {
    console.error("cron daily", e);
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
