"use server";

import { readLogo, setMemberLogo } from "@/lib/members/logos";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/members/viewer";
import { logAction } from "@/lib/members/login-code";
import { z } from "zod";
import { locales } from "@/i18n/config";
import { changes, formObject, memberFields, optionalText, personFields } from "@/lib/members/fields";
import { MAX_EXTRA_CONTACTS } from "@/lib/members/delete";

// Cada persona edita SOLO sus propios datos y los de las membresías donde es contacto (se publica al instante).
// Cada cambio queda en la bitácora con el antes y el después.

export type SaveState = { status?: "saved" | "invalid" | "denied" | "error" | "too-many"; at?: number };

export async function savePerson(_: SaveState, form: FormData): Promise<SaveState> {
  const viewer = await getViewer();
  if (!viewer) return { status: "denied" };
  const parsed = personFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "invalid", at: Date.now() };
  const diff = changes(viewer.person, parsed.data);
  if (Object.keys(diff).length) {
    const { error } = await adminDb().from("people").update(parsed.data).eq("id", viewer.person.id);
    if (error) return { status: "error", at: Date.now() };
    await logAction({ id: viewer.person.id, email: viewer.email }, "update_self", "people", viewer.person.id, diff);
    revalidatePath("/[lang]/account", "page");
  }
  return { status: "saved", at: Date.now() };
}

export async function saveMember(_: SaveState, form: FormData): Promise<SaveState> {
  const viewer = await getViewer();
  const id = String(form.get("member_id") ?? "");
  const membership = viewer?.memberships.find((m) => m.id === id);
  if (!viewer || !membership) return { status: "denied" };
  const raw = formObject(form);
  const parsed = memberFields.safeParse(raw);
  if (!parsed.success) return { status: "invalid", at: Date.now() };
  // Las membresías individuales salen en la lista solo con nombre, país y fechas: no tienen descripción ni etiquetas.
  const data = membership.kind === "individual"
    ? { ...parsed.data, description: membership.description,
        segments: membership.segments, interests: membership.interests }
    : parsed.data;
  // Logo o foto de la ficha pública (campamentos, asociaciones y Business Affiliates; los individuales no tienen ficha).
  const logo = membership.kind !== "individual" ? await readLogo(form.get("logo")) : "none";
  if (logo === "invalid") return { status: "invalid", at: Date.now() };
  if (logo !== "none") {
    await setMemberLogo(id, logo);
    await logAction({ id: viewer.person.id, email: viewer.email }, "update_member_logo", "members", id);
    revalidatePath("/[lang]/account", "page");
  }
  const diff = changes(membership, data);
  if (Object.keys(diff).length) {
    const { error } = await adminDb().from("members").update(data).eq("id", id);
    if (error) return { status: "error", at: Date.now() };
    await logAction({ id: viewer.person.id, email: viewer.email }, "update_member", "members", id, diff);
    revalidatePath("/[lang]/account", "page");
  }
  return { status: "saved", at: Date.now() };
}

// ---------- Contactos extra (hasta 3 por membresía) ----------
// Los agrega el titular. Reciben noticias de la ICF, pero NO entran a la zona de miembros ni ven los archivos.
const extraContact = z.object({
  email: z.string().trim().toLowerCase().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  full_name: optionalText(120),
  language: z.enum(locales),
});

export async function addExtraContact(_: SaveState, form: FormData): Promise<SaveState> {
  const viewer = await getViewer();
  const memberId = String(form.get("member_id") ?? "");
  const membership = viewer?.memberships.find((m) => m.id === memberId);
  if (!viewer || !membership) return { status: "denied" };
  const parsed = extraContact.safeParse(Object.fromEntries(form));
  if (!parsed.success || parsed.data.email === viewer.email) return { status: "invalid", at: Date.now() };
  if (membership.contacts.filter((c) => !c.is_primary).length >= MAX_EXTRA_CONTACTS) return { status: "too-many", at: Date.now() };
  const db = adminDb();
  // Si la persona ya existe se enlaza sin cambiar sus datos.
  let { data: person } = await db.from("people").select("id").eq("email", parsed.data.email).maybeSingle();
  if (!person) {
    const created = await db.from("people").insert(parsed.data).select("id").single();
    if (created.error) return { status: "error", at: Date.now() };
    person = created.data;
  }
  const { error } = await db.from("member_contacts").upsert(
    { member_id: memberId, person_id: person.id, is_primary: false }, { onConflict: "member_id,person_id", ignoreDuplicates: true });
  if (error) return { status: "error", at: Date.now() };
  await logAction({ id: viewer.person.id, email: viewer.email }, "add_extra_contact", "members", memberId, { email: parsed.data.email });
  revalidatePath("/[lang]/account", "page");
  return { status: "saved", at: Date.now() };
}

export async function removeExtraContact(form: FormData) {
  const viewer = await getViewer();
  const memberId = String(form.get("member_id") ?? "");
  const personId = String(form.get("person_id") ?? "");
  const membership = viewer?.memberships.find((m) => m.id === memberId);
  const contact = membership?.contacts.find((c) => c.id === personId && !c.is_primary);
  if (!viewer || !contact) return;
  await adminDb().from("member_contacts").delete().eq("member_id", memberId).eq("person_id", personId).eq("is_primary", false);
  await logAction({ id: viewer.person.id, email: viewer.email }, "remove_extra_contact", "members", memberId, { email: contact.email });
  revalidatePath("/[lang]/account", "page");
}
