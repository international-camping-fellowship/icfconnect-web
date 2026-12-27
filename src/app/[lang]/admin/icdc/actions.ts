"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb } from "@/lib/supabase/admin";
import { isLocale, type Locale } from "@/i18n/config";
import { isCountryCode } from "@/lib/countries";
import { canManageIcdcEvent, getViewer, isIcdcStaff, normalizeEmail, type Viewer } from "@/lib/members/viewer";
import { logAction } from "@/lib/members/login-code";
import { personFor } from "@/lib/members/periods";
import { readLogo } from "@/lib/members/logos";
import { BUCKET } from "@/lib/members/kit";
import { getRegistration, type RegStatus } from "@/lib/icdc/data";
import { ICDC_SETTINGS, ICDC_TEMPLATES, issueCertificate, sendToParticipant } from "@/lib/icdc/mail";
import { LIAISON_SIGNATURE } from "@/lib/icdc/certificate";

// Acciones del panel del ICDC. icdc@ (rol icdc) y admin manejan todo; un organizador regional, solo sus talleres.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const actor = (v: Viewer) => ({ id: v.person.id, email: v.email });
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const lang = (f: FormData): Locale => { const l = str(f, "lang"); return isLocale(l) ? l : "en"; };
const refresh = () => revalidatePath("/[lang]/admin/icdc", "layout");

async function staff() {
  const v = await getViewer();
  if (!isIcdcStaff(v)) throw new Error("No permission");
  return v!;
}
async function forEvent(eventId: string) {
  const v = await getViewer();
  if (!v || !canManageIcdcEvent(v, eventId)) throw new Error("No permission");
  return v;
}

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).transform((s) => s || null);
const text = (max: number) => z.string().trim().max(max).transform((s) => s || null);
const eventFields = z.object({
  title: z.string().trim().min(3).max(160),
  kind: z.enum(["icdc", "ttt"]),
  status: z.enum(["draft", "open", "closed", "completed", "cancelled"]),
  city: text(120), country: z.string().refine((c) => c === "" || isCountryCode(c)).transform((s) => s || null), venue: text(200),
  start_date: date, end_date: date, registration_deadline: date,
  description: text(4000), price_text: text(300), organizer_name: text(200), organizer_payment_info: text(4000),
  capacity: z.string().regex(/^\d*$/).transform((s) => (s ? Number(s) : null)),
  lead_trainer_name: text(160),
});

/** Crea o guarda un taller. Solo icdc@ crea talleres y cambia organizadores. */
export async function saveEvent(form: FormData) {
  const id = str(form, "id");
  const v = id ? await forEvent(id) : await staff();
  const l = lang(form);
  const parsed = eventFields.safeParse(Object.fromEntries(["title", "kind", "status", "city", "country", "venue", "start_date", "end_date",
    "registration_deadline", "description", "price_text", "organizer_name", "organizer_payment_info", "capacity", "lead_trainer_name"].map((k) => [k, str(form, k)])));
  if (!parsed.success) redirect(`/${l}/admin/icdc/event?${new URLSearchParams({ id, error: "invalid" })}`);
  const other = str(form, "other_languages").split(/[,;]/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
  const languages = [...form.getAll("languages").map(String).filter(isLocale), ...other];
  const data = { ...parsed.data, languages: languages.length ? languages : ["en"] };
  const db = adminDb();
  let eventId = id;
  if (id) {
    const { error } = await db.from("icdc_events").update(data).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { data: created, error } = await db.from("icdc_events").insert({ ...data, created_by: v.person.id }).select("id").single();
    if (error) throw new Error(error.message);
    eventId = created.id;
  }
  // Firma del Lead Trainer (imagen) para el certificado.
  const sig = await readLogo(form.get("lead_trainer_signature"));
  if (sig !== "none" && sig !== "invalid") {
    const path = `icdc/signatures/${eventId}-${Date.now()}.${sig.ext}`;
    const { error } = await db.storage.from(BUCKET).upload(path, sig.buf, { contentType: sig.type });
    if (!error) await db.from("icdc_events").update({ lead_trainer_signature_path: path }).eq("id", eventId);
  }
  // Organizadores (solo icdc@): correos separados por comas.
  if (isIcdcStaff(v) && form.has("managers")) {
    const list = [...new Set(str(form, "managers").split(/[,;\s]+/).map(normalizeEmail).filter((e) => EMAIL.test(e)))].slice(0, 6);
    const ids = await Promise.all(list.map((email) => personFor({ email, full_name: null, phone: null, country: null, language: "en" })));
    await db.from("icdc_event_managers").delete().eq("event_id", eventId);
    if (ids.length) await db.from("icdc_event_managers").insert(ids.map((person_id) => ({ event_id: eventId, person_id })));
  }
  await logAction(actor(v), id ? "icdc_event_updated" : "icdc_event_created", "icdc_events", eventId, { title: data.title, status: data.status });
  refresh();
  redirect(`/${l}/admin/icdc/event?${new URLSearchParams({ id: eventId, saved: "1" })}`);
}

const MAILS: Partial<Record<RegStatus, (typeof ICDC_TEMPLATES)[number]>> = {
  confirmed: "icdc_confirmed", waitlist: "icdc_waitlist", declined: "icdc_declined",
};

/** Cambia el estado de una inscripción; confirmar, lista de espera y rechazar avisan a la persona. */
export async function setRegistrationStatus(form: FormData) {
  const regId = str(form, "reg");
  const status = str(form, "status") as RegStatus;
  const reg = await getRegistration(regId);
  if (!reg) throw new Error("Not found");
  const v = await forEvent(reg.event_id);
  if (!["pending", "confirmed", "waitlist", "declined", "cancelled", "completed", "not_completed"].includes(status)) throw new Error("Invalid");
  if (reg.certificate_no && status !== "completed") throw new Error("Certificate already issued");
  const db = adminDb();
  await db.from("icdc_registrations").update({
    status, decided_at: new Date().toISOString(), decided_by: v.email,
    completed_at: status === "completed" ? new Date().toISOString() : null,
    ...(status === "declined" ? { note: str(form, "reason") || reg.note } : {}),
  }).eq("id", regId);
  const mail = MAILS[status];
  if (mail && reg.status !== status && form.get("notify") !== "no") {
    await sendToParticipant({ ...reg, status }, mail, { reason: str(form, "reason") });
  }
  await logAction(actor(v), "icdc_registration_status", "icdc_registrations", regId, { from: reg.status, to: status });
  refresh();
}

/** Nivel que obtiene quien completó un Train the Trainers (antes de emitir su certificado). */
export async function setRegistrationLevel(form: FormData) {
  const reg = await getRegistration(str(form, "reg"));
  if (!reg) throw new Error("Not found");
  const v = await forEvent(reg.event_id);
  if (reg.certificate_no) throw new Error("Certificate already issued");
  await adminDb().from("icdc_registrations").update({ level_id: str(form, "level") || null }).eq("id", reg.id);
  await logAction(actor(v), "icdc_registration_level", "icdc_registrations", reg.id, { level: str(form, "level") });
  refresh();
}

/** Emite y manda los certificados de quienes completaron el curso y aún no lo tienen. */
export async function issueCertificates(form: FormData) {
  const eventId = str(form, "event");
  const v = await forEvent(eventId);
  const db = adminDb();
  const { data: ev } = await db.from("icdc_events").select("kind").eq("id", eventId).single();
  const { data } = await db.from("icdc_registrations").select("id, person_id, level_id").eq("event_id", eventId).eq("status", "completed").is("certificate_no", null);
  const ready = (data ?? []).filter((r) => ev?.kind !== "ttt" || r.level_id);
  let ok = 0;
  for (const r of ready) {
    try {
      await issueCertificate(r.id, v.email);
      if (ev?.kind === "ttt" && r.level_id) {
        await db.from("icdc_person_levels").insert({ person_id: r.person_id, level_id: r.level_id, event_id: eventId, granted_by: v.email });
      }
      ok++;
    } catch (e) {
      console.error("icdc certificate", r.id, e);
    }
  }
  refresh();
  redirect(`/${lang(form)}/admin/icdc/event?${new URLSearchParams({ id: eventId, issued: String(ok), skipped: String((data ?? []).length - ok) })}`);
}

export async function resendCertificate(form: FormData) {
  const reg = await getRegistration(str(form, "reg"));
  if (!reg) throw new Error("Not found");
  const v = await forEvent(reg.event_id);
  await issueCertificate(reg.id, v.email, { resend: true });
  refresh();
}

/** Agrega a mano a alguien (p. ej. de un curso pasado o inscrito por el organizador). */
export async function addParticipant(form: FormData) {
  const eventId = str(form, "event");
  const v = await forEvent(eventId);
  const email = normalizeEmail(str(form, "email"));
  const country = str(form, "country");
  if (!EMAIL.test(email)) redirect(`/${lang(form)}/admin/icdc/event?${new URLSearchParams({ id: eventId, error: "email" })}`);
  const personId = await personFor({ email, full_name: str(form, "full_name") || null, phone: null,
    country: isCountryCode(country) ? country : null, language: lang(form) });
  const status = str(form, "status") === "completed" ? "completed" : "confirmed";
  const { data, error } = await adminDb().from("icdc_registrations").insert({
    event_id: eventId, person_id: personId, status, source: "manual", language: lang(form),
    organization: str(form, "organization") || null, decided_at: new Date().toISOString(), decided_by: v.email,
    completed_at: status === "completed" ? new Date().toISOString() : null,
  }).select("id").single();
  if (error) redirect(`/${lang(form)}/admin/icdc/event?${new URLSearchParams({ id: eventId, error: "duplicate" })}`);
  await logAction(actor(v), "icdc_participant_added", "icdc_registrations", data!.id, { email, status });
  refresh();
  redirect(`/${lang(form)}/admin/icdc/event?${new URLSearchParams({ id: eventId, added: "1" })}#participants`);
}

// ---------- Solo icdc@ ----------

export async function saveLevels(form: FormData) {
  const v = await staff();
  const db = adminDb();
  for (const id of form.getAll("id").map(String)) {
    const name = str(form, `name_${id}`), rank = Number(str(form, `rank_${id}`));
    if (name && Number.isInteger(rank)) await db.from("icdc_levels").update({ name, rank, active: form.get(`active_${id}`) === "on" }).eq("id", id);
  }
  const newName = str(form, "new_name");
  if (newName) await db.from("icdc_levels").insert({ name: newName.slice(0, 80), rank: Number(str(form, "new_rank")) || 99 });
  await logAction(actor(v), "icdc_levels_saved", "icdc_levels");
  refresh();
  redirect(`/${lang(form)}/admin/icdc/levels?saved=1`);
}

/** Nivel asignado a mano (trainers que ya lo eran antes del sitio). */
export async function grantLevel(form: FormData) {
  const v = await staff();
  const personId = str(form, "person"), levelId = str(form, "level");
  if (!personId || !levelId) return;
  await adminDb().from("icdc_person_levels").insert({ person_id: personId, level_id: levelId, granted_by: v.email, note: str(form, "note") || null });
  await logAction(actor(v), "icdc_level_granted", "people", personId, { level: levelId });
  refresh();
}

export async function saveIcdcTexts(form: FormData) {
  const v = await staff();
  const db = adminDb();
  const keys = [...ICDC_TEMPLATES.flatMap((k) => ["en", "es", "ru", "zh"].map((l) => `${k}.${l}`)), "icdc_notice"];
  for (const key of keys) {
    if (!form.has(`body_${key}`)) continue;
    const body = str(form, `body_${key}`), subject = str(form, `subject_${key}`);
    if (body) await db.from("email_templates").update({ subject, body, updated_at: new Date().toISOString(), updated_by: v.person.id }).eq("key", key);
  }
  for (const key of ICDC_SETTINGS) {
    if (form.has(key)) await db.from("settings").upsert({ key, value: str(form, key), updated_at: new Date().toISOString(), updated_by: v.person.id });
  }
  const sig = await readLogo(form.get("liaison_signature"));
  if (sig !== "none" && sig !== "invalid") {
    const { data: old } = await db.storage.from(BUCKET).list("icdc", { search: "liaison-signature" });
    if (old?.length) await db.storage.from(BUCKET).remove(old.map((f) => `icdc/${f.name}`));
    await db.storage.from(BUCKET).upload(`${LIAISON_SIGNATURE}.${sig.ext}`, sig.buf, { contentType: sig.type, upsert: true });
  }
  await logAction(actor(v), "icdc_texts_saved", "email_templates");
  refresh();
  redirect(`/${lang(form)}/admin/icdc/texts?saved=1`);
}

