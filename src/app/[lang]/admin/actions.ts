"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { locales } from "@/i18n/config";
import { adminDb } from "@/lib/supabase/admin";
import { canEditMembers, getViewer, type Viewer } from "@/lib/members/viewer";
import { logAction } from "@/lib/members/login-code";
import { changes, countryField, formObject, memberFields, optionalText } from "@/lib/members/fields";
import { createPeriod, personFor } from "@/lib/members/periods";
import { possibleDuplicates } from "@/lib/members/duplicates";
import { completeApplication } from "@/lib/members/applications";
import { KINDS } from "@/lib/members/admin-queries";
import { sendMembershipPackage, sendNotices, type PackageResult } from "@/lib/members/welcome";
import { deleteMember, MAX_EXTRA_CONTACTS } from "@/lib/members/delete";
import { emails, SETTING_KEYS, TEMPLATE_KEYS } from "@/lib/members/mail-texts";

// Acciones del panel de membresías: solo para los roles admin y membership. Todo queda en la bitácora (audit_log).
// Al registrar un alta o renovación se manda el paquete (certificado, factura, logos, guía) si se deja marcada la casilla.

export type AdminState = {
  status?: "saved" | "created" | "invalid" | "denied" | "error" | "email-taken" | "duplicates" | "last-contact" | "too-many";
  at?: number;
  matches?: { id: string; name: string; kind: string; country: string | null; expiry_date: string | null; why: string }[];
  createdId?: string;
  createdName?: string;
  keep?: Record<string, string>;
  mail?: PackageResult;
};

const now = () => Date.now();
const EMAIL = z.string().trim().toLowerCase().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);

async function editor(): Promise<Viewer | null> {
  const v = await getViewer();
  return canEditMembers(v) ? v : null;
}
const actor = (v: Viewer) => ({ id: v.person.id, email: v.email });
const refresh = () => revalidatePath("/[lang]/admin", "layout");

const adminMemberFields = memberFields.extend({
  kind: z.enum(KINDS as [string, ...string[]]),
  do_not_email: z.string().optional().transform((v) => v === "on"),
});

const contactFields = z.object({
  email: EMAIL,
  full_name: optionalText(120),
  phone: optionalText(40),
  country: countryField,
  language: z.enum(locales),
});

const periodFields = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration_years: z.coerce.number().int().min(1).max(10),
  method: z.enum(["bank_transfer", "collector", "cash", "stripe", "paypal", "other", "none"]),
  amount: z.string().trim().transform((v) => (v === "" ? null : Number(v.replace(",", ".")))).refine((v) => v === null || (v >= 0 && v < 100000)),
  donation_amount: z.string().trim().transform((v) => (v === "" ? 0 : Number(v.replace(",", ".")))).refine((v) => v >= 0 && v < 100000),
  bowker_amount: z.string().trim().default("").transform((v) => (v === "" ? 0 : Number(v.replace(",", ".")))).refine((v) => v >= 0 && v < 100000),
  send_package: z.string().optional().transform((v) => v === "on"),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("USD"),
  collected_by: optionalText(120),
  note: optionalText(300),
  paid_at: z.string().trim().transform((v) => (v === "" ? null : v)).refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v)),
});

export async function adminSaveMember(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const id = String(form.get("member_id") ?? "");
  const parsed = adminMemberFields.safeParse(formObject(form));
  if (!parsed.success) return { status: "invalid", at: now() };
  const db = adminDb();
  const { data: before } = await db.from("members").select("*").eq("id", id).single();
  if (!before) return { status: "error", at: now() };
  const diff = changes(before, parsed.data);
  if (Object.keys(diff).length) {
    const { error } = await db.from("members").update(parsed.data).eq("id", id);
    if (error) return { status: "error", at: now() };
    await logAction(actor(v), "admin_update_member", "members", id, diff);
    refresh();
  }
  return { status: "saved", at: now() };
}

export async function adminSaveContact(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const memberId = String(form.get("member_id") ?? "");
  const personId = String(form.get("person_id") ?? "");
  const parsed = contactFields.extend({ do_not_email: z.string().optional().transform((x) => x === "on") })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "invalid", at: now() };
  const db = adminDb();
  const { data: before } = await db.from("people").select("*").eq("id", personId).single();
  if (!before) return { status: "error", at: now() };
  const update: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.email !== before.email) {
    const { data: taken } = await db.from("people").select("id").eq("email", parsed.data.email).maybeSingle();
    if (taken) return { status: "email-taken", at: now() };
    // La sesión de Supabase va con el correo: con el correo nuevo se crea otra al entrar.
    if (before.auth_user_id) await db.auth.admin.deleteUser(before.auth_user_id);
    update.auth_user_id = null;
  }
  const diff = changes(before, parsed.data);
  if (Object.keys(diff).length) {
    const { error } = await db.from("people").update(update).eq("id", personId);
    if (error) return { status: "error", at: now() };
    await logAction(actor(v), "admin_update_contact", "members", memberId, { person: before.email, ...diff });
    refresh();
  }
  return { status: "saved", at: now() };
}

export async function adminAddContact(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const memberId = String(form.get("member_id") ?? "");
  const parsed = contactFields.safeParse({ language: "en", country: "", phone: "", full_name: "", ...Object.fromEntries(form) });
  if (!parsed.success) return { status: "invalid", at: now() };
  const db = adminDb();
  try {
    const personId = await personFor(parsed.data);
    const primary = form.get("is_primary") === "on";
    // Además del contacto principal, hasta 3 contactos extra (reciben noticias de la ICF; no entran a la zona de miembros).
    const { data: current } = await db.from("member_contacts").select("person_id").eq("member_id", memberId);
    const others = (current ?? []).filter((c) => c.person_id !== personId).length;
    if (others >= 1 + MAX_EXTRA_CONTACTS) return { status: "too-many", at: now() };
    if (primary) await db.from("member_contacts").update({ is_primary: false }).eq("member_id", memberId);
    const { error } = await db.from("member_contacts").upsert({ member_id: memberId, person_id: personId, is_primary: primary });
    if (error) throw new Error(error.message);
    await logAction(actor(v), "admin_add_contact", "members", memberId, { email: parsed.data.email, primary });
  } catch (e) {
    console.error("adminAddContact", e);
    return { status: "error", at: now() };
  }
  refresh();
  return { status: "saved", at: now() };
}

export async function adminContactOp(form: FormData) {
  const v = await editor();
  if (!v) return;
  const memberId = String(form.get("member_id") ?? "");
  const personId = String(form.get("person_id") ?? "");
  const db = adminDb();
  const { data: contacts } = await db.from("member_contacts").select("person_id, is_primary, people(email)").eq("member_id", memberId);
  const target = (contacts ?? []).find((c) => c.person_id === personId);
  if (!target) return;
  const email = (target.people as unknown as { email: string }).email;
  if (form.get("op") === "primary") {
    await db.from("member_contacts").update({ is_primary: false }).eq("member_id", memberId);
    await db.from("member_contacts").update({ is_primary: true }).eq("member_id", memberId).eq("person_id", personId);
    await logAction(actor(v), "admin_set_primary", "members", memberId, { email });
  } else if (form.get("op") === "remove" && (contacts ?? []).length > 1) {
    await db.from("member_contacts").delete().eq("member_id", memberId).eq("person_id", personId);
    if (target.is_primary) {
      const next = (contacts ?? []).find((c) => c.person_id !== personId);
      if (next) await db.from("member_contacts").update({ is_primary: true }).eq("member_id", memberId).eq("person_id", next.person_id);
    }
    await logAction(actor(v), "admin_remove_contact", "members", memberId, { email });
  }
  refresh();
}

export async function adminAddPeriod(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const memberId = String(form.get("member_id") ?? "");
  const parsed = periodFields.safeParse(Object.fromEntries(form));
  const kind = String(form.get("kind") ?? "");
  if (!parsed.success || !(KINDS as string[]).includes(kind)) return { status: "invalid", at: now() };
  try {
    const periodId = await createPeriod(memberId, kind, parsed.data, "renewal");
    await logAction(actor(v), "admin_add_period", "members", memberId, { period: periodId, ...parsed.data });
    const mail = parsed.data.send_package ? await sendMembershipPackage(periodId, { renewal: true }) : undefined;
    await sendNotices(periodId, { renewal: true, by: v.email, packageResult: mail });
    refresh();
    return { status: "saved", at: now(), mail };
  } catch (e) {
    console.error("adminAddPeriod", e);
    return { status: "error", at: now() };
  }
}

export async function adminCreateMember(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const raw = formObject(form);
  const keep = Object.fromEntries(
    ["method", "currency", "collected_by", "note", "start_date", "duration_years", "paid_at", "kind", "language"]
      .map((k) => [k, String(raw[k] ?? "")]),
  );
  const member = adminMemberFields.safeParse(raw);
  const contact = contactFields.safeParse({
    email: raw.contact_email, full_name: raw.contact_name ?? "", phone: raw.contact_phone ?? "",
    country: raw.country ?? "", language: raw.language ?? "en",
  });
  const period = periodFields.safeParse(raw);
  if (!member.success || !contact.success || !period.success) return { status: "invalid", at: now(), keep };

  if (raw.confirm !== "on") {
    const matches = await possibleDuplicates(member.data.name, member.data.country, member.data.website, contact.data.email);
    if (matches.length) return { status: "duplicates", at: now(), matches, keep };
  }
  const db = adminDb();
  let createdId: string | null = null;
  try {
    const { data: created, error } = await db.from("members").insert(member.data).select("id").single();
    if (error) throw new Error(error.message);
    createdId = created.id;
    const personId = await personFor(contact.data);
    const { error: e2 } = await db.from("member_contacts").insert({ member_id: created.id, person_id: personId, is_primary: true });
    if (e2) throw new Error(e2.message);
    const periodId = await createPeriod(created.id, member.data.kind, period.data, "admin");
    await logAction(actor(v), "admin_create_member", "members", created.id,
      { name: member.data.name, contact: contact.data.email, period: periodId, ...period.data });
    const mail = period.data.send_package ? await sendMembershipPackage(periodId, { renewal: false }) : undefined;
    await sendNotices(periodId, { renewal: false, by: v.email, packageResult: mail });
    refresh();
    return { status: "created", at: now(), createdId: created.id, createdName: member.data.name, keep, mail };
  } catch (e) {
    console.error("adminCreateMember", e);
    if (createdId) await db.from("members").delete().eq("id", createdId); // no dejar un alta a medias
    return { status: "error", at: now(), keep };
  }
}

/** Vuelve a mandar el paquete de un periodo (sin repetir avisos al tesorero ni crear otra factura). */
export async function adminResendPackage(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const periodId = String(form.get("period_id") ?? "");
  const memberId = String(form.get("member_id") ?? "");
  const { data: periods } = await adminDb().from("membership_periods").select("id").eq("member_id", memberId)
    .order("start_date", { ascending: true });
  const index = (periods ?? []).findIndex((p) => p.id === periodId);
  if (index < 0) return { status: "error", at: now() };
  const mail = await sendMembershipPackage(periodId, { renewal: index > 0, resend: true });
  await logAction(actor(v), "admin_resend_package", "members", memberId, { period: periodId, result: mail.status });
  refresh();
  return { status: "saved", at: now(), mail };
}

// ---------- Textos de correo y ajustes (/admin/emails) ----------
export async function adminSaveTemplate(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const key = String(form.get("key") ?? "");
  const parsed = z.object({
    subject: z.string().trim().max(200).optional(),
    body: z.string().trim().min(1).max(10000),
  }).safeParse(Object.fromEntries(form));
  if (!(TEMPLATE_KEYS as readonly string[]).includes(key) || !parsed.success) return { status: "invalid", at: now() };
  const db = adminDb();
  const { data: before } = await db.from("email_templates").select("subject, body").eq("key", key).single();
  const update = { subject: parsed.data.subject ?? before?.subject ?? null, body: parsed.data.body.replace(/\r\n/g, "\n") };
  const { error } = await db.from("email_templates").update({ ...update, updated_at: new Date().toISOString(), updated_by: v.person.id }).eq("key", key);
  if (error) return { status: "error", at: now() };
  await logAction(actor(v), "admin_update_email_text", "email_templates", undefined, { key, before, after: update });
  refresh();
  return { status: "saved", at: now() };
}

export async function adminSaveSetting(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const key = String(form.get("key") ?? "");
  const value = String(form.get("value") ?? "").replace(/\r\n/g, "\n").trim();
  if (!(SETTING_KEYS as readonly string[]).includes(key) || value.length > 2000) return { status: "invalid", at: now() };
  if (key.startsWith("notify_") && value && !emails(value).length) return { status: "invalid", at: now() };
  const db = adminDb();
  const { data: before } = await db.from("settings").select("value").eq("key", key).maybeSingle();
  const { error } = await db.from("settings").upsert({ key, value, updated_at: new Date().toISOString(), updated_by: v.person.id });
  if (error) return { status: "error", at: now() };
  await logAction(actor(v), "admin_update_setting", "settings", undefined, { key, before: before?.value ?? null, after: value });
  refresh();
  return { status: "saved", at: now() };
}

// ---------- Borrar una membresía (p. ej. una de prueba o un duplicado) ----------
export async function adminDeleteMember(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const memberId = String(form.get("member_id") ?? "");
  const locale = (locales as readonly string[]).includes(String(form.get("locale"))) ? String(form.get("locale")) : "en";
  const { data: member } = await adminDb().from("members").select("name").eq("id", memberId).maybeSingle();
  // Para confirmar hay que escribir el nombre tal cual (sin importar mayúsculas ni espacios de más).
  const typed = String(form.get("confirm_name") ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!member || typed !== member.name.trim().toLowerCase().replace(/\s+/g, " ")) return { status: "invalid", at: now() };
  try {
    await deleteMember(memberId, actor(v));
  } catch (e) {
    console.error("adminDeleteMember", e);
    return { status: "error", at: now() };
  }
  refresh();
  redirect(`/${locale}/admin?deleted=${encodeURIComponent(member.name)}`);
}

// ---------- Solicitudes del formulario público (/admin/applications) ----------
const confirmFields = z.object({
  method: z.enum(["bank_transfer", "collector", "cash", "stripe", "paypal", "other"]),
  amount: periodFields.shape.amount,
  donation_amount: periodFields.shape.donation_amount,
  bowker_amount: periodFields.shape.bowker_amount,
  currency: periodFields.shape.currency,
  collected_by: optionalText(120),
  note: optionalText(300),
  paid_at: periodFields.shape.paid_at,
  send_package: periodFields.shape.send_package,
});

/** El pago de una solicitud llegó: crea o renueva la membresía y manda el paquete y los avisos. */
export async function adminConfirmApplication(_: AdminState, form: FormData): Promise<AdminState> {
  const v = await editor();
  if (!v) return { status: "denied", at: now() };
  const id = String(form.get("application_id") ?? "");
  const parsed = confirmFields.safeParse({ collected_by: "", note: "", paid_at: "", ...Object.fromEntries(form) });
  if (!parsed.success) return { status: "invalid", at: now() };
  try {
    const p = parsed.data;
    const r = await completeApplication(id, { ...p, amount: p.amount ?? 0 }, actor(v), { sendPackage: p.send_package });
    // Sin refresh: así la tarjeta se queda con el "Listo" y el resultado del correo; al volver a abrir ya no aparece.
    return { status: "created", at: now(), createdId: r.memberId ?? undefined, mail: r.mail };
  } catch (e) {
    console.error("adminConfirmApplication", e);
    return { status: "error", at: now() };
  }
}

export async function adminCancelApplication(form: FormData) {
  const v = await editor();
  if (!v) return;
  const id = String(form.get("application_id") ?? "");
  await adminDb().from("membership_applications").update({ status: "cancelled", completed_at: new Date().toISOString(), completed_by: v.email })
    .eq("id", id).eq("status", "pending");
  await logAction(actor(v), "admin_cancel_application", "membership_applications", id);
  refresh();
}
