"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isLocale, defaultLocale, type Locale } from "@/i18n/config";
import { adminDb } from "@/lib/supabase/admin";
import { sessionClient } from "@/lib/supabase/server";
import { requestLoginCode, logAction } from "@/lib/members/login-code";
import { findPerson, getViewer, normalizeEmail } from "@/lib/members/viewer";
import { countryField, optionalText } from "@/lib/members/fields";
import { personFor } from "@/lib/members/periods";
import { commLanguages, getRegistration, isAlumnus, openEvents } from "@/lib/icdc/data";
import { sendNotice, sendToParticipant } from "@/lib/icdc/mail";

// Inscripción a un taller ICDC (/programs/icdc-registration). Mismo camino que el alta de membresía:
// correo → (código si ya es de la ICF) → formulario. Toda inscripción queda "por revisar" hasta que icdc@ o el
// organizador la confirma. Train the Trainers solo para alumni del ICDC.

export type IcdcState = {
  step: "email" | "code" | "form" | "done";
  email: string;
  status?: "invalid-email" | "wait" | "error" | "bad-code" | "invalid" | "closed" | "not-alumnus" | "already" | "references";
  course?: string;
  at?: number;
};

const localeOf = (v: FormDataEntryValue | null): Locale => (typeof v === "string" && isLocale(v) ? v : defaultLocale);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fields = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: optionalText(40),
  country: countryField,
  organization: z.string().trim().min(2).max(200),
  position: z.string().trim().min(2).max(120),
  experience_years: z.string().trim().regex(/^\d{0,2}$/).transform((s) => (s ? Number(s) : null)),
});
const reference = z.object({
  name: z.string().trim().min(2).max(120), email: z.string().trim().toLowerCase().regex(EMAIL),
  phone: z.string().trim().max(40), relationship: z.string().trim().max(120),
});

export async function icdcRegisterAction(prev: IcdcState, form: FormData): Promise<IcdcState> {
  const locale = localeOf(form.get("locale"));
  const intent = String(form.get("intent") ?? "");
  const now = Date.now();
  const eventId = String(form.get("event") ?? "");

  if (intent === "restart") return { step: "email", email: prev.email };
  if (intent === "email" || intent === "resend") {
    const email = normalizeEmail(String(form.get("email") ?? prev.email));
    if (!EMAIL.test(email)) return { step: "email", email, status: "invalid-email", at: now };
    try {
      const r = await requestLoginCode(email, locale);
      if (r === "unknown") return { step: "form", email, at: now };
      if (r === "wait") return { step: intent === "resend" ? "code" : "email", email, status: "wait", at: now };
      return { step: "code", email, at: now };
    } catch (e) {
      console.error("icdc email", e);
      return { step: "email", email, status: "error", at: now };
    }
  }
  if (intent === "verify") {
    const token = String(form.get("code") ?? "").replace(/\D/g, "");
    if (token.length !== 6) return { step: "code", email: prev.email, status: "bad-code", at: now };
    const auth = await sessionClient();
    const { error } = await auth.auth.verifyOtp({ email: prev.email, token, type: "email" });
    if (error) return { step: "code", email: prev.email, status: "bad-code", at: now };
    const person = await findPerson(prev.email);
    if (person) await logAction({ id: person.id, email: prev.email }, "sign_in", "people", person.id);
    redirect(`/${locale}/programs/icdc-registration${eventId ? `?event=${eventId}` : ""}#register`);
  }

  // Enviar la inscripción.
  if (String(form.get("company_url") ?? "") !== "") return { step: "done", email: prev.email, at: now }; // robot
  const viewer = await getViewer();
  const email = viewer?.email ?? normalizeEmail(prev.email);
  if (!EMAIL.test(email)) return { step: "email", email, status: "invalid-email", at: now };
  if (!viewer) {
    const known = await requestLoginCode(email, locale).catch(() => "error" as const);
    if (known !== "unknown") return { step: "code", email, status: known === "wait" ? "wait" : undefined, at: now };
  }
  const event = (await openEvents()).find((e) => e.id === eventId);
  if (!event) return { step: "form", email, status: "closed", at: now };

  const raw = Object.fromEntries(form);
  const parsed = fields.safeParse({ ...raw, phone: raw.phone ?? "", experience_years: raw.experience_years ?? "" });
  if (!parsed.success) return { step: "form", email, status: "invalid", at: now };
  const refs = [1, 2].map((i) => reference.safeParse({
    name: raw[`ref${i}_name`] ?? "", email: raw[`ref${i}_email`] ?? "", phone: raw[`ref${i}_phone`] ?? "", relationship: raw[`ref${i}_relationship`] ?? "",
  }));
  if (refs.some((r) => !r.success)) return { step: "form", email, status: "references", at: now };

  const langs = commLanguages(event.languages);
  const chosen = String(form.get("comm_language") ?? "");
  const language = langs.find((l) => l === chosen) ?? (langs.includes(locale) ? locale : langs[0]);

  const db = adminDb();
  const personId = await personFor({ email, full_name: parsed.data.full_name, phone: parsed.data.phone, country: parsed.data.country, language: locale });
  if (event.kind === "ttt" && !(await isAlumnus(personId))) return { step: "form", email, status: "not-alumnus", at: now };
  const { count } = await db.from("icdc_registrations").select("id", { count: "exact", head: true })
    .eq("person_id", personId).gte("created_at", new Date(now - 3600_000).toISOString());
  if ((count ?? 0) >= 5) return { step: "form", email, status: "error", at: now };
  await db.from("people").update({ icdc_public: form.get("icdc_public") === "on" }).eq("id", personId);

  const { data: created, error } = await db.from("icdc_registrations").insert({
    event_id: event.id, person_id: personId, status: "pending", language,
    organization: parsed.data.organization, position: parsed.data.position, experience_years: parsed.data.experience_years,
    references_list: refs.map((r) => r.data), source: "web",
  }).select("id").single();
  if (error) return { step: "form", email, status: error.code === "23505" ? "already" : "error", at: now };
  await logAction({ id: personId, email }, "icdc_registered", "icdc_registrations", created.id, { event: event.id });
  try {
    const reg = await getRegistration(created.id);
    if (reg) await sendToParticipant(reg, "icdc_received");
  } catch (e) {
    console.error("icdc received mail", e);
  }
  await sendNotice(created.id, event.kind === "ttt" ? "New Train the Trainers application" : "New ICDC registration");
  return { step: "done", email, course: event.title, at: now };
}

/** "Mi información": aparecer o no en el buscador público de alumni. */
export async function setIcdcPublic(form: FormData) {
  const viewer = await getViewer();
  if (!viewer) return;
  const value = form.get("icdc_public") === "on";
  await adminDb().from("people").update({ icdc_public: value }).eq("id", viewer.person.id);
  await logAction({ id: viewer.person.id, email: viewer.email }, "icdc_public", "people", viewer.person.id, { value });
  revalidatePath("/[lang]/account", "page");
}
