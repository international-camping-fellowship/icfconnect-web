import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import type { Locale } from "@/i18n/config";
import { countryName } from "@/lib/countries";
import { sendMail } from "@/lib/mail";
import { FILES, storageFile, saveDocument, type Attachment } from "@/lib/members/kit";
import { emails, settings, signatureHtml, toHtml } from "@/lib/members/mail-texts";
import {
  COURSE_NAME, commLanguages, dateRange, getRegistration, managersOf, membershipsOf, placeOf, siteUrl, verifyUrl,
  type IcdcEvent, type Registration,
} from "./data";
import { icdcCertificatePdf } from "./certificate";

// Correos del ICDC: salen de icdc@ (ver src/lib/mail.ts) en los idiomas del curso; si el curso es en varios
// idiomas oficiales, el correo trae una versión por idioma. Textos editables en el panel del ICDC (clave.idioma).

export const ICDC_TEMPLATES = ["icdc_received", "icdc_confirmed", "icdc_waitlist", "icdc_declined", "icdc_certificate", "icdc_level"] as const;
export type IcdcTemplate = (typeof ICDC_TEMPLATES)[number];
export const ICDC_FIELDS: Record<IcdcTemplate | "icdc_notice", string[]> = {
  icdc_received: ["name", "course", "dates", "place"],
  icdc_confirmed: ["name", "course", "dates", "place", "organizer", "payment_info"],
  icdc_waitlist: ["name", "course", "dates", "place"],
  icdc_declined: ["name", "course", "reason"],
  icdc_certificate: ["name", "course", "certificate_no", "verify_url"],
  icdc_level: ["name", "level", "certificate_no", "verify_url"],
  icdc_notice: ["event", "name", "email", "country", "organization", "course", "dates", "place", "membership", "panel_url"],
};
export const ICDC_SETTINGS = ["icdc_notify", "icdc_liaison_name", "icdc_signature"] as const;

type Tpl = { subject: string | null; body: string };
async function icdcTemplates(): Promise<Map<string, Tpl>> {
  const { data, error } = await adminDb().from("email_templates").select("key, subject, body").like("key", "icdc%");
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((t) => [t.key, t]));
}

const wrap = (inner: string, signature: string) =>
  `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;">${inner}${signatureHtml(signature, "icf-logo")}</div>`;

/** Valores de un taller en un idioma. */
function eventValues(e: IcdcEvent, lang: Locale) {
  return { course: e.title, dates: dateRange(e.start_date, e.end_date, lang), place: placeOf(e, lang), organizer: e.organizer_name ?? "" };
}

/** Manda un texto del ICDC a quien se inscribió, en los idiomas del curso. */
export async function sendToParticipant(
  reg: Registration & { icdc_events: IcdcEvent }, key: IcdcTemplate, extra: Record<string, string> = {},
  attachments: Attachment[] = [],
) {
  const e = reg.icdc_events;
  const p = reg.people;
  const langs = commLanguages(e.languages);
  // Primero el idioma de la persona si el curso lo usa.
  langs.sort((a, b) => Number(b === reg.language) - Number(a === reg.language));
  const [texts, conf] = await Promise.all([icdcTemplates(), settings() as Promise<Record<string, string>>]);
  const parts = langs.map((l) => {
    const t = texts.get(`${key}.${l}`) ?? texts.get(`${key}.en`);
    if (!t) throw new Error(`Falta el texto ${key}`);
    const values = { name: p.full_name ?? p.email, ...eventValues(e, l), payment_info: e.organizer_payment_info ?? "", ...extra };
    return { subject: toHtml(t.subject ?? "", values).replace(/<\/?p>/g, ""), html: toHtml(t.body, values) };
  });
  const subject = parts.map((x) => x.subject).join(" / ").replace(/&amp;/g, "&");
  const html = wrap(parts.map((x) => x.html).join('<hr style="border:none;border-top:1px solid #ccc;margin:24px 0;">'), conf.icdc_signature ?? "");
  const logo: Attachment = { filename: "icf-logo.png", content: await storageFile(FILES.logo), contentType: "image/png", cid: "icf-logo" };
  const { deliveredTo } = await sendMail({ to: p.email, subject, html, attachments: [logo, ...attachments], account: "icdc" });
  await adminDb().from("email_log").insert({ kind: key, person_id: p.id, to_email: p.email, delivered_to: deliveredTo, subject });
}

/** Aviso en inglés a icdc@ (ajuste icdc_notify) y a los organizadores del taller. */
export async function sendNotice(regId: string, event: string) {
  try {
    const reg = await getRegistration(regId);
    if (!reg) return;
    const e = reg.icdc_events;
    const [texts, conf, managers, ms] = await Promise.all([icdcTemplates(), settings() as Promise<Record<string, string>>, managersOf(e.id), membershipsOf([reg.person_id])]);
    const t = texts.get("icdc_notice");
    if (!t) return;
    const values = {
      event, name: reg.people.full_name ?? "", email: reg.people.email, country: countryName(reg.people.country, "en"),
      organization: [reg.organization, reg.position].filter(Boolean).join(" – "), ...eventValues(e, "en"),
      membership: (ms.get(reg.person_id) ?? []).join(", ") || "—", panel_url: `${siteUrl()}/en/admin/icdc/event?id=${e.id}`,
    };
    const to = [...new Set([...emails(conf.icdc_notify), ...managers.map((m) => m.email)])];
    const subject = toHtml(t.subject ?? "", values).replace(/<\/?p>/g, "").replace(/&amp;/g, "&");
    for (const addr of to) {
      await sendMail({ to: addr, subject, html: wrap(toHtml(t.body, values), conf.icdc_signature ?? ""), account: "icdc",
        attachments: [{ filename: "icf-logo.png", content: await storageFile(FILES.logo), contentType: "image/png", cid: "icf-logo" }] });
    }
  } catch (err) {
    console.error("icdc notice", err);
  }
}

/** Certificados de una inscripción completada: un PDF por idioma del curso. */
export async function certificateFiles(reg: Registration & { icdc_events: IcdcEvent }, levelName?: string | null) {
  const e = reg.icdc_events;
  const conf = (await settings()) as Record<string, string>;
  const files: Attachment[] = [];
  for (const lang of commLanguages(e.languages)) {
    const pdf = await icdcCertificatePdf({
      lang, kind: e.kind, courseName: COURSE_NAME[e.kind][lang], name: reg.people.full_name ?? reg.people.email,
      place: placeOf(e, lang), dates: dateRange(e.start_date, e.end_date, lang), certificateNo: reg.certificate_no!,
      verifyUrl: verifyUrl(reg.certificate_no!, lang), level: levelName, liaisonName: conf.icdc_liaison_name ?? "ICDC Liaison",
      leadTrainerName: e.lead_trainer_name, leadTrainerSignaturePath: e.lead_trainer_signature_path,
    });
    files.push({ filename: `${reg.certificate_no}-${lang.toUpperCase()}.pdf`, content: Buffer.from(pdf), contentType: "application/pdf" });
  }
  return files;
}

/** Emite el certificado (número, PDF guardado) y lo manda. Sirve también para reenviarlo. */
export async function issueCertificate(regId: string, by: string, opts: { resend?: boolean } = {}) {
  const db = adminDb();
  let reg = await getRegistration(regId);
  if (!reg || reg.status !== "completed") throw new Error("La inscripción no está marcada como completada");
  if (!reg.certificate_no) {
    const year = Number((reg.icdc_events.end_date ?? reg.icdc_events.start_date ?? new Date().toISOString()).slice(0, 4));
    const { data: no, error } = await db.rpc("next_icdc_certificate", { p_prefix: reg.icdc_events.kind === "ttt" ? "TTT" : "ICDC", p_year: year });
    if (error) throw new Error(error.message);
    await db.from("icdc_registrations").update({ certificate_no: no, certified_at: new Date().toISOString() }).eq("id", regId).is("certificate_no", null);
    reg = (await getRegistration(regId))!;
  }
  let levelName: string | null = null;
  if (reg.icdc_events.kind === "ttt" && reg.level_id) {
    const { data } = await db.from("icdc_levels").select("name").eq("id", reg.level_id).single();
    levelName = data?.name ?? null;
  }
  const files = await certificateFiles(reg, levelName);
  for (const f of files) await saveDocument(`icdc/certificates/${f.filename}`, f.content);
  const lang = commLanguages(reg.icdc_events.languages)[0];
  await sendToParticipant(reg, levelName ? "icdc_level" : "icdc_certificate", {
    certificate_no: reg.certificate_no!, verify_url: verifyUrl(reg.certificate_no!, lang), level: levelName ?? "",
  }, files);
  await db.from("audit_log").insert({ actor_label: by, action: opts.resend ? "icdc_certificate_resent" : "icdc_certificate_sent",
    entity: "icdc_registrations", entity_id: regId, details: { certificate_no: reg.certificate_no } });
  return reg.certificate_no!;
}
