import "server-only";
import type { Locale } from "@/i18n/config";
import { adminDb } from "@/lib/supabase/admin";
import { sendMail } from "@/lib/mail";
import { dictionaryFor } from "@/app/[lang]/dictionaries";
import { findPerson, type Person } from "./viewer";

// Acceso con correo + código. Supabase genera el código (sin mandar nada) y el sitio lo envía con sendMail,
// que fuera de producción desvía TODO a la dirección de prueba. Ver docs/arquitectura.md.

const MAX_CODES = 3; // por correo
const WINDOW_MINUTES = 15;

export type RequestResult = "sent" | "unknown" | "wait" | "error";

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** ¿Tiene esta persona algo que ver con la ICF? (membresía de cualquier fecha, affiliate, rol, asociación o ICDC) */
async function hasAnyLink(person: Person): Promise<boolean> {
  if (person.affiliate_since) return true;
  const db = adminDb();
  const checks = await Promise.all(
    ["member_contacts", "roles", "association_reps", "icdc_registrations", "icdc_event_managers"].map((t) =>
      db.from(t).select("person_id", { count: "exact", head: true }).eq("person_id", person.id),
    ),
  );
  return checks.some((c) => (c.count ?? 0) > 0);
}

async function authUserId(person: Person & { auth_user_id?: string | null }): Promise<string | null> {
  if (person.auth_user_id) return person.auth_user_id;
  const { data, error } = await adminDb().auth.admin.createUser({ email: person.email, email_confirm: true });
  if (error && error.code !== "email_exists") throw new Error(error.message);
  return data.user?.id ?? null;
}

export async function requestLoginCode(rawEmail: string, locale: Locale): Promise<RequestResult> {
  const person = await findPerson(rawEmail);
  if (!person || !(await hasAnyLink(person))) return "unknown";

  const db = adminDb();
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  const { count } = await db.from("email_log").select("id", { count: "exact", head: true })
    .eq("kind", "login_code").eq("to_email", person.email).gte("sent_at", since);
  if ((count ?? 0) >= MAX_CODES) return "wait";

  const userId = await authUserId(person);
  const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email: person.email });
  if (error || !data.properties?.email_otp) throw new Error(error?.message ?? "Supabase no devolvió el código");
  const code = data.properties.email_otp;
  const authId = data.user?.id ?? userId;
  if (authId && authId !== (person as { auth_user_id?: string | null }).auth_user_id) {
    await db.from("people").update({ auth_user_id: authId }).eq("id", person.id);
  }

  const t = (await dictionaryFor(locale)).mail.loginCode;
  const name = person.full_name ? escape(person.full_name) : "";
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1f2d27;max-width:520px">
<p>${name ? `${escape(t.hello)} ${name},` : `${escape(t.hello)},`}</p>
<p>${escape(t.body)}</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#1d4d3a;margin:24px 0">${escape(code)}</p>
<p>${escape(t.expires)}</p>
<p style="color:#666;font-size:13px">${escape(t.ignore)}</p>
<p>International Camping Fellowship™</p></div>`;
  const { deliveredTo } = await sendMail({ to: person.email, subject: t.subject, html });
  await db.from("email_log").insert({
    kind: "login_code", person_id: person.id, to_email: person.email, delivered_to: deliveredTo, subject: t.subject,
  });
  return "sent";
}

export async function logAction(actor: { id: string | null; email: string } | null, action: string, entity?: string,
  entityId?: string, details?: Record<string, unknown>) {
  await adminDb().from("audit_log").insert({
    actor_id: actor?.id ?? null, actor_label: actor?.email ?? "sistema", action, entity, entity_id: entityId, details,
  });
}
