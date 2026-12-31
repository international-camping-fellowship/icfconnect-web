import "server-only";
import { adminDb } from "@/lib/supabase/admin";

// Textos de los correos (tabla email_templates) y ajustes (tabla settings), editables en /admin/emails.
// Formato pensado para quien no sabe HTML: línea en blanco = párrafo, **texto** = negritas, {{campo}} = dato.

export const TEMPLATE_KEYS = [
  "welcome_camp", "welcome_association", "welcome_individual", "welcome_business", "welcome_affiliate", "renewal",
  "thanks_butterfly", "thanks_bowker", "notice_membership", "notice_donation", "notice_business",
  "application_received", "notice_application",
  "reminder_30", "reminder_15", "expiry_day", "expired_1", "expired_2", "expired_3", "milestone", "notice_milestones",
] as const;
export type TemplateKey = (typeof TEMPLATE_KEYS)[number];

export const SETTING_KEYS = ["signature", "payment_instructions", "notify_membership", "notify_donations", "notify_business", "invoice_from", "invoice_signer", "notify_milestones", "notify_library"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

/** Los {{campos}} que entiende cada texto (se muestran en el panel como ayuda). */
export const FIELDS: Record<TemplateKey, string[]> = {
  welcome_camp: ["contact_name", "member_name", "country", "years", "start_date", "expiry_date", "donation_thanks"],
  welcome_association: ["contact_name", "member_name", "country", "years", "start_date", "expiry_date", "donation_thanks"],
  welcome_individual: ["contact_name", "member_name", "country", "years", "start_date", "expiry_date", "donation_thanks"],
  welcome_business: ["contact_name", "member_name", "country", "years", "start_date", "expiry_date", "donation_thanks"],
  welcome_affiliate: ["contact_name", "start_date"],
  renewal: ["contact_name", "member_name", "membership", "country", "years", "start_date", "expiry_date", "donation_thanks"],
  thanks_butterfly: ["amount"],
  thanks_bowker: ["amount"],
  notice_membership: ["event", "member_name", "membership", "years", "country", "contact_name", "contact_email", "start_date",
    "expiry_date", "payment_summary", "by", "package"],
  notice_donation: ["fund", "member_name", "contact_name", "contact_email", "amount", "payment", "paid_at"],
  notice_business: ["contact_name", "member_name", "contact_email", "country", "start_date"],
  application_received: ["contact_name", "member_name", "membership", "years", "total", "payment_instructions"],
  notice_application: ["event", "member_name", "membership", "years", "country", "contact_name", "contact_email", "total", "method"],
  reminder_30: ["contact_name", "member_name", "membership", "country", "expiry_date", "renew_link"],
  reminder_15: ["contact_name", "member_name", "membership", "country", "expiry_date", "renew_link"],
  expiry_day: ["contact_name", "member_name", "membership", "country", "expiry_date", "renew_link"],
  expired_1: ["contact_name", "member_name", "membership", "country", "expiry_date", "renew_link"],
  expired_2: ["contact_name", "member_name", "membership", "country", "expiry_date", "renew_link"],
  expired_3: ["contact_name", "member_name", "membership", "country", "expiry_date", "renew_link"],
  milestone: ["contact_name", "member_name", "years", "founding_year", "country", "year", "milestones_link"],
  notice_milestones: ["year", "count", "sent", "list"],
};

export type Template = { key: TemplateKey; subject: string | null; body: string; updated_at: string | null };

export async function templates(): Promise<Record<TemplateKey, Template>> {
  const { data, error } = await adminDb().from("email_templates").select("key, subject, body, updated_at");
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).map((t) => [t.key, t])) as Record<TemplateKey, Template>;
}

export async function settings(): Promise<Record<SettingKey, string>> {
  const { data, error } = await adminDb().from("settings").select("key, value");
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).map((s) => [s.key, s.value])) as Record<SettingKey, string>;
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Cambia {{campo}} por su valor (en texto plano). Los campos que no existen quedan vacíos. */
export function fill(text: string, values: Record<string, string>) {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => values[k] ?? "");
}

/** Texto del panel → HTML de correo. `raw` son campos que ya vienen en HTML (p. ej. el agradecimiento). */
export function toHtml(text: string, values: Record<string, string>, raw: Record<string, string> = {}) {
  const marker = (k: string) => `\u0000${k}\u0000`;
  const withRaw = text.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k: string) => (k in raw ? marker(k) : m));
  const html = escape(fill(withRaw, values))
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (/^\u0000\w+\u0000$/.test(p) ? p : `<p>${p.replace(/\n/g, "<br>")}</p>`))
    .join("\n");
  return html.replace(/\u0000(\w+)\u0000/g, (_, k: string) => raw[k] ?? "");
}

/** La firma con el logo, como la del Apps Script. La primera línea va en negritas; las que parecen enlace, como enlace. */
export function signatureHtml(signature: string, logoCid?: string) {
  const [first, ...rest] = signature.split("\n").map((l) => l.trim()).filter(Boolean);
  const line = (l: string) => {
    const e = escape(l);
    if (/^[^\s@]+@[^\s@]+$/.test(l)) return `<a href="mailto:${e}" style="color:#00483A;text-decoration:none;">${e}</a>`;
    if (/^(https?:\/\/|www\.)/i.test(l)) return `<a href="${/^www\./i.test(l) ? "https://" + e : e}" style="color:#00483A;text-decoration:none;">${e}</a>`;
    const wa = l.match(/^whatsapp\s*(\+[\d\s]+)$/i);
    if (wa) return `<a href="https://wa.me/${wa[1].replace(/\D/g, "")}" style="color:#00483A;text-decoration:none;">${e}</a>`;
    return e;
  };
  const logo = logoCid
    ? `<td style="padding:0 0 0 0;vertical-align:middle;"><img src="cid:${logoCid}" alt="ICF" width="110" style="display:block;width:110px;height:auto;"></td>`
    : "";
  return `<br><table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Georgia,serif;"><tr>${logo}
<td style="padding:2px 0 2px 18px;vertical-align:middle;border-left:3px solid #96C227;">
<div style="font-size:16px;font-weight:bold;color:#00483A;line-height:1.3;">${escape(first ?? "")}</div>
${rest.map((l) => `<div style="font-size:13px;color:#3D4A44;line-height:1.5;">${line(l)}</div>`).join("\n")}
</td></tr></table>`;
}

/** Lista de correos de un ajuste ("a@x.org, b@x.org"). */
export const emails = (v: string | undefined) =>
  (v ?? "").split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
